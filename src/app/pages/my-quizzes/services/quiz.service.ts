import { inject, Injectable } from '@angular/core';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  where,
} from 'firebase/firestore';
import { catchError, from, map, Observable, of } from 'rxjs';
import { FirebaseService } from '../../../services/firebase.service';

@Injectable({ providedIn: 'root' })
export class QuizService {
  // firestore lives here, not in FirebaseService, so it loads only with my-quizzes
  private readonly firebase = inject(FirebaseService);
  private readonly firestore = this.firebase.isBrowser
    ? getFirestore(this.firebase.app)
    : null;

  getPurchasedQuizIds(uid: string): Observable<string[]> {
    if (!this.firestore) {
      return of([]);
    }
    const purchases = query(
      collection(this.firestore, 'purchases'),
      where('uid', '==', uid),
    );
    return from(getDocs(purchases)).pipe(
      map((snapshot) =>
        snapshot.docs.map((purchase) => purchase.data()['quizId']),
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
