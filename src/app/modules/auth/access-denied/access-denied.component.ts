import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [CommonModule, RouterLink, MatButtonModule],
  template: `
    <section style="padding:24px;max-width:640px;margin:40px auto;text-align:center;">
      <h2>Access Denied</h2>
      <p>You do not have permission to access this project resource.</p>
      <a mat-flat-button color="primary" routerLink="/projects">Go to Projects</a>
    </section>
  `
})
export class AccessDeniedComponent {}
