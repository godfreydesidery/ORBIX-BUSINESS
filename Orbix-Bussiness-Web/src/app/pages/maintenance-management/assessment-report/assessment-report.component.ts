import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from 'src/app/auth.service';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';
import { environment } from 'src/environments/environment';

import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

// pdfmake and its fonts are loaded globally (angular.json scripts); use that instance instead of bundling a second copy
declare var pdfMake: any;

const API_URL = environment.apiUrl;

export interface IAssessmentRow {
  sn : number
  maintenanceNo : string
  vehicleName : string
  registrationNo : string
  chasisNo : string
  ownerName : string
  phoneNo : string
  issue : string
  amount : number
  paid : number
  payStatus : string
  technician : string
  date : string
}

/**
 * Assessment Report: the maintenance work billed in a period, line by line, with the technician who did it.
 * Choose a technician to see only their work and its total (what was asked as "collection per technician").
 */
@Component({
  selector: 'az-assessment-report',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxPaginationModule],
  templateUrl: './assessment-report.component.html',
  styleUrl: './assessment-report.component.scss'
})
export class AssessmentReportComponent {
  from = ''
  to = ''
  technician = '' // '' = every technician

  rows : IAssessmentRow[] = []
  technicians : string[] = []
  page = 1
  pageSize = 20
  loading = false

  constructor(private http : HttpClient, private auth : AuthService, private msg : MsgBoxService, private data : DataService) {}

  ngOnInit() {
    const today = new Date().toISOString().split('T')[0]
    this.from = today
    this.to = today
    this.run()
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
    this.loading = true
    this.page = 1
    await this.http.post<IAssessmentRow[]>(API_URL + '/maintenance_reports/get_assessment_report', { from: this.from, to: this.to }, this.options)
      .toPromise()
      .then(data => {
        this.rows = data ?? []
        // The technicians who worked in the period, for the filter; a chosen one stays chosen
        const names = new Set(this.rows.map(r => r.technician).filter(t => !!t?.trim()))
        if (this.technician) names.add(this.technician)
        this.technicians = [...names].sort((a, b) => a.localeCompare(b))
      })
      .catch(error => {
        this.rows = []
        this.msg.showErrorMessage(error, 'Could not load the report')
      })
    this.loading = false
  }

  // The rows of the chosen technician, numbered again from 1
  get shown() : IAssessmentRow[] {
    const rows = this.technician ? this.rows.filter(r => r.technician === this.technician) : this.rows
    return rows.map((r, i) => ({ ...r, sn: i + 1 }))
  }

  get total() : number {
    return this.shown.reduce((sum, r) => sum + (+r.amount || 0), 0)
  }

  get totalPaid() : number {
    return this.shown.reduce((sum, r) => sum + (+r.paid || 0), 0)
  }

  technicianChanged() {
    this.page = 1
  }

  money(value : number) : string {
    return (+value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  private get period() : string {
    return 'From: ' + this.from + ' To: ' + this.to + '   Technician: ' + (this.technician || 'All')
  }

  private get fileName() : string {
    return 'Assessment Report ' + this.from + ' - ' + this.to + (this.technician ? ' - ' + this.technician : '')
  }

  async exportPdf() {
    const rows = this.shown
    if (rows.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first')
      return
    }
    const documentHeader = await this.data.getDocumentHeaderLandScape()
    const head = (text : string, alignment = 'left') => ({ text, fontSize: 8, bold: true, alignment })
    const cell = (text : any, alignment = 'left') => ({ text: text ?? '', fontSize: 8, alignment })
    const body : any[] = [[
      head('SN'), head('Vehicle Name'), head('Reg No'), head('Owner Name'), head('Phone No'),
      head('Issue'), head('Amount', 'right'), head('Paid', 'right'), head('Technician'), head('Date'),
    ]]
    rows.forEach(r => body.push([
      cell(r.sn), cell(r.vehicleName), cell(r.registrationNo || r.chasisNo), cell(r.ownerName), cell(r.phoneNo),
      cell(r.issue), cell(this.money(r.amount), 'right'), cell(this.money(r.paid), 'right'), cell(r.technician), cell(r.date),
    ]))
    body.push([
      { text: 'Total', colSpan: 6, alignment: 'right', fontSize: 9, bold: true }, {}, {}, {}, {}, {},
      { text: this.money(this.total), alignment: 'right', fontSize: 9, bold: true },
      { text: this.money(this.totalPaid), alignment: 'right', fontSize: 9, bold: true },
      { text: '', colSpan: 2 }, {},
    ])
    pdfMake.createPdf({
      pageOrientation: 'landscape',
      footer: (page : number, pages : number) => ({ text: page + ' of ' + pages, alignment: 'center', fontSize: 8 }),
      content: [
        { columns: [documentHeader] },
        { text: ' ' },
        { text: 'Assessment Report', fontSize: 14, bold: true, margin: [0, 10, 0, 10] },
        { text: this.period, fontSize: 10, bold: true, margin: [0, 0, 0, 10] },
        { table: { headerRows: 1, widths: [20, 85, 60, 85, 60, 95, 60, 60, 70, 65], body } },
      ],
    }).download(this.fileName + '.pdf')
  }

  exportExcel() {
    const rows = this.shown
    if (rows.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first')
      return
    }
    const sheetRows : any[] = rows.map(r => ({
      'SN': r.sn,
      'Vehicle Name': r.vehicleName,
      'Reg No': r.registrationNo,
      'Chassis No': r.chasisNo,
      'Owner Name': r.ownerName,
      'Phone No': r.phoneNo,
      'Issue': r.issue,
      'Amount': +r.amount || 0,
      'Paid': +r.paid || 0,
      'Technician': r.technician,
      'Date': r.date,
      'Job No': r.maintenanceNo,
    }))
    sheetRows.push({ 'Issue': 'Total', 'Amount': this.total, 'Paid': this.totalPaid })
    const worksheet : XLSX.WorkSheet = XLSX.utils.json_to_sheet(sheetRows)
    const workbook : XLSX.WorkBook = { Sheets: { Report: worksheet }, SheetNames: ['Report'] }
    const excelBuffer : any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' })
    FileSaver.saveAs(blob, this.fileName + '.xlsx')
  }
}
