import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { AuthService } from 'src/app/auth.service';
import { IMaintenanceInvoice, IMaintenanceRecord } from 'src/app/domain/maintenance-record';
import { printMaintenanceInvoice } from 'src/app/common/utils/maintenance-invoice';
import { printMaintenanceGatePass } from 'src/app/common/utils/maintenance-gate-pass';
import { DataService } from '@services/custom/data.service';
import { IVehicleEquipment } from 'src/app/domain/vehicle-equipment';
import { environment } from 'src/environments/environment';
import { colourLabel, colourSwatch } from 'src/app/common/utils/vehicle-colours';

const API_URL = environment.apiUrl;

interface IHistoryVehicle {
  registrationNo : string
  chasisNo : string
  vehicleEquipmentTypeName : string
  vehicleEquipmentColor : string
  deviceStatus : string // '1' attached
}

/**
 * Maintenance History page (MTNC-HISTORY): every maintenance of a chassis (reception and workshop), newest first,
 * under the vehicle's details. Opened from the menu, or from a Maintenance History button with ?chasis_no=.
 */
@Component({
  selector: 'az-maintenance-history-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="row bottom-30">
      <div class="col">
        <div widget class="card">
          <div class="card-header"><span>Maintenance History</span></div>
          <div class="card-body widget-body">

            <div *ngIf="!allowed" class="alert alert-warning">
              You do not have the Maintenance History privilege (MTNC-HISTORY). Ask an administrator to add it to your role.
            </div>

            <ng-container *ngIf="allowed">
              <div class="search-row">
                <button type="button" class="btn btn-outline-secondary btn-round-custom" (click)="goBack()" *ngIf="backUrl"><i class="fa fa-arrow-left"></i> Back</button>
                <!-- Opened for one vehicle from another page: the chassis is fixed -->
                <div class="fixed-chassis" *ngIf="backUrl"><i class="fa fa-car"></i> {{ chasisNo ? 'Chassis No' : 'Registration No' }} <b>{{ chasisNo || registrationNo }}</b></div>
                <div class="search-box" *ngIf="!backUrl">
                  <input type="text" class="form-control" [(ngModel)]="searchTerm" (input)="suggest()" (keyup.enter)="search(searchTerm)"
                         placeholder="Chassis or registration number (type at least 3 characters)…" autocomplete="off">
                  <div class="dropdown-menu show mt-1 search-results" *ngIf="suggestions.length > 0">
                    <button type="button" class="dropdown-item" *ngFor="let v of suggestions" (click)="pick(v)">
                      <b>{{ v.chasisNo || v.registrationNo }}</b> · {{ v.vehicleEquipmentTypeName }} · {{ v.vehicleEquipmentColor }} <span class="text-muted" *ngIf="v.registrationNo">· {{ v.registrationNo }}</span>
                    </button>
                  </div>
                </div>
                <button type="button" class="btn btn-primary btn-round-custom" (click)="search(searchTerm)" [disabled]="!searchTerm.trim()" *ngIf="!backUrl"><i class="fa fa-search"></i> Search</button>
              </div>

              <div *ngIf="loading" class="text-muted mt-3">Loading…</div>

              <div class="row mt-3" *ngIf="!loading && (chasisNo || registrationNo)">
                <div class="col-lg-4">
                  <div class="form-section">
                    <div class="form-section-title"><i class="fa fa-car"></i> Vehicle</div>
                    <table class="table table-sm table-bordered info-table" *ngIf="vehicle">
                      <tbody>
                        <tr><th>Registration No</th><td>{{ vehicle.registrationNo || '—' }}</td></tr>
                        <tr><th>Chassis No</th><td>{{ vehicle.chasisNo || '—' }}</td></tr>
                        <tr><th>Vehicle Type</th><td>{{ vehicle.vehicleEquipmentTypeName || '—' }}</td></tr>
                        <tr><th>Colour</th><td><span class="swatch" *ngIf="vehicle.vehicleEquipmentColor" [style.background]="colourSwatch(vehicle.vehicleEquipmentColor)"></span>{{ colourLabel(vehicle.vehicleEquipmentColor) || '—' }}</td></tr>
                        <tr><th>Tracking Device</th><td>{{ vehicle.deviceStatus === '1' ? 'Attached' : 'Not attached' }}</td></tr>
                      </tbody>
                    </table>
                    <div *ngIf="!vehicle" class="alert alert-info mb-2">No vehicle found with {{ chasisNo ? 'chassis' : 'registration' }} {{ chasisNo || registrationNo }}.</div>
                    <table class="table table-sm table-bordered info-table" *ngIf="records.length > 0">
                      <tbody>
                        <tr><th>Visits</th><td>{{ records.length }}</td></tr>
                        <tr><th>Last Visit</th><td>{{ records[0].checkedInAt || records[0].createdAt }}</td></tr>
                        <tr><th>Total billed</th><td>TZS {{ totalBilled | number:'1.2-2' }}</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div class="col-lg-8">
                  <div class="form-section">
                    <div class="form-section-title"><i class="fa fa-history"></i> Visits</div>
                    <div *ngIf="records.length === 0" class="alert alert-info">No maintenance recorded for this vehicle.</div>

                    <div class="history-entry" *ngFor="let r of records">
                      <div class="entry-top">
                        <span class="entry-date text-danger"><i class="fa fa-calendar"></i> {{ r.checkedInAt || r.createdAt }}</span>
                        <span class="entry-no">{{ r.no }}<span *ngIf="r.jobCardNo"> · {{ r.jobCardNo }}</span></span>
                        <span class="badge" [class.badge-primary]="r.source === 'RECEPTION'" [class.badge-secondary]="r.source !== 'RECEPTION'">{{ r.source === 'RECEPTION' ? 'Reception' : 'Workshop' }}</span>
                        <span class="badge badge-light">{{ r.status }}</span>
                        <span class="entry-pay" [class.text-success]="r.payStatus === 'PAID'" [class.text-danger]="r.payStatus === 'UNPAID' || r.payStatus === 'PARTIAL'">
                          TZS {{ r.totalAmount | number:'1.2-2' }} · {{ payLabel(r.payStatus) }}
                        </span>
                        <button type="button" class="btn btn-sm btn-outline-primary btn-round-custom" *ngIf="r.totalAmount > 0" (click)="printInvoice(r.id)" [disabled]="printingInvoice"><i class="fa fa-print"></i> Invoice</button>
                        <button type="button" class="btn btn-sm btn-outline-secondary btn-round-custom" *ngIf="r.source === 'RECEPTION' && r.status === 'CHECKED-OUT'" (click)="printGatePass(r)"><i class="fa fa-sign-out"></i> Gate Pass</button>
                      </div>
                      <div class="entry-meta">
                        <span *ngIf="r.ownerFirstName || r.ownerLastName"><i class="fa fa-user"></i> {{ r.ownerFirstName }} {{ r.ownerLastName }}</span>
                        <span *ngIf="r.registrationNo"><i class="fa fa-car"></i> {{ r.registrationNo }}</span>
                        <span *ngIf="r.checkedOutAt"><i class="fa fa-sign-out"></i> Out {{ r.checkedOutAt }}</span>
                      </div>
                      <table class="table table-sm table-bordered mb-0" *ngIf="r.lines.length > 0">
                        <thead><tr><th>SN</th><th>Issue</th><th class="num">Cost</th><th>Currency</th><th class="num">Billed (TZS)</th><th class="num">Days</th><th>Technician</th><th>Payment</th></tr></thead>
                        <tbody>
                          <tr *ngFor="let l of r.lines; let i = index">
                            <td>{{ i + 1 }}</td>
                            <td>{{ l.maintenanceIssueTypeName }}<span class="text-muted" *ngIf="l.description && l.description !== l.maintenanceIssueTypeName"> · {{ l.description }}</span></td>
                            <td class="num">{{ l.price | number:'1.2-2' }}</td>
                            <td><span class="cur-pill">{{ l.currencyCode }}</span></td>
                            <td class="num">{{ l.billedAmount ? (l.billedAmount | number:'1.2-2') : '—' }}</td>
                            <td class="num">{{ l.noOfDays }}</td>
                            <td>{{ l.technicianName }}</td>
                            <td>{{ l.payStatus === 'NA' ? (l.status === 'PENDING' ? 'Draft' : 'Not billed') : payLabel(l.payStatus) }}</td>
                          </tr>
                        </tbody>
                      </table>
                      <div *ngIf="r.lines.length === 0" class="text-muted small">No problems recorded.</div>
                      <div *ngIf="r.comments" class="small text-muted mt-1">Comments: {{ r.comments }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </ng-container>

          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .search-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .search-box { position: relative; flex: 0 1 460px; }
    .fixed-chassis { padding: 7px 14px; border: 1px solid #e3e7ec; border-radius: 6px; background: #f8f9fb; color: #4a5560; }
    .fixed-chassis b { color: #23324a; margin-left: 4px; }
    .search-results { max-height: 240px; overflow-y: auto; width: 100%; }
    .form-section { border: 1px solid #e3e7ec; border-radius: 10px; background: #fff; padding: 14px 16px 6px; margin-bottom: 14px; box-shadow: 0 1px 4px rgba(0,0,0,.04); }
    .form-section-title { font-weight: 600; font-size: 15px; color: #23324a; margin: -2px 0 12px; padding-bottom: 8px; border-bottom: 1px solid #eef1f4; }
    .form-section-title .fa { color: #1f7a4d; margin-right: 4px; }
    .info-table th { width: 42%; font-weight: 500; color: #6c7a89; background: #f8f9fb; font-size: 13px; }
    .info-table td { font-weight: 600; color: #23324a; font-size: 13px; word-break: break-word; }
    .swatch { display: inline-block; width: 14px; height: 14px; border-radius: 50%; border: 1px solid #c5ccd3; vertical-align: -2px; margin-right: 6px; }
    .history-entry { border: 1px solid #e3e7ec; border-left: 4px solid #1f7a4d; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px; }
    .history-entry th { background: #f8f9fb; font-size: 13px; }
    .history-entry td { font-size: 13px; }
    .history-entry .num { text-align: right; }
    .entry-top { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 6px; }
    .entry-date { font-weight: 600; }
    .entry-no { color: #4a5560; }
    .entry-pay { margin-left: auto; font-weight: 600; }
    .entry-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; color: #6c7a89; margin-bottom: 8px; }
  `]
})
export class MaintenanceHistoryPageComponent implements OnInit {
  colourLabel = colourLabel
  colourSwatch = colourSwatch
  searchTerm = ''
  suggestions : IVehicleEquipment[] = []
  suggestTimer : any = null

  chasisNo = ''
  registrationNo = '' // a vehicle without a chassis number is shown by its registration number
  vehicle : IHistoryVehicle | null = null
  records : IMaintenanceRecord[] = []
  loading = false
  backUrl = '' // the page that opened this one, for Back
  printingInvoice = false

  constructor(private http : HttpClient, private auth : AuthService, private msg : MsgBoxService,
              private route : ActivatedRoute, private router : Router, private data : DataService) {}

  ngOnInit() {
    // Opened from a Maintenance History button: show that vehicle at once
    this.route.queryParamMap.subscribe(params => {
      const chasisNo = params.get('chasis_no') ?? ''
      const registrationNo = params.get('registration_no') ?? ''
      // Only an address inside the app, never another site
      const back = params.get('back') ?? ''
      this.backUrl = back.startsWith('/app/') ? back : ''
      if (chasisNo || registrationNo) {
        this.searchTerm = chasisNo || registrationNo
        this.load(chasisNo, registrationNo)
      }
    })
  }

  get allowed() : boolean {
    return this.auth.checkPrivilege('MTNC-HISTORY')
  }

  private get options() {
    return { headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token) }
  }

  // Every visit together, in TZS
  get totalBilled() : number {
    return this.records.reduce((sum, r) => sum + (+r.totalAmount || 0), 0)
  }

  payLabel(payStatus : string) : string {
    return payStatus === 'NONE' ? 'Not billed' : payStatus === 'PAID' ? 'Paid' : payStatus === 'PARTIAL' ? 'Part paid' : 'Unpaid'
  }

  // The invoice of one visit, paid or not
  async printInvoice(id : string) {
    this.printingInvoice = true
    await this.http.get<IMaintenanceInvoice>(API_URL + '/maintenances/invoice?id=' + id, this.options)
      .toPromise()
      .then(data => printMaintenanceInvoice(data!))
      .catch(error => this.msg.showErrorMessage(error, 'Could not print the invoice'))
    this.printingInvoice = false
  }

  // A copy of the gate pass printed at check-out
  async printGatePass(r : IMaintenanceRecord) {
    printMaintenanceGatePass(r, await this.data.getBranchReceiptHeaderWithNoTinAndVrn(r.no))
  }

  goBack() {
    this.router.navigateByUrl(this.backUrl)
  }

  suggest() {
    this.suggestions = []
    clearTimeout(this.suggestTimer)
    if (this.searchTerm.trim().length < 3) return
    this.suggestTimer = setTimeout(() => {
      this.http.get<IVehicleEquipment[]>(API_URL + '/vehicle_equipments/get_vehicle_equipments_chasis_no_containing?chasis_no_like=' + encodeURIComponent(this.searchTerm.trim()), this.options)
        .subscribe({ next: data => this.suggestions = data ?? [], error: error => console.log(error) })
    }, 300)
  }

  // The chassis goes into the address, so Back and a refresh keep it
  search(chasisNo : string) {
    clearTimeout(this.suggestTimer)
    this.suggestions = []
    if (!chasisNo?.trim()) return
    this.searchTerm = chasisNo.trim()
    this.router.navigate([], { relativeTo: this.route, queryParams: { chasis_no: chasisNo.trim() } })
  }

  // A suggestion: by its chassis number, or by its registration number when it has none
  pick(v : IVehicleEquipment) {
    if (v.chasisNo?.trim()) { this.search(v.chasisNo); return }
    clearTimeout(this.suggestTimer)
    this.suggestions = []
    this.searchTerm = v.registrationNo ?? ''
    this.router.navigate([], { relativeTo: this.route, queryParams: { registration_no: (v.registrationNo ?? '').trim() } })
  }

  private async load(chasisNo : string, registrationNo : string = '') {
    this.chasisNo = chasisNo.trim()
    this.registrationNo = this.chasisNo ? '' : registrationNo.trim()
    this.loading = true
    this.records = []
    this.vehicle = null
    const query = this.chasisNo ? 'chasis_no=' + encodeURIComponent(this.chasisNo) : 'registration_no=' + encodeURIComponent(this.registrationNo)
    await this.http.get<IMaintenanceRecord[]>(API_URL + '/maintenances/history?' + query, this.options)
      .toPromise()
      .then(data => this.records = data ?? [])
      .catch(error => this.msg.showErrorMessage(error, 'Could not load the maintenance history'))

    // What was typed may be a registration number
    if (this.records.length === 0 && this.chasisNo && !registrationNo) {
      const byRegistration = await this.http.get<IMaintenanceRecord[]>(API_URL + '/maintenances/history?registration_no=' + encodeURIComponent(this.chasisNo), this.options)
        .toPromise().catch(() => [] as IMaintenanceRecord[])
      if ((byRegistration ?? []).length > 0) {
        this.registrationNo = this.chasisNo
        this.chasisNo = ''
        this.records = byRegistration ?? []
      }
    }

    if (this.records.length > 0) {
      // The newest visit has the latest details
      const r = this.records[0]
      this.vehicle = { registrationNo: r.registrationNo, chasisNo: r.chasisNo, vehicleEquipmentTypeName: r.vehicleEquipmentTypeName, vehicleEquipmentColor: r.vehicleEquipmentColor, deviceStatus: r.deviceStatus }
    } else {
      // Never maintained: the vehicle register still has its details
      const key = (this.chasisNo || this.registrationNo).toLowerCase()
      await this.http.get<IVehicleEquipment[]>(API_URL + '/vehicle_equipments/get_vehicle_equipments_chasis_no_containing?chasis_no_like=' + encodeURIComponent(key), this.options)
        .toPromise()
        .then(data => {
          const list = data ?? []
          const v = list.find(x => (x.chasisNo ?? '').trim().toLowerCase() === key) ?? list.find(x => (x.registrationNo ?? '').trim().toLowerCase() === key)
          if (v) this.vehicle = { registrationNo: v.registrationNo, chasisNo: v.chasisNo, vehicleEquipmentTypeName: v.vehicleEquipmentTypeName, vehicleEquipmentColor: v.vehicleEquipmentColor, deviceStatus: ['1', 'true'].includes(String(v.deviceStatus)) ? '1' : '0' }
        })
        .catch(error => console.log(error))
    }
    this.loading = false
  }
}
