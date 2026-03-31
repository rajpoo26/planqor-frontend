import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { IssueService } from '../issue.service';

@Component({
  selector: 'app-create-issue',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule],
  template: `
    <h3>{{ 'ISSUES.CREATE.TITLE' | translate }}</h3>
    <form (ngSubmit)="create()">
      <input [(ngModel)]="title" name="title" [placeholder]="'ISSUES.CREATE.FIELDS.TITLE' | translate" />
      <textarea
        [(ngModel)]="description"
        name="description"
        [placeholder]="'ISSUES.CREATE.FIELDS.DESCRIPTION' | translate"
      ></textarea>
      <button type="submit">{{ 'ISSUES.CREATE.SUBMIT' | translate }}</button>
    </form>
    <p *ngIf="createdIssueKey">Created: {{ createdIssueKey }}</p>
  `
})
export class CreateIssueComponent {
  @Input() projectId = '';
  title = '';
  description = '';
  createdIssueKey = '';

  constructor(
    private readonly issues: IssueService,
    private readonly route: ActivatedRoute
  ) {}

  create() {
    const routeProjectId = this.route.snapshot.paramMap.get('projectId') || '';
    const pid = this.projectId || routeProjectId;
    if (!pid) return;
    this.issues
      .createIssue(pid, {
        title: this.title,
        description: this.description,
        type: 'TASK',
        status: 'TODO',
        priority: 'MEDIUM'
      })
      .subscribe((issue) => {
        this.createdIssueKey = issue.issueKey || '';
      });
  }
}
