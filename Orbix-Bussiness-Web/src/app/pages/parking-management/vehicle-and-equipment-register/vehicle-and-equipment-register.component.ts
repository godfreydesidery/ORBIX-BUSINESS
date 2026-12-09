import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { JwtHelperService } from '@auth0/angular-jwt';
import { NgSelectModule } from '@ng-select/ng-select';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { AuthService } from 'src/app/auth.service';
import { IParking, IParkingInspection, IParkingSignature, isOwnerPending, TYRE_CONDITIONS, ACCESSORIES } from 'src/app/domain/parking';
import { SignaturePadComponent } from 'src/app/common/components/signature-pad/signature-pad.component';
import { IParkingZone } from 'src/app/domain/parking-zone';

// A zone that still has space, with its free slot numbers (none for a zone without numbered slots)
type IAvailableZone = IParkingZone & { freeSlots : string, freeSlotNos : number[] | null }
import { IVehicleEquipment } from 'src/app/domain/vehicle-equipment';
import { IVehicleEquipmentType } from 'src/app/domain/vehicle-equipment-type';
import { Byte } from 'src/custom-packages/util';
import { environment } from 'src/environments/environment';
import { trackById } from 'src/app/common/utils/track-by-id';
import { IPage } from 'src/app/domain/page';
import { pageParams } from 'src/app/common/utils/page-params';
import { colourLabel, colourSwatch, IVehicleColour, VEHICLE_COLOURS } from 'src/app/common/utils/vehicle-colours';

const API_URL = environment.apiUrl;

@Component({
  selector: 'az-vehicle-and-equipment-register',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgSelectModule,
    SignaturePadComponent
  ],
  templateUrl: './vehicle-and-equipment-register.component.html',
  styleUrl: './vehicle-and-equipment-register.component.scss'
})
export class VehicleEquipmentRegisterComponent {
  trackById = trackById



  ///////////////////////////////

  cities = [
    { id: 1, name: 'New York' },
    { id: 2, name: 'Los Angeles' },
    { id: 3, name: 'Chicago' },
    { id: 1, name: 'New York' },
    { id: 2, name: 'Los Angeles' },
    { id: 3, name: 'Chicago' },
    { id: 1, name: 'New York' },
    { id: 2, name: 'Los Angeles' },
    { id: 3, name: 'Chicago' },
    { id: 1, name: 'New York' },
    { id: 2, name: 'Los Angeles' },
    { id: 3, name: 'Chicago' },
    { id: 1, name: 'New York' },
    { id: 2, name: 'Los Angeles' },
    { id: 3, name: 'Chicago' },
    { id: 1, name: 'New York' },
    { id: 2, name: 'Los Angeles' },
    { id: 3, name: 'Chicago' },
    { id: 1, name: 'New York' },
    { id: 2, name: 'Los Angeles' },
    { id: 3, name: 'Chicago' },
  ];
  selectedCity: number | null = null;

  onChange(event: any) {
    //console.log('Selected City ID:', event);

    alert()
  }

