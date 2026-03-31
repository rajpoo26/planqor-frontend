import { Component, EventEmitter, Input, Output } from '@angular/core';
import { SidebarNavigationComponent } from './sidebar-navigation.component';
import { NavigationItem } from '../models/navigation.model';

@Component({
  selector: 'app-mobile-navigation-drawer',
  standalone: true,
  imports: [SidebarNavigationComponent],
  template: `
    <app-sidebar-navigation [items]="items" (selected)="itemSelected.emit()" />
  `
})
export class MobileNavigationDrawerComponent {
  @Input({ required: true }) items: NavigationItem[] = [];
  @Output() itemSelected = new EventEmitter<void>();
}
