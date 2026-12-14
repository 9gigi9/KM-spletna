import { inject, Injectable } from '@angular/core';
import { doc, getDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { catchError, from, map, Observable, of } from 'rxjs';
import { FirebaseService } from '../../../services/firebase.service';
import { FirestoreService } from '../../../services/firestore.service';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly firebase = inject(FirebaseService);
  private readonly firestore = inject(FirestoreService).firestore;

  isAdmin(email: string): Observable<boolean> {
    if (!this.firestore) {
      return of(false);
    }
    return from(
      getDoc(doc(this.firestore, 'admins', email.toLowerCase())),
    ).pipe(
      map((admin) => admin.exists()),
      catchError(() => of(false)),
    );
  }

  async giftQuizzes(email: string, quizIds: string[]): Promise<void> {
    const giftQuiz = httpsCallable(
      getFunctions(this.firebase.app, 'europe-west3'),
      'giftQuiz',
    );
    await giftQuiz({ email, quizIds });
  }
}
