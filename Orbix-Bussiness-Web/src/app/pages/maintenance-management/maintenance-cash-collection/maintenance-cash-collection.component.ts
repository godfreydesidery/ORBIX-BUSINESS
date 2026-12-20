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

// pdfmake and its fonts are loaded globally (angular.json scripts)
declare var pdfMake: any;

const API_URL = environment.apiUrl;

/** Maintenance Collection report: the maintenance money collected between two dates (RPRT-MTNC and CASH-MTNC) */
@Component({
  selector: 'az-maintenance-cash-collection',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './maintenance-cash-collection.component.html',
  styleUrl: './maintenance-cash-collection.component.scss'
})
export class MaintenanceCashCollectionComponent implements OnInit {
  trackById = trackById

  from: string = ''
  to: string = ''
  nickname = ''

  collections: IMaintenanceCashCollection[] = []
  total = 0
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
    this.collections = []
    this.total = 0
    this.vehicles = 0
    try {
      const data = await this.http.post<IMaintenanceCashCollection[]>(
        API_URL + '/finance_reports/get_maintenance_detailed_collections_by_dates',
        { from: this.from, to: this.to, nickname: this.nickname }, this.options).toPromise()
      this.collections = data ?? []
      this.collections.forEach((c, i) => {
        c.sn = i + 1
        this.total += Number(c.amount) || 0
      })
      this.vehicles = new Set(this.collections.map(c => c.chasisNo || c.registrationNo || c.cardNo)).size
      this.loaded = true
    } catch (error: any) {
      this.msg.showErrorMessage(error, 'Error')
    } finally {
      this.running = false
    }
  }

  async getBranchUserNames() {
    try {
      this.userNames = (await this.http.get<string[]>(API_URL + '/users/get_branch_user_names', this.options).toPromise()) ?? []
    } catch (error: any) {
      this.msg.showErrorMessage(error, 'Error')
    }
  }

  async print() {
    const documentHeader = await this.data.getDocumentHeaderLandScape()
    const cell = (text: any, extra: any = {}) => ({ text: text ?? '', fontSize: 9, alignment: 'left', ...extra })
    const head = (text: string) => ({ text, fontSize: 8, bold: true })
    const body: any[] = [[
      head('SN'), head('Issue'), head('Vehicle'), head('Name'), head('Reg No'), head('Chassis No'),
      head('Date Registered'), head('Days'), head('Amount'), head('Cashier'),
    ]]
    this.collections.forEach(c => body.push([
      cell(c.sn),
      cell(c.issueName),
      cell(c.vehicleEquipmentName),
      cell(`${c.ownerFirstName || ''} ${c.ownerLastName || ''}`),
      cell(c.registrationNo),
      cell(c.chasisNo),
      cell((c.createdDateTime || '').substring(0, 10)),
      cell(c.days ?? '', { alignment: 'center' }),
      cell((Number(c.amount) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 }), { alignment: 'right' }),
      cell(c.cashierName),
    ]))
    body.push([
      {}, {}, {}, {}, {}, {}, {},
      cell('Total', { alignment: 'right', bold: true }),
      cell(this.total.toLocaleString('en-US', { minimumFractionDigits: 2 }), { alignment: 'right', bold: true }),
      {},
    ])
    pdfMake.createPdf({
      pageOrientation: 'landscape',
      footer: (page: number, pages: number) => ({ text: `${page} of ${pages}`, alignment: 'center', fontSize: 8 }),
      content: [
        { columns: [documentHeader] },
        { text: ' ' },
        { text: 'Maintenance Collection Report', fontSize: 14, bold: true, margin: [0, 10, 0, 10] },
        { text: 'From: ' + this.from + ' To: ' + this.to + (this.nickname ? '   Cashier: ' + this.nickname : ''), fontSize: 10, bold: true, margin: [0, 0, 0, 10] },
        { table: { headerRows: 1, widths: [25, 80, 85, 90, 65, 90, 60, 30, 70, 70], body } },
      ],
    }).print()
  }
}
