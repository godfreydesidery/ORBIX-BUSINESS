import { Component } from '@angular/core';
import { CommonModule, formatDate } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PosReceiptPrinterService } from '@services/custom/pos-receipt-printer.service';
import { NgxPaginationModule } from 'ngx-pagination';
import { AuthService } from 'src/app/auth.service';
import { SearchFilterPipe } from 'src/app/custom-pipes/search-filter';
import { HttpHeaders } from '@angular/common/http';

import { environment } from 'src/environments/environment';
import { ICashCollection, IStorageCashCollection } from 'src/app/domain/cash-collection';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';
import { TimePipe } from 'src/app/custom-pipes/time.pipe';

import { trackById } from 'src/app/common/utils/track-by-id';
import { ReportSpec, openReportPdf, downloadReportExcel } from 'src/app/common/utils/report-export';



const API_URL = environment.apiUrl;

@Component({
  selector: 'az-goods-removed-report',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    SearchFilterPipe,
    NgxPaginationModule,
    RouterModule,
    TimePipe
  ],
  templateUrl: './goods-removed-report.component.html',
  styleUrl: './goods-removed-report.component.scss'
})
export class GoodsRemovedReportComponent {
  trackById = trackById

  from : Date | string | null = null
  to : Date | string | null = null

  nickname = ''
  status = '--All--'
  loading = false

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
      // const today = new Date();
      // this.from = today.toISOString().split('T')[0];
      // this.to = today.toISOString().split('T')[0];

      //this.getRegistationByDate(this.from, this.to);
    }

    // registrations : IRegistration[] = []
    goodsRemovedReports : IGoodRemoved[] = []

  async getRegistationByDate(from : Date | string | null, to : Date | string | null) {
    if(from == null || to == null) {
      from = new Date()
      to = new Date()
      const today = new Date();
      this.from = today.toISOString().split('T')[0];
      this.to = today.toISOString().split('T')[0];
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var args = {
      from : from,
      to : to,
    }

    this.goodsRemovedReports = []
    this.loading = true

    await this.http.post<IGoodRemoved[]>(API_URL+'/storage_reports/get_goods_removed_report', args, options)
        .toPromise()
        .then(
          data => {

            this.goodsRemovedReports = data!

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


  /** The date and time of a stamp, e.g. 2026-12-20 14:05; empty when there is none */
  private stamp(value : string | null | undefined) : string {
    return (value || '').substring(0, 16).replace('T', ' ')
  }

  get totalQty() : number {
    return this.goodsRemovedReports.reduce((sum, r) => sum + (+r.qty || 0), 0)
  }

  // The report as one definition, for the PDF and the Excel file alike
  private async spec() : Promise<ReportSpec | null> {
    if (this.goodsRemovedReports.length === 0) {
      this.msg.showErrorMessage3('No data to export');
      return null
    }
    return {
      title: 'Goods Archived Report',
      filters: ['From ' + (this.from ?? '') + ' to ' + (this.to ?? '')],
      summary: [['Records', String(this.goodsRemovedReports.length)], ['Total Qty', this.totalQty.toLocaleString('en-US')]],
      fileName: 'Goods Archived Report ' + this.from + ' - ' + this.to,
      brand: await this.data.getReportBrand(),
      orientation: 'landscape',
      rows: this.goodsRemovedReports,
      columns: [
        { header: 'SN', value: 'sn', width: 24 },
        { header: 'Customer Name', value: 'customerName', width: '*' },
        { header: 'Phone No', value: 'phoneNo', width: 64 },
        { header: 'Good Name', value: 'goodName', width: '*' },
        { header: 'Qty', value: 'qty', type: 'number', width: 34 },
        { header: 'Reason', value: 'reason', width: '*' },
        { header: 'Date Time', value: (r : IGoodRemoved) => this.stamp(r.dateTime), width: 72 },
        { header: 'Registered By', value: 'registeredBy', width: 72 },
        { header: 'Archived By', value: 'removedBy', width: 72 },
      ],
    }
  }

  printStorageReport = async () => {
    const spec = await this.spec()
    if (spec) openReportPdf(spec)
  };

  async exportToExcel() {
    const spec = await this.spec()
    if (spec) await downloadReportExcel(spec)
  }

}

// export interface IRegistration{
//   sn : string;
//   chassisNo : string;
//   vehicleType : string;
//   keyStatus : string;
//   registeredDate : string;
//   registeredBy : string;
// }

export interface IGoodRemoved{
  sn : string;
  customerName: string;
  phoneNo : string
  goodName : string;
  qty : string;
  reason : string
  dateTime : string;
  registeredBy: string;
  removedBy: string
}
