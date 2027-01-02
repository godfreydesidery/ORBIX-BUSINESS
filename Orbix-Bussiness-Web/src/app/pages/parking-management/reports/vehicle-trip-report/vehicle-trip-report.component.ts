import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from 'src/app/auth.service';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';
import { environment } from 'src/environments/environment';
import { trackById } from 'src/app/common/utils/track-by-id';
import { IParkingTrip, tripDateTime, tripDuration, tripReasonLabel, tripStatusLabel } from 'src/app/domain/parking-trip';

import { ReportSpec, openReportPdf, downloadReportExcel } from 'src/app/common/utils/report-export';

const API_URL = environment.apiUrl;

/**
 * Log of vehicles sent out of the yard temporarily and back: trips sent out in the period,
 * plus trips still outside that started earlier.
 */
@Component({
  selector: 'az-vehicle-trip-report',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    NgxPaginationModule
  ],
  templateUrl: './vehicle-trip-report.component.html',
  styleUrl: './vehicle-trip-report.component.scss'
})
export class VehicleTripReportComponent {
  trackById = trackById
  tripReasonLabel = tripReasonLabel
  tripStatusLabel = tripStatusLabel
  tripDuration = tripDuration
  tripDateTime = tripDateTime

  from: string = ''
  to: string = ''
  statusFilter: string = 'ALL'   // ALL, OUT, OVERDUE, RETURNED, NOT_RETURNED

  trips: IParkingTrip[] = []
  loaded: boolean = false
  loading = false
  page = 1
  pageSize = 20

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private msg: MsgBoxService,
    private data: DataService
  ) {}

  ngOnInit() {
    const today = this.today()
    this.from = today
    this.to = today
  }

  private today(): string {
    const d = new Date()
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().substring(0, 10)
  }

  get shownTrips(): IParkingTrip[] {
    switch (this.statusFilter) {
      case 'ALL': return this.trips
      case 'OVERDUE': return this.trips.filter(t => t.overdue)
      default: return this.trips.filter(t => t.status === this.statusFilter)
    }
  }

  // How many trips of the period are in a status (OVERDUE: still out after the expected time)
  count(status: string): number {
    return status === 'OVERDUE' ? this.trips.filter(t => t.overdue).length : this.trips.filter(t => t.status === status).length
  }

  async runReport() {
    if (!this.from || !this.to) {
      this.msg.showErrorMessage3('Select the period')
      return
    }
    const options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token),
    }
    this.loading = true
    this.page = 1
    await this.http.post<IParkingTrip[]>(API_URL + '/parking_reports/get_trip_report', { from: this.from, to: this.to }, options)
      .toPromise()
      .then(data => {
        this.trips = data || []
        this.loaded = true
      })
      .catch(error => {
        this.msg.showErrorMessage(error, 'Error')
      })
    this.loading = false
  }

  private rows() {
    return this.shownTrips.map((t, i) => ({
      sn: i + 1,
      passNo: t.no,
      chasisNo: t.chasisNo,
      vehicle: t.vehicleEquipmentTypeName,
      owner: t.ownerName,
      driver: t.driverName,
      driverPhone: t.driverPhoneNo,
      driverId: t.driverIdType + ' ' + t.driverIdNo,
      reason: tripReasonLabel(t.reason) + (t.reasonDetails ? ' - ' + t.reasonDetails : ''),
      documentsLeft: t.documentsLeft ? 'Yes' : 'No',
      documentsReturned: t.documentsLeft ? (t.documentsReturned ? 'Yes' : 'No') : '',
      sentOutAt: tripDateTime(t.sentOutAt),
      sentOutBy: t.sentOutBy,
      expectedReturnAt: tripDateTime(t.expectedReturnAt),
      receivedAt: tripDateTime(t.receivedAt),
      receivedBy: t.receivedBy,
      timeOutside: tripDuration(t.minutesOut),
      status: tripStatusLabel(t.status) + (t.overdue ? ' (Overdue)' : ''),
      notes: t.returnNotes,
    }))
  }

  // The report as one definition, for the PDF and the Excel file alike
  private async spec(): Promise<ReportSpec | null> {
    const rows = this.rows()
    if (rows.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first')
      return null
    }
    return {
      title: 'Vehicle Trips Out of the Yard',
      filters: ['From ' + this.from + ' to ' + this.to, 'Status: ' + this.filterLabel()],
      summary: [
        [this.statusFilter === 'ALL' ? 'Trips' : this.filterLabel(), String(rows.length)],
        ['Outside', String(this.count('OUT'))],
        ['Overdue', String(this.count('OVERDUE'))],
        ['Returned', String(this.count('RETURNED'))],
        ['Not returned', String(this.count('NOT_RETURNED'))],
      ],
      fileName: 'Vehicle Trips Report ' + this.from + ' - ' + this.to,
      brand: await this.data.getReportBrand(),
      orientation: 'landscape',
      rows,
      columns: [
        { header: 'SN', value: 'sn', width: 18 },
        { header: 'Pass No', value: 'passNo', width: 45 },
        { header: 'Chasis No', value: 'chasisNo', width: 60 },
        { header: 'Vehicle', value: 'vehicle', width: '*' },
        { header: 'Owner', value: 'owner', excelOnly: true },
        { header: 'Driver', value: (r: any) => (r.driver ?? '') + (r.driverPhone ? '\n' + r.driverPhone : ''), width: '*', pdfOnly: true },
        { header: 'Driver', value: 'driver', excelOnly: true },
        { header: 'Driver Phone', value: 'driverPhone', excelOnly: true },
        { header: 'Driver ID', value: 'driverId', width: 55 },
        { header: 'Reason', value: 'reason', width: '*' },
        { header: 'Docs Left', value: 'documentsLeft', width: 28 },
        { header: 'Documents Returned', value: 'documentsReturned', excelOnly: true },
        { header: 'Time Out', value: 'sentOutAt', width: 50 },
        { header: 'Out By', value: 'sentOutBy', width: 40 },
        { header: 'Expected Back', value: 'expectedReturnAt', width: 50 },
        { header: 'Back At', value: 'receivedAt', width: 50 },
        { header: 'Received By', value: 'receivedBy', width: 40 },
        { header: 'Time Outside', value: 'timeOutside', width: 40 },
        { header: 'Status', value: 'status', width: 50 },
        { header: 'Return Notes', value: 'notes', excelOnly: true },
      ],
    }
  }

  // Opens the PDF in a new tab, for printing
  printReport = async () => {
    const spec = await this.spec()
    if (spec) openReportPdf(spec)
  }

  async exportToExcel() {
    const spec = await this.spec()
    if (spec) await downloadReportExcel(spec)
  }

  filterLabel(): string {
    switch (this.statusFilter) {
      case 'OUT': return 'Still outside'
      case 'OVERDUE': return 'Overdue'
      case 'RETURNED': return 'Returned'
      case 'NOT_RETURNED': return 'Not returned'
      default: return 'All'
    }
  }
}
