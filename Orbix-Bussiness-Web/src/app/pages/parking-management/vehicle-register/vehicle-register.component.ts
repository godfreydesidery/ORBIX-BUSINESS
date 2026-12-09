import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'src/app/auth.service';
import { NgxPaginationModule } from 'ngx-pagination';
import { IParking, IParkingInspection, IParkingSignature, isOwnerPending, inspectionChoiceLabel } from 'src/app/domain/parking';
import { SignaturePadComponent } from 'src/app/common/components/signature-pad/signature-pad.component';
import { IParkingZone } from 'src/app/domain/parking-zone';
import { IVehicleEquipmentType } from 'src/app/domain/vehicle-equipment-type';
import { Byte } from 'src/custom-packages/util';
import { environment } from 'src/environments/environment';
// pdfmake and its fonts are loaded globally (angular.json scripts); use that instance instead of bundling a second copy
declare var pdfMake: any;

import { DataService } from '@services/custom/data.service';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { trackById } from 'src/app/common/utils/track-by-id';
import { colourLabel, colourSwatch } from 'src/app/common/utils/vehicle-colours';
import { IPage } from 'src/app/domain/page';
import { pageParams } from 'src/app/common/utils/page-params';


const API_URL = environment.apiUrl;

// An active zone with space, with its free slot numbers (none for a zone without a limit)
type IAvailableZone = IParkingZone & { freeSlots : string, freeSlotNos : number[] | null }

@Component({
  selector: 'az-vehicle-register',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    NgxPaginationModule,
    SignaturePadComponent
  ],
  templateUrl: './vehicle-register.component.html',
  styleUrl: './vehicle-register.component.scss'
})
export class VehicleRegisterComponent {
  trackById = trackById

  documentHeader! : any

  page: number = 1; // Initialize the current page to 1
  pageSize : number = 15
  listSearchTimer : any = null

  filterRecords : string = ''



  // Owner information
  ownerFirstName: string = ''
  ownerMiddleName: string = ''
  ownerLastName: string = ''
  ownerCompanyName: string = ''
  ownerIdNo: string = ''
  ownerIdType: string = ''
  ownerPhoneNo: string = ''
  ownerEmail: string = ''
  ownerAddress: string = ''

  // Agent Information
  agentName: string = ''
  agentAddress: string = ''
  agentPhoneNo: string = ''
  agentEmail: string = ''
  tformNumber: string = ''

  // Vehicle or Equipment Information
  registrationNo: string = ''
  chasisNo: string = ''
  leftFrontLamp: string = ''
  rightFrontLamp: string = ''
  leftRearLamp: string = ''
  rightRearLamp: string = ''
  leftSideMirror: string = ''
  rightSideMirror: string = ''
  leftWiper: string = ''
  rightWiper: string = ''
  backWiper: string = ''
  fuelCap: string = ''
  spareTire: string = ''
  battery: string = ''
  starter: string = ''
  aerial: string = ''
  wheelCap: string = ''
  roundMirror: string = ''
  tireIndicator: string = ''
  hasKeys : string = ''



  deviceStatus : string = 'ATTACHED'

  vehicleEquipmentColor : string = ''

  comments : string = ''

  cardNo : string = ''

  vehicleEquipmentCategory : string = 'IN-TRANSIT'

  billingType : string = 'DAILY'
  billingAmount : number = 0
  //image: Byte[]

  status: string = "PENDING"

  

  startBillingAt : Date | null | string

  // Foreign keys
  parkingId: any = null
  parkingNo : string = ''
  vehicleEquipmentTypeId: any = ''
  vehicleEquipmentTypeName : string = ''
  branchId: any = ''
  companyId: any = ''

  parkingZoneName : string = ''

  

  /**Collections */
  parkings : IParking[] = []
  totalParkings : number = 0
  parkingsRequest : number = 0 // number of the latest list request; answers to older ones are ignored

  vehicleEquipmentTypes  : IVehicleEquipmentType[] = []

  parkingZones : IParkingZone[] = []

  // The list shows vehicles awaiting check-in and checked-in vehicles; those awaiting registration are on Vehicle Register
  statusFilter : string = 'REGISTERED,CHECKED-IN'

  // Inspection, recorded by the inspector
  interiorDetails : string = ''
  // Shown only: this page's edits leave them out, so the saved values stay
  tyreCondition : string | null = null
  accessories : string | null = null
  choiceLabel = inspectionChoiceLabel
  bodyCondition : string = ''
  // How many tracking devices are attached, when Device Status is ATTACHED
  deviceCount : number | null = null
  // The attached tracking devices' reference numbers (several separated by commas)
  deviceReference : string = ''
  // The day of the inspection (yyyy-MM-dd): billing cannot start before it, nor after today
  inspectedOn : string = ''
  signatures : IParkingSignature[] = []
  inspectionLoaded : boolean = false

  // Driver, completed by the registrar
  driverName : string = ''
  driverPhoneNo : string = ''
  driverIdType : string = ''
  driverIdNo : string = ''

  registrarSignature : string | null = null
  // Shown under the registrar's or modifier's signature once signed
  userName : string = localStorage.getItem('user-name') ?? ''

