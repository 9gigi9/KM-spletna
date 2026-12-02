import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

import {
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { GoogleLoginButtonComponent } from '../../../../components/google-login-button/google-login-button.component';
import { Product } from '../../../../models/product.model';
import { AuthService } from '../../../../services/auth.service';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-product-details',
  imports: [GoogleLoginButtonComponent, TranslateModule],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ProductDetailsComponent {
  readonly dialogRef = inject(DialogRef);
  readonly product = inject<Product>(DIALOG_DATA);
  readonly authService = inject(AuthService);
  private readonly products = toSignal(inject(ProductService).products$);

  // home quizzes need login, the webhook grants them to the buyer's account
  readonly homeQuiz = !!(this.product.quizId || this.product.bundleSize);

  readonly bundleQuizzes = computed(
    () => this.products()?.filter((product) => product.quizId) ?? [],
  );
  readonly selectedQuizIds = signal<string[]>([]);
  readonly canBuy = computed(
    () =>
      !this.product.bundleSize ||
      this.selectedQuizIds().length === this.product.bundleSize,
  );

  toggleSelected(quizId: string) {
    this.selectedQuizIds.update((ids) =>
      ids.includes(quizId)
        ? ids.filter((id) => id !== quizId)
        : [...ids, quizId],
    );
  }

  closeModal() {
    this.dialogRef.close();
  }

  goToStripeLink() {
    if (!this.product.stripeLink) {
      return;
    }
    if (!this.homeQuiz) {
      window.open(this.product.stripeLink, '_blank'); // ali '_self' za isto okno
      return;
    }
    // the webhook reads client_reference_id to know who bought the quiz
    const user = this.authService.currentUser();
    if (!user || !this.canBuy()) {
      return;
    }
    const url = new URL(this.product.stripeLink);
    // bundles append the selected quizzes: <uid>_<quizId>_<quizId>
    url.searchParams.set(
      'client_reference_id',
      [user.uid, ...this.selectedQuizIds()].join('_'),
    );
    if (user.email) {
      url.searchParams.set('prefilled_email', user.email);
    }
    window.open(url.toString(), '_blank');
  }
}
