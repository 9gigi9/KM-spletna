import { auth, drive } from '@googleapis/drive';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { logger, setGlobalOptions } from 'firebase-functions';
import { onRequest } from 'firebase-functions/https';
import { defineSecret } from 'firebase-functions/params';
import Stripe from 'stripe';

setGlobalOptions({ region: 'europe-west3', maxInstances: 5 });
initializeApp();

const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');

const driveClient = drive({
  version: 'v3',
  auth: new auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/drive'],
  }),
});

export const stripeWebhook = onRequest(
  {
    secrets: [stripeSecretKey, stripeWebhookSecret],
    serviceAccount: `deljenje-kvizov@${process.env.GCLOUD_PROJECT}.iam.gserviceaccount.com`,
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

    if (
      event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded'
    ) {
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

async function handlePurchase(stripe: Stripe, session: Stripe.Checkout.Session) {
  const lineItems = await stripe.checkout.sessions.listLineItems(session.id, {
    expand: ['data.price.product'],
  });
  const quizIds = lineItems.data.flatMap((item) => {
    const product = item.price?.product as Stripe.Product | undefined;
    const ids = product?.metadata?.['quizIds']?.split(',') ?? [];
    return ids.map((id) => id.trim()).filter(Boolean);
  });
  // other products (treasure hunts, tickets) use the same stripe account
  if (!quizIds.length) {
    return;
  }
  const uid = session.client_reference_id;
  if (!uid) {
    logger.error('home quiz paid without uid', { session: session.id, quizIds });
    return;
  }
  const email = await getUserEmail(uid);
  if (!email) {
    logger.error('home quiz paid by unknown user', { uid, session: session.id, quizIds });
    return;
  }

  // set instead of create: stripe can resend the same event
  const db = getFirestore();
  for (const quizId of quizIds) {
    await db.doc(`purchases/${uid}_${quizId}`).set({
      uid,
      email,
      quizId,
      purchasedAt: FieldValue.serverTimestamp(),
      stripeSessionId: session.id,
    });

    const googleFileId: string = (await db.doc(`quizzes/${quizId}`).get()).get(
      'googleFileId',
    );
    await driveClient.permissions.create({
      fileId: googleFileId,
      sendNotificationEmail: false,
      supportsAllDrives: true,
      requestBody: { type: 'user', role: 'reader', emailAddress: email },
    });
  }
  logger.info('quizzes bought', { uid, email, quizIds, session: session.id });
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