  // The slot within the chosen zone
  parkingSlotNo : number | null = null
  // The zone and slot the vehicle had when Modify was opened
  originalZoneName : string = ''
  originalSlotNo : number | null = null
  modifierSignature : string | null = null
  // Optional signature of whoever checks the vehicle in
  checkInSignature : string | null = null

  // Active zones that still have space, for registration
  availableZones : IAvailableZone[] = []


  constructor(
    private http :HttpClient,
    private auth : AuthService,
    private data : DataService,
    private msg : MsgBoxService,
    private route : ActivatedRoute,
    private router : Router
  ) {}

  ngOnInit(){
    this.getAllPendingOrCheckedInParkings()
    this.getAllCompanyActiveVehicleAndEquipmentTypes()
    this.getAllBranchActiveParkingZones();
    // Vehicle Register › Awaiting Registration › Register opens the registration of that vehicle here
    const registerId = this.route.snapshot.queryParamMap.get('register')
    if(registerId){
      // Opened through a hidden data-toggle button: the page's second copy of jQuery has no Bootstrap modal()
      this.open(registerId).then(() => document.getElementById('open-registration')?.click())
      this.router.navigate([], { relativeTo : this.route, queryParams : {}, replaceUrl : true })
    }
  }

  async getAllPendingOrCheckedInParkings(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    // One page at a time, searched on the server against the shown columns
    var page = this.page
    var request = ++this.parkingsRequest

    await this.http.get<IPage<IParking>>(API_URL+'/parkings/get_all_pending_or_checked_in_page?' + pageParams(page, this.pageSize, this.filterRecords) + '&status=' + this.statusFilter, options)
    .toPromise()
    .then(
      data => {
        // An answer to an older request (another page or search) is ignored
        if(request != this.parkingsRequest){
          return
        }
        // Past the last page (rows were removed meanwhile): show the last page instead
        var lastPage = Math.max(1, Math.ceil(data!.totalElements / this.pageSize))
        if(page > lastPage){
          this.page = lastPage
          this.getAllPendingOrCheckedInParkings()
          return
        }
        var sn = (page - 1) * this.pageSize + 1
        data!.content.forEach(element => {
          element.sn = sn
          sn = sn + 1
        })
        this.parkings = data!.content
        this.totalParkings = data!.totalElements
      }
    )
  }

  pageChanged(page : number){
    this.page = page
    this.getAllPendingOrCheckedInParkings()
  }

  searchList(){
    // Search on the server once the user pauses typing, from the first page
    clearTimeout(this.listSearchTimer)
    this.listSearchTimer = setTimeout(() => {
      this.page = 1
      this.getAllPendingOrCheckedInParkings()
    }, 300)
  }

  

  async get(id : any){

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    await this.http.get<IParking>(API_URL+'/parkings/get?id=' + id, options)
    .toPromise()
    .then(
      data => {
        this.startBillingAt = null
        this.showParkingData(data!)
        console.log(data)
      }
    )
    await this.getInspection(id)
  }

  // The signatures of one parking
  async getInspection(id : any){
    this.signatures = []
    this.inspectionLoaded = false
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    await this.http.get<IParkingInspection>(API_URL+'/parkings/get_inspection?id=' + id, options)
    .toPromise()
    .then(
      data => {
        this.signatures = data?.signatures ?? []
        this.inspectionLoaded = true
      }
    )
    .catch(error => console.log(error))
  }

  ownerPending(parking : IParking) : boolean {
    return isOwnerPending(parking.ownerFirstName, parking.ownerLastName)
  }

  signaturesOf(stage : string) : IParkingSignature[] {
    return this.signatures.filter(s => s.stage === stage)
  }

  // When a step was signed: its first signature's time, if it has one
  stageSignedAt(stage : string) : any {
    return this.signaturesOf(stage)[0]?.signedAt ?? null
  }

  roleLabel(role : string) : string {
    switch(role){
      case 'INSPECTOR': return 'Inspector'
      case 'DRIVER': return 'Driver'
      case 'REGISTRAR': return 'Registrar'
      case 'CHECK_IN_OFFICER': return 'Checked in by'
      case 'MODIFIER': return 'Modified by'
      default: return role
    }
  }

  colourLabel = colourLabel
  colourSwatch = colourSwatch

  // A parking's status in words, for the list and the View dialog
  statusLabel(status : string | null | undefined) : string {
    switch(status){
      case 'PENDING': return 'Awaiting registration'
      case 'REGISTERED': return 'Awaiting check-in'
      case 'CHECKED-IN': return 'Checked in'
      case 'CHECKED-OUT': return 'Checked out'
      default: return status ?? ''
    }
  }

  ownerFullName() : string {
    return [this.ownerFirstName, this.ownerMiddleName, this.ownerLastName].filter(n => n && n.trim()).join(' ')
  }

