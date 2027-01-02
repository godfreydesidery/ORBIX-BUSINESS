import { CommonModule, formatDate } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PosReceiptPrinterService } from '@services/custom/pos-receipt-printer.service';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from 'src/app/auth.service';
import { SearchFilterPipe } from 'src/app/custom-pipes/search-filter';
import { HttpHeaders } from '@angular/common/http';

import { environment } from 'src/environments/environment';
import { IBondItemCashCollection, ICashCollection, IMaintenanceCashCollection, IParkingCashCollection, IParkingServiceCashCollection, IRestaurantSalesCashCollection, ISalesCashCollection, IStorageCashCollection, IWeighCashCollection, IWorkshopCashCollection } from 'src/app/domain/cash-collection';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';

import { FormControl } from '@angular/forms';
import { IBondZone } from 'src/app/domain/bond-zone';
import { trackById } from 'src/app/common/utils/track-by-id';
import { ReportColumn, ReportSpec, openReportPdf, downloadReportExcel, money } from 'src/app/common/utils/report-export';



const API_URL = environment.apiUrl;
@Component({
  selector: 'az-cash-collection',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    SearchFilterPipe,
    NgxPaginationModule,
    RouterModule,
    ReactiveFormsModule
  ],
  templateUrl: './cash-collection.component.html',
  styleUrl: './cash-collection.component.scss'
})
export class CashCollectionComponent {
  trackById = trackById

  from: Date | string | null = null
  to: Date | string | null = null

  zoneControl = new FormControl('');


