import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';
import { LoadingComponent } from '../../../../components/loading/loading.component';
import { AuthService } from '../../../../services/auth.service';
import { QuizService } from '../../services/quiz.service';
import { getQuizEmbedUrl } from '../../utils/google-slides';

@Component({
  selector: 'app-quiz',
  imports: [LoadingComponent, TranslateModule],
  templateUrl: './quiz.component.html',
  styleUrl: './quiz.component.css',
})
export class QuizComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly quizService = inject(QuizService);
  private readonly authService = inject(AuthService);

  readonly quizId = input.required<string>();
  readonly canFullscreen = document.fullscreenEnabled;

  private readonly quizGoogleFileId = rxResource({
    params: () => this.quizId(),
    stream: ({ params: quizId }) =>
      this.quizService.getQuizGoogleFileId(quizId),
  });

  readonly quizUrl = computed(() => {
    const googleFileId = this.quizGoogleFileId.hasValue()
      ? this.quizGoogleFileId.value()
      : null;
    if (!googleFileId) {
      return null;
    }
    return getQuizEmbedUrl(googleFileId, this.authService.currentUser()?.email);
  });
  readonly safeQuizUrl = computed(() => {
    const url = this.quizUrl();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  readonly error = computed(
    () =>
      !!this.quizGoogleFileId.error() ||
      (this.quizGoogleFileId.hasValue() && !this.quizGoogleFileId.value()),
  );

  readonly loading = linkedSignal({
    source: this.quizId,
    computation: () => true,
  });

  toggleFullscreen(slideFrame: HTMLElement, quizFrame: HTMLIFrameElement) {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      return;
    }
    slideFrame.requestFullscreen();
    // so arrow keys move the slides right away
    quizFrame.focus();
  }
}
