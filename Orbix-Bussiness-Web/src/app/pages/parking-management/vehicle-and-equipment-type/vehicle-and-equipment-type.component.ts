import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { AuthService } from 'src/app/auth.service';
import { IVehicleEquipmentType } from 'src/app/domain/vehicle-equipment-type';

import { Byte } from 'src/custom-packages/util';
import { environment } from 'src/environments/environment';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

const API_URL = environment.apiUrl;

interface IUploadRow {
  rowNo : number
  code : string
  name : string
  dailyPrice : string
  active : string
}

interface IUploadResult {
  created : number
  updated : number
  unchanged : number
  problems : number
  rows : { rowNo : number, code : string, name : string, result : 'NEW' | 'UPDATED' | 'PROBLEM', message : string }[]
}

// A problem with the chosen file that the user can correct
class UploadFileError extends Error {}

@Component({
  selector: 'az-vehicle-and-equipment-type',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule
  ],
  templateUrl: './vehicle-and-equipment-type.component.html',
  styleUrl: './vehicle-and-equipment-type.component.scss'
})
export class VehicleEquipmentTypeComponent {

  /**Data */
  id : any = null
  code : string = ''
  name : string = '' 
  active : string = 'Inactive'

  dailyPrice : number = 0;

  /**Collections */
  vehicleEquipmentTypes : IVehicleEquipmentType[] = []

  /**Excel upload: the rows read from the file, and what they would change */
  uploadFileName : string = ''
  uploadRows : IUploadRow[] = []
  uploadResult : IUploadResult | null = null
  uploading : boolean = false

  constructor(
    private http :HttpClient,
    private auth : AuthService,
    private msg : MsgBoxService
  ) {}

  ngOnInit(){
    this.getAllVehicleEquipmentTypes()
  }

  async getAllVehicleEquipmentTypes(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    this.vehicleEquipmentTypes = []

    await this.http.get<IVehicleEquipmentType[]>(API_URL+'/vehicle_equipment_types', options)
    .toPromise()
    .then(
      data => {
        var sn = 1
        data?.forEach(element => {
          element.sn = sn
          this.vehicleEquipmentTypes.push(element)
          sn = sn + 1
        })
        console.log(data)
      }
    )
  }

  async get(id : any){

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    await this.http.get<IVehicleEquipmentType>(API_URL+'/vehicle_equipment_types/get?id=' + id, options)
    .toPromise()
    .then(
      data => {
        this.showVehicleEquipmentTypeData(data!)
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



  public async save(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var vehicleEquipmentType = {
      id: this.id,
      code: this.code,
      name: this.name,
      dailyPrice : this.dailyPrice,

      active: this.active,

      company : {id : "" },

      branch : {id : ""},

      sn : 0
    }

    if(vehicleEquipmentType.id === null){
      /**Create new vehicleEquipmentType */
      await this.http.post<IVehicleEquipmentType>(API_URL+'/vehicle_equipment_types/create', vehicleEquipmentType, options)
      .toPromise()
      .then(
        data => {
          this.showVehicleEquipmentTypeData(data!)

          console.log(data)

          this.getAllVehicleEquipmentTypes()

          this.msg.showSuccessMessage('Type created successifully')

        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
    }else{
      /**Update an exiisting vehicleEquipmentType */
      await this.http.post<IVehicleEquipmentType>(API_URL+'/vehicle_equipment_types/update', vehicleEquipmentType, options)
      .toPromise()
      .then(
        data => {
          this.showVehicleEquipmentTypeData(data!)

          console.log(data)

          this.getAllVehicleEquipmentTypes()

          this.msg.showSuccessMessage('Type updated successifully')
        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
    }
  }

  async activate(id : any){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var vehicleEquipmentType = {
      id : id
    }

    await this.http.post<String>(API_URL+'/vehicle_equipment_types/activate', vehicleEquipmentType, options)
      .toPromise()
      .then(
        data => {

          console.log(data)

          this.getAllVehicleEquipmentTypes()
          this.msg.showSuccessMessage('Type activated successifully')


        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  async deactivate(id : any){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var vehicleEquipmentType = {
      id : id
    }

    await this.http.post<String>(API_URL+'/vehicle_equipment_types/deactivate', vehicleEquipmentType, options)
      .toPromise()
      .then(
        data => {

          console.log(data)

          this.getAllVehicleEquipmentTypes()
          this.msg.showSuccessMessage('Type deactivated successifully')

        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  // The exported file has the columns that the upload reads, so it can be edited and uploaded back
  exportToExcel() : void {
    const header = ['SN', 'Type Code', 'Type Name', 'Company', 'Price(Daily)', 'Active?']
    const rows = this.vehicleEquipmentTypes.map(v => [v.sn, v.code, v.name, v.companyName, Number(v.dailyPrice), v.active])
    const worksheet : XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([header, ...rows])
    worksheet['!cols'] = [{ wch: 6 }, { wch: 12 }, { wch: 40 }, { wch: 20 }, { wch: 14 }, { wch: 10 }]
    const workbook : XLSX.WorkBook = { Sheets: { 'Vehicle Types': worksheet }, SheetNames: ['Vehicle Types'] }
    const excelBuffer : any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' })
    FileSaver.saveAs(blob, 'Vehicle Types.xlsx')
  }

  // Reads the file and shows what it would change. Nothing is saved until the user confirms
  async onExcelSelected(event : Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if(!file){
      return
    }
    this.cancelUpload()
    let rows : IUploadRow[]
    try {
      rows = this.readExcel(await file.arrayBuffer())
    } catch (error) {
      console.log(error)
      this.msg.showErrorMessage3(error instanceof UploadFileError ? error.message : 'The file could not be read. Please choose an Excel file')
      return
    } finally {
      // So that the same file can be chosen again after it is corrected
      input.value = ''
    }
    await this.http.post<IUploadResult>(API_URL+'/vehicle_equipment_types/upload/check', rows, this.authOptions())
      .toPromise()
      .then(
        data => {
          this.uploadFileName = file.name
          this.uploadRows = rows
          this.uploadResult = data!
        }
      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  async upload(){
    this.uploading = true
    await this.http.post<IUploadResult>(API_URL+'/vehicle_equipment_types/upload', this.uploadRows, this.authOptions())
      .toPromise()
      .then(
        data => {
          this.cancelUpload()
          this.getAllVehicleEquipmentTypes()
          this.msg.showSuccessMessage(data!.created + ' added, ' + data!.updated + ' updated')
        }
      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
    this.uploading = false
  }

  cancelUpload(){
    this.uploadFileName = ''
    this.uploadRows = []
    this.uploadResult = null
  }

  private authOptions(){
    return {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
  }

  // Finds the columns by their headings, so their order and any extra columns do not matter
  private readExcel(content : ArrayBuffer) : IUploadRow[] {
    const workbook = XLSX.read(content, { type: 'array' })
    const worksheet = workbook.Sheets[workbook.SheetNames[0]]
    if(!worksheet || !worksheet['!ref']){
      throw new UploadFileError('The file is empty')
    }
    const firstRow = XLSX.utils.decode_range(worksheet['!ref']).s.r
    const cells : any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '', blankrows: true })
    const heading = (value : any) => String(value).toLowerCase().replace(/[^a-z]/g, '')
    const column = (row : any[], names : string[]) => row.findIndex(value => names.includes(heading(value)))

    const headerIndex = cells.findIndex(row => column(row, ['typename']) >= 0)
    const header = headerIndex >= 0 ? cells[headerIndex] : []
    const name = column(header, ['typename'])
    const price = column(header, ['pricedaily', 'dailyprice', 'price'])
    const code = column(header, ['typecode'])
    const active = column(header, ['active', 'status'])
    if(name < 0 || price < 0){
      throw new UploadFileError('The file must have the columns Type Name and Price(Daily). Use Export Excel to get a file with the right columns')
    }

    const text = (row : any[], index : number) => index < 0 ? '' : String(row[index] ?? '').trim()
    const rows : IUploadRow[] = []
    cells.forEach((row, index) => {
      const uploaded = {
        rowNo : firstRow + index + 1,
        code : text(row, code),
        name : text(row, name),
        dailyPrice : text(row, price),
        active : text(row, active)
      }
      if(index > headerIndex && (uploaded.code || uploaded.name || uploaded.dailyPrice)){
        rows.push(uploaded)
      }
    })
    if(rows.length === 0){
      throw new UploadFileError('The file has no vehicle types')
    }
    return rows
  }

  showVehicleEquipmentTypeData(data : IVehicleEquipmentType){
    this.id = data?.id
    this.code = data!.code
    this.name = data!.name
    this.dailyPrice = data!.dailyPrice
  }

  clearVehicleEquipmentTypeData(){
    this.id = null
    this.code = ''
    this.name = ''
    this.dailyPrice = 0
  }
}
