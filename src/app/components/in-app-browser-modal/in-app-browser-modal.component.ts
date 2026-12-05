import { Component, output, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

// shown when Google sign-in is clicked inside the Instagram, Facebook or TikTok browser
@Component({
  selector: 'app-in-app-browser-modal',
  templateUrl: './in-app-browser-modal.component.html',
  imports: [TranslateModule],
})
export class InAppBrowserModalComponent {
  readonly closeClick = output();
  readonly continueClick = output();

  readonly copied = signal(false);

  async copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      this.copied.set(true);
    } catch {
      this.copied.set(false);
    }
  }
}