  // Scroll the selected item into view
  scrollToSelectedItem() {
    const selectedOption = document.querySelector('.ng-option.selected');
    if (selectedOption) {
      selectedOption.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }



  /////////////////////////////////







  mode: string = ''

  isServicesAllowed : boolean = true
  currentService : any = null
  currentServiceSelected : boolean = false

  id: any = null
  no: string = ''

  ownerFirstName: string = ''
  ownerMiddleName: string = ''
  ownerLastName: string = ''
  ownerCompanyName: string = ''
  ownerIdNo: string = ''
  ownerIdType: string = ''
  ownerPhoneNo: string = ''
  ownerEmail: string = ''
  ownerAddress: string = ''
  registrationNo: string = ''
  chasisNo: string = ''
  cardNo: string = ''
  image: any = null

  comments: string = ''


  vehicleEquipmentTypeName: string = ''
  vehicleEquipmentName: string = ''
  vehicleEquipmentColor: string = ''
  active: string = 'Inactive'

  companyId: string = ''
  companyName: string = ''
  branchId: string = ''
  branchName: string = ''

  /**Colections */
  vehicleEquipments: IVehicleEquipment[] = []
  vehicleEquipmentTypes: IVehicleEquipmentType[] = []

  parkingId: any = null
  parkingNo: string = ''

  // Owner information
  // ownerFirstName: string = ''
  // ownerMiddleName: string = ''
  // ownerLastName: string = ''
  // ownerCompanyName: string = ''
  // ownerIdNo: string = ''
  // ownerIdType: string = ''
  // ownerPhoneNo: string = ''
  // ownerEmail: string = ''
  // ownerAddress: string = ''

  // Agent Information
  agentName: string = ''
  agentAddress: string = ''
  agentPhoneNo: string = ''
  agentEmail: string = ''
  tformNumber: string = ''

  // Vehicle or Equipment Information
  // registrationNo: string = ''
  // chasisNo: string = ''
  leftFrontLamp: string = 'YES'
  rightFrontLamp: string = 'YES'
  leftRearLamp: string = 'YES'
  rightRearLamp: string = 'YES'
  leftSideMirror: string = 'YES'
  rightSideMirror: string = 'YES'
  leftWiper: string = 'YES'
  rightWiper: string = 'YES'
  backWiper: string = 'YES'
  fuelCap: string = 'YES'
  spareTire: string = 'YES'
  battery: string = 'YES'
  starter: string = 'YES'
  aerial: string = 'YES'
  wheelCap: string = 'YES'
  roundMirror: string = 'YES'
  tireIndicator: string = 'YES'
  deviceStatus: string = 'ATTACHED'

  // cardNo : string = ''

  vehicleEquipmentCategory: string = 'IN-TRANSIT'

  billingType: string = 'DAILY'
  billingAmount: number = 0
  //image: Byte[]

  status: string = "PENDING"

  // Foreign keys
  // parkingId: any = ''
  vehicleEquipmentTypeId: any = ''
  // vehicleEquipmentTypeName : string = ''
  // branchId: any = ''
  // companyId: any = ''

  parkingZoneName: string = ''

  hasKeys: string = 'YES'

  // Inspection: the parking exists only once the signed inspection is submitted
  parkingStatus: string = ''
  interiorDetails: string = ''
  bodyCondition: string = ''
  // Start at New / Available, like the checklist starts at Yes; empty on an older inspection until chosen
  tyreConditions = TYRE_CONDITIONS
  accessoryChoices = ACCESSORIES
  tyreCondition: string = 'NEW'
  accessories: string = 'AVAILABLE'
  // How many tracking devices are attached, when Device Status is ATTACHED
  deviceCount: number | null = null
  // The attached tracking devices' reference numbers (several separated by commas)
  deviceReference: string = ''
  inspectorSignature: string | null = null
  driverSignature: string | null = null
  // Shown under the inspector's signature once signed; the driver's name comes later, from the registrar
  userName: string = localStorage.getItem('user-name') ?? ''
  // The signatures already given, shown when an inspection is opened again
  inspectionSignatures: IParkingSignature[] = []

  // Registration, entered on the same form (two-step flow: inspection + registration, then check-in)
  driverName: string = ''
  driverPhoneNo: string = ''
  driverIdType: string = ''
  driverIdNo: string = ''
  parkingSlotNo: number | null = null
  // The zone and slot the vehicle already holds when it is opened again, so they stay selectable
  originalZoneName: string = ''
  originalSlotNo: number | null = null
  // Active zones that still have space
  availableZones: IAvailableZone[] = []



  /**Collections */
  parkings: IParking[] = []

  // vehicleEquipmentTypes  : IVehicleEquipmentType[] = []

  parkingZones: IParkingZone[] = []












  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private router: Router,
    private msg: MsgBoxService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    //this.getAllActiveVehicleEquipments()
    this.getAllCompanyActiveVehicleEquipmentTypes()
    this.getAllBranchActiveParkingZones()
    //this.getAllVehicleEquipmentChasisNos()

    this.checkGivenPrivileges()
  }



  // async getAllActiveVehicleEquipments() {
  //   let options = {
  //     headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
  //   }
  //   this.vehicleEquipments = []

  //   await this.http.get<IVehicleEquipment[]>(API_URL + '/vehicle_equipments/get_all_active', options)
  //     .toPromise()
  //     .then(
  //       data => {
  //         var sn = 1
  //         data?.forEach(element => {
  //           element.sn = sn
  //           this.vehicleEquipments.push(element)
  //           sn = sn + 1
  //         })
  //         console.log(data)
  //       }
  //     )
  // }

