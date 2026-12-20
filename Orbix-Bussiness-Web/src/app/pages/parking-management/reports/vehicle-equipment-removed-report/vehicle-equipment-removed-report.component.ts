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

import { ReportSpec, openReportPdf, downloadReportExcel, money } from 'src/app/common/utils/report-export';
import { trackById } from 'src/app/common/utils/track-by-id';



const API_URL = environment.apiUrl;
@Component({
  selector: 'az-vehicle-equipment-removed-report',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    SearchFilterPipe,
    NgxPaginationModule,
    RouterModule,
    TimePipe
  ],
  templateUrl: './vehicle-equipment-removed-report.component.html',
  styleUrl: './vehicle-equipment-removed-report.component.scss'
})
export class VehicleEquipmentRemovedReportComponent {
  trackById = trackById
  money = money

  page = 1
  pageSize = 20
  loading = false
  loaded = false // Run at least once

  from: Date | string | null = null;
  to: Date | string | null = null;

  nickname = '';
  status = '--All--';

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private printer: PosReceiptPrinterService,
    private msg: MsgBoxService,
    private data: DataService,
  ) {}

  ngOnInit() {}

  vehicleEquipmentRemovedReports: IVehicleEquipmentRemoved[] = [];

  async getRegistationByDate(from: Date | string | null, to: Date | string | null) {
    if (from == null || to == null) {
      const today = new Date();
      from = today;
      to = today;
      this.from = today.toISOString().split('T')[0];
      this.to = today.toISOString().split('T')[0];
    }

    const options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token),
    };

    const args = {
      from: from,
      to: to,
    };

    this.vehicleEquipmentRemovedReports = [];
    this.page = 1;
    this.loading = true;

    await this.http
      .post<IVehicleEquipmentRemoved[]>(
        API_URL + '/parking_reports/get_vehicle_equipment_removed_report',
        args,
        options
      )
      .toPromise()
      .then((data) => {
        this.vehicleEquipmentRemovedReports = data || [];
        console.log(data);
      })
      .catch((error) => {
        this.msg.showErrorMessage(error, 'Error');
        console.log(error);
      });
    this.loading = false;
    this.loaded = true;

    return 0;
  }

  get totalPrice(): number {
    return this.vehicleEquipmentRemovedReports.reduce((sum, r) => sum + (+r.price || 0), 0);
  }

  // How many different users archived the vehicles shown
  get archivers(): number {
    return new Set(this.vehicleEquipmentRemovedReports.map((r) => r.removedBy).filter((n) => !!n?.trim())).size;
  }

  // The report as one definition, for the PDF and the Excel file alike
  // 2026-02-09T08:31:03 -> 2026-02-09 08:31
  stamp(value: string): string {
    return (value || '').substring(0, 16).replace('T', ' ');
  }

  private async spec(): Promise<ReportSpec | null> {
    const rows = this.vehicleEquipmentRemovedReports;
    if (rows.length === 0) {
      this.msg.showErrorMessage3('No data to export: Run the report first');
      return null;
    }
    return {
      title: 'Vehicle Equipment Archived Report',
      filters: ['From ' + this.from + ' to ' + this.to],
      summary: [
        ['Vehicles archived', String(rows.length)],
        ['Archived by', this.archivers + (this.archivers === 1 ? ' user' : ' users')],
        ['Total price', money(this.totalPrice)],
      ],
      fileName: 'Vehicle Equipment Archived Report ' + this.from + ' - ' + this.to,
      brand: await this.data.getReportBrand(),
      orientation: 'landscape',
      rows,
      columns: [
        { header: 'SN', value: 'sn', width: 22 },
        { header: 'Owner Name', value: 'ownerName', width: '*' },
        { header: 'Phone No', value: 'phoneNo', width: 62 },
        { header: 'Vehicle Name', value: 'vehicleName', width: '*' },
        { header: 'Price', value: 'price', type: 'money', total: true, width: 60 },
        { header: 'Chasis/Reg No', value: 'regNo', width: 80 },
        { header: 'Reason', value: 'reason', width: '*' },
        { header: 'Date Time', value: (r : IVehicleEquipmentRemoved) => this.stamp(r.dateTime), width: 80 },
        { header: 'Registered By', value: 'registeredBy', width: 70 },
        { header: 'Archived By', value: 'removedBy', width: 70 },
      ],
    };
  }

  // Opens the PDF in a new tab, for printing
  printStorageReport = async () => {
    const spec = await this.spec();
    if (spec) openReportPdf(spec);
  };

  async exportToExcel() {
    const spec = await this.spec();
    if (spec) await downloadReportExcel(spec);
  }
}

export interface IVehicleEquipmentRemoved {
  sn: string;
  ownerName: string;
  phoneNo: string;
  vehicleName: string;
  price: string;
  regNo: string;
  reason: string;
  dateTime: string;
  registeredBy: string;
  removedBy: string;
}