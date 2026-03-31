import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';
import { SocketService } from '../../../core/services/socket.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    TranslateModule
  ],
  template: `
    <div class="login-page">
      <div class="login-card">
        <div class="logo-row">
          <mat-icon class="logo-icon">dashboard_customize</mat-icon>
          <span class="logo-text">Planqor</span>
        </div>
        <h2>{{ 'AUTH.LOGIN.TITLE' | translate }}</h2>

        <form (ngSubmit)="submit()" class="form">
          <mat-form-field appearance="outline" class="field">
            <mat-label>{{ 'AUTH.LOGIN.EMAIL' | translate }}</mat-label>
            <input matInput [(ngModel)]="email" name="email" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="field">
            <mat-label>{{ 'AUTH.LOGIN.PASSWORD' | translate }}</mat-label>
            <input matInput [(ngModel)]="password" name="password" type="password" />
          </mat-form-field>

          <button mat-flat-button color="primary" type="submit" class="submit-btn">
            {{ 'AUTH.LOGIN.SUBMIT' | translate }}
          </button>

          <a class="forgot" href="#">{{ 'AUTH.LOGIN.FORGOT' | translate }}</a>
          <p class="error" *ngIf="error()">{{ error() | translate }}</p>
        </form>
      </div>
    </div>
  `,
  styles: [
    `
      .login-page {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #fafbfc;
      }

      .login-card {
        width: 400px;
        max-width: calc(100vw - 32px);
        background: #fff;
        border-radius: 8px;
        box-shadow:
          0 0 10px rgba(0, 0, 0, 0.1),
          0 2px 4px rgba(0, 0, 0, 0.06);
        padding: 40px 32px;
        text-align: center;
      }

      .logo-row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        margin-bottom: 24px;
      }

      .logo-icon {
        color: #0052cc;
        font-size: 28px;
        width: 28px;
        height: 28px;
      }

      .logo-text {
        font-size: 1.25rem;
        font-weight: 700;
        color: #172b4d;
      }

      h2 {
        font-size: 1rem;
        font-weight: 500;
        color: #6b778c;
        margin-bottom: 24px;
      }

      .form {
        text-align: left;
      }

      .field {
        width: 100%;
      }

      .submit-btn {
        width: 100%;
        height: 40px;
        font-size: 0.875rem;
        font-weight: 600;
        margin-top: 4px;
      }

      .forgot {
        display: block;
        text-align: center;
        margin-top: 16px;
        color: #0052cc;
        font-size: 0.8125rem;
      }

      .error {
        text-align: center;
        margin-top: 12px;
        color: #de350b;
        font-size: 0.8125rem;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  email = '';
  password = '';
  error = signal('');

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly socketService: SocketService
  ) {}

  submit() {
    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.socketService.connect();
        this.router.navigate(['/']);
      },
      error: () => this.error.set('AUTH.LOGIN.ERROR_INVALID')
    });
  }
}