  async get(id: any) {

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IVehicleEquipment>(API_URL + '/vehicle_equipments/get?id=' + id, options)
      .toPromise()
      .then(
        data => {
          this.showVehicleEquipmentData(data!)
          console.log(data)
        }
      )
  }


  showParking: boolean = false

  async searchVehicleEquipmentByChasisNo(chasisNo: string) {

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IVehicleEquipment>(API_URL + '/vehicle_equipments/get_by_chasis_no?chasis_no=' + chasisNo, options)
      .toPromise()
      .then(
        data => {
          this.showVehicleEquipmentData(data!)
          console.log(data)
          if (data!.parkingId != null) {
            this.showParking = true
            this.getParking(data!.parkingId)
          } else {
            this.showParking = false
          }
        }
      )
  }

  async searchVehicleEquipmentById(id: any) {

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IVehicleEquipment>(API_URL + '/vehicle_equipments/get_by_id?id=' + id, options)
      .toPromise()
      .then(
        data => {
          this.showVehicleEquipmentData(data!)
          console.log(data)
          if (data!.parkingId != null) {
            this.showParking = true
            this.getParking(data!.parkingId)
          } else {
            this.showParking = false
          }
        }
      )
    // Parking: get_by_id does not say whether the vehicle is in the yard. A vehicle already inspected, registered or
    // checked in opens that parking (as from the Vehicle List) instead of a new inspection that would be refused
    if (this.currentService === 'Parking' && this.chasisNo && !this.parkingId) {
      await this.http.get<IVehicleEquipment>(API_URL + '/vehicle_equipments/get_by_chasis_no?chasis_no=' + encodeURIComponent(this.chasisNo), options)
        .toPromise()
        .then(async data => {
          if (data?.parkingId != null) {
            this.showParking = true
            await this.getParking(data.parkingId)
          }
        })
        .catch(error => console.log(error))
    }
  }


  chasisNos: String[] = []
  async getAllVehicleEquipmentChasisNos() {

    if (this.chasisNos.length > 0) {
      return
    }

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    this.chasisNos = []
    await this.http.get<string[]>(API_URL + '/vehicle_equipments/get_chasis_nos', options)
      .toPromise()
      .then(
        data => {
          this.chasisNos = data!
          console.log(data)
        }
      )
  }


  sendToParking(id: any) {
    if (this.parkingId === null) {
      // send to parking
      this.saveParking()
    } else {
      // already sent to parking
    }
  }

