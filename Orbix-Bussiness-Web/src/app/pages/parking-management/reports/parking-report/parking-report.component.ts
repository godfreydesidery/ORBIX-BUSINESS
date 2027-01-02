import { CommonModule, formatDate } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PosReceiptPrinterService } from '@services/custom/pos-receipt-printer.service';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from 'src/app/auth.service';
import { SearchFilterPipe } from 'src/app/custom-pipes/search-filter';
import { HttpHeaders } from '@angular/common/http';

import { environment } from 'src/environments/environment';
import { ICashCollection, IParkingCashCollection, IParkingServiceCashCollection } from 'src/app/domain/cash-collection';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';

import { ReportSpec, openReportPdf, downloadReportExcel, money } from 'src/app/common/utils/report-export';
import { trackById } from 'src/app/common/utils/track-by-id';



const API_URL = environment.apiUrl;
@Component({
  selector: 'az-parking-report',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    SearchFilterPipe,
    NgxPaginationModule,
    RouterModule
  ],
  templateUrl: './parking-report.component.html',
  styleUrl: './parking-report.component.scss'
})
export class ParkingReportComponent {
  trackById = trackById
  money = money

  page = 1
  pageSize = 20
  loading = false

  from : Date | string | null = null
  to : Date | string | null = null

  nickname = ''
  payStatus = '--All--'

  constructor(
    private http :HttpClient,
    private auth : AuthService,
    private route: ActivatedRoute,
    private router : Router,
    private printer : PosReceiptPrinterService,
    private msg : MsgBoxService,
    private data : DataService,
    ){} //{(window as any).pdfMake.vfs = pdfFonts.pdfMake.vfs;}

    ngOnInit() {
      const today = new Date();
      this.from = today.toISOString().split('T')[0];
      this.to = today.toISOString().split('T')[0];

      this.getRegistationByDate(this.from, this.to);
      this.getBranchUserNames();
    }

    registrations : IRegistration[] = []
    parkingReports : IParkingReport[] = []

  async getRegistationByDate(from : Date | string | null, to : Date | string | null) {
    if(from == null || to == null) {
      from = new Date()
      to = new Date()
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var args = {
      from : from,
      to : to,
    }

    this.parkingReports = []
    this.page = 1
    this.loading = true

    await this.http.post<IParkingReport[]>(API_URL+'/parking_reports/get_parking_report?nickname=' + this.nickname + '&payment_status=' + this.payStatus, args, options)
        .toPromise()
        .then(
          data => {

            this.parkingReports = data ?? []

            console.log(data)
          }
        )
        .catch(
          error => {
            this.msg.showErrorMessage(error, 'Error')
            
            console.log(error)
          }
        )
    this.loading = false

    return 0;
  }

  get totalPrice() : number {
    return this.parkingReports.reduce((sum, r) => sum + (+r.billingAmount || 0), 0)
  }

  get totalPaid() : number {
    return this.parkingReports.reduce((sum, r) => sum + (+r.paidAmount || 0), 0)
  }

 

  userNames : string[] = []
  async getBranchUserNames(){
    this.userNames = []

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    await this.http.get<string[]>(API_URL+'/users/get_branch_user_names', options)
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

  // 2026-12-01T10:15:30 -> 2026-12-01 10:15
  date(value : string) : string {
    return (value ?? '').replace('T', ' ').substring(0, 16)
  }

  // The report as one definition, for the PDF and the Excel file alike
  private async spec() : Promise<ReportSpec | null> {
    const rows = this.parkingReports
    if (rows.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first')
      return null
    }
    return {
      title: 'Vehicle Parking Report',
      filters: ['From ' + this.from + ' to ' + this.to, 'Payment status: ' + (this.payStatus === '--All--' ? 'All' : this.payStatus)],
      summary: [
        ['Vehicles', String(rows.length)],
        ['Total price', money(this.totalPrice)],
        ['Paid', money(this.totalPaid)],
        ['Balance', money(this.totalPrice - this.totalPaid)],
      ],
      fileName: 'Vehicle Parking Report ' + this.from + ' - ' + this.to,
      brand: await this.data.getReportBrand(),
      orientation: 'landscape',
      rows,
      columns: [
        { header: 'SN', value: 'sn', width: 20 },
        { header: 'Category', value: 'vehicleEquipmentCategory', width: 50 },
        { header: 'Vehicle Type', value: 'vehicleEquipmentTypeName', width: '*' },
        { header: 'Owner Name', value: (r : IParkingReport) => ((r.ownerFirstName ?? '') + ' ' + (r.ownerLastName ?? '')).trim(), width: '*' },
        { header: 'Phone', value: 'ownerPhoneNo', width: 60 },
        { header: 'Card No', value: 'cardNo', width: 50 },
        { header: 'Chassis No', value: 'chasisNo', width: 75 },
        { header: 'Sub T1 Form', value: 'tformNumber', width: 50 },
        { header: 'Device Status', value: 'deviceStatus', width: 45 },
        { header: 'Price', value: 'billingAmount', type: 'money', total: true, width: 55 },
        { header: 'Pay Status', value: 'payStatus', excelOnly: true },
        { header: 'Paid Amount', value: 'paidAmount', type: 'money', total: true, excelOnly: true },
        { header: 'Start Date', value: (r : IParkingReport) => this.date(r.checkedInAt), width: 62 },
        { header: 'End Date', value: (r : IParkingReport) => this.date(r.checkedOutAt), width: 62 },
        { header: 'Remarks', value: 'status', excelOnly: true },
      ],
    }
  }

  // Opens the PDF in a new tab, for printing
  printParkingReport = async () => {
    const spec = await this.spec()
    if (spec) openReportPdf(spec)
  }

  async exportToExcel() {
    const spec = await this.spec()
    if (spec) await downloadReportExcel(spec)
  }



}

export interface IRegistration{
  sn : string;
  chassisNo : string;
  vehicleType : string;
  keyStatus : string;
  registeredDate : string;
  registeredBy : string;
}

export interface IParkingReport{
  sn : string;
  vehicleEquipmentCategory : string,
  vehicleEquipmentTypeName : string,
  ownerFirstName : string,
  ownerLastName : string,
  ownerPhoneNo : string,
  cardNo : string,
  chasisNo : string,
  tformNumber : string,
  deviceStatus : string,
  billingAmount : number
  checkedInAt : string,
  checkedOutAt : string,
  status : string,
  keyStatus : string,
  createdBy : string

  payStatus : string
  paidAmount : number
}


