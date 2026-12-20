import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/auth.service';

/**
 * Maintenance History button: opens the Maintenance History page for the chassis, or the registration number when there is no chassis (every maintenance, reception and
 * workshop, under the vehicle's details). Shown only with MTNC-HISTORY.
 * backParams: what the current page needs in its address to show the same job or vehicle again when Back is pressed.
 */
@Component({
  selector: 'az-maintenance-history',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button type="button" class="btn btn-outline-info btn-round-custom text-nowrap" [class.btn-sm]="small" *ngIf="allowed" (click)="open()" [disabled]="!(chasisNo || '').trim() && !(registrationNo || '').trim()">
      <i class="fa fa-history"></i> Maintenance History
    </button>
  `
})
export class MaintenanceHistoryComponent {
  @Input() chasisNo : string = ''
  @Input() registrationNo : string = '' // for a vehicle without a chassis number
  @Input() backParams : { [key : string] : string } | null = null
  @Input() small = false // btn-sm, beside other small row buttons

  constructor(private auth : AuthService, private router : Router) {}

  get allowed() : boolean {
    return this.auth.checkPrivilege('MTNC-HISTORY')
  }

  open() {
    // A vehicle is known by its chassis number, or by its registration number when it has none
    const key = this.chasisNo?.trim() ? { chasis_no: this.chasisNo.trim() } : this.registrationNo?.trim() ? { registration_no: this.registrationNo.trim() } : null
    if (!key) return
    const path = this.router.url.split('?')[0]
    const back = this.backParams ? this.router.serializeUrl(this.router.createUrlTree([path], { queryParams: this.backParams })) : this.router.url
    this.router.navigate(['/app/maintenance-management/maintenance-history'], { queryParams: { ...key, back } })
  }
}
