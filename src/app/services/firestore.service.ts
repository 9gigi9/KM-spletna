import { inject, Injectable } from '@angular/core';
import { initializeFirestore } from 'firebase/firestore';
import { FirebaseService } from './firebase.service';

@Injectable({ providedIn: 'root' })
export class FirestoreService {
  private readonly firebase = inject(FirebaseService);
  readonly firestore = this.firebase.isBrowser
    ? initializeFirestore(this.firebase.app, {
        experimentalForceLongPolling: true,
      })
    : null;
}
