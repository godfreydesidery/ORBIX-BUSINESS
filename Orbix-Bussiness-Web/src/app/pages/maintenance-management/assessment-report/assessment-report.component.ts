import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from 'src/app/auth.service';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';
import { environment } from 'src/environments/environment';

import { CurrencySelectComponent } from 'src/app/common/components/currency-select/currency-select.component';
import { costText, currencyOf } from 'src/app/common/utils/currency-totals';
import { ReportSpec, downloadReportPdf, downloadReportExcel } from 'src/app/common/utils/report-export';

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
  cost : number // in currencyCode, as entered on the job card; amount and paid are in TZS
  currencyCode : string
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
  imports: [CommonModule, FormsModule, NgxPaginationModule, CurrencySelectComponent],
  templateUrl: './assessment-report.component.html',
  styleUrl: './assessment-report.component.scss'
})
export class AssessmentReportComponent {
  from = ''
  to = ''
  technician = '' // '' = every technician

  currency = '' // that of the job card line; '' = every currency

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
    const rows = this.rows.filter(r => (!this.technician || r.technician === this.technician) && (!this.currency || currencyOf(r) === this.currency))
    return rows.map((r, i) => ({ ...r, sn: i + 1 }))
  }

  get total() : number {
    return this.shown.reduce((sum, r) => sum + (+r.amount || 0), 0)
  }

  get totalPaid() : number {
    return this.shown.reduce((sum, r) => sum + (+r.paid || 0), 0)
  }

  costText = costText

  currencyChanged(currency : string) {
    this.currency = currency
    this.page = 1
  }

  technicianChanged() {
    this.page = 1
  }

  money(value : number) : string {
    return (+value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  private get fileName() : string {
    return 'Assessment Report ' + this.from + ' - ' + this.to + (this.technician ? ' - ' + this.technician : '') + (this.currency ? ' - ' + this.currency : '')
  }

  // The report as one definition, for the PDF and the Excel file alike
  private async spec() : Promise<ReportSpec | null> {
    const rows = this.shown
    if (rows.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first')
      return null
    }
    return {
      title: 'Assessment Report',
      filters: ['From ' + this.from + ' to ' + this.to, 'Technician: ' + (this.technician || 'All'), 'Currency: ' + (this.currency || 'All')],
      summary: [['Jobs', String(rows.length)], ['Total (TZS)', this.money(this.total)], ['Paid (TZS)', this.money(this.totalPaid)]],
      fileName: this.fileName,
      brand: await this.data.getReportBrand(),
      orientation: 'landscape',
      rows,
      columns: [
        { header: 'SN', value: 'sn', width: 22 },
        { header: 'Job No', value: 'maintenanceNo', excelOnly: true },
        { header: 'Vehicle Name', value: 'vehicleName', width: '*' },
        { header: 'Reg No', value: (r : IAssessmentRow) => r.registrationNo || r.chasisNo, width: 62 },
        { header: 'Chassis No', value: 'chasisNo', excelOnly: true },
        { header: 'Owner Name', value: 'ownerName', width: '*' },
        { header: 'Phone No', value: 'phoneNo', width: 64 },
        { header: 'Issue', value: 'issue', width: '*' },
        { header: 'Currency', value: costText, width: 62 },
        { header: 'Amount (TZS)', value: 'amount', type: 'money', total: true, width: 62 },
        { header: 'Paid (TZS)', value: 'paid', type: 'money', total: true, width: 62 },
        { header: 'Technician', value: 'technician', width: 70 },
        { header: 'Date', value: 'date', width: 70 },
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
