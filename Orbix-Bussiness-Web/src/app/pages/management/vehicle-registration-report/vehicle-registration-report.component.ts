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

import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

// pdfmake and its fonts are loaded globally (angular.json scripts); use that instance instead of bundling a second copy
declare var pdfMake: any;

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
    await this.http.post<IRegistration[]>(API_URL + '/parking_reports/get_registration_report?nickname=' + encodeURIComponent(this.nickname ?? ''),
        { from: this.from, to: this.to }, this.options)
      .toPromise()
      .then(data => this.registrations = data ?? [])
      .catch(error => this.msg.showErrorMessage(error, 'Could not load the report'))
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

  private get period() : string {
    return 'From: ' + this.from + ' To: ' + this.to + (this.nickname ? '   Registered by: ' + this.nickname : '')
  }

  async exportPdf() {
    if (this.registrations.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first')
      return
    }
    const documentHeader = await this.data.getDocumentHeaderLandScape()
    const head = (text : string) => ({ text, fontSize: 8, bold: true })
    const cell = (text : any) => ({ text: text ?? '', fontSize: 9 })
    const body : any[] = [[
      head('SN'), head('Vehicle Name'), head('Registration No'), head('Chassis No'), head('Owner Name'),
      head('Phone No'), head('Date'), head('Registered By'),
    ]]
    this.registrations.forEach(r => body.push([
      cell(r.sn), cell(r.vehicleName), cell(r.registrationNo), cell(r.chassisNo), cell(r.ownerName),
      cell(r.phoneNo), cell(this.date(r.registeredDate)), cell(r.registeredBy),
    ]))
    pdfMake.createPdf({
      pageOrientation: 'landscape',
      footer: (page : number, pages : number) => ({ text: page + ' of ' + pages, alignment: 'center', fontSize: 8 }),
      content: [
        { columns: [documentHeader] },
        { text: ' ' },
        { text: 'Vehicle Registration Report', fontSize: 14, bold: true, margin: [0, 10, 0, 10] },
        { text: this.period, fontSize: 10, bold: true, margin: [0, 0, 0, 10] },
        { table: { headerRows: 1, widths: [25, 110, 80, 100, 120, 75, 80, 80], body } },
        { text: 'Total vehicles: ' + this.registrations.length, fontSize: 10, bold: true, margin: [0, 8, 0, 0] },
      ],
    }).download('Vehicle Registration Report ' + this.from + ' - ' + this.to + '.pdf')
  }

  exportExcel() {
    if (this.registrations.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first')
      return
    }
    const worksheet : XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.registrations.map(r => ({
      'SN': r.sn,
      'Vehicle Name': r.vehicleName,
      'Registration No': r.registrationNo,
      'Chassis No': r.chassisNo,
      'Owner Name': r.ownerName,
      'Phone No': r.phoneNo,
      'Date': this.date(r.registeredDate),
      'Registered By': r.registeredBy,
    })))
    const workbook : XLSX.WorkBook = { Sheets: { Report: worksheet }, SheetNames: ['Report'] }
    const excelBuffer : any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' })
    FileSaver.saveAs(blob, 'Vehicle Registration Report ' + this.from + ' - ' + this.to + '.xlsx')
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