  // The checklist of the parking on view, as tiles: one value, or left and right
  checklist() : { name : string, sides : { side : string, value : string }[] }[] {
    const pair = (name : string, left : string, right : string) => ({ name, sides : [{ side : 'L', value : left }, { side : 'R', value : right }] })
    const one = (name : string, value : string) => ({ name, sides : [{ side : '', value }] })
    return [
      pair('Front Lamps', this.leftFrontLamp, this.rightFrontLamp),
      pair('Rear Lamps', this.leftRearLamp, this.rightRearLamp),
      pair('Side Mirrors', this.leftSideMirror, this.rightSideMirror),
      pair('Wipers', this.leftWiper, this.rightWiper),
      one('Back Wiper', this.backWiper), one('Fuel Cap', this.fuelCap), one('Spare Tyre', this.spareTire),
      one('Battery', this.battery), one('Starter', this.starter), one('Aerial', this.aerial),
      one('Wheel Cap', this.wheelCap), one('Round Mirror', this.roundMirror), one('Tyre Indicator', this.tireIndicator)
    ]
  }

  trackByName = (_ : number, item : { name : string }) => item.name
  trackBySide = (_ : number, item : { side : string }) => item.side

  missingItems() : number {
    return this.checklist().reduce((n, item) => n + item.sides.filter(s => s.value !== 'YES').length, 0)
  }

  deviceText() : string {
    if(this.deviceStatus !== 'ATTACHED') return 'Not attached'
    const text = this.deviceCount ? 'Attached: ' + this.deviceCount + (this.deviceCount === 1 ? ' device' : ' devices') : 'Attached'
    return this.deviceReference ? text + ' · Ref: ' + this.deviceReference : text
  }

  // Opens an inspected (PENDING) vehicle for registration, with the zones that still have space
  async open(id : any){
    this.registrarSignature = null
    this.availableZones = []
    await this.get(id)
    this.parkingZoneName = ''
    this.parkingSlotNo = null
    await this.getAvailableZones()
  }

  // Opens a registered vehicle for check-in: keys, card and the day billing starts. The zone and slot come from
  // registration; a vehicle registered without them (before they moved to registration) picks them here
  async openCheckIn(id : any){
    this.checkInSignature = null
    this.availableZones = []
    await this.get(id)
    this.checkInNeedsZone = !this.parkingZoneName
    if(this.checkInNeedsZone){
      this.parkingSlotNo = null
      await this.getAvailableZones()
    }
    this.hasKeys = 'YES'
    // Billing starts today unless another date is picked (the API takes a plain yyyy-MM-dd date)
    const today = new Date()
    this.startBillingAt = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0')
  }

  // What check-in still lacks, or '' when the vehicle can be checked in
  checkInProblem() : string {
    if(!this.parkingZoneName) return 'Select the parking zone'
    if(this.checkInNeedsZone && this.slotOptions().length > 0 && !this.parkingSlotNo) return 'Select the parking slot'
    return this.billingDayProblem()
  }

  // Today as yyyy-MM-dd, in local time
  todayDay() : string {
    const today = new Date()
    return today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0')
  }

