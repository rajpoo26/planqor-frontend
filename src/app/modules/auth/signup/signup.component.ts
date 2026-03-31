import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [FormsModule, MatButtonModule, TranslateModule],
  template: `
    <h2>{{ 'AUTH.SIGNUP.TITLE' | translate }}</h2>
    <form (ngSubmit)="submit()">
      <input [(ngModel)]="name" name="name" [placeholder]="'AUTH.SIGNUP.NAME' | translate" />
      <input [(ngModel)]="email" name="email" [placeholder]="'AUTH.SIGNUP.EMAIL' | translate" />
      <input
        [(ngModel)]="password"
        name="password"
        type="password"
        [placeholder]="'AUTH.SIGNUP.PASSWORD' | translate"
      />
      <input
        [(ngModel)]="organizationName"
        name="organizationName"
        [placeholder]="'AUTH.SIGNUP.ORGANIZATION_NAME' | translate"
      />
      <button mat-flat-button color="primary" type="submit">
        {{ 'AUTH.SIGNUP.SUBMIT' | translate }}
      </button>
      <p>{{ message() | translate }}</p>
    </form>
  `
})
export class SignupComponent {
  name = '';
  email = '';
  password = '';
  organizationName = '';
  message = signal('');

  constructor(private readonly auth: AuthService, private readonly router: Router) {}

  submit() {
    this.auth.signup(this.name, this.email, this.password, this.organizationName).subscribe({
      next: () => {
        this.message.set('AUTH.SIGNUP.SUCCESS');
        this.router.navigate(['/login']);
      },
      error: () => this.message.set('AUTH.SIGNUP.ERROR')
    });
  }
}