  async getAllCompanyActiveVehicleEquipmentTypes() {
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    this.vehicleEquipmentTypes = []

    await this.http.get<IVehicleEquipmentType[]>(API_URL + '/vehicle_equipment_types/get_all_company_active', options)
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




  showVehicleEquipmentData(data: IVehicleEquipment) {
    this.id = data.id
    this.no = data.no
    // The placeholder owner (a vehicle never registered) is shown as empty
    const pendingOwner = isOwnerPending(data.ownerFirstName, data.ownerLastName)
    this.ownerFirstName = pendingOwner ? '' : data.ownerFirstName
    this.ownerMiddleName = data.ownerMiddleName
    this.ownerLastName = pendingOwner ? '' : data.ownerLastName
    this.ownerCompanyName = data.ownerCompanyName
    this.ownerIdNo = data.ownerIdNo
    this.ownerIdType = data.ownerIdType
    this.ownerPhoneNo = data.ownerPhoneNo
    this.ownerEmail = data.ownerEmail
    this.ownerAddress = data.ownerAddress
    this.registrationNo = data.registrationNo
    this.chasisNo = data.chasisNo
    this.cardNo = data.cardNo
    this.vehicleEquipmentName = data.vehicleEquipmentName
    this.vehicleEquipmentColor = data.vehicleEquipmentColor
    this.vehicleEquipmentTypeName = data.vehicleEquipmentTypeName

    this.tformNumber = data.tformNumber

    this.agentName = data.agentName
    this.agentPhoneNo = data.agentPhoneNo
    this.agentEmail = data.agentEmail
    this.agentAddress = data.agentAddress

    // The vehicle record gives '1' or '0'; the form uses ATTACHED / NOT-ATTACHED
    this.deviceStatus = (data.deviceStatus as any) == '1' || (data.deviceStatus as any) === true ? 'ATTACHED' : 'NOT-ATTACHED'
    this.active = data.active
    this.companyId = data.companyId
    this.companyName = data.companyName
    this.branchId = data.branchId

    this.comments = data.comments

    this.parkingId = data!.parkingId



    console.log(data)
  }


  clear() {
    this.id = null
    this.no = ''

    this.ownerFirstName = ''
    this.ownerMiddleName = ''
    this.ownerLastName = ''
    this.ownerCompanyName = ''
    this.ownerIdNo = ''
    this.ownerIdType = ''
    this.ownerPhoneNo = ''
    this.ownerEmail = ''
    this.ownerAddress = ''
    this.registrationNo = ''
    this.chasisNo = ''
    this.cardNo = ''
    this.vehicleEquipmentName = ''
    this.vehicleEquipmentColor = ''
    this.vehicleEquipmentTypeName = ''
    this.active = ''

    this.tformNumber = ''

    this.agentName = ''
    this.agentPhoneNo = ''
    this.agentEmail = ''
    this.agentAddress = ''

    this.companyId = ''
    this.companyName = ''
    this.branchId = ''
    this.branchName = ''
    this.hasKeys = 'YES'

    this.comments = ''
    this.deviceStatus = 'ATTACHED'
  }

  setNewMode() {
    this.clearParkingData()
    this.clear()
    this.mode = 'new'
    if (this.currentService === 'Parking') this.getAvailableZones()


  }

  // After an inspection is submitted or updated the form goes away, leaving only the buttons on top
  closeForm() {
    this.clearParkingData()
    this.clear()
    this.mode = ''
  }

  setExistingMode() {
    this.clearParkingData()
    this.clear()
    this.mode = 'existing'
    // A new search starts empty (the box kept the last chassis, and typing added to it)
    clearTimeout(this.searchTimer)
    this.searchTerm = ''
    this.filteredVehicleEquipments = []
    if (this.currentService === 'Parking') this.getAvailableZones()
  }

  async getAvailableZones() {
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IAvailableZone[]>(API_URL + '/parking_zones/get_all_branch_available', options)
      .toPromise()
      .then(data => this.availableZones = data ?? [])
      .catch(error => console.log(error))
  }

  // The zones to choose from: those with space, plus the zone the vehicle already holds
  // Built again only when the zones or the vehicle's own zone change: a new list on every check re-creates the
  // <option>s, and the select then shows "Select zone" although a zone is chosen
  private zoneOptionsFor: [IAvailableZone[], string] | null = null
  private zoneOptionsCache: { name: string, label: string }[] = []
  zoneOptions(): { name: string, label: string }[] {
    if (this.zoneOptionsFor && this.zoneOptionsFor[0] === this.availableZones && this.zoneOptionsFor[1] === this.originalZoneName) return this.zoneOptionsCache
    this.zoneOptionsFor = [this.availableZones, this.originalZoneName]
    this.zoneOptionsCache = this.buildZoneOptions()
    return this.zoneOptionsCache
  }
  trackByName = (_: number, option: { name: string }) => option.name
  private buildZoneOptions(): { name: string, label: string }[] {
    const options = this.availableZones.map(zone => ({ name: zone.name, label: zone.freeSlots ? zone.name + ' (' + zone.freeSlots + ' free)' : zone.name }))
    if (this.originalZoneName && !options.some(o => o.name === this.originalZoneName)) {
      options.unshift({ name: this.originalZoneName, label: this.originalZoneName + ' (current)' })
    }
    return options
  }

  // The free slots of the chosen zone, plus the vehicle's own slot while it stays in its zone; none for a zone without slots
  slotOptions(): number[] {
    const slots = [...(this.availableZones.find(zone => zone.name === this.parkingZoneName)?.freeSlotNos ?? [])]
    if (this.parkingZoneName === this.originalZoneName && this.originalSlotNo && !slots.includes(this.originalSlotNo)) {
      slots.push(this.originalSlotNo)
    }
    return slots.sort((a, b) => a - b)
  }

  zoneChanged() {
    this.parkingSlotNo = this.parkingZoneName === this.originalZoneName ? this.originalSlotNo : null
  }




  async getParking(id: any) {

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IParking>(API_URL + '/parkings/get?id=' + id, options)
      .toPromise()
      .then(
        data => {
          this.showParkingData(data!)
          console.log(data)
        }
      )
  }

  showParkingData(data: IParking) {
    this.parkingId = data?.id;
    this.parkingNo = data!.no;
    // The placeholder owner is shown as empty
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
    this.deviceStatus = data?.deviceStatus == true ? 'ATTACHED' : 'NOT-ATTACHED'
    this.vehicleEquipmentTypeName = data!.vehicleEquipmentTypeName,
      this.vehicleEquipmentColor = data!.vehicleEquipmentColor,
      this.hasKeys = data!.hasKeys == true ? 'YES' : 'NO'

    this.vehicleEquipmentName = data!.vehicleEquipmentName,

      this.vehicleEquipmentCategory = data!.vehicleEquipmentCategory

    this.parkingZoneName = data!.parkingZoneName,
      this.cardNo = data!.cardNo

    this.comments = data!.comments

    this.billingType = data!.billingType

    this.parkingStatus = data!.status
    this.driverName = data!.driverName ?? ''
    this.driverPhoneNo = data!.driverPhoneNo ?? ''
    this.driverIdType = data!.driverIdType ?? ''
    this.driverIdNo = data!.driverIdNo ?? ''
    this.parkingZoneName = data!.parkingZoneName ?? ''
    this.parkingSlotNo = data!.parkingSlotNo ? Number(data!.parkingSlotNo) : null
    this.originalZoneName = this.parkingZoneName
    this.originalSlotNo = this.parkingSlotNo
    this.interiorDetails = data!.interiorDetails ?? ''
    this.bodyCondition = data!.bodyCondition ?? ''
    this.tyreCondition = data!.tyreCondition ?? ''
    this.accessories = data!.accessories ?? ''
    this.inspectorSignature = null
    this.driverSignature = null
    this.deviceCount = data!.deviceCount ? Number(data!.deviceCount) : null
    this.deviceReference = data!.deviceReference ?? ''
    this.getInspection(data!.id)
  }

  // The signatures of the opened parking
  async getInspection(id: any) {
    this.inspectionSignatures = []
    if (id === null || id === undefined || id === '') return
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IParkingInspection>(API_URL + '/parkings/get_inspection?id=' + id, options)
      .toPromise()
      .then(
        data => {
          this.inspectionSignatures = (data?.signatures ?? []).filter(s => s.stage === 'INSPECTION')
        }
      )
      .catch(error => console.log(error))
  }

  // The condition checklist: left and right items, then single items (each 'YES' present or 'NO' missing/damaged)
  checklistPairs = [
    { label: 'Front Lamps', left: 'leftFrontLamp', right: 'rightFrontLamp' },
    { label: 'Rear Lamps', left: 'leftRearLamp', right: 'rightRearLamp' },
    { label: 'Side Mirrors', left: 'leftSideMirror', right: 'rightSideMirror' },
    { label: 'Wipers', left: 'leftWiper', right: 'rightWiper' },
  ]
  checklistSingles = [
    { label: 'Back Wiper', key: 'backWiper' },
    { label: 'Fuel Cap', key: 'fuelCap' },
    { label: 'Spare Tyre', key: 'spareTire' },
    { label: 'Battery', key: 'battery' },
    { label: 'Starter', key: 'starter' },
    { label: 'Aerial', key: 'aerial' },
    { label: 'Wheel Cap', key: 'wheelCap' },
    { label: 'Round Mirror', key: 'roundMirror' },
    { label: 'Tyre Indicator', key: 'tireIndicator' },
  ]

  flag(key: string): string {
    return (this as any)[key]
  }

  setFlag(key: string, value: 'YES' | 'NO') {
    (this as any)[key] = value
  }
  markAllPresent() {
    this.checklistPairs.flatMap(p => [p.left, p.right]).concat(this.checklistSingles.map(s => s.key)).forEach(key => this.setFlag(key, 'YES'))
  }

  colourLabel = colourLabel
  colourSwatch = colourSwatch

  idTypes = ['NATIONAL ID', 'VOTER ID', 'PASSPORT', 'DRIVING LICENCE', 'LETTER', 'VISA', 'NONE']

  // The colours with a swatch, as on the maintenance form; a colour saved earlier that is not in the list still shows
  // (kept as the same array while the colour is unchanged, so the dropdown is not rebuilt on every check)
  private colourItemsFor = ''
  private colourItemsCache : IVehicleColour[] = VEHICLE_COLOURS
  get colourItems() : IVehicleColour[] {
    const current = this.vehicleEquipmentColor?.trim() ?? ''
    if (!current || VEHICLE_COLOURS.some(c => c.value === current)) return VEHICLE_COLOURS
    if (this.colourItemsFor !== current) {
      this.colourItemsFor = current
      this.colourItemsCache = VEHICLE_COLOURS.concat([{ value: current, label: colourLabel(current), swatch: colourSwatch(current) }])
    }
    return this.colourItemsCache
  }

  // Cancel leaves the form: back to the list the vehicle is on (a new one goes to the Vehicle List)
  cancelParkingForm() {
    this.setListMode(this.parkingStatus === 'PENDING' ? 'PENDING' : 'REGISTERED')
  }

  missingCount(): number {
    const keys = this.checklistPairs.flatMap(p => [p.left, p.right]).concat(this.checklistSingles.map(s => s.key))
    return keys.filter(key => this.flag(key) === 'NO').length
  }

  // What the inspection still lacks, or '' when it can be submitted
  inspectionProblem(): string {
    // In the order of the form: owner, driver, vehicle, inspection, parking, signatures
    if (!this.ownerFirstName?.trim() || !this.ownerLastName?.trim()) return "Owner's first and last name are required"
    if (!this.driverName?.trim()) return 'Driver name is required'
    if (!this.vehicleEquipmentTypeName) return 'Vehicle type is required'
    if (this.vehicleEquipmentCategory !== 'IN-TRANSIT' && this.vehicleEquipmentCategory !== 'LOCAL') return 'Select the category'
    if (!this.chasisNo?.trim()) return 'Chassis number is required'
    if (this.deviceStatus === 'ATTACHED' && !(this.deviceCount && this.deviceCount >= 1)) return 'Enter the number of tracking devices attached'
    if (this.deviceStatus === 'ATTACHED' && this.isNewInspection() && !this.deviceReference.trim()) return 'Enter the device reference'
    if (!this.bodyCondition?.trim()) return 'Body condition is required'
    if (!this.parkingZoneName) return 'Select the parking zone'
    if (this.slotOptions().length > 0 && !this.parkingSlotNo) return 'Select the parking slot'
    if (this.isNewInspection()) {
      if (!this.inspectorSignature) return 'Inspector signature is required'
      if (!this.driverSignature) return 'Driver signature is required'
    }
    return ''
  }

  vehicleList: IParking[] = []
  vehicleListTotal: number = 0
  vehicleListPage: number = 1
  vehicleListSize: number = 10
  vehicleListSearch: string = ''
  vehicleListTimer: any = null
  // REGISTERED for the vehicles awaiting check-in (Vehicle List), PENDING for those awaiting registration
  vehicleListStatus: string = 'REGISTERED'

  setListMode(status: string) {
    this.clearParkingData()
    this.clear()
    this.mode = 'list'
    this.vehicleListStatus = status
    this.vehicleListPage = 1
    this.loadVehicleList()
  }

  async loadVehicleList() {
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IPage<IParking>>(API_URL + '/parkings/get_all_pending_or_checked_in_page?'
        + pageParams(this.vehicleListPage, this.vehicleListSize, this.vehicleListSearch) + '&status=' + this.vehicleListStatus, options)
      .toPromise()
      .then(data => {
        this.vehicleList = data?.content ?? []
        this.vehicleListTotal = data?.totalElements ?? 0
      })
      .catch(error => this.msg.showErrorMessage(error, 'Error'))
  }

  searchVehicleList() {
    clearTimeout(this.vehicleListTimer)
    this.vehicleListTimer = setTimeout(() => {
      this.vehicleListPage = 1
      this.loadVehicleList()
    }, 300)
  }

  vehicleListPages(): number {
    return Math.max(1, Math.ceil(this.vehicleListTotal / this.vehicleListSize))
  }

  goToVehicleListPage(page: number) {
    if (page < 1 || page > this.vehicleListPages()) return
    this.vehicleListPage = page
    this.loadVehicleList()
  }

  ownerPending(parking: IParking): boolean {
    return isOwnerPending(parking.ownerFirstName, parking.ownerLastName)
  }

  // Opens a vehicle in the form below, to view or edit its inspection and registration (a vehicle inspected under
  // the old flow, still awaiting registration, is registered from here)
  async openFromVehicleList(parking: IParking) {
    this.clearParkingData()
    this.clear()
    this.mode = ''
    await this.getAvailableZones()
    await this.getParking(parking.id)
    this.id = parking.vehicleEquipmentId
  }

  // No parking yet: submitting creates it with its signatures
  isNewInspection(): boolean {
    return this.parkingId === null || this.parkingId === undefined || this.parkingId === ''
  }

  clearParkingData() {
    this.showParking = false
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
    this.leftFrontLamp = 'YES'
    this.rightFrontLamp = 'YES'
    this.leftRearLamp = 'YES'
    this.rightRearLamp = 'YES'
    this.leftSideMirror = 'YES'
    this.rightSideMirror = 'YES'
    this.leftWiper = 'YES'
    this.rightWiper = 'YES'
    this.backWiper = 'YES'
    this.fuelCap = 'YES'
    this.spareTire = 'YES'
    this.battery = 'YES'
    this.starter = 'YES'
    this.aerial = 'YES'
    this.wheelCap = 'YES'
    this.roundMirror = 'YES'
    this.tireIndicator = 'YES'
    this.deviceStatus = 'ATTACHED'
    this.vehicleEquipmentTypeName = ''
    this.hasKeys = 'YES'

    this.comments = ''



    this.vehicleEquipmentCategory = 'IN-TRANSIT'

    this.vehicleEquipmentName = ''
    this.vehicleEquipmentColor = ''

    this.parkingZoneName = ''

    this.billingType = 'DAILY'

    this.parkingStatus = ''
    this.interiorDetails = ''
    this.bodyCondition = ''
    this.tyreCondition = 'NEW'
    this.accessories = 'AVAILABLE'
    this.deviceCount = null
    this.deviceReference = ''
    this.inspectorSignature = null
    this.driverSignature = null
    this.inspectionSignatures = []
    this.driverName = ''
    this.driverPhoneNo = ''
    this.driverIdType = ''
    this.driverIdNo = ''
    this.parkingSlotNo = null
    this.originalZoneName = ''
    this.originalSlotNo = null
  }



  public async saveParking() {
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    var parking = {
      id: this.parkingId,
      no: this.parkingNo,
      vehicleEquipmentId: this.id,
      ownerFirstName: this.ownerFirstName,
      ownerMiddleName: this.ownerMiddleName,
      ownerLastName: this.ownerLastName,
      ownerCompanyName: this.ownerCompanyName,
      ownerIdNo: this.ownerIdNo,
      ownerIdType: this.ownerIdType,
      ownerPhoneNo: this.ownerPhoneNo,
      ownerEmail: this.ownerEmail,
      ownerAddress: this.ownerAddress,

      parkingZoneName: this.parkingZoneName,

      // Agent Information
      agentName: this.agentName,
      agentAddress: this.agentAddress,
      agentPhoneNo: this.agentPhoneNo,
      agentEmail: this.agentEmail,
      tformNumber: this.tformNumber,

      billingType: this.billingType,

      billingAmount: this.billingAmount,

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
      deviceStatus: this.deviceStatus === 'ATTACHED' ? 1 : 0,
      vehicleEquipmentTypeName: this.vehicleEquipmentTypeName,
      hasKeys: this.hasKeys === 'YES' ? 1 : 0,

      comments: this.comments,

      vehicleEquipmentCategory: this.vehicleEquipmentCategory,

      vehicleEquipmentName: this.vehicleEquipmentName,

      vehicleEquipmentColor: this.vehicleEquipmentColor,

      cardNo: this.cardNo,

      billintType: this.billingType,

      // Inspection
      interiorDetails: this.interiorDetails,
      bodyCondition: this.bodyCondition,
      // Left empty (an older inspection) keeps what is saved
      tyreCondition: this.tyreCondition || null,
      accessories: this.accessories || null,
      deviceCount: this.deviceStatus === 'ATTACHED' ? this.deviceCount : null,
      deviceReference: this.deviceStatus === 'ATTACHED' ? this.deviceReference : null,
      // Registration on the same form: the vehicle is REGISTERED (awaiting check-in) once saved
      includesRegistration: true,
      parkingSlotNo: this.parkingSlotNo,
      driverName: this.driverName,
      driverPhoneNo: this.driverPhoneNo,
      driverIdType: this.driverIdType,
      driverIdNo: this.driverIdNo,
      // Signatures are given once, when the inspection is first submitted
      inspectorSignature: this.isNewInspection() ? this.inspectorSignature : null,
      driverSignature: this.isNewInspection() ? this.driverSignature : null
    }

    const problem = this.inspectionProblem()
    if (problem !== '') {
      this.msg.showErrorMessage3(problem)
      return
    }

    if (this.isNewInspection()) {
      /**Submit the inspection: the vehicle then waits for registration */
      await this.http.post<IParking>(API_URL + '/parkings/create', parking, options)
        .toPromise()
        .then(
          data => {
            console.log(data)

            this.msg.showSuccessMessage('Inspected and registered. ' + data!.no + ' is waiting for check-in.')

            this.closeForm()
          }

        )
        .catch(
          error => {
            console.log(error)
            this.msg.showErrorMessage(error, 'Error')
          }
        )
    } else {
      /**Update an exiisting parking */
      await this.http.post<IParking>(API_URL + '/parkings/update', parking, options)
        .toPromise()
        .then(
          data => {
            this.showParkingData(data!)

            console.log(data)

            // this.getAllPendingOrCheckedInParkings()

            this.msg.showSuccessMessage('Saved. ' + data!.no + ' is registered and waiting for check-in.')

            this.closeForm()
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

  async getAllBranchActiveParkingZones() {
    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    this.parkingZones = []

    await this.http.get<IParkingZone[]>(API_URL + '/parking_zones/get_all_branch_active', options)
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


  onOptionSelected(option: string) {
    console.log('Selected:', option);
  }

  onInputChanged(value: string) {
    console.log('Input changed:', value);
  }


  grant(privileges: string[]): boolean {
    return this.auth.grant(privileges); // Adjust return value based on logic
  }

  // Vehicle Register is the parking inspection and registration only: maintenance vehicles are received on
  // Reception › Maintenance, so there is no service to choose. Inspecting (PKNG-INSPECT) also opens it.
  checkGivenPrivileges(){
    if(this.auth.checkPrivilege('PKNG-ACCESS') || this.auth.checkPrivilege('PKNG-INSPECT')){
      this.currentService = 'Parking'
      this.currentServiceSelected = true
      this.isServicesAllowed = true
    }else{
      this.currentService = null
      this.currentServiceSelected = false
      this.isServicesAllowed = false
    }
  }

  // currentService : any = null
  // currentServiceSelected : boolean = false


  searchTerm: string = '';
    filteredVehicleEquipments: IVehicleEquipment[] = [];
    selectedVehicleEquipment: IVehicleEquipment | null = null;
    isDropdownOpen: boolean = false;
    searchTimer: any = null

    searchProducts(): void {
      const options = {
        headers: new HttpHeaders().set('Authorization', 'Bearer '+this.auth.user.access_token)
      
      }
      this.filteredVehicleEquipments = [];
      clearTimeout(this.searchTimer)
      if (this.searchTerm.trim().length >= 4) {
        // Wait for a short pause in typing before asking the server (each keystroke restarts the wait)
        this.searchTimer = setTimeout(() => {
          this.http
          //await this.http.get<IProduct[]>(API_URL+'/shop_products/get_products_by_shop_containing?product_name_like=' + searchKey + '&shop_id=' + this.shopId , options)
            .get<IVehicleEquipment[]>(API_URL+'/vehicle_equipments/get_vehicle_equipments_chasis_no_containing?chasis_no_like=' + this.searchTerm, options)
            .subscribe(
              (data) => (this.filteredVehicleEquipments = data),
              (error) => console.error('Error fetching products:', error)
            );
        }, 300)
      } else {
        this.filteredVehicleEquipments = [];
      }
    }

    selectProduct(item: IVehicleEquipment): void {
      clearTimeout(this.searchTimer) // a search still waiting would refill the list after the selection
      this.selectedVehicleEquipment = item;
      this.searchTerm = item.chasisNo;
      this.isDropdownOpen = false;
      
      this.searchVehicleEquipmentById(item.id)
      this.filteredVehicleEquipments = [];
    }


}
function then(arg0: (data: any) => void): PromiseConstructor {
  throw new Error('Function not implemented.');
}

