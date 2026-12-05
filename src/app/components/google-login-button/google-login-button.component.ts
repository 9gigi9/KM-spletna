import { Component, output, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { InAppBrowserModalComponent } from '../in-app-browser-modal/in-app-browser-modal.component';

// Google blocks sign-in inside the Instagram, Facebook and TikTok in-app browsers
const IN_APP_BROWSER = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview/i;

@Component({
  selector: 'app-google-login-button',
  templateUrl: './google-login-button.component.html',
  styleUrl: './google-login-button.component.css',
  imports: [InAppBrowserModalComponent, TranslateModule],
})
export class GoogleLoginButtonComponent {
  readonly loginClick = output();

  readonly showInAppBrowserModal = signal(false);

  onClick() {
    const userAgent = navigator.userAgent;
    if (!IN_APP_BROWSER.test(userAgent)) {
      this.loginClick.emit();
      return;
    }
    if (/Android/i.test(userAgent)) {
      // intent:// asks Android to open the same page in Chrome
      const { host, pathname, search } = window.location;
      window.location.href = `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`;
    }
    // iOS can't leave the in-app browser, and on Android the modal stays as a fallback
    this.showInAppBrowserModal.set(true);
  }

  continueAnyway() {
    this.showInAppBrowserModal.set(false);
    this.loginClick.emit();
  }
}
