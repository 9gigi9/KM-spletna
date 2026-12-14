import { Component, inject, Injector, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { BreakpointService } from '../../services/breakpoint.service';
import { GoogleLoginButtonComponent } from '../google-login-button/google-login-button.component';

@Component({
  selector: 'app-user-menu',
  templateUrl: './user-menu.component.html',
  styleUrl: './user-menu.component.css',
  imports: [TranslateModule, GoogleLoginButtonComponent, RouterLink],
})
export class UserMenuComponent {
  private breakpointService = inject(BreakpointService);
  private readonly injector = inject(Injector);
  readonly authService = inject(AuthService);

  readonly navigate = output();

  readonly isMobile = this.breakpointService.isMobile;

  // imported lazily, so firestore stays out of the initial bundle
  readonly isAdmin = rxResource({
    params: () => this.authService.currentUser()?.email ?? undefined,
    stream: ({ params: email }) =>
      from(import('../../pages/admin/services/admin.service')).pipe(
        switchMap((m) => this.injector.get(m.AdminService).isAdmin(email)),
      ),
  });

  signInWithGoogle() {
    this.authService.signInWithGoogle();
  }

  signOut() {
    this.authService.signOut();
  }
}
