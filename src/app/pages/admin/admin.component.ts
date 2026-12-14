import { Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { LoadingComponent } from '../../components/loading/loading.component';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../products/services/product.service';
import { AdminService } from './services/admin.service';

@Component({
  selector: 'app-admin',
  imports: [LoadingComponent, TranslateModule],
  templateUrl: './admin.component.html',
})
export class AdminComponent {
  readonly authService = inject(AuthService);
  private readonly adminService = inject(AdminService);
  private readonly productService = inject(ProductService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);

  readonly email = signal('');
  readonly quizIds = signal<string[]>([]);
  readonly sending = signal(false);
  readonly message = signal<{ text: string; error: boolean } | null>(null);
  readonly isAdmin = rxResource({
    params: () => this.authService.currentUser()?.email ?? undefined,
    stream: ({ params: email }) => this.adminService.isAdmin(email),
  });

  private readonly products = toSignal(this.productService.products$);
  readonly quizzes = computed(
    () => this.products()?.filter((product) => product.isHomeQuiz) ?? [],
  );

  constructor() {
    // not signed in or not an admin: same as any unknown page
    effect(() => {
      const signedOut = this.authService.currentUser() === null;
      const notAdmin = this.isAdmin.hasValue() && !this.isAdmin.value();
      if (signedOut || notAdmin) {
        this.router.navigate(['/contact-us'], { replaceUrl: true });
      }
    });
  }


  toggleQuiz(quizId: string) {
    this.quizIds.update((ids) =>
      ids.includes(quizId)
        ? ids.filter((id) => id !== quizId)
        : [...ids, quizId],
    );
  }

  async gift() {
    const email = this.email().trim().toLowerCase();
    const quizIds = this.quizIds();
    this.sending.set(true);
    this.message.set(null);
    try {
      await this.adminService.giftQuizzes(email, quizIds);
      const titles = this.quizzes()
        .filter((quiz) => quizIds.includes(quiz.id))
        .map((quiz) => this.translate.instant(quiz.title));
      this.message.set({
        text: this.translate.instant('admin.gifted', {
          email,
          titles: titles.join(', '),
        }),
        error: false,
      });
      this.email.set('');
      this.quizIds.set([]);
    } catch (error) {
      console.log('gift quiz error: ' + error);
      this.message.set({
        text: this.translate.instant('admin.error', {
          message: (error as Error).message,
        }),
        error: true,
      });
    } finally {
      this.sending.set(false);
    }
  }
}
