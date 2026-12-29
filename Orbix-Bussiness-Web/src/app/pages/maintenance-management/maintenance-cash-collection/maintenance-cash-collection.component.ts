import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from 'src/app/auth.service';
import { environment } from 'src/environments/environment';
import { IMaintenanceCashCollection } from 'src/app/domain/cash-collection';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';
import { trackById } from 'src/app/common/utils/track-by-id';

import { CurrencySelectComponent } from 'src/app/common/components/currency-select/currency-select.component';
import { costText, currencyOf } from 'src/app/common/utils/currency-totals';
import { ReportSpec, openReportPdf, downloadReportExcel, money } from 'src/app/common/utils/report-export';

const API_URL = environment.apiUrl;

/** Maintenance Collection report: the maintenance money collected between two dates (RPRT-MTNC and CASH-MTNC) */
@Component({
  selector: 'az-maintenance-cash-collection',
  standalone: true,
  imports: [FormsModule, CommonModule, CurrencySelectComponent],
  templateUrl: './maintenance-cash-collection.component.html',
  styleUrl: './maintenance-cash-collection.component.scss'
})
export class MaintenanceCashCollectionComponent implements OnInit {
  trackById = trackById

  from: string = ''
  to: string = ''
  nickname = ''

  currency = '' // that of the job card line; '' = every currency

  allCollections: IMaintenanceCashCollection[] = []
  collections: IMaintenanceCashCollection[] = [] // those of the chosen currency
  total = 0 // in TZS, whatever the currency on the job card
  vehicles = 0
  loaded = false
  running = false

  userNames: string[] = []

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private msg: MsgBoxService,
    private data: DataService,
  ) { }

  ngOnInit() {
    const today = new Date().toISOString().split('T')[0]
    this.from = today
    this.to = today
    if (this.grant(['CASH-ALLCASHIERS'])) this.getBranchUserNames()
    this.runReport()
  }

  grant(privileges: string[]): boolean {
    return this.auth.grant(privileges)
  }

  /** Without CASH-MTNC the API returns nothing: say so instead of showing an empty report */
  get mayCollect(): boolean {
    return this.grant(['CASH-MTNC'])
  }

  private get options() {
    return { headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token) }
  }

  async runReport() {
    this.running = true
    this.allCollections = []
    this.showCurrency()
    try {
      const data = await this.http.post<IMaintenanceCashCollection[]>(
        API_URL + '/finance_reports/get_maintenance_detailed_collections_by_dates',
        { from: this.from, to: this.to, nickname: this.nickname }, this.options).toPromise()
      this.allCollections = data ?? []
      this.showCurrency()
      this.loaded = true
    } catch (error: any) {
      this.msg.showErrorMessage(error, 'Error')
    } finally {
      this.running = false
    }
  }

  currencyChanged(currency: string) {
    this.currency = currency
    this.showCurrency()
  }

  /** The payments of the chosen currency and their total */
  private showCurrency() {
    this.collections = this.allCollections.filter(c => !this.currency || currencyOf(c) === this.currency)
    this.collections.forEach((c, i) => c.sn = i + 1)
    this.total = this.collections.reduce((sum, c) => sum + (Number(c.amount) || 0), 0)
    this.vehicles = new Set(this.collections.map(c => c.chasisNo || c.registrationNo || c.cardNo)).size
  }

  costText = costText

  async getBranchUserNames() {
    try {
      this.userNames = (await this.http.get<string[]>(API_URL + '/users/get_branch_user_names', this.options).toPromise()) ?? []
    } catch (error: any) {
      this.msg.showErrorMessage(error, 'Error')
    }
  }

  // The report as one definition, for the print and the Excel file alike
  private async spec(): Promise<ReportSpec | null> {
    if (this.collections.length === 0) {
      this.msg.showErrorMessage3('No data to export')
      return null
    }
    const filters = ['From ' + this.from + ' to ' + this.to]
    if (this.grant(['CASH-ALLCASHIERS'])) filters.push('Cashier: ' + (this.nickname || 'All'))
    filters.push('Currency: ' + (this.currency || 'All'))
    return {
      title: 'Maintenance Collection Report',
      filters,
      summary: [['Payments', String(this.collections.length)], ['Vehicles', String(this.vehicles)], ['Total collected (TZS)', money(this.total)]],
      fileName: 'Maintenance Collection Report ' + this.from + ' - ' + this.to + (this.nickname ? ' - ' + this.nickname : '') + (this.currency ? ' - ' + this.currency : ''),
      brand: await this.data.getReportBrand(),
      orientation: 'landscape',
      rows: this.collections,
      columns: [
        { header: 'SN', value: 'sn', width: 22 },
        { header: 'Issue', value: 'issueName', width: '*' },
        { header: 'Vehicle', value: 'vehicleEquipmentName', width: 80 },
        { header: 'Name', value: (c: IMaintenanceCashCollection) => `${c.ownerFirstName || ''} ${c.ownerLastName || ''}`.trim(), width: '*' },
        { header: 'Phone', value: 'ownerPhoneNo', excelOnly: true },
        { header: 'Reg No', value: 'registrationNo', width: 60 },
        { header: 'Chassis No', value: 'chasisNo', width: 84 },
        { header: 'Date Registered', value: (c: IMaintenanceCashCollection) => (c.createdDateTime || '').substring(0, 10), width: 58 },
        { header: 'Days', value: 'days', type: 'number', width: 30 },
        { header: 'Currency', value: costText, width: 62 },
        { header: 'Amount (TZS)', value: 'amount', type: 'money', total: true, width: 64 },
        { header: 'Discount', value: 'discount', type: 'money', total: true, excelOnly: true },
        { header: 'Cashier', value: 'cashierName', width: 70 },
      ],
    }
  }

  async print() {
    const spec = await this.spec()
    if (spec) openReportPdf(spec)
  }

  async exportExcel() {
    const spec = await this.spec()
    if (spec) await downloadReportExcel(spec)
  }
}
