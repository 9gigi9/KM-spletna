import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { catchError, of } from 'rxjs';
import { GoogleLoginButtonComponent } from '../../../../components/google-login-button/google-login-button.component';
import { LoadingComponent } from '../../../../components/loading/loading.component';
import { Product } from '../../../../models/product.model';
import { AuthService } from '../../../../services/auth.service';
import { QuizService } from '../../../my-quizzes/services/quiz.service';
import { ProductService } from '../../services/product.service';
import { CarouselComponent } from '../carousel/carousel.component';

@Component({
  selector: 'app-product-details',
  imports: [
    CarouselComponent,
    GoogleLoginButtonComponent,
    LoadingComponent,
    RouterLink,
    TranslateModule,
  ],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.css',
})
export class ProductDetailsComponent {
  readonly authService = inject(AuthService);
  readonly productService = inject(ProductService);
  private readonly quizService = inject(QuizService);

  readonly product = input.required<Product>();

  private readonly products = toSignal(this.productService.products$);
  readonly homeQuiz = computed(
    () => !!(this.product().isHomeQuiz || this.product().bundleSize),
  );
  readonly bundleQuizzes = computed(
    () => this.products()?.filter((product) => product.isHomeQuiz) ?? [],
  );

  readonly ownedQuizIds = rxResource({
    params: () =>
      this.homeQuiz()
        ? (this.authService.currentUser() ?? undefined)
        : undefined,
    stream: ({ params: user }) =>
      this.quizService
        .getPurchasedQuizIds(user.email)
        .pipe(catchError(() => of<string[]>([]))),
    defaultValue: [],
  });

  readonly loadingOwnedQuizzes = computed(
    () =>
      this.homeQuiz() &&
      (this.authService.currentUser() === undefined ||
        this.ownedQuizIds.isLoading()),
  );

  // quizzes bought meanwhile (e.g. this bundle, paid in another tab) are
  // unchecked, so the same quizzes can't be bought twice
  readonly selectedQuizIds = linkedSignal<string[], string[]>({
    source: this.ownedQuizIds.value,
    computation: (ownedQuizIds, previous) =>
      (previous?.value ?? []).filter((id) => !ownedQuizIds.includes(id)),
  });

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
    const { onDiscount, promoCode } = this.product();
    if (onDiscount && promoCode) {
      url.searchParams.set('prefilled_promo_code', promoCode);
    }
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
