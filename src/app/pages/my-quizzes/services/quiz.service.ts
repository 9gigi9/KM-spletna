import { inject, Injectable } from '@angular/core';
import {
  collection,
  doc,
  getDoc,
  initializeFirestore,
  onSnapshot,
  query,
  QuerySnapshot,
  where,
} from 'firebase/firestore';
import { catchError, from, map, Observable, of } from 'rxjs';
import { FirebaseService } from '../../../services/firebase.service';
import { QUIZ_ACCESS_MS } from '../constants/quiz-access';

@Injectable({ providedIn: 'root' })
export class QuizService {
  // firestore lives here, not in FirebaseService, so it loads only with my-quizzes
  private readonly firebase = inject(FirebaseService);
  private readonly firestore = this.firebase.isBrowser
    ? initializeFirestore(this.firebase.app, {
        experimentalForceLongPolling: true,
      })
    : null;

  // live, so new purchases show up without a reload. By email, so
  // gifts work before the person has ever signed in
  getPurchasedQuizIds(email: string | null): Observable<string[]> {
    if (!this.firestore || !email) {
      return of([]);
    }
    const purchases = query(
      collection(this.firestore, 'purchases'),
      where('email', '==', email.toLowerCase()),
    );
    const accessStart = Date.now() - QUIZ_ACCESS_MS;

    return new Observable<QuerySnapshot>((subscriber) =>
      onSnapshot(purchases, subscriber),
    ).pipe(
      map((snapshot) =>
        snapshot.docs
          .map((purchase) => ({
            quizId: purchase.get('quizId'),
            purchasedAt: purchase.get('purchasedAt').toMillis(),
          }))
          .filter((purchase) => purchase.purchasedAt > accessStart)
          // newest first, so the latest purchase opens by default
          .sort((a, b) => b.purchasedAt - a.purchasedAt)
          .map((purchase) => purchase.quizId),
      ),
    );
  }

  getQuizGoogleFileId(quizId: string): Observable<string | null> {
    if (!this.firestore) {
      return of(null);
    }
    return from(getDoc(doc(this.firestore, 'quizzes', quizId))).pipe(
      map((snapshot) => {
        const googleFileId = snapshot.data()?.['googleFileId'] ?? null;
        if (!googleFileId) {
          console.error(`quiz ${quizId} has no googleFileId`);
        }
        return googleFileId;
      }),
      catchError((error) => {
        console.log('get quiz file id error: ' + error);
        return of(null);
      }),
    );
  }
}
