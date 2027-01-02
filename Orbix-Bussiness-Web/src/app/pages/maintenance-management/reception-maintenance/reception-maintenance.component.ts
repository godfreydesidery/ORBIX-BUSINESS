import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgxPaginationModule } from 'ngx-pagination';
import { MsgBoxService } from '@services/custom/msg-box.service';
import { DataService } from '@services/custom/data.service';
import { printMaintenanceGatePass } from 'src/app/common/utils/maintenance-gate-pass';
import { AuthService } from 'src/app/auth.service';
import { MaintenanceHistoryComponent } from 'src/app/common/components/maintenance-history/maintenance-history.component';
import { CurrencySelectComponent } from 'src/app/common/components/currency-select/currency-select.component';
import { DEFAULT_CURRENCY, ICurrencyAmount, currencyText, totalsByCurrency } from 'src/app/common/utils/currency-totals';
import { pageParams } from 'src/app/common/utils/page-params';
import { trackById } from 'src/app/common/utils/track-by-id';
import { colourLabel, colourSwatch, IVehicleColour, VEHICLE_COLOURS } from 'src/app/common/utils/vehicle-colours';
import { IMaintenanceRecord, IMaintenanceRecordLine } from 'src/app/domain/maintenance-record';
import { IPage } from 'src/app/domain/page';
import { IVehicleEquipment } from 'src/app/domain/vehicle-equipment';
import { IVehicleEquipmentType } from 'src/app/domain/vehicle-equipment-type';
import { environment } from 'src/environments/environment';

const API_URL = environment.apiUrl;

/**
 * Reception › Maintenance (RECEPTION_MAINTENANCE_PLAN.md): reception opens the job for a new or an existing vehicle,
 * can edit it while the job card is open. On the job card each problem (issue, cost, days, technician's name) is saved as a
 * draft line when added; Submit closes the card and sends one bill per line to the cashier. Nothing goes to the technician.
 */
@Component({
  selector: 'az-reception-maintenance',
  standalone: true,
  imports: [CommonModule, FormsModule, NgSelectModule, NgxPaginationModule, MaintenanceHistoryComponent, CurrencySelectComponent],
  templateUrl: './reception-maintenance.component.html',
  styleUrl: './reception-maintenance.component.scss'
})
export class ReceptionMaintenanceComponent implements OnInit {
  trackById = trackById

  // list: the jobs in the yard; form: new, existing or edit; job: one saved job
  mode : 'list' | 'form' | 'job' = 'list'
  formKind : 'new' | 'existing' | 'edit' = 'new'
  saving = false

  // Form
  maintenanceId : string | null = null
  vehicleEquipmentId : string | null = null
  chasisNo = ''
  registrationNo = ''
  vehicleEquipmentTypeName : string | null = null
  vehicleEquipmentColor = ''
  ownerFirstName = ''
  ownerMiddleName = ''
  ownerLastName = ''
  ownerCompanyName = ''
  ownerIdType = ''
  ownerIdNo = ''
  ownerPhoneNo = ''
  ownerEmail = ''
  ownerAddress = ''
  cardNo = ''
  comments = ''
  hasKeys : 'YES' | 'NO' = 'YES'
  deviceStatus : 'ATTACHED' | 'NOT-ATTACHED' = 'NOT-ATTACHED'
  flags : { [key : string] : 'YES' | 'NO' } = {}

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

  // The colours of Vehicle Register, with the same stored values
  colours = VEHICLE_COLOURS

  // A colour saved earlier that is not in the list still shows
  // (kept as the same array while the colour is unchanged, so the dropdown is not rebuilt on every check)
  private colourItemsFor = ''
  private colourItemsCache : IVehicleColour[] = VEHICLE_COLOURS
  get colourItems() : IVehicleColour[] {
    const current = this.vehicleEquipmentColor?.trim() ?? ''
    if (!current || this.colours.some(c => c.value === current)) return this.colours
    if (this.colourItemsFor !== current) {
      this.colourItemsFor = current
      this.colourItemsCache = this.colours.concat([{ value: current, label: this.colourLabel(current), swatch: this.colourSwatch(current) }])
    }
    return this.colourItemsCache
  }

  colourLabel = colourLabel
  colourSwatch = colourSwatch

  // Existing Vehicle search
  searchTerm = ''
  searchResults : IVehicleEquipment[] = []
  searchTimer : any = null

