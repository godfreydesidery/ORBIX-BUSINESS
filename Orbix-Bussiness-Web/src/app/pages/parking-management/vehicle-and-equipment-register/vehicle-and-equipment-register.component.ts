import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { JwtHelperService } from '@auth0/angular-jwt';
import { NgSelectModule } from '@ng-select/ng-select';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { AuthService } from 'src/app/auth.service';
import { IMaintenance } from 'src/app/domain/maintenance';
import { IParking, IParkingInspection, IParkingSignature, isOwnerPending } from 'src/app/domain/parking';
import { SignaturePadComponent } from 'src/app/common/components/signature-pad/signature-pad.component';
import { MaintenanceHistoryComponent } from 'src/app/common/components/maintenance-history/maintenance-history.component';
import { IParkingZone } from 'src/app/domain/parking-zone';
import { IVehicleEquipment } from 'src/app/domain/vehicle-equipment';
import { IVehicleEquipmentType } from 'src/app/domain/vehicle-equipment-type';
import { Byte } from 'src/custom-packages/util';
import { environment } from 'src/environments/environment';
import { trackById } from 'src/app/common/utils/track-by-id';
import { IPage } from 'src/app/domain/page';
import { pageParams } from 'src/app/common/utils/page-params';

const API_URL = environment.apiUrl;

