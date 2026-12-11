import { Component, inject, linkedSignal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { map, of } from 'rxjs';
import { GoogleLoginButtonComponent } from '../../components/google-login-button/google-login-button.component';
import { LoadingComponent } from '../../components/loading/loading.component';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../products/services/product.service';
import { QuizComponent } from './components/quiz/quiz.component';
import { QuizService } from './services/quiz.service';

@Component({
  selector: 'app-my-quizzes',
  imports: [
    LoadingComponent,
    GoogleLoginButtonComponent,
    QuizComponent,
    RouterLink,
    TranslateModule,
  ],
  templateUrl: './my-quizzes.component.html',
  styleUrl: './my-quizzes.component.css',
})
export class MyQuizzesComponent {
  readonly authService = inject(AuthService);
  readonly activatedRoute = inject(ActivatedRoute);
  private readonly quizService = inject(QuizService);
  private readonly productService = inject(ProductService);

  private readonly products = toSignal(this.productService.products$);
  private readonly quizParam = toSignal(
    this.activatedRoute.queryParamMap.pipe(map((params) => params.get('quiz'))),
  );

  readonly quizIds = rxResource({
    params: () => this.authService.currentUser(),
    stream: ({ params: user }) =>
      user ? this.quizService.getPurchasedQuizIds(user.email) : of([]),
  });

  // Izberi kviz ki je v query parametru, ali pa prvi po vrsti
  readonly selectedQuizId = linkedSignal(() => {
    if (!this.quizIds.hasValue()) {
      return undefined;
    }
    const quizIds = this.quizIds.value();
    return quizIds.find((quizId) => quizId === this.quizParam()) ?? quizIds[0];
  });

  // imgUrl of the store product that sells that quiz alone
  cover(quizId: string): string | undefined {
    return this.products()?.find(
      (product) => product.isHomeQuiz && product.id === quizId,
    )?.imgUrl;
  }
}