  // A billing date (yyyy-MM-dd text or a Date) as the yyyy-MM-dd day picked, in local time
  billingDay(value : any) : string {
    if(!value) return ''
    if(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.substring(0, 10)
    const d = new Date(value)
    if(isNaN(d.getTime())) return ''
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  }

  // Billing may be back-dated to the inspection day, but never set after today
  billingDayProblem() : string {
    const day = this.billingDay(this.startBillingAt)
    if(!day) return 'Select the billing start date'
    if(day > this.todayDay()) return 'Billing cannot start after today'
    if(this.inspectedOn && day < this.inspectedOn) return 'Billing cannot start before the inspection day (' + this.inspectedOn.split('-').reverse().join('-') + ')'
    return ''
  }

  // Whether the vehicle being checked in was registered without a zone, so Check In asks for it
  checkInNeedsZone : boolean = false

  async getAvailableZones(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    await this.http.get<IAvailableZone[]>(API_URL+'/parking_zones/get_all_branch_available', options)
    .toPromise()
    .then(data => this.availableZones = data ?? [])
    .catch(error => console.log(error))
  }

  zoneLabel(zone : IAvailableZone) : string {
    return zone.freeSlots ? zone.name + ' (' + zone.freeSlots + ' free)' : zone.name
  }

  // The free slots of the chosen zone, for registration; none for a zone without a limit
  slotOptions() : number[] {
    return this.availableZones.find(zone => zone.name === this.parkingZoneName)?.freeSlotNos ?? []
  }

  // Modify: the free slots of the chosen zone, plus the vehicle's own slot while it stays in its zone
  modifySlotOptions() : number[] {
    const slots = [...(this.availableZones.find(zone => zone.name === this.parkingZoneName)?.freeSlotNos ?? [])]
    if(this.parkingZoneName === this.originalZoneName && this.originalSlotNo && !slots.includes(this.originalSlotNo)){
      slots.push(this.originalSlotNo)
    }
    return slots.sort((a, b) => a - b)
  }

  // What registration still lacks, or '' when the vehicle can be registered
  registrationProblem() : string {
    if(!this.ownerFirstName?.trim() || !this.ownerLastName?.trim()) return "Owner's first and last name are required"
    if(!this.driverName?.trim()) return 'Driver name is required'
    if(this.vehicleEquipmentCategory !== 'IN-TRANSIT' && this.vehicleEquipmentCategory !== 'LOCAL') return 'The category is missing: edit the inspection and choose it there'
    if(!this.parkingZoneName) return 'Select the parking zone'
    if(this.slotOptions().length > 0 && !this.parkingSlotNo) return 'Select the parking slot'
    if(!this.registrarSignature) return 'Registrar signature is required'
    return ''
  }

  // Editing an inspection that is waiting for registration
  inspectionEditProblem() : string {
    if(!this.chasisNo?.trim()) return 'Chassis number is required'
    if(!this.bodyCondition?.trim()) return 'Body condition is required'
    if(this.vehicleEquipmentCategory !== 'IN-TRANSIT' && this.vehicleEquipmentCategory !== 'LOCAL') return 'Select the category'
    if(this.deviceStatus === 'ATTACHED' && this.deviceCount !== null && this.deviceCount < 1) return 'The number of devices must be at least 1'
    return ''
  }

  async openModify(id : any){
    this.modifierSignature = null
    this.availableZones = []
    this.getAvailableZones()
    await this.get(id)
    this.originalZoneName = this.parkingZoneName
    this.originalSlotNo = this.parkingSlotNo
  }

  // Modify may keep the vehicle's zone, or move it to one that still has space
  modifyZoneOptions() : { name : string, label : string }[] {
    const options = this.availableZones.map(zone => ({ name : zone.name, label : this.zoneLabel(zone) }))
    if(this.parkingZoneName && !options.some(option => option.name === this.parkingZoneName)){
      options.unshift({ name : this.parkingZoneName, label : this.parkingZoneName + ' (current)' })
    }
    return options
  }

  modifyProblem() : string {
    if(this.billingDayProblem()) return this.billingDayProblem()
    if(this.deviceStatus === 'ATTACHED' && this.deviceCount !== null && this.deviceCount < 1) return 'The number of devices must be at least 1'
    const moved = this.parkingZoneName !== this.originalZoneName || this.parkingSlotNo !== this.originalSlotNo
    if(moved && this.modifySlotOptions().length > 0 && !this.parkingSlotNo) return 'Select the parking slot'
    if(!this.modifierSignature) return 'Your signature is required to modify'
    return ''
  }

  reasonToRemove : string = '';

  clearRemove(){
    this.reasonToRemove = ''
  }

  async getAllCompanyActiveVehicleAndEquipmentTypes(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    this.vehicleEquipmentTypes = []

    await this.http.get<IVehicleEquipmentType[]>(API_URL+'/vehicle_equipment_types/get_all_company_active', options)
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

  async getAllBranchActiveParkingZones(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }
    this.parkingZones = []

    await this.http.get<IParkingZone[]>(API_URL+'/parking_zones/get_all_branch_active', options)
    .toPromise()
    .then(
      data => {
        var sn = 1
        data?.forEach(element => {
          element.sn = sn
          this.parkingZones.push(element)
          sn = sn + 1
        })
        console.log(data)
      }
    )
  }

  selectedOption: string = '';
  options: string[] = ['Option 1', 'Option 2', 'Option 3'];

  public async save(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var parking = {
      id: this.parkingId,
      no: this.parkingNo,
      ownerFirstName: this.ownerFirstName,
      ownerMiddleName: this.ownerMiddleName,
      ownerLastName: this.ownerLastName,
      ownerCompanyName: this.ownerCompanyName,
      ownerIdNo: this.ownerIdNo,
      ownerIdType: this.ownerIdType,
      ownerPhoneNo: this.ownerPhoneNo,
      ownerEmail: this.ownerEmail,
      ownerAddress: this.ownerAddress,

      // Agent Information
      agentName: this.agentName,
      agentAddress: this.agentAddress,
      agentPhoneNo: this.agentPhoneNo,
      agentEmail: this.agentEmail,
      tformNumber: this.tformNumber,

      billingType : this.billingType,

      comments : this.comments,

      billingAmount : this.billingAmount,

      // Vehicle or Equipment Information
      registrationNo: this.registrationNo,
      chasisNo: this.chasisNo,

      leftFrontLamp: this.leftFrontLamp === 'YES' ? 1 : 0,
      rightFrontLamp: this.rightFrontLamp === 'YES' ? 1 : 0,
      leftRearLamp: this.leftRearLamp === 'YES' ? 1 : 0,
      rightRearLamp: this.rightRearLamp === 'YES' ? 1 : 0,
      leftSideMirror: this.leftSideMirror === 'YES' ? 1 : 0,
      rightSideMirror: this.rightSideMirror === 'YES' ? 1 : 0,
      leftWiper: this.leftWiper === 'YES' ? 1 : 0,
      rightWiper: this.rightWiper === 'YES' ? 1 : 0,
      backWiper: this.backWiper === 'YES' ? 1 : 0,
      fuelCap: this.fuelCap === 'YES' ? 1 : 0,
      spareTire: this.spareTire === 'YES' ? 1 : 0,
      battery: this.battery === 'YES' ? 1 : 0,
      starter: this.starter === 'YES' ? 1 : 0,
      aerial: this.aerial === 'YES' ? 1 : 0,
      wheelCap: this.wheelCap === 'YES' ? 1 : 0,
      roundMirror: this.roundMirror === 'YES' ? 1 : 0,
      tireIndicator: this.tireIndicator === 'YES' ? 1 : 0,
      hasKeys : this.hasKeys === 'YES' ? 1 : 0,
      vehicleEquipmentTypeName : this.vehicleEquipmentTypeName,

      deviceStatus : this.deviceStatus === 'ATTACHED' ? 1 : 0,

      vehicleEquipmentCategory : this.vehicleEquipmentCategory,

      vehicleEquipmentColor : this.vehicleEquipmentColor,

      cardNo : this.cardNo,

      billintType : this.billingType,

      parkingZoneName : this.parkingZoneName,

      interiorDetails : this.interiorDetails,
      bodyCondition : this.bodyCondition,
      deviceCount : this.deviceStatus === 'ATTACHED' ? this.deviceCount : null,
      deviceReference : this.deviceStatus === 'ATTACHED' ? this.deviceReference : null
    }

    console.log(parking)

    if(parking.id === null){
      /**Create new parking */
      await this.http.post<IParking>(API_URL+'/parkings/create', parking, options)
      .toPromise()
      .then(
        data => {
          this.showParkingData(data!)

          console.log(data)

          this.getAllPendingOrCheckedInParkings()

          this.msg.showSuccessMessage('Parking created successifully')
        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
    }else{
      /**Update an exiisting parking */
      await this.http.post<IParking>(API_URL+'/parkings/update', parking, options)
      .toPromise()
      .then(
        data => {
          this.showParkingData(data!)

          console.log(data)

          this.getAllPendingOrCheckedInParkings()

          this.msg.showSuccessMessage('Parking updated successifully')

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


  public async modify(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var startBillingAt = this.billingDay(this.startBillingAt)
  
  

    var parking = {
      id: this.parkingId,
      no: this.parkingNo,
      ownerFirstName: this.ownerFirstName,
      ownerMiddleName: this.ownerMiddleName,
      ownerLastName: this.ownerLastName,
      ownerCompanyName: this.ownerCompanyName,
      ownerIdNo: this.ownerIdNo,
      ownerIdType: this.ownerIdType,
      ownerPhoneNo: this.ownerPhoneNo,
      ownerEmail: this.ownerEmail,
      ownerAddress: this.ownerAddress,

      // Agent Information
      agentName: this.agentName,
      agentAddress: this.agentAddress,
      agentPhoneNo: this.agentPhoneNo,
      agentEmail: this.agentEmail,
      tformNumber: this.tformNumber,

      billingType : this.billingType,

      comments : this.comments,

      billingAmount : this.billingAmount,

      // Vehicle or Equipment Information
      registrationNo: this.registrationNo,
      chasisNo: this.chasisNo,

      leftFrontLamp: this.leftFrontLamp === 'YES' ? 1 : 0,
      rightFrontLamp: this.rightFrontLamp === 'YES' ? 1 : 0,
      leftRearLamp: this.leftRearLamp === 'YES' ? 1 : 0,
      rightRearLamp: this.rightRearLamp === 'YES' ? 1 : 0,
      leftSideMirror: this.leftSideMirror === 'YES' ? 1 : 0,
      rightSideMirror: this.rightSideMirror === 'YES' ? 1 : 0,
      leftWiper: this.leftWiper === 'YES' ? 1 : 0,
      rightWiper: this.rightWiper === 'YES' ? 1 : 0,
      backWiper: this.backWiper === 'YES' ? 1 : 0,
      fuelCap: this.fuelCap === 'YES' ? 1 : 0,
      spareTire: this.spareTire === 'YES' ? 1 : 0,
      battery: this.battery === 'YES' ? 1 : 0,
      starter: this.starter === 'YES' ? 1 : 0,
      aerial: this.aerial === 'YES' ? 1 : 0,
      wheelCap: this.wheelCap === 'YES' ? 1 : 0,
      roundMirror: this.roundMirror === 'YES' ? 1 : 0,
      tireIndicator: this.tireIndicator === 'YES' ? 1 : 0,
      hasKeys : this.hasKeys === 'YES' ? 1 : 0,
      vehicleEquipmentTypeName : this.vehicleEquipmentTypeName,

      deviceStatus : this.deviceStatus === 'ATTACHED' ? 1 : 0,

      vehicleEquipmentCategory : this.vehicleEquipmentCategory,

      vehicleEquipmentColor : this.vehicleEquipmentColor,

      cardNo : this.cardNo,

      billintType : this.billingType,

      startBillingAt : startBillingAt,

      parkingZoneName : this.parkingZoneName,

      interiorDetails : this.interiorDetails,
      bodyCondition : this.bodyCondition,
      deviceCount : this.deviceStatus === 'ATTACHED' ? this.deviceCount : null,
      deviceReference : this.deviceStatus === 'ATTACHED' ? this.deviceReference : null,
      driverName : this.driverName,
      driverPhoneNo : this.driverPhoneNo,
      driverIdType : this.driverIdType,
      driverIdNo : this.driverIdNo,

      modifierSignature : this.modifierSignature,
      parkingSlotNo : this.parkingSlotNo
    }

    console.log(parking)

    /**Modify an exiisting parking */
    await this.http.post<IParking>(API_URL+'/parkings/modify', parking, options)
    .toPromise()
    .then(
      data => {
        this.showParkingData(data!)

        console.log(data)

        this.getAllPendingOrCheckedInParkings()

        this.msg.showSuccessMessage('Parking modified successifully')

      }

    )
    .catch(
      error => {
        console.log(error)
        this.msg.showErrorMessage(error, 'Error')
      }
    )

    
  }

  

  async activate(id : any){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var parking = {
      id : id
    }

    await this.http.post<String>(API_URL+'/parkings/activate', parking, options)
      .toPromise()
      .then(
        data => {

          console.log(data)

          this.getAllPendingOrCheckedInParkings()

          this.msg.showSuccessMessage('Parking activated successifully')

        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  // Registers the vehicle: owner, agent, Sub T1 and driver, signed by the registrar; it then waits for check-in
  async register(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var parking = {
      id : this.parkingId,

      ownerFirstName : this.ownerFirstName,
      ownerLastName : this.ownerLastName,
      ownerIdType : this.ownerIdType,
      ownerIdNo : this.ownerIdNo,
      ownerPhoneNo : this.ownerPhoneNo,
      agentName : this.agentName,
      agentPhoneNo : this.agentPhoneNo,
      tformNumber : this.tformNumber,

      driverName : this.driverName,
      driverPhoneNo : this.driverPhoneNo,
      driverIdType : this.driverIdType,
      driverIdNo : this.driverIdNo,

      parkingZoneName : this.parkingZoneName,
      parkingSlotNo : this.parkingSlotNo,

      registrarSignature : this.registrarSignature
    }

    await this.http.post<IParking>(API_URL+'/parkings/register', parking, options)
      .toPromise()
      .then(
        data => {
          this.getAllPendingOrCheckedInParkings()
          this.msg.showSuccessMessage('Registered. ' + data!.no + ' is waiting for check-in.')
        }
      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  // Checks a registered vehicle in
  async checkIn(){
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var parking = {
      id : this.parkingId,
      cardNo : this.cardNo,
      hasKeys : this.hasKeys === 'YES' ? 1 : 0,
      startBillingAt : this.startBillingAt,
      checkInSignature : this.checkInSignature,
      // Only used for a vehicle registered without a zone
      parkingZoneName : this.checkInNeedsZone ? this.parkingZoneName : null,
      parkingSlotNo : this.checkInNeedsZone ? this.parkingSlotNo : null
    }

    await this.http.post<IParking>(API_URL+'/parkings/check_in', parking, options)
      .toPromise()
      .then(
        data => {
          this.getAllPendingOrCheckedInParkings()
          this.msg.showSuccessMessage('Checked in successfully')
        }
      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  async checkOut(){

    if(await this.msg.showConfirmMessageDialog('Confirm', 'Are you sure you want to check out?', 'question', 'Yes', 'No') == false){
      return
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
    }

    var parking = {
      id : this.parkingId,
      cardNo : this.cardNo,
      parkingZoneName : this.parkingZoneName,
      startBillingAt : this.startBillingAt
    }

    await this.http.post<IParking>(API_URL+'/parkings/check_out', parking, options)
      .toPromise()
      .then(
        data => {

          console.log(data)

          this.getAllPendingOrCheckedInParkings()

          this.msg.showSuccessMessage('Checked out Successifully')
          this.printGatePass()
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

    var parking = {
      id : id
    }

    await this.http.post<String>(API_URL+'/parkings/deactivate', parking, options)
      .toPromise()
      .then(
        data => {

          console.log(data)

          this.getAllPendingOrCheckedInParkings()

          this.msg.showSuccessMessage('Parking deactivated successifully')

        }

      )
      .catch(
        error => {
          console.log(error)
          this.msg.showErrorMessage(error, 'Error')
        }
      )
  }

  showParkingData(data : IParking){
    this.parkingId = data?.id;
    this.parkingNo = data!.no;
    // The placeholder owner ("PENDING REGISTRATION") is shown as empty, for the registrar to fill in
    const pending = isOwnerPending(data?.ownerFirstName, data?.ownerLastName)
    this.ownerFirstName = pending ? '' : data?.ownerFirstName;
    this.ownerMiddleName = data?.ownerMiddleName;
    this.ownerLastName = pending ? '' : data?.ownerLastName;
    this.ownerCompanyName = data?.ownerCompanyName;
    this.ownerIdNo = data?.ownerIdNo;
    this.ownerIdType = data?.ownerIdType;
    this.ownerPhoneNo = data?.ownerPhoneNo;
    this.ownerEmail = data?.ownerEmail;
    this.ownerAddress = data?.ownerAddress;

    // Agent Information
    this.agentName = data?.agentName;
    this.agentAddress = data?.agentAddress;
    this.agentPhoneNo = data?.agentPhoneNo;
    this.agentEmail = data?.agentEmail;
    this.tformNumber = data?.tformNumber;

    this.billingType = data?.billingType
    this.billingAmount = data?.billingAmount

    // Vehicle or Equipment Information
    this.registrationNo = data?.registrationNo;
    this.chasisNo = data?.chasisNo;
    this.leftFrontLamp = data?.leftFrontLamp == true ? 'YES' : 'NO'
    this.rightFrontLamp = data?.rightFrontLamp == true ? 'YES' : 'NO'
    this.leftRearLamp = data?.leftRearLamp == true ? 'YES' : 'NO'
    this.rightRearLamp = data?.rightRearLamp == true ? 'YES' : 'NO'
    this.leftSideMirror = data?.leftSideMirror == true ? 'YES' : 'NO'
    this.rightSideMirror = data?.rightSideMirror == true ? 'YES' : 'NO'
    this.leftWiper = data?.leftWiper == true ? 'YES' : 'NO'
    this.rightWiper = data?.rightWiper == true ? 'YES' : 'NO'
    this.backWiper = data?.backWiper == true ? 'YES' : 'NO'
    this.fuelCap = data?.fuelCap == true ? 'YES' : 'NO'
    this.spareTire = data?.spareTire == true ? 'YES' : 'NO'
    this.battery = data?.battery == true ? 'YES' : 'NO'
    this.starter = data?.starter == true ? 'YES' : 'NO'
    this.aerial = data?.aerial == true ? 'YES' : 'NO'
    this.wheelCap = data?.wheelCap == true ? 'YES' : 'NO'
    this.roundMirror = data?.roundMirror == true ? 'YES' : 'NO'
    this.tireIndicator = data?.tireIndicator == true ? 'YES' : 'NO'
    this.hasKeys = data?.hasKeys == true ? 'YES' : 'NO'
    this.vehicleEquipmentTypeName = data!.vehicleEquipmentTypeName,
    this.deviceStatus = data!.deviceStatus == true ? 'ATTACHED' : 'NOT-ATTACHED'
    this.parkingZoneName = data!.parkingZoneName

    this.comments = data!.comments,


    this.vehicleEquipmentCategory = data!.vehicleEquipmentCategory

    this.vehicleEquipmentColor = data!.vehicleEquipmentColor

    this.parkingZoneName = data!.parkingZoneName
     this.cardNo = data!.cardNo

     this.billingType = data!.billingType
     this.startBillingAt = data!.billingStartAt

    this.status = data!.status
    this.deviceCount = data!.deviceCount ? Number(data!.deviceCount) : null
    this.deviceReference = data!.deviceReference ?? ''
    this.inspectedOn = data!.inspectedOn ?? ''
    this.parkingSlotNo = data!.parkingSlotNo ? Number(data!.parkingSlotNo) : null
    this.interiorDetails = data!.interiorDetails ?? ''
    this.tyreCondition = data!.tyreCondition ?? null
    this.accessories = data!.accessories ?? null
    this.bodyCondition = data!.bodyCondition ?? ''
    this.driverName = data!.driverName ?? ''
    this.driverPhoneNo = data!.driverPhoneNo ?? ''
    this.driverIdType = data!.driverIdType ?? ''
    this.driverIdNo = data!.driverIdNo ?? ''
  }

  clearParkingData(){
    this.parkingId = null;
    this.parkingNo = ''
    this.ownerFirstName = ''
    this.ownerMiddleName = ''
    this.ownerLastName = ''
    this.ownerCompanyName = ''
    this.ownerIdNo = ''
    this.ownerIdType = ''
    this.ownerPhoneNo = ''
    this.ownerEmail = ''
    this.ownerAddress = ''

    // Agent Information
    this.agentName = ''
    this.agentAddress = ''
    this.agentPhoneNo = ''
    this.agentEmail = ''
    this.tformNumber = ''

    this.billingType = 'DAILY'
    this.billingAmount = 0

    // Vehicle or Equipment Information
    this.registrationNo = ''
    this.chasisNo = ''
    this.leftFrontLamp = ''
    this.rightFrontLamp = ''
    this.leftRearLamp = ''
    this.rightRearLamp = ''
    this.leftSideMirror = ''
    this.rightSideMirror = ''
    this.leftWiper = ''
    this.rightWiper = ''
    this.backWiper = ''
    this.fuelCap = ''
    this.spareTire = ''
    this.battery = ''
    this.starter = ''
    this.aerial = ''
    this.wheelCap = ''
    this.roundMirror = ''
    this.tireIndicator = ''
    this.vehicleEquipmentTypeName = ''

    this.comments = ''

    this.deviceStatus = 'ATTACHED'

    this.vehicleEquipmentCategory = 'IN-TRANSIT'
    this.vehicleEquipmentColor = ''

    this.parkingZoneName = ''

    this.hasKeys = 'YES'

    this.billingType = 'DAILY'
  }

  public async remove() {
      let options = {
        headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
      }

      await this.http.post<null>(API_URL + '/parkings/remove?parking_id=' + this.parkingId + '&qty=' + '&reason=' + this.reasonToRemove, null, options)
          .toPromise()
          .then(
            data => {
              // this.showStorageData(data!)
              // console.log(data)
              // // this.getAllPendingOrCheckedInParkings()
                this.getAllPendingOrCheckedInParkings()
              this.msg.showSuccessMessage('Archived Successifully')
            }
          )
          .catch(
            error => {
              console.log(error)
              this.msg.showErrorMessage(error, '')
            }
          )
  
    }


  printGatePass1() {
    const documentDefinition = {
      content: [
        { text: 'Davagan', fontSize: 18, bold: true },
        { text: 'Gate Pass', fontSize: 18, bold: true },
        { text: 'Vehicle Name', fontSize: 18, bold: true },
        { text: 'Color', fontSize: 18, bold: true },
        { text: 'Chasis No', fontSize: 18, bold: true },
        { text: 'Reg No', fontSize: 18, bold: true },

        { text: 'Payments: OK', fontSize: 18, bold: true },
        { text: 'Cashier Coments: OK', fontSize: 18, bold: true },

        { text: 'Issue Date: ', fontSize: 18, bold: true },

        { text: 'Gate Pass issued By:', fontSize: 18, bold: true },

      ]
    };
    pdfMake.createPdf(documentDefinition).open();
  }

  printGatePass = async () => {
    this.documentHeader = await this.data.getDocumentHeader()
    var header = ''
    var footer = ''
    var title  = 'Gate Pass'
    var logo : any = ''
    var total : number = 0
    var discount : number = 0
    var tax : number = 0
    
    /*this.report.forEach((element) => {
      total = total + element.amount
      discount = discount + element.discount
      tax = tax + element.tax
      var detail = [
        {text : formatDate(element.date, 'yyyy-MM-dd', 'en-US'), fontSize : 9, fillColor : '#ffffff'}, 
        {text : element.amount.toLocaleString('en-US', { minimumFractionDigits: 2 }), fontSize : 9, alignment : 'right', fillColor : '#ffffff'},
        {text : element.discount.toLocaleString('en-US', { minimumFractionDigits: 2 }), fontSize : 9, alignment : 'right', fillColor : '#ffffff'},  
        {text : element.tax.toLocaleString('en-US', { minimumFractionDigits: 2 }), fontSize : 9, alignment : 'right', fillColor : '#ffffff'},
      ]
      report.push(detail)
    })*/
    /*var detailSummary = [
      {text : 'Total', fontSize : 9, fillColor : '#CCCCCC'}, 
      {text : total.toLocaleString('en-US', { minimumFractionDigits: 2 }), fontSize : 9, alignment : 'right', fillColor : '#CCCCCC'},
      {text : discount.toLocaleString('en-US', { minimumFractionDigits: 2 }), fontSize : 9, alignment : 'right', fillColor : '#CCCCCC'},  
      {text : tax.toLocaleString('en-US', { minimumFractionDigits: 2 }), fontSize : 9, alignment : 'right', fillColor : '#CCCCCC'},        
    ]
    report.push(detailSummary)*/
    const docDefinition : any = {
      header: '',
      footer: function (currentPage: { toString: () => string; }, pageCount: string) {
        return currentPage.toString() + " of " + pageCount;
      },
      //watermark : { text : '', color: 'blue', opacity: 0.1, bold: true, italics: false },
        content : [
          {
            columns : 
            [
              this.documentHeader
            ]
          },
          '  ',
          '  ',
          {text : title, fontSize : 14, bold : true, alignment : 'center'},
          this.data.getHorizontalLine(),
         
          // {text : title, fontSize : 12, bold : true},
          '  ',
          {
            layout : 'noBorders',
            table : {
              widths : [75, 300],
              body : [
                [
                  {text : 'Vehicle Name', fontSize : 9}, 
                  {text : this.vehicleEquipmentTypeName, fontSize : 9} 
                ],
                [
                  {text : 'Parking Ref No', fontSize : 9}, 
                  {text : this.parkingNo, fontSize : 9} 
                ],
                [
                  {text : 'Color', fontSize : 9}, 
                  {text : this.vehicleEquipmentColor, fontSize : 9} 
                ],
                [
                  {text : 'Chasis No', fontSize : 9}, 
                  {text :this.chasisNo, fontSize : 9} 
                ],
                [
                  {text : 'Reg No', fontSize : 9}, 
                  {text : this.registrationNo, fontSize : 9} 
                ],

                [
                  {text : '', fontSize : 9}, 
                  {text : '', fontSize : 9} 
                ],

                [
                  {text : 'Cashier Comments', fontSize : 9}, 
                  {text : this.comments, fontSize : 9} 
                ],
                [
                  {text : '', fontSize : 9}, 
                  {text : '', fontSize : 9} 
                ],

                [
                  {text : 'Gate Pass Issued By', fontSize : 9}, 
                  {text : '...............................', fontSize : 9} 
                ],
              ]
            },
          },
          '  ',
          //{
            //layout : 'noBorders',
            //table : {
                //headerRows : 1,
                //widths : [100, 100, 100, 100, 100],
                //body : report
            //}
        //},                   
      ]     
    };
    pdfMake.createPdf(docDefinition).print()
  }


  grant(privileges: string[]): boolean {
    return this.auth.grant(privileges); // Adjust return value based on logic
  }

}