  // The saved job and the entry row of its job card
  job : IMaintenanceRecord | null = null
  entryIssue : string | null = null
  entryCost : number | null = null
  entryCurrency = DEFAULT_CURRENCY
  entryDays : number | null = 1
  entryTechnician = ''

  // Lists
  vehicleEquipmentTypes : IVehicleEquipmentType[] = []
  issueTypes : { id : any, name : string }[] = []
  jobs : IMaintenanceRecord[] = []
  totalJobs = 0
  page = 1
  pageSize = 10
  filterRecords = ''
  jobsRequest = 0

  constructor(private http : HttpClient, private auth : AuthService, private msg : MsgBoxService,
              private route : ActivatedRoute, private router : Router, private data : DataService) {}

  ngOnInit() {
    this.resetChecklist()
    this.loadJobs()
    // Back from Maintenance History: show the same job again, then take the id out of the address
    const id = this.route.snapshot.queryParamMap.get('id')
    if (id) {
      this.openJob(id)
      this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true })
    }
    this.loadVehicleTypes()
    this.loadIssueTypes()
  }

  private get options() {
    return { headers: new HttpHeaders().set('Authorization', 'Bearer ' + this.auth.user.access_token) }
  }

  grant(privileges : string[]) : boolean {
    return this.auth.grant(privileges)
  }

  // ---------------------------------------------------------------- lists

  async loadJobs() {
    const page = this.page
    const request = ++this.jobsRequest
    await this.http.get<IPage<IMaintenanceRecord>>(API_URL + '/maintenances/reception/page?' + pageParams(page, this.pageSize, this.filterRecords), this.options)
      .toPromise()
      .then(data => {
        if (request != this.jobsRequest) return
        const lastPage = Math.max(1, Math.ceil(data!.totalElements / this.pageSize))
        if (page > lastPage) {
          this.page = lastPage
          this.loadJobs()
          return
        }
        let sn = (page - 1) * this.pageSize + 1
        data!.content.forEach(element => element.sn = sn++)
        this.jobs = data!.content
        this.totalJobs = data!.totalElements
      })
      .catch(error => this.msg.showErrorMessage(error, 'Could not load the maintenance jobs'))
  }

  pageChanged(page : number) {
    this.page = page
    this.loadJobs()
  }

  searchJobs() {
    this.page = 1
    this.loadJobs()
  }

  async loadVehicleTypes() {
    await this.http.get<IVehicleEquipmentType[]>(API_URL + '/vehicle_equipment_types/get_all_company_active', this.options)
      .toPromise()
      .then(data => this.vehicleEquipmentTypes = data ?? [])
      .catch(error => console.log(error))
  }

  async loadIssueTypes() {
    await this.http.get<{ id : any, name : string }[]>(API_URL + '/maintenance_issue_types/get_all_company_active', this.options)
      .toPromise()
      .then(data => this.issueTypes = data ?? [])
      .catch(error => console.log(error))
  }

  // ---------------------------------------------------------------- the form

  showList() {
    this.mode = 'list'
    this.job = null
    this.loadJobs()
  }

  newVehicle() {
    this.clearForm()
    this.formKind = 'new'
    this.mode = 'form'
  }

  existingVehicle() {
    this.clearForm()
    this.formKind = 'existing'
    this.mode = 'form'
  }

  editJob() {
    if (!this.job) return
    this.fillForm(this.job)
    this.formKind = 'edit'
    this.mode = 'form'
  }

  cancelForm() {
    if (this.formKind === 'edit' && this.job) {
      this.mode = 'job'
    } else {
      this.showList()
    }
  }

  // In the Existing Vehicle form the details come from the chosen vehicle, so they are shown only once one is chosen
  get formReady() : boolean {
    return this.formKind !== 'existing' || this.vehicleEquipmentId !== null
  }

  searchVehicles() {
    this.searchResults = []
    clearTimeout(this.searchTimer)
    if (this.searchTerm.trim().length < 3) return
    this.searchTimer = setTimeout(() => {
      this.http.get<IVehicleEquipment[]>(API_URL + '/vehicle_equipments/get_vehicle_equipments_chasis_no_containing?chasis_no_like=' + encodeURIComponent(this.searchTerm.trim()), this.options)
        .subscribe({ next: data => this.searchResults = data ?? [], error: error => console.log(error) })
    }, 300)
  }

  async chooseVehicle(item : IVehicleEquipment) {
    clearTimeout(this.searchTimer)
    this.searchResults = []
    this.searchTerm = item.chasisNo || item.registrationNo
    await this.http.get<IVehicleEquipment>(API_URL + '/vehicle_equipments/get_by_id?id=' + item.id, this.options)
      .toPromise()
      .then(data => {
        const v = data ?? item
        this.vehicleEquipmentId = v.id
        this.chasisNo = v.chasisNo ?? ''
        this.registrationNo = v.registrationNo ?? ''
        this.vehicleEquipmentTypeName = v.vehicleEquipmentTypeName || null
        this.vehicleEquipmentColor = v.vehicleEquipmentColor ?? ''
        // A parked vehicle may still carry the placeholder owner until it is registered
        const pending = v.ownerFirstName === 'PENDING' && v.ownerLastName === 'REGISTRATION'
        this.ownerFirstName = pending ? '' : v.ownerFirstName ?? ''
        this.ownerMiddleName = v.ownerMiddleName ?? ''
        this.ownerLastName = pending ? '' : v.ownerLastName ?? ''
        this.ownerCompanyName = v.ownerCompanyName ?? ''
        this.ownerIdType = v.ownerIdType ?? ''
        this.ownerIdNo = v.ownerIdNo ?? ''
        this.ownerPhoneNo = v.ownerPhoneNo ?? ''
        this.ownerEmail = v.ownerEmail ?? ''
        this.ownerAddress = v.ownerAddress ?? ''
      })
      .catch(error => this.msg.showErrorMessage(error, 'Could not load the vehicle'))
    if (this.vehicleEquipmentId) await this.checkInExisting()
  }

  /**
   * An existing vehicle goes straight to its job page: the job already in the yard, or a new one opened from the
   * vehicle's saved details. The form (Edit) is only needed to change them, or when the owner's name is missing.
   */
  private async checkInExisting() {
    const active = await this.http.get<IPage<IMaintenanceRecord>>(API_URL + '/maintenances/reception/page?' + pageParams(1, 50, this.vehicleLabel), this.options)
      .toPromise()
      .then(data => (data?.content ?? []).find(j => this.chasisNo.trim()
        ? (j.chasisNo ?? '').trim().toLowerCase() === this.chasisNo.trim().toLowerCase()
        : !(j.chasisNo ?? '').trim() && (j.registrationNo ?? '').trim().toLowerCase() === this.registrationNo.trim().toLowerCase()))
      .catch(() => undefined)
    if (active) {
      this.msg.showSuccessMessage(this.vehicleLabel + ' is already in the yard: ' + active.no)
      await this.openJob(active.id)
      return
    }
    const problem = this.formProblem()
    if (problem) {
      this.msg.showErrorMessage3(problem + ': complete the details below, then Save')
      return
    }
    if (await this.msg.showConfirmMessageDialog('Check In',
        'Check in ' + this.vehicleLabel + ' (' + (this.vehicleEquipmentTypeName ?? '') + ') for maintenance? Use Edit on the next page to record its condition or change its details.',
        'question', 'Yes, check in', 'No') == false) {
      this.changeVehicle()
      return
    }
    await this.save()
  }

  changeVehicle() {
    this.clearForm()
    this.formKind = 'existing'
  }

  flag(key : string) : 'YES' | 'NO' {
    return this.flags[key] ?? 'YES'
  }

  setFlag(key : string, value : 'YES' | 'NO') {
    this.flags[key] = value
  }

  missingCount() : number {
    return this.checklistKeys().filter(key => this.flag(key) === 'NO').length
  }

  private checklistKeys() : string[] {
    return this.checklistPairs.flatMap(p => [p.left, p.right]).concat(this.checklistSingles.map(s => s.key))
  }

  markAllPresent() {
    this.resetChecklist()
    this.hasKeys = 'YES'
  }

  private resetChecklist() {
    this.flags = {}
    this.checklistKeys().forEach(key => this.flags[key] = 'YES')
  }

  // The vehicle in messages: its chassis number, or its registration number when it has none
  get vehicleLabel() : string {
    return this.chasisNo?.trim() || this.registrationNo?.trim() || ''
  }

  // What the form still lacks, or '' when it can be saved
  formProblem() : string {
    if (!this.chasisNo?.trim() && !this.registrationNo?.trim()) return 'Enter the chassis number or the registration number'
    if (!this.vehicleEquipmentTypeName) return 'Vehicle type is required'
    if (!this.ownerFirstName?.trim() || !this.ownerLastName?.trim()) return "Owner's first and last name are required"
    return ''
  }

  async save() {
    const problem = this.formProblem()
    if (problem) {
      this.msg.showErrorMessage3(problem)
      return
    }
    const body : any = {
      id: this.formKind === 'edit' ? this.maintenanceId : null,
      vehicleEquipmentId: this.formKind === 'existing' ? this.vehicleEquipmentId : null,
      chasisNo: this.chasisNo.trim(),
      registrationNo: this.registrationNo,
      vehicleEquipmentTypeName: this.vehicleEquipmentTypeName,
      vehicleEquipmentColor: this.vehicleEquipmentColor,
      ownerFirstName: this.ownerFirstName,
      ownerMiddleName: this.ownerMiddleName,
      ownerLastName: this.ownerLastName,
      ownerCompanyName: this.ownerCompanyName,
      ownerIdType: this.ownerIdType,
      ownerIdNo: this.ownerIdNo,
      ownerPhoneNo: this.ownerPhoneNo,
      ownerEmail: this.ownerEmail,
      ownerAddress: this.ownerAddress,
      cardNo: this.cardNo,
      comments: this.comments,
      hasKeys: this.hasKeys === 'YES',
      deviceStatus: this.deviceStatus === 'ATTACHED',
    }
    this.checklistKeys().forEach(key => body[key] = this.flag(key) === 'YES')

    const url = this.formKind === 'edit' ? '/maintenances/reception/update' : '/maintenances/reception/create'
    this.saving = true
    await this.http.post<IMaintenanceRecord>(API_URL + url, body, this.options)
      .toPromise()
      .then(data => {
        this.msg.showSuccessMessage(this.formKind === 'edit' ? 'Maintenance updated' : 'Maintenance ' + data!.no + ' opened')
        this.showJob(data!)
      })
      .catch(error => this.msg.showErrorMessage(error, 'Could not save'))
    this.saving = false
  }

  private clearForm() {
    this.maintenanceId = null
    this.vehicleEquipmentId = null
    this.chasisNo = ''
    this.registrationNo = ''
    this.vehicleEquipmentTypeName = null
    this.vehicleEquipmentColor = ''
    this.ownerFirstName = ''
    this.ownerMiddleName = ''
    this.ownerLastName = ''
    this.ownerCompanyName = ''
    this.ownerIdType = ''
    this.ownerIdNo = ''
    this.ownerPhoneNo = ''
    this.ownerEmail = ''
    this.ownerAddress = ''
    this.cardNo = ''
    this.comments = ''
    this.hasKeys = 'YES'
    this.deviceStatus = 'NOT-ATTACHED'
    this.searchTerm = ''
    this.searchResults = []
    this.resetChecklist()
  }

  private fillForm(r : IMaintenanceRecord) {
    this.clearForm()
    this.maintenanceId = r.id
    this.vehicleEquipmentId = r.vehicleEquipmentId || null
    this.chasisNo = r.chasisNo ?? ''
    this.registrationNo = r.registrationNo ?? ''
    this.vehicleEquipmentTypeName = r.vehicleEquipmentTypeName || null
    this.vehicleEquipmentColor = r.vehicleEquipmentColor ?? ''
    this.ownerFirstName = r.ownerFirstName ?? ''
    this.ownerMiddleName = r.ownerMiddleName ?? ''
    this.ownerLastName = r.ownerLastName ?? ''
    this.ownerCompanyName = r.ownerCompanyName ?? ''
    this.ownerIdType = r.ownerIdType ?? ''
    this.ownerIdNo = r.ownerIdNo ?? ''
    this.ownerPhoneNo = r.ownerPhoneNo ?? ''
    this.ownerEmail = r.ownerEmail ?? ''
    this.ownerAddress = r.ownerAddress ?? ''
    this.cardNo = r.cardNo ?? ''
    this.comments = r.comments ?? ''
    this.hasKeys = r.hasKeys === '1' ? 'YES' : 'NO'
    this.deviceStatus = r.deviceStatus === '1' ? 'ATTACHED' : 'NOT-ATTACHED'
    this.checklistKeys().forEach(key => this.flags[key] = r[key] === '0' ? 'NO' : 'YES')
  }

  // ---------------------------------------------------------------- the saved job

  async openJob(id : string) {
    await this.http.get<IMaintenanceRecord>(API_URL + '/maintenances/reception/get?id=' + id, this.options)
      .toPromise()
      .then(data => this.showJob(data!))
      .catch(error => this.msg.showErrorMessage(error, 'Could not load the maintenance'))
  }

  private showJob(record : IMaintenanceRecord) {
    if (this.job?.id !== record.id) this.clearEntry(true)
    this.job = record
    this.mode = 'job'
  }

  get jobOpen() : boolean {
    return this.job?.jobCardStatus === 'OPEN' || this.job?.jobCardStatus === 'PENDING'
  }

  // Draft lines: saved on Add, billed on Submit
  get draftLines() : IMaintenanceRecordLine[] {
    return (this.job?.lines ?? []).filter(l => l.status === 'PENDING')
  }

  get draftTotals() : ICurrencyAmount[] {
    return totalsByCurrency(this.draftLines, l => l.price)
  }

  trackByCurrency = (_ : number, t : { currencyCode : string }) => t.currencyCode

  // The costs of a job in the list as entered, one per currency; nothing billed yet: zero, in the currency of its draft lines
  jobTotals(j : IMaintenanceRecord) : ICurrencyAmount[] {
    const totals = totalsByCurrency(j.lines ?? [], l => l.billNo ? l.price : 0)
    return totals.length ? totals : [{ currencyCode: DEFAULT_CURRENCY, amount: 0 }]
  }

  // Item, then left / right; the single items fill both columns
  checklistRows(r : IMaintenanceRecord) : { label : string, left : boolean, right : boolean | null }[] {
    const rows : { label : string, left : boolean, right : boolean | null }[] = this.checklistPairs.map(p => ({ label: p.label, left: r[p.left] !== '0', right: r[p.right] !== '0' }))
    return rows
      .concat(this.checklistSingles.map(s => ({ label: s.label, left: r[s.key] !== '0', right: null })))
      .concat([{ label: 'Keys', left: r.hasKeys === '1', right: null }])
  }

  // The single items two to a row: [item, item] (the second may be missing)
  checklistSinglePairs(r : IMaintenanceRecord) : { label : string, left : boolean }[][] {
    const singles = this.checklistRows(r).filter(row => row.right === null)
    const out : { label : string, left : boolean }[][] = []
    for (let i = 0; i < singles.length; i += 2) out.push(singles.slice(i, i + 2))
    return out
  }

  checklistMissing(r : IMaintenanceRecord) : number {
    return this.checklistRows(r).reduce((n, row) => n + (row.left ? 0 : 1) + (row.right === false ? 1 : 0), 0)
  }

  private clearEntry(all : boolean) {
    this.entryIssue = null
    this.entryCost = null
    this.entryDays = 1
    // The same technician and currency often serve several problems, so they stay for the next Add
    if (all) {
      this.entryTechnician = ''
      this.entryCurrency = DEFAULT_CURRENCY
    }
  }

  // What Add still lacks, or ''
  entryProblem() : string {
    if (!this.entryIssue) return 'Choose the issue'
    if (!this.entryCost || +this.entryCost <= 0) return 'Enter a cost above zero'
    if (!this.entryDays || +this.entryDays < 1) return 'Days must be 1 or more'
    if (!this.entryTechnician?.trim()) return "Enter the technician's name"
    return ''
  }

  async addProblem() {
    if (!this.job) return
    const problem = this.entryProblem()
    if (problem) {
      this.msg.showErrorMessage3(problem)
      return
    }
    const body = {
      maintenanceId: this.job.id,
      maintenanceIssueTypeName: this.entryIssue,
      price: +(this.entryCost ?? 0),
      currencyCode: this.entryCurrency,
      noOfDays: +(this.entryDays ?? 1),
      technicianName: this.entryTechnician.trim(),
    }
    this.saving = true
    await this.http.post<IMaintenanceRecord>(API_URL + '/maintenances/reception/add_problem', body, this.options)
      .toPromise()
      .then(data => {
        this.clearEntry(false)
        this.showJob(data!)
      })
      .catch(error => this.msg.showErrorMessage(error, 'Could not add the problem'))
    this.saving = false
  }

  async removeProblem(line : IMaintenanceRecordLine) {
    if (await this.msg.showConfirmMessageDialog('Delete', 'Delete ' + line.maintenanceIssueTypeName + ' (' + currencyText([{ currencyCode: line.currencyCode, amount: line.price }]) + ')?',
        'question', 'Yes, delete', 'No') == false) {
      return
    }
    this.saving = true
    await this.http.post<IMaintenanceRecord>(API_URL + '/maintenances/reception/remove_problem', { id: line.id }, this.options)
      .toPromise()
      .then(data => this.showJob(data!))
      .catch(error => this.msg.showErrorMessage(error, 'Could not delete the problem'))
    this.saving = false
  }

  // Submit: closes the job card and sends one bill per line to the cashier
  async closeJobCard() {
    if (!this.job) return
    if (this.draftLines.length === 0) {
      this.msg.showErrorMessage3('Add at least one problem with its cost')
      return
    }
    if (await this.msg.showConfirmMessageDialog('Submit Job Card',
        'Send ' + currencyText(this.draftTotals) + ' to the cashier for ' + this.job.no + '?' + (this.draftTotals.some(t => t.currencyCode !== DEFAULT_CURRENCY) ? ' Costs in other currencies are billed in TZS at the current rate.' : '') + ' The costs can no longer be changed.',
        'question', 'Yes, submit', 'No') == false) {
      return
    }
    this.saving = true
    await this.http.post<IMaintenanceRecord>(API_URL + '/maintenances/reception/close_job_card', { id: this.job.id }, this.options)
      .toPromise()
      .then(data => {
        this.msg.showSuccessMessage('Job card submitted, the bill is with the cashier')
        this.showJob(data!)
      })
      .catch(error => this.msg.showErrorMessage(error, 'Could not submit the job card'))
    this.saving = false
  }

  async reopenJobCard() {
    if (!this.job) return
    if (await this.msg.showConfirmMessageDialog('Reopen Job Card',
        'Reopen ' + this.job.jobCardNo + '? Its unpaid bills are withdrawn from the cashier and the problems can be changed again.',
        'warning', 'Yes, reopen', 'No') == false) {
      return
    }
    this.saving = true
    await this.http.post<IMaintenanceRecord>(API_URL + '/maintenances/reception/reopen_job_card', { id: this.job.id }, this.options)
      .toPromise()
      .then(data => {
        this.msg.showSuccessMessage('Job card reopened')
        this.showJob(data!)
      })
      .catch(error => this.msg.showErrorMessage(error, 'Could not reopen the job card'))
    this.saving = false
  }

  // Check Out: when every bill is fully paid and no problem is left as a draft (or nothing was done at all)
  checkOutProblem(r : IMaintenanceRecord | null) : string {
    if (!r) return ''
    if (r.status !== 'CHECKED-IN') return 'Already ' + (r.status ?? '').toLowerCase()
    if ((r.lines ?? []).some(l => l.status === 'PENDING')) return 'Submit or delete the problems on the job card first'
    if ((r.lines ?? []).length > 0 && r.payStatus !== 'PAID') return 'Check out after the cashier has received full payment'
    return ''
  }

  async checkOut(r : IMaintenanceRecord) {
    const problem = this.checkOutProblem(r)
    if (problem) {
      this.msg.showErrorMessage3(problem)
      return
    }
    const nothingDone = (r.lines ?? []).length === 0
    if (await this.msg.showConfirmMessageDialog('Check Out',
        'Check out ' + (r.chasisNo || r.registrationNo) + ' (' + r.no + ')?' + (nothingDone ? ' No work was recorded on its job card.' : ' The bill of ' + currencyText([{ currencyCode: DEFAULT_CURRENCY, amount: r.totalAmount }]) + ' is fully paid.') + ' It leaves Jobs in the Yard.',
        'question', 'Yes, check out', 'No') == false) {
      return
    }
    this.saving = true
    await this.http.post<IMaintenanceRecord>(API_URL + '/maintenances/reception/check_out', { id: r.id }, this.options)
      .toPromise()
      .then(async data => {
        this.msg.showSuccessMessage((data!.chasisNo || data!.registrationNo) + ' checked out')
        this.showList()
        // The gate pass lets the vehicle leave the yard
        printMaintenanceGatePass(data!, await this.data.getBranchReceiptHeaderWithNoTinAndVrn(data!.no))
      })
      .catch(error => this.msg.showErrorMessage(error, 'Could not check out'))
    this.saving = false
  }

  payLabel(payStatus : string) : string {
    return payStatus === 'NONE' || payStatus === 'NA' ? 'Not billed' : payStatus === 'PAID' ? 'Paid' : payStatus === 'PARTIAL' ? 'Part paid' : 'Waiting for payment'
  }
}
