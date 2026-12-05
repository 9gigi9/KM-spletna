import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { GoogleLoginButtonComponent } from '../../../../components/google-login-button/google-login-button.component';
import { Product } from '../../../../models/product.model';
import { AuthService } from '../../../../services/auth.service';
import { ProductService } from '../../services/product.service';
import { CarouselComponent } from '../carousel/carousel.component';

@Component({
  selector: 'app-product-details',
  imports: [CarouselComponent, GoogleLoginButtonComponent, TranslateModule],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.css',
})
export class ProductDetailsComponent {
  readonly product = input.required<Product>();

  readonly authService = inject(AuthService);
  private readonly products = toSignal(inject(ProductService).products$);

  // home quizzes need login, the webhook grants them to the buyer's account
  readonly homeQuiz = computed(
    () => !!(this.product().quizId || this.product().bundleSize),
  );

  readonly bundleQuizzes = computed(
    () => this.products()?.filter((product) => product.quizId) ?? [],
  );
  readonly selectedQuizIds = signal<string[]>([]);
  readonly canBuy = computed(
    () =>
      !this.product().bundleSize ||
      this.selectedQuizIds().length === this.product().bundleSize,
  );

  toggleSelected(quizId: string) {
    this.selectedQuizIds.update((ids) =>
      ids.includes(quizId)
        ? ids.filter((id) => id !== quizId)
        : [...ids, quizId],
    );
  }

  goToStripeLink() {
    const url = new URL(this.product().stripeLink);
    if (this.homeQuiz()) {
      // the webhook reads client_reference_id to know who bought the quiz
      const user = this.authService.currentUser();
      if (!user) {
        return;
      }
      // bundles append the selected quizzes: <uid>_<quizId>_<quizId>
      url.searchParams.set(
        'client_reference_id',
        [user.uid, ...this.selectedQuizIds()].join('_'),
      );
      if (user.email) {
        url.searchParams.set('prefilled_email', user.email);
      }
    }
    window.open(url.toString(), '_blank');
  }
}