  nickname = ''

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private printer: PosReceiptPrinterService,
    private msg: MsgBoxService,
    private data: DataService,
  ) { } //{(window as any).pdfMake.vfs = pdfFonts.pdfMake.vfs;}

  // One privilege per service tab; CASH-ALLCASHIERS shows every cashier
  cashPrivileges = ['CASH-PKNG', 'CASH-MTNC', 'CASH-STRG', 'CASH-BOND', 'CASH-WEGH', 'CASH-WKSHP', 'CASH-RSTRNT', 'CASH-SALES', 'CASH-OTHER']

  grant(privileges: string[]): boolean {
    return this.auth.grant(privileges)
  }

  // The service tabs: each needs its CASH-* privilege and its report group (the API applies the same to the Summary rows)
  tabs = [
    { key: 'PKNG', label: 'Parking', icon: 'fa-car', privilege: 'CASH-PKNG', report: 'RPRT-PKNG' },
    { key: 'SALES', label: 'Sales', icon: 'fa-shopping-cart', privilege: 'CASH-SALES', report: 'RPRT-SALES' },
    { key: 'STRG', label: 'Storage', icon: 'fa-archive', privilege: 'CASH-STRG', report: 'RPRT-STORES' },
    { key: 'MTNC', label: 'Maintenance', icon: 'fa-wrench', privilege: 'CASH-MTNC', report: 'RPRT-MTNC' },
    { key: 'WEGH', label: 'Weigh Bridge', icon: 'fa-balance-scale', privilege: 'CASH-WEGH', report: 'RPRT-FINC' },
    { key: 'WKSHP', label: 'Workshop', icon: 'fa-cogs', privilege: 'CASH-WKSHP', report: 'RPRT-FINC' },
    { key: 'RSTRNT', label: 'Restaurant Sales', icon: 'fa-cutlery', privilege: 'CASH-RSTRNT', report: 'RPRT-SALES' },
    { key: 'BOND', label: 'Bond', icon: 'fa-cubes', privilege: 'CASH-BOND', report: 'RPRT-STORES' },
  ]
  activeTab = ''
  loadedTab = ''
  loadingTab = false

  get visibleTabs() {
    return this.tabs.filter(t => this.grant([t.privilege]) && this.grant([t.report]))
  }

  get activeTabLabel(): string {
    return this.tabs.find(t => t.key === this.activeTab)?.label ?? ''
  }

  async openTab(key: string) {
    this.activeTab = key
    this.loadedTab = ''
    this.loadingTab = true
    try {
      switch (key) {
        case 'PKNG': await this.getParkingDetailedTotalsByDates(this.from, this.to); break
        case 'SALES': await this.getSalesDetailedTotalsByDates(this.from, this.to); break
        case 'STRG': await this.getStorageDetailedTotalsByDates(this.from, this.to); break
        case 'MTNC': await this.getMaintenanceDetailedTotalsByDates(this.from, this.to); break
        case 'WEGH': await this.getWeighDetailedTotalsByDates(this.from, this.to); break
        case 'WKSHP': await this.getWorkshopDetailedTotalsByDates(this.from, this.to); break
        case 'RSTRNT': await this.getRestaurantSalesDetailedTotalsByDates(this.from, this.to); break
        case 'BOND':
          await this.getBondItemDetailedTotalsByDates(this.from, this.to)
          this.filterBondItems(this.selectedBondZoneName)
          break
      }
    } finally {
      this.loadingTab = false
      this.loadedTab = key
    }
  }

  // Run Report: the summary, and the open tab for the same dates
  running = false
  async runReport() {
    this.running = true
    try {
      await this.getTotalsByDates(this.from, this.to)
      if (this.activeTab) await this.openTab(this.activeTab)
    } finally {
      this.running = false
    }
  }

  // The summary at a glance
  byService: { name: string, amount: number }[] = []
  byPaymode: { name: string, amount: number }[] = []
  cashierCount = 0

  summarise() {
    const group = (key: (c: ICashCollection) => string) => {
      const totals = new Map<string, number>()
      this.cashCollections.forEach(c => {
        const k = key(c) || '—'
        totals.set(k, (totals.get(k) ?? 0) + (+c.amount || 0))
      })
      return Array.from(totals, ([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount)
    }
    this.byService = group(c => c.reason)
    this.byPaymode = group(c => c.payCode)
    this.cashierCount = new Set(this.cashCollections.map(c => c.cashierName)).size
  }

  share(amount: number): number {
    return this.totalCollections > 0 ? Math.round(amount * 1000 / this.totalCollections) / 10 : 0
  }

  ngOnInit() {
    const today = new Date();
    this.from = today.toISOString().split('T')[0];
    this.to = today.toISOString().split('T')[0];

    this.getTotalsByDates(this.from, this.to);
    this.getBranchUserNames();
    this.loadAvailableBondZones()

  }

  availableBondZones: IBondZone[] = []

  loadAvailableBondZones = async () => {
    this.availableBondZones = []
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IBondZone[]>(API_URL + '/bond_zones/get_branch_available_bond_zones_by_user', options)
      .toPromise()
      .then(
        data => {
          this.availableBondZones = data!
          console.log(data)
        }
      )
  }

  cashCollections: ICashCollection[] = []
  totalCollections: number = 0

  async getTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.cashCollections = []
    this.totalCollections = 0
    this.summarise()


    await this.http.post<ICashCollection[]>(API_URL + '/finance_reports/get_cash_collections_by_dates?nickname=' + this.nickname, args, options)
      .toPromise()
      .then(
        data => {

          this.cashCollections = data!

          var sn = 1
          this.totalCollections = 0
          this.cashCollections.forEach(element => {
            element.sn = sn
            this.totalCollections = this.totalCollections + (+element.amount)
            sn = sn + 1
          })
          this.summarise()



          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )


    return 0;
  }

  parkingCashCollections: IParkingCashCollection[] = []
  totalParkingCashCollections: number = 0

  async getParkingDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.parkingCashCollections = []
    this.totalParkingCashCollections = 0


    await this.http.post<IParkingCashCollection[]>(API_URL + '/finance_reports/get_parking_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {

          this.parkingCashCollections = data!

          var sn = 1
          this.totalParkingCashCollections = 0
          this.parkingCashCollections.forEach(element => {
            element.sn = sn
            this.totalParkingCashCollections = this.totalParkingCashCollections + (+element.amount)
            sn = sn + 1
          })



          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )


    return 0;
  }


  parkingServiceCashCollections: IParkingServiceCashCollection[] = []
  totalParkingServiceCashCollections: number = 0

  async getParkingServiceDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.parkingServiceCashCollections = []
    this.totalParkingServiceCashCollections = 0


    await this.http.post<IParkingServiceCashCollection[]>(API_URL + '/finance_reports/get_parking_service_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {

          this.parkingServiceCashCollections = data!

          var sn = 1
          this.totalParkingServiceCashCollections = 0
          this.parkingServiceCashCollections.forEach(element => {
            element.sn = sn
            this.totalParkingServiceCashCollections = this.totalParkingServiceCashCollections + (+element.amount)
            sn = sn + 1
          })



          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )


    return 0;
  }

  salesCashCollections: ISalesCashCollection[] = []
  totalSalesCashCollections: number = 0
  async getSalesDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.salesCashCollections = []
    this.totalSalesCashCollections = 0


    await this.http.post<ISalesCashCollection[]>(API_URL + '/finance_reports/get_sales_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {

          this.salesCashCollections = data!

          var sn = 1
          this.totalSalesCashCollections = 0
          this.salesCashCollections.forEach(element => {
            element.sn = sn
            this.totalSalesCashCollections = this.totalSalesCashCollections + (+element.amount)
            sn = sn + 1
          })



          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )


    return 0;
  }

  restaurantSalesCashCollections: IRestaurantSalesCashCollection[] = []
  totalRestaurantSalesCashCollections: number = 0
  async getRestaurantSalesDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.restaurantSalesCashCollections = []
    this.totalRestaurantSalesCashCollections = 0


    await this.http.post<IRestaurantSalesCashCollection[]>(API_URL + '/finance_reports/get_restaurant_sales_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {

          this.restaurantSalesCashCollections = data!

          var sn = 1
          this.totalRestaurantSalesCashCollections = 0
          this.restaurantSalesCashCollections.forEach(element => {
            element.sn = sn
            this.totalRestaurantSalesCashCollections = this.totalRestaurantSalesCashCollections + (+element.amount)
            sn = sn + 1
          })



          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )


    return 0;
  }


  storageCashCollections: IStorageCashCollection[] = []
  totalStorageCashCollections: number = 0

  async getStorageDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.storageCashCollections = []
    this.totalStorageCashCollections = 0


    await this.http.post<IStorageCashCollection[]>(API_URL + '/finance_reports/get_storage_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {

          this.storageCashCollections = data!

          var sn = 1
          this.totalStorageCashCollections = 0
          this.storageCashCollections.forEach(element => {
            element.sn = sn
            this.totalStorageCashCollections = this.totalStorageCashCollections + (+element.amount)
            sn = sn + 1
          })



          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )


    return 0;
  }


  bondItemCashCollections: IBondItemCashCollection[] = []
  filteredBondItemCashCollections: IBondItemCashCollection[] = []
  totalBondItemCashCollections: number = 0

  selectedBondItemName: string = ''

  async getBondItemDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.bondItemCashCollections = []
    this.filteredBondItemCashCollections = []
    this.totalBondItemCashCollections = 0


    await this.http.post<IBondItemCashCollection[]>(API_URL + '/finance_reports/get_bond_item_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {
          this.bondItemCashCollections = data!
          this.filteredBondItemCashCollections = this.bondItemCashCollections
          var sn = 1
          this.totalBondItemCashCollections = 0
          this.filteredBondItemCashCollections.forEach(element => {
            element.sn = sn
            this.totalBondItemCashCollections = this.totalBondItemCashCollections + (+element.amount)
            sn = sn + 1
          })
          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')
          console.log(error)
        }
      )
    return 0;
  }

  selectedBondZoneName: string = '--All--'

  filterBondItems1(bondZoneName: string) {
    this.filteredBondItemCashCollections = [];
    this.totalBondItemCashCollections = 0;

    let sn = 1;

    this.filteredBondItemCashCollections = this.bondItemCashCollections
      .filter(element => {
        return !bondZoneName || element.bondZoneName === bondZoneName;
      })
      .map(element => ({
        ...element,
        sn: sn++
      }));

    this.totalBondItemCashCollections =
      this.filteredBondItemCashCollections.reduce(
        (sum, item) => sum + (+item.amount),
        0
      );
  }

  filterBondItems(bondZoneName: string) {
    this.filteredBondItemCashCollections = [];
    this.totalBondItemCashCollections = 0;

    let sn = 1;

    if(bondZoneName === '--All--'){
      this.filteredBondItemCashCollections = this.bondItemCashCollections

    }else{
      this.bondItemCashCollections.forEach(element => {
        if(element.bondZoneName === bondZoneName){
          this.filteredBondItemCashCollections.push(element)
        }
      })
    }

    this.filteredBondItemCashCollections.forEach(element => {
        element.sn = sn
        this.totalBondItemCashCollections = this.totalBondItemCashCollections + element.amount
        sn ++
      })
  }


  maintenanceCashCollections: IMaintenanceCashCollection[] = []
  totalMaintenanceCashCollections: number = 0

  async getMaintenanceDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.maintenanceCashCollections = []
    this.totalMaintenanceCashCollections = 0


    await this.http.post<IMaintenanceCashCollection[]>(API_URL + '/finance_reports/get_maintenance_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {

          this.maintenanceCashCollections = data!

          var sn = 1
          this.totalMaintenanceCashCollections = 0
          this.maintenanceCashCollections.forEach(element => {
            element.sn = sn
            this.totalMaintenanceCashCollections = this.totalMaintenanceCashCollections + (+element.amount)
            sn = sn + 1
          })



          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )


    return 0;
  }

  weighCashCollections: IWeighCashCollection[] = []
  totalWeighCashCollections: number = 0



  async getWeighDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
    }

    this.weighCashCollections = []
    this.totalWeighCashCollections = 0


    await this.http.post<IWeighCashCollection[]>(API_URL + '/finance_reports/get_weigh_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {

          this.weighCashCollections = data!

          var sn = 1
          this.totalWeighCashCollections = 0
          this.weighCashCollections.forEach(element => {
            element.sn = sn
            this.totalWeighCashCollections = this.totalWeighCashCollections + (+element.amount)
            sn = sn + 1
          })



          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )


    return 0;
  }


  workshopCashCollections: IWorkshopCashCollection[] = []
  totalWorkshopCashCollections: number = 0

  async getWorkshopDetailedTotalsByDates(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var args = {
      from: from,
      to: to,
      nickname: this.nickname
    }

    this.workshopCashCollections = []
    this.totalWorkshopCashCollections = 0

    await this.http.post<IWorkshopCashCollection[]>(API_URL + '/finance_reports/get_workshop_detailed_collections_by_dates', args, options)
      .toPromise()
      .then(
        data => {
          this.workshopCashCollections = data!
          var sn = 1
          this.totalWorkshopCashCollections = 0
          this.workshopCashCollections.forEach(element => {
            element.sn = sn
            this.totalWorkshopCashCollections = this.totalWorkshopCashCollections + (+element.amount)
            sn = sn + 1
          })
          console.log(data)
        }
      )
      .catch(
        error => {
          this.msg.showErrorMessage(error, 'Error')

          console.log(error)
        }
      )
    return 0;
  }


  userNames: string[] = []
  async getBranchUserNames() {
    this.userNames = []

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<string[]>(API_URL + '/users/get_branch_user_names', options)
      .toPromise()
      .then(
        data => {
          this.userNames = data!
          console.log(data)
        }
      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )

  }

  // ---- Prints and Excel files: each table has one definition for both ----

  /** The day of a date or stamp (yyyy-MM-dd); empty when there is none */
  private day(value: string | null | undefined): string {
    return (value || '').substring(0, 10)
  }

  /** The date and time of a stamp, e.g. 2026-12-20 14:05; empty when there is none */
  private stamp(value: string | null | undefined): string {
    return (value || '').substring(0, 16).replace('T', ' ')
  }

  private ownerOf(r: { ownerFirstName?: string, ownerLastName?: string }): string {
    return `${r.ownerFirstName || ''} ${r.ownerLastName || ''}`.trim()
  }

  private get datesFilter(): string {
    return 'From ' + (this.from ?? '') + ' to ' + (this.to ?? '')
  }

  /** A service's payments as a report: count and total on top, the amounts totalled under the table */
  private async detailSpec(title: string, rows: any[], columns: ReportColumn[], options: { filters?: string[], orientation?: 'portrait' | 'landscape', fileSuffix?: string } = {}): Promise<ReportSpec | null> {
    if (rows.length === 0) {
      this.msg.showErrorMessage3('No data to export')
      return null
    }
    const total = rows.reduce((sum, r) => sum + (+r.amount || 0), 0)
    return {
      title,
      filters: [this.datesFilter, ...(options.filters ?? [])],
      summary: [['Payments', String(rows.length)], ['Total', money(total)]],
      fileName: title + ' ' + this.from + ' - ' + this.to + (options.fileSuffix ?? ''),
      brand: await this.data.getReportBrand(),
      orientation: options.orientation ?? 'landscape',
      rows,
      columns,
    }
  }

  /** The report of a service tab; columns marked excelOnly are on screen but were never in the print */
  private tabSpec(key: string): Promise<ReportSpec | null> {
    const sn: ReportColumn = { header: 'SN', value: 'sn', width: 22 }
    const cashier: ReportColumn = { header: 'Cashier', value: 'cashierName', width: 70 }
    const owner: ReportColumn = { header: 'Name', value: (r: any) => this.ownerOf(r), width: '*' }
    const registered: ReportColumn = { header: 'Date Registered', value: (r: any) => this.day(r.createdDateTime), width: 58 }
    const days: ReportColumn = { header: 'Days', value: 'days', type: 'number', width: 30 }
    const amount: ReportColumn = { header: 'Amount', value: 'amount', type: 'money', total: true, width: 64 }
    switch (key) {
      case 'PKNG':
        return this.detailSpec('Parking Collection Report', this.parkingCashCollections, [
          sn,
          { header: 'Category', value: 'vehicleEquipmentCategory', width: 70 },
          { header: 'Vehicle', value: 'vehicleEquipmentName', width: '*' },
          owner,
          { header: 'Phone', value: 'ownerPhoneNo', excelOnly: true },
          { header: 'Card No', value: 'cardNo', excelOnly: true },
          { header: 'Chassis No', value: 'chasisNo', width: 90 },
          registered, days, amount,
          { header: 'Discount', value: 'discount', type: 'money', total: true, excelOnly: true },
          cashier,
        ])
      case 'PKSV':
        return this.detailSpec('Vehicle Services Collection Report', this.parkingServiceCashCollections, [
          sn,
          { header: 'Category', value: 'vehicleEquipmentCategory', width: 70 },
          { header: 'Vehicle', value: 'vehicleEquipmentName', width: '*' },
          owner,
          { header: 'Chassis No', value: 'chasisNo', width: 90 },
          registered,
          { header: 'Service', value: 'serviceDescription', width: 70 },
          { header: 'Qty', value: 'qty', type: 'number', width: 30 },
          amount, cashier,
        ])
      case 'SALES':
        return this.detailSpec('Sales Collection Report', this.salesCashCollections, [
          sn,
          { header: 'Product', value: 'productName', width: '*' },
          { header: 'Date Registered', value: (r: ISalesCashCollection) => this.day(r.dateTime), width: 58 },
          { header: 'Qty', value: 'qty', type: 'number', width: 34 },
          amount,
          { header: 'Discount', value: 'discount', type: 'money', total: true, excelOnly: true },
          { ...cashier, width: 90 },
        ], { orientation: 'portrait' })
      case 'RSTRNT':
        return this.detailSpec('Restaurant Sales Collection Report', this.restaurantSalesCashCollections, [
          sn,
          { header: 'Meal/Service', value: 'productName', width: '*' },
          { header: 'Qty', value: 'qty', type: 'number', width: 34 },
          amount,
          { header: 'Date Time', value: (r: IRestaurantSalesCashCollection) => this.stamp(r.dateTime), width: 72 },
          { ...cashier, width: 90 },
        ], { orientation: 'portrait' })
      case 'STRG':
        return this.detailSpec('Storage Collection Report', this.storageCashCollections, [
          sn,
          { header: 'Good', value: 'goodName', width: '*' },
          owner,
          { header: 'Phone No', value: 'ownerPhoneNo', width: 64 },
          registered, days, amount,
          { header: 'Discount', value: 'discount', type: 'money', total: true, width: 58 },
          { header: 'Payment Date', value: (r: IStorageCashCollection) => this.day(r.dateTime), width: 58 },
          cashier,
        ])
      case 'BOND': {
        const zone = this.selectedBondZoneName === '--All--' ? 'All' : this.selectedBondZoneName
        return this.detailSpec('Bond Collection Report', this.filteredBondItemCashCollections, [
          sn,
          { header: 'Vehicle', value: 'bondItemName', width: '*' },
          { header: 'Chassis No', value: 'chasisNo', excelOnly: true },
          owner,
          { header: 'Phone No', value: 'ownerPhoneNo', width: 64 },
          registered,
          { header: 'Checked In', value: 'checkedInDate', excelOnly: true },
          days, amount,
          { header: 'Discount', value: 'discount', type: 'money', total: true, width: 58 },
          { header: 'Payment Date', value: (r: IBondItemCashCollection) => this.day(r.dateTime), width: 58 },
          { header: 'Bond Zone', value: 'bondZoneName', width: 70 },
          cashier,
        ], { filters: ['Bond Zone: ' + zone], fileSuffix: zone === 'All' ? '' : ' - ' + zone })
      }
      case 'MTNC':
        return this.detailSpec('Maintenance Collection Report', this.maintenanceCashCollections, [
          sn,
          { header: 'Issue', value: 'issueName', width: '*' },
          { header: 'Vehicle', value: 'vehicleEquipmentName', width: 80 },
          owner,
          { header: 'Phone', value: 'ownerPhoneNo', excelOnly: true },
          { header: 'Card No', value: 'cardNo', excelOnly: true },
          { header: 'Reg No', value: 'registrationNo', width: 60 },
          { header: 'Chassis No', value: 'chasisNo', width: 84 },
          registered, days, amount,
          { header: 'Discount', value: 'discount', type: 'money', total: true, excelOnly: true },
          cashier,
        ])
      case 'WEGH':
        return this.detailSpec('Weigh Bridge Collection Report', this.weighCashCollections, [
          sn,
          { header: 'Name', value: 'ownerFirstName', width: '*' },
          { header: 'Plate No', value: 'regNo', width: 70 },
          registered, amount,
          { header: 'Axle One', value: 'weightOne', align: 'right', width: 50 },
          { header: 'Axle Two', value: 'weightTwo', align: 'right', width: 50 },
          { header: 'Axle Three', value: 'weightThree', align: 'right', width: 50 },
          { header: 'Axle Four', value: 'weightFour', align: 'right', width: 50 },
          { ...cashier, width: 80 },
        ])
      case 'WKSHP':
        return this.detailSpec('Workshop Collection Report', this.workshopCashCollections, [
          sn,
          { header: 'Owner Name', value: 'ownerName', width: '*' },
          { header: 'Phone No', value: 'ownerPhoneNo', width: 64 },
          { header: 'Machine Name', value: 'machineName', width: '*' },
          { header: 'Reg No', value: 'regNo', width: 60 },
          { header: 'Service Name', value: 'serviceName', width: '*' },
          amount,
          { header: 'Date Time', value: (r: IWorkshopCashCollection) => this.day(r.createdDateTime), width: 58 },
          cashier,
        ])
    }
    return Promise.resolve(null)
  }

  private async openSpec(spec: Promise<ReportSpec | null>) {
    const s = await spec
    if (s) openReportPdf(s)
  }

  async exportTabExcel(key: string) {
    const spec = await this.tabSpec(key)
    if (spec) await downloadReportExcel(spec)
  }

  printParkingCollectionReport = () => this.openSpec(this.tabSpec('PKNG'))
  printParkingServiceCollectionReport = () => this.openSpec(this.tabSpec('PKSV'))
  printSalesCollectionReport = () => this.openSpec(this.tabSpec('SALES'))
  printRestaurantSalesCollectionReport = () => this.openSpec(this.tabSpec('RSTRNT'))
  printStorageCollectionReport = () => this.openSpec(this.tabSpec('STRG'))
  printBondItemCollectionReport = () => this.openSpec(this.tabSpec('BOND'))
  printMaintenanceCollectionReport = () => this.openSpec(this.tabSpec('MTNC'))
  printWeighCollectionReport = () => this.openSpec(this.tabSpec('WEGH'))
  printWorkshopCollectionReport = () => this.openSpec(this.tabSpec('WKSHP'))

  /** The Summary table: each service, paymode and cashier with its amount and share */
  private async summarySpec(): Promise<ReportSpec | null> {
    if (this.cashCollections.length === 0) {
      this.msg.showErrorMessage3('No data to export')
      return null
    }
    const filters = [this.datesFilter]
    if (this.grant(['CASH-ALLCASHIERS'])) filters.push('Cashier: ' + (this.nickname || 'All'))
    return {
      title: 'Cash Collections Summary',
      filters,
      summary: [
        ...this.byPaymode.map(p => [p.name, money(p.amount)] as [string, string]),
        ['Cashiers', String(this.cashierCount)],
        ['Total collected', money(this.totalCollections)],
      ],
      fileName: 'Cash Collections Summary ' + this.from + ' - ' + this.to + (this.nickname ? ' - ' + this.nickname : ''),
      brand: await this.data.getReportBrand(),
      orientation: 'portrait',
      rows: this.cashCollections,
      columns: [
        { header: 'SN', value: 'sn', width: 24 },
        { header: 'Service', value: 'reason', width: '*' },
        { header: 'Paymode', value: 'payCode', width: 70 },
        { header: 'Cashier', value: 'cashierName', width: 100 },
        { header: 'Amount', value: 'amount', type: 'money', total: true, width: 80 },
        { header: 'Share %', value: (r: ICashCollection) => this.share(+r.amount).toFixed(1), align: 'right', width: 46 },
      ],
    }
  }

  printSummaryReport = () => this.openSpec(this.summarySpec())

  async exportSummaryExcel() {
    const spec = await this.summarySpec()
    if (spec) await downloadReportExcel(spec)
  }

}
