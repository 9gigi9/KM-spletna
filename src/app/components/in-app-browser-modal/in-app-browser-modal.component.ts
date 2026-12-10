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

  readonly copied = signal(false);

  async copyLink() {
    const link = window.location.href;
    if (copyWithTextarea(link)) {
      this.copied.set(true);
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      this.copied.set(true);
    } catch {
      this.copied.set(false);
    }
  }
}

// old copy method, runs synchronously in the click so in-app browsers that
// block navigator.clipboard (Instagram on iOS) still allow it
function copyWithTextarea(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.readOnly = true;
  // 16px keeps iOS from zooming in, off-screen so it isn't visible
  textarea.style.cssText = 'position:fixed;top:-1000px;font-size:16px';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length); // select() isn't enough on iOS
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
}
