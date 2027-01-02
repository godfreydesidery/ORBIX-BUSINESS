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
import { ICashCollection, IStorageCashCollection } from 'src/app/domain/cash-collection';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';
import { TimePipe } from 'src/app/custom-pipes/time.pipe';

import { trackById } from 'src/app/common/utils/track-by-id';
import { ReportSpec, openReportPdf, downloadReportExcel } from 'src/app/common/utils/report-export';



const API_URL = environment.apiUrl;
@Component({
  selector: 'az-storage-report',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    SearchFilterPipe,
    NgxPaginationModule,
    RouterModule,
    TimePipe
  ],
  templateUrl: './storage-report.component.html',
  styleUrl: './storage-report.component.scss'
})
export class StorageReportComponent {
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
      const today = new Date();
      this.from = today.toISOString().split('T')[0];
      this.to = today.toISOString().split('T')[0];

      this.getRegistationByDate(this.from, this.to);
      this.getBranchUserNames();
    }

    registrations : IRegistration[] = []
    storageReports : IStorageReport[] = []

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

    this.storageReports = []
    this.loading = true

    await this.http.post<IStorageReport[]>(API_URL+'/storage_reports/get_storage_report?status=' + this.status, args, options)
        .toPromise()
        .then(
          data => {

            this.storageReports = data!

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

  /** The date and time of a stamp, e.g. 2026-12-20 14:05; empty when there is none */
  private stamp(value : string | null | undefined) : string {
    return (value || '').substring(0, 16).replace('T', ' ')
  }

  countStatus(status : string) : number {
    // The API sends CHECKED-IN / CHECKED-OUT: compare without case or punctuation
    const key = (s : string) => (s || '').toUpperCase().replace(/[^A-Z]/g, '')
    return this.storageReports.filter(r => key(r.status) === key(status)).length
  }

  // The report as one definition, for the PDF and the Excel file alike
  private async spec() : Promise<ReportSpec | null> {
    if (this.storageReports.length === 0) {
      this.msg.showErrorMessage3('No data to export');
      return null
    }
    return {
      title: 'Storage Report',
      filters: ['From ' + (this.from ?? '') + ' to ' + (this.to ?? ''), 'Status: ' + (this.status === '--All--' ? 'All' : this.status)],
      summary: [
        ['Records', String(this.storageReports.length)],
        ['Checked In', String(this.countStatus('Checked In'))],
        ['Checked Out', String(this.countStatus('Checked Out'))],
      ],
      fileName: 'Storage Report ' + this.from + ' - ' + this.to,
      brand: await this.data.getReportBrand(),
      orientation: 'landscape',
      rows: this.storageReports,
      columns: [
        { header: 'SN', value: 'sn', width: 22 },
        { header: 'Good No', value: 'no', width: 50 },
        { header: 'Good Name', value: 'goodName', width: '*' },
        { header: 'Owner Name', value: (r : IStorageReport) => ((r.ownerFirstName || '') + ' ' + (r.ownerLastName || '')).trim(), width: '*' },
        { header: 'Phone', value: 'ownerPhoneNo', width: 62 },
        { header: 'Qty', value: 'initialQty', type: 'number', width: 30 },
        { header: 'Billing Type', value: 'billingType', width: 50 },
        { header: 'Status', value: 'status', width: 52 },
        { header: 'Checked In', value: (r : IStorageReport) => this.stamp(r.checkedInAt), width: 66 },
        { header: 'By', value: 'checkedInBy', width: 55 },
        { header: 'Checked Out', value: (r : IStorageReport) => this.stamp(r.checkedOutAt), width: 66 },
        { header: 'By', value: 'checkedOutBy', width: 55 },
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

export interface IRegistration{
  sn : string;
  chassisNo : string;
  vehicleType : string;
  keyStatus : string;
  registeredDate : string;
  registeredBy : string;
}

export interface IStorageReport{
  sn : string;
  no : string,
  goodName : string,
  ownerFirstName : string,
  ownerLastName : string,
  ownerPhoneNo : string,
  initialQty : number,
  billingType : string,
  checkedInAt : string,
  checkedOutAt : string,
  status : string,
  createdBy : string
  checkedInBy: string
  checkedOutBy: string

  payStatus : string
  paidAmount : number
}


