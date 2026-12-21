import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from 'src/app/auth.service';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';
import { trackById } from 'src/app/common/utils/track-by-id';
import { environment } from 'src/environments/environment';

import { ReportSpec, downloadReportPdf, downloadReportExcel } from 'src/app/common/utils/report-export';

const API_URL = environment.apiUrl;

/** Vehicles registered for parking in a period, optionally by one user: Run, then Export PDF or Excel */
@Component({
  selector: 'az-vehicle-registration-report',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    NgxPaginationModule,
  ],
  templateUrl: './vehicle-registration-report.component.html',
  styleUrl: './vehicle-registration-report.component.scss'
})
export class VehicleRegistrationReportComponent {
  trackById = trackById

  from : string = ''
  to : string = ''
  nickname = ''

  registrations : IRegistration[] = []
  userNames : string[] = []
  page = 1
  pageSize = 20
  loading = false

  constructor(
    private http : HttpClient,
    private auth : AuthService,
    private msg : MsgBoxService,
    private data : DataService,
  ) {}

  ngOnInit() {
    const today = new Date().toISOString().split('T')[0]
    this.from = today
    this.to = today
    this.run()
    this.getBranchUserNames()
  }

  private get options() {
    return { headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token) }
  }

  async run() {
    if (!this.from || !this.to) {
      this.msg.showErrorMessage3('Choose the From and To dates')
      return
    }
    if (this.from > this.to) {
      this.msg.showErrorMessage3('From must not be after To')
      return
    }
    this.registrations = []
    this.page = 1
    this.loading = true
    await this.http.post<IRegistration[]>(API_URL + '/parking_reports/get_registration_report?nickname=' + encodeURIComponent(this.nickname ?? ''),
        { from: this.from, to: this.to }, this.options)
      .toPromise()
      .then(data => this.registrations = data ?? [])
      .catch(error => this.msg.showErrorMessage(error, 'Could not load the report'))
    this.loading = false
  }

  // How many different users registered the vehicles shown
  get users() : number {
    return new Set(this.registrations.map(r => r.registeredBy).filter(n => !!n?.trim())).size
  }

  // How many different owners the vehicles shown belong to
  get owners() : number {
    return new Set(this.registrations.map(r => (r.ownerName ?? '').trim().toUpperCase()).filter(n => !!n)).size
  }

  async getBranchUserNames() {
    await this.http.get<string[]>(API_URL + '/users/get_branch_user_names', this.options)
      .toPromise()
      .then(data => this.userNames = data ?? [])
      .catch(error => console.log(error))
  }

  // 2026-12-01T10:15:30 -> 2026-12-01 10:15
  date(value : string) : string {
    return (value ?? '').replace('T', ' ').substring(0, 16)
  }

  // The report as one definition, for the PDF and the Excel file alike
  private async spec() : Promise<ReportSpec | null> {
    const rows = this.registrations
    if (rows.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first')
      return null
    }
    return {
      title: 'Vehicle Registration Report',
      filters: ['From ' + this.from + ' to ' + this.to, 'Registered by: ' + (this.nickname || 'All')],
      summary: [['Total vehicles', String(rows.length)], ['Users', String(this.users)], ['Owners', String(this.owners)]],
      fileName: 'Vehicle Registration Report ' + this.from + ' - ' + this.to,
      brand: await this.data.getReportBrand(),
      orientation: 'landscape',
      rows,
      columns: [
        { header: 'SN', value: 'sn', width: 22 },
        { header: 'Vehicle Name', value: 'vehicleName', width: '*' },
        { header: 'Registration No', value: 'registrationNo', width: 75 },
        { header: 'Chassis No', value: 'chassisNo', width: 95 },
        { header: 'Owner Name', value: 'ownerName', width: '*' },
        { header: 'Phone No', value: 'phoneNo', width: 70 },
        { header: 'Vehicle Type', value: 'vehicleType', excelOnly: true },
        { header: 'Key Status', value: 'keyStatus', excelOnly: true },
        { header: 'Date', value: (r : IRegistration) => this.date(r.registeredDate), width: 75 },
        { header: 'Registered By', value: 'registeredBy', width: 80 },
      ],
    }
  }

  async exportPdf() {
    const spec = await this.spec()
    if (spec) downloadReportPdf(spec)
  }

  async exportExcel() {
    const spec = await this.spec()
    if (spec) await downloadReportExcel(spec)
  }
}

export interface IRegistration {
  sn : string
  vehicleName : string
  registrationNo : string
  chassisNo : string
  ownerName : string
  phoneNo : string
  vehicleType : string
  keyStatus : string
  registeredDate : string
  registeredBy : string
}
