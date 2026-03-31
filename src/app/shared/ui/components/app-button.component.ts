import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule],
  template: `
    <button
      *ngIf="variant === 'primary'"
      mat-flat-button
      color="primary"
      [type]="type"
      [disabled]="disabled"
      (click)="pressed.emit()"
    >
      <mat-icon *ngIf="icon">{{ icon }}</mat-icon>
      <span>{{ label }}</span>
    </button>

    <button
      *ngIf="variant === 'secondary'"
      mat-stroked-button
      [type]="type"
      [disabled]="disabled"
      (click)="pressed.emit()"
    >
      <mat-icon *ngIf="icon">{{ icon }}</mat-icon>
      <span>{{ label }}</span>
    </button>

    <button
      *ngIf="variant === 'ghost'"
      mat-button
      [type]="type"
      [disabled]="disabled"
      (click)="pressed.emit()"
    >
      <mat-icon *ngIf="icon">{{ icon }}</mat-icon>
      <span>{{ label }}</span>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppButtonComponent {
  @Input() label = '';
  @Input() icon = '';
  @Input() type: 'button' | 'submit' = 'button';
  @Input() variant: 'primary' | 'secondary' | 'ghost' = 'primary';
  @Input() disabled = false;
  @Output() pressed = new EventEmitter<void>();
}
