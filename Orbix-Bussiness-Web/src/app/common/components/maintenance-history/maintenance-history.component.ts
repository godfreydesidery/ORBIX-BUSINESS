import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/auth.service';

/**
 * Maintenance History button: opens the Maintenance History page for the chassis (every maintenance, reception and
 * workshop, under the vehicle's details). Shown only with MTNC-HISTORY.
 * backParams: what the current page needs in its address to show the same job or vehicle again when Back is pressed.
 */
@Component({
  selector: 'az-maintenance-history',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button type="button" class="btn btn-outline-info btn-round-custom text-nowrap" [class.btn-sm]="small" *ngIf="allowed" (click)="open()" [disabled]="!chasisNo">
      <i class="fa fa-history"></i> Maintenance History
    </button>
  `
})
export class MaintenanceHistoryComponent {
  @Input() chasisNo : string = ''
  @Input() backParams : { [key : string] : string } | null = null
  @Input() small = false // btn-sm, beside other small row buttons

  constructor(private auth : AuthService, private router : Router) {}

  get allowed() : boolean {
    return this.auth.checkPrivilege('MTNC-HISTORY')
  }

  open() {
    if (!this.chasisNo?.trim()) return
    const path = this.router.url.split('?')[0]
    const back = this.backParams ? this.router.serializeUrl(this.router.createUrlTree([path], { queryParams: this.backParams })) : this.router.url
    this.router.navigate(['/app/maintenance-management/maintenance-history'], { queryParams: { chasis_no: this.chasisNo.trim(), back } })
  }
}
