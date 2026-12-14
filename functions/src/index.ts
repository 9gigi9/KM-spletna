import { auth, drive } from '@googleapis/drive';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, Firestore, getFirestore } from 'firebase-admin/firestore';
import { logger, setGlobalOptions } from 'firebase-functions';
import { HttpsError, onCall, onRequest } from 'firebase-functions/https';
import { defineSecret } from 'firebase-functions/params';
import Stripe from 'stripe';

setGlobalOptions({ region: 'europe-west3', maxInstances: 5 });
initializeApp();

const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');

const serviceAccount = `deljenje-kvizov@${process.env.GCLOUD_PROJECT}.iam.gserviceaccount.com`;

const driveClient = drive({
  version: 'v3',
  auth: new auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/drive'],
  }),
});

export const stripeWebhook = onRequest(
  {
    secrets: [stripeSecretKey, stripeWebhookSecret],
    serviceAccount,
  },
  async (req, res) => {
    const stripe = new Stripe(stripeSecretKey.value());
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        req.headers['stripe-signature'] as string,
        stripeWebhookSecret.value(),
      );
    } catch (error) {
      logger.warn('invalid stripe signature', error);
      res.status(400).send('Invalid signature');
      return;
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      if (session.payment_status === 'paid') {
        try {
          await handlePurchase(stripe, session);
        } catch (error) {
          logger.error('handling paid session failed', session.id, error);
          res.sendStatus(500);
          return;
        }
      }
    }
    res.sendStatus(200);
  },
);

async function handlePurchase(
  stripe: Stripe,
  session: Stripe.Checkout.Session,
) {
  const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
    expand: ['data.price.product'],
  });
  const products = lineItems.data.map(
    (item) => item.price?.product as Stripe.Product | undefined,
  );
  const singleQuizIds = products.flatMap((product) => {
    const quizId = product?.metadata?.['quizId']?.trim();
    return quizId ? [quizId] : [];
  });
  const bundleSizes = products.flatMap((product) => {
    const bundleSize = Number(product?.metadata?.['bundleSize']);
    return bundleSize > 0 ? [bundleSize] : [];
  });
  // other products (treasure hunts, tickets) use the same stripe account
  if (!singleQuizIds.length && !bundleSizes.length) {
    return;
  }

  // client_reference_id is "<uid>", for bundles "<uid>_<quizId>_<quizId>..."
  const [uid, ...selectedQuizIds] =
    session.client_reference_id?.split('_') ?? [];
  if (!uid) {
    logger.error('home quiz paid without uid', {
      session: session.id,
      singleQuizIds,
    });
    return;
  }
  const db = getFirestore();
  if (bundleSizes.length) {
    const error = await checkBundleSelection(db, selectedQuizIds, bundleSizes);
    if (error) {
      logger.error('invalid bundle selection, refund manually', {
        error,
        uid,
        selectedQuizIds,
        bundleSizes,
        session: session.id,
      });
      return;
    }
  }
  const quizIds = [
    ...new Set([
      ...singleQuizIds,
      ...(bundleSizes.length ? selectedQuizIds : []),
    ]),
  ];

  // lower case, because purchases are looked up and checked in the rules by email
  const email = (await getUserEmail(uid))?.toLowerCase();
  if (!email) {
    logger.error('home quiz paid by unknown user', {
      uid,
      session: session.id,
      quizIds,
    });
    return;
  }

  for (const quizId of quizIds) {
    await grantQuiz(db, email, quizId, { uid, stripeSessionId: session.id });
  }
  logger.info('quizzes bought', { uid, email, quizIds, session: session.id });
}

// admins (admins/<email>) give quizzes to any Google email
export const giftQuiz = onCall({ serviceAccount }, async (request) => {
  const db = getFirestore();
  const token = request.auth?.token;
  const adminEmail = token?.email_verified ? token.email?.toLowerCase() : '';
  if (!adminEmail || !(await db.doc(`admins/${adminEmail}`).get()).exists) {
    throw new HttpsError('permission-denied', 'Nisi administrator.');
  }

  const email = String(request.data.email).trim().toLowerCase();
  for (const quizId of request.data.quizIds as string[]) {
    try {
      await grantQuiz(db, email, quizId, { giftedBy: adminEmail });
    } catch (error) {
      logger.warn('gift failed', { email, quizId, error });
      throw new HttpsError('internal', `Kviz ${quizId} ni bil podarjen.`);
    }
  }
});

// share first, then save, so a failed share saves nothing.
// set, not create: stripe can resend the same event
async function grantQuiz(
  db: Firestore,
  email: string,
  quizId: string,
  extraFields: Record<string, string>,
) {
  const googleFileId: string = (await db.doc(`quizzes/${quizId}`).get()).get(
    'googleFileId',
  );
  await driveClient.permissions.create({
    fileId: googleFileId,
    sendNotificationEmail: false,
    supportsAllDrives: true,
    requestBody: { type: 'user', role: 'reader', emailAddress: email },
  });
  await db.doc(`purchases/${email}_${quizId}`).set({
    ...extraFields,
    email,
    quizId,
    purchasedAt: FieldValue.serverTimestamp(),
  });
}

// the selection comes from the browser, so check it against what was paid
async function checkBundleSelection(
  db: Firestore,
  selectedQuizIds: string[],
  bundleSizes: number[],
): Promise<string | undefined> {
  // an empty or odd id would make db.doc throw and stripe retry for days
  if (selectedQuizIds.some((quizId) => !/^[a-z0-9-]+$/i.test(quizId))) {
    return 'invalid quiz id';
  }
  const expected = bundleSizes.reduce((sum, size) => sum + size, 0);
  if (selectedQuizIds.length !== expected) {
    return `selected ${selectedQuizIds.length} quizzes, paid for ${expected}`;
  }
  if (new Set(selectedQuizIds).size !== selectedQuizIds.length) {
    return 'same quiz selected twice';
  }
  const quizzes = await db.getAll(
    ...selectedQuizIds.map((quizId) => db.doc(`quizzes/${quizId}`)),
  );
  const missing = quizzes.filter((quiz) => !quiz.get('googleFileId'));
  if (missing.length) {
    return `unknown quizzes: ${missing.map((quiz) => quiz.id).join(', ')}`;
  }
  return undefined;
}

async function getUserEmail(uid: string): Promise<string | undefined> {
  try {
    return (await getAuth().getUser(uid)).email;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === 'auth/user-not-found' || code === 'auth/invalid-uid') {
      return undefined;
    }
    throw error;
  }
}