@Component({
  selector: 'az-vehicle-and-equipment-register',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgSelectModule,
    SignaturePadComponent,
    MaintenanceHistoryComponent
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

    this.checkGivenPrivileges(['PKNG-ACCESS', 'MTNC-ACCESS'])

    // Back from Maintenance History: show the same vehicle again in Existing mode, then take the id out of the address
    const existing = this.route.snapshot.queryParamMap.get('existing')
    if (existing) {
      this.setExistingMode()
      this.searchVehicleEquipmentById(existing).then(() => this.searchTerm = this.chasisNo ?? '')
      this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true })
    }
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

  saveForParking() {
    this.save('PARKING')
  }
  saveForMaintenance() {
    this.save('MAINTENANCE')
  }


  public async save(service: string) {

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }

    if (!(service === 'PARKING' || service === 'MAINTENANCE')) {
      this.msg.showErrorMessage3('Service not specified')
      return
    }

    var vehicleEquipment = {
      id: this.id,
      no: this.no,
      ownerFirstName: this.ownerFirstName,
      ownerMiddleName: this.ownerMiddleName,
      ownerLastName: this.ownerLastName,
      ownerCompanyName: this.ownerCompanyName,
      ownerIdNo: this.ownerIdNo,
      ownerIdType: this.ownerIdType,
      ownerPhoneNo: this.ownerPhoneNo,
      ownerEmail: this.ownerEmail,
      ownerAddress: this.ownerAddress,
      registrationNo: this.registrationNo,
      chasisNo: this.chasisNo,
      cardNo: this.cardNo,
      vehicleEquipmentTypeName: this.vehicleEquipmentTypeName,
      vehicleEquipmentColor: this.vehicleEquipmentColor,
      vehicleEquipmentName: this.vehicleEquipmentName,
      active: this.active,
      companyId: this.companyId,
      companyName: this.companyName,
      branchId: this.branchId,
      comments: this.comments,
      hasKeys: this.hasKeys === 'YES' ? 1 : 0,
      tformNumber: this.tformNumber,

      agentName: this.agentName,
      agentPhoneNo: this.agentPhoneNo,
      agentEmail: this.agentEmail,
      agentAddress: this.agentAddress,
      deviceStatus: this.deviceStatus === 'YES' ? 1 : 0,

      service: service,
    }


    // For parking the owner is entered at registration
    if (service !== 'PARKING' && this.ownerIdType != 'NONE' && this.ownerIdType === '') {
      this.msg.showErrorMessage3('ID No is required')
    }
    if (service !== 'PARKING' && this.ownerPhoneNo === '') {
      this.msg.showErrorMessage3('Phone No is required')
    }

    if (this.id == null) {

      await this.http.post<IVehicleEquipment>(API_URL + '/vehicle_equipments/create', vehicleEquipment, options)
        .toPromise()
        .then(
          data => {
            console.log(data)
            this.showVehicleEquipmentData(data!)
            // this.getAllActiveVehicleEquipments()

            if (service === 'PARKING') {
              this.msg.showSuccessMessage('Vehicle registered. Complete the inspection below, sign and submit it.')
            } else {
              this.msg.showSuccessMessage('Saved Successfully')
            }

            if (data!.parkingId != null) {
              this.getParking(data!.parkingId)
            } else if (data!.maintenanceId != null) {
              this.getMaintenance(data!.maintenanceId)
            }

            this.mode = ''


          }
        )
        .catch(
          error => {
            console.log(error)
            this.msg.showErrorMessage(error, 'Error')
          }
        )

    } else {

      await this.http.post<IVehicleEquipment>(API_URL + '/vehicle_equipments/update', vehicleEquipment, options)
        .toPromise()
        .then(
          data => {
            console.log(data)
            this.showVehicleEquipmentData(data!)
            this.msg.showSuccessMessage('Updated Successfully')

            if (data!.parkingId != null) {
              this.getParking(data!.parkingId)
            } else if (data!.maintenanceId != null) {
              this.getMaintenance(data!.maintenanceId)
            }

            this.mode = ''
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
    this.ownerFirstName = data.ownerFirstName
    this.ownerMiddleName = data.ownerMiddleName
    this.ownerLastName = data.ownerLastName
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

  async getMaintenance(id: any) {

    let options = {
      headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
    }
    await this.http.get<IMaintenance>(API_URL + '/maintenances/get?id=' + id, options)
      .toPromise()
      .then(
        data => {
          this.showMaintenanceData(data!)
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
    this.interiorDetails = data!.interiorDetails ?? ''
    this.bodyCondition = data!.bodyCondition ?? ''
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

  missingCount(): number {
    const keys = this.checklistPairs.flatMap(p => [p.left, p.right]).concat(this.checklistSingles.map(s => s.key))
    return keys.filter(key => this.flag(key) === 'NO').length
  }

  // What the inspection still lacks, or '' when it can be submitted
  inspectionProblem(): string {
    if (!this.chasisNo?.trim()) return 'Chassis number is required'
    if (!this.vehicleEquipmentTypeName) return 'Vehicle type is required'
    if (this.vehicleEquipmentCategory !== 'IN-TRANSIT' && this.vehicleEquipmentCategory !== 'LOCAL') return 'Select the category'
    if (!this.bodyCondition?.trim()) return 'Body condition is required'
    if (this.deviceStatus === 'ATTACHED' && !(this.deviceCount && this.deviceCount >= 1)) return 'Enter the number of tracking devices attached'
    if (this.deviceStatus === 'ATTACHED' && this.isNewInspection() && !this.deviceReference.trim()) return 'Enter the device reference'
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

  // The registrar registers a vehicle on the Parking page, which opens its registration
  registerFromList(parking: IParking) {
    this.router.navigate(['/app/parking-management/parking'], { queryParams: { register: parking.id } })
  }

  // Opens an inspected vehicle in the form below, to view or edit its inspection
  async openFromVehicleList(parking: IParking) {
    this.clearParkingData()
    this.clear()
    this.mode = ''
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
    this.deviceCount = null
    this.deviceReference = ''
    this.inspectorSignature = null
    this.driverSignature = null
    this.inspectionSignatures = []
  }



  showMaintenanceData(data: IMaintenance) {
    this.parkingId = data?.id;
    this.parkingNo = data!.no;
    this.ownerFirstName = data?.ownerFirstName;
    this.ownerMiddleName = data?.ownerMiddleName;
    this.ownerLastName = data?.ownerLastName;
    this.ownerCompanyName = data?.ownerCompanyName;
    this.ownerIdNo = data?.ownerIdNo;
    this.ownerIdType = data?.ownerIdType;
    this.ownerPhoneNo = data?.ownerPhoneNo;
    this.ownerEmail = data?.ownerEmail;
    this.ownerAddress = data?.ownerAddress;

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

    this.cardNo = data!.cardNo

    this.comments = data!.comments
  }

  clearMaintenanceData() {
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

    this.vehicleEquipmentName = ''
    this.vehicleEquipmentColor = ''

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
      deviceCount: this.deviceStatus === 'ATTACHED' ? this.deviceCount : null,
      deviceReference: this.deviceStatus === 'ATTACHED' ? this.deviceReference : null,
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

            this.msg.showSuccessMessage('Inspection submitted. ' + data!.no + ' is waiting for registration.')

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

            this.msg.showSuccessMessage('Inspection updated. The vehicle is waiting for registration.')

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

  // async saveMaintenance() {
  //   let options = {
  //     headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token)
  //   }

  //   var maintenance = {
  //     id: null,
  //     no: null,
  //     vehicleEquipmentId: this.id,
  //     ownerFirstName: this.ownerFirstName,
  //     ownerMiddleName: this.ownerMiddleName,
  //     ownerLastName: this.ownerLastName,
  //     ownerCompanyName: this.ownerCompanyName,
  //     ownerIdNo: this.ownerIdNo,
  //     ownerIdType: this.ownerIdType,
  //     ownerPhoneNo: this.ownerPhoneNo,
  //     ownerEmail: this.ownerEmail,
  //     ownerAddress: this.ownerAddress,

  //     parkingZoneName: this.parkingZoneName,

  //     // Agent Information
  //     agentName: this.agentName,
  //     agentAddress: this.agentAddress,
  //     agentPhoneNo: this.agentPhoneNo,
  //     agentEmail: this.agentEmail,
  //     tformNumber: this.tformNumber,

  //     billingType: this.billingType,

  //     billingAmount: this.billingAmount,

  //     // Vehicle or Equipment Information
  //     registrationNo: this.registrationNo,
  //     chasisNo: this.chasisNo,

  //     leftFrontLamp: this.leftFrontLamp === 'YES' ? 1 : 0,
  //     rightFrontLamp: this.rightFrontLamp === 'YES' ? 1 : 0,
  //     leftRearLamp: this.leftRearLamp === 'YES' ? 1 : 0,
  //     rightRearLamp: this.rightRearLamp === 'YES' ? 1 : 0,
  //     leftSideMirror: this.leftSideMirror === 'YES' ? 1 : 0,
  //     rightSideMirror: this.rightSideMirror === 'YES' ? 1 : 0,
  //     leftWiper: this.leftWiper === 'YES' ? 1 : 0,
  //     rightWiper: this.rightWiper === 'YES' ? 1 : 0,
  //     backWiper: this.backWiper === 'YES' ? 1 : 0,
  //     fuelCap: this.fuelCap === 'YES' ? 1 : 0,
  //     spareTire: this.spareTire === 'YES' ? 1 : 0,
  //     battery: this.battery === 'YES' ? 1 : 0,
  //     starter: this.starter === 'YES' ? 1 : 0,
  //     aerial: this.aerial === 'YES' ? 1 : 0,
  //     wheelCap: this.wheelCap === 'YES' ? 1 : 0,
  //     roundMirror: this.roundMirror === 'YES' ? 1 : 0,
  //     tireIndicator: this.tireIndicator === 'YES' ? 1 : 0,
  //     deviceStatus: this.deviceStatus === 'ATTACHED' ? 1 : 0,
  //     vehicleEquipmentTypeName: this.vehicleEquipmentTypeName,
  //     hasKeys: this.hasKeys === 'YES' ? 1 : 0,

  //     comments: this.comments,

  //     vehicleEquipmentCategory: this.vehicleEquipmentCategory,

  //     vehicleEquipmentName: this.vehicleEquipmentName,

  //     vehicleEquipmentColor: this.vehicleEquipmentColor,

  //     cardNo: this.cardNo,

  //     billintType: this.billingType
  //   }

  //   //console.log(parking)

  //   if (this.parkingId === null || this.parkingId === undefined || this.parkingId === '') {
  //     /**Create new parking */
  //     await this.http.post<IParking>(API_URL + '/maintenances/create', maintenance, options)
  //       .toPromise()
  //       .then(
  //         data => {
  //           this.showParkingData(data!)

  //           console.log(data)

  //           // this.getAllPendingOrCheckedInParkings()

  //           this.msg.showSuccessMessage('Parking created successifully')

  //         }

  //       )
  //       .catch(
  //         error => {
  //           console.log(error)
  //           this.msg.showErrorMessage(error, 'Error')
  //         }
  //       )
  //   } else {
  //     /**Update an exiisting parking */
  //     await this.http.post<IParking>(API_URL + '/parkings/update', parking, options)
  //       .toPromise()
  //       .then(
  //         data => {
  //           this.showParkingData(data!)

  //           console.log(data)

  //           // this.getAllPendingOrCheckedInParkings()

  //           this.msg.showSuccessMessage('Parking updated successifully, Vehicle available for check in')

  //           this.setNewMode()
  //         }

  //       )
  //       .catch(
  //         error => {
  //           console.log(error)
  //           this.msg.showErrorMessage(error, 'Error')
  //         }
  //       )
  //   }
  // }

  sendToMaintenance(){
    this.setNewMode()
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


  selectCurrentService(){
    if(this.currentService === null || this.currentService === ''){
      alert('Please select service')
      return
    }
    this.currentServiceSelected = true
  }

  grant(privileges: string[]): boolean {
    return this.auth.grant(privileges); // Adjust return value based on logic
  }

  checkGivenPrivileges(prevs : string[]){
    var countOfAccess = 0
    var pri = ''
    for(let i = 0; i < prevs.length; i++){
      // Inspecting arriving vehicles (PKNG-INSPECT) also opens the parking service here
      if(this.auth.checkPrivilege(prevs[i]) || (prevs[i] === 'PKNG-ACCESS' && this.auth.checkPrivilege('PKNG-INSPECT'))){
        pri = prevs[i]
        countOfAccess = countOfAccess + 1
      }
    }
    if(countOfAccess > 1){
      this.currentService = null
      this.currentServiceSelected = false
    }else if(countOfAccess === 0){
      this.isServicesAllowed = false
    }else if(countOfAccess === 1){
      if(pri === 'PKNG-ACCESS'){
        this.currentService = 'Parking'
        this.currentServiceSelected = true
      }else if(pri === 'MTNC-ACCESS'){
        this.currentService = 'Maintenance'
        this.currentServiceSelected = true
      }
      this.grant(prevs)
    }
    return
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

