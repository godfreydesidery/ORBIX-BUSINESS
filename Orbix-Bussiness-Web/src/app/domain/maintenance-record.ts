import { ICompanyBankAccount } from './company'

// Reception maintenance: one maintenance with its job card and problems (see RECEPTION_MAINTENANCE_PLAN.md).
// The checklist values come as '1' / '0', as in IMaintenance responses.
export interface IMaintenanceRecord {
    id : string
    sn : number
    no : string
    source : string // RECEPTION or WORKSHOP
    status : string

    ownerFirstName : string
    ownerMiddleName : string
    ownerLastName : string
    ownerCompanyName : string
    ownerIdNo : string
    ownerIdType : string
    ownerPhoneNo : string
    ownerEmail : string
    ownerAddress : string

    registrationNo : string
    chasisNo : string
    cardNo : string
    vehicleEquipmentId : string
    vehicleEquipmentTypeName : string
    vehicleEquipmentColor : string
    comments : string
    hasKeys : string
    deviceStatus : string
    [checklistKey : string] : any

    createdAt : string
    createdBy : string
    checkedInAt : string
    checkedInBy : string
    checkedOutAt : string
    checkedOutBy : string
    lastVisitAt : string // the vehicle's previous maintenance, '' on its first visit
    lastVisitNo : string

    jobCardId : string
    jobCardNo : string
    jobCardStatus : string // PENDING / OPEN / CLOSED
    technicianName : string // every technician on the lines, joined
    closedBy : string
    closedAt : string
    totalAmount : number // billed, paid and due are in TZS
    paidAmount : number
    dueAmount : number
    payStatus : string // NONE / UNPAID / PARTIAL / PAID
    lines : IMaintenanceRecordLine[]
}

export interface IMaintenanceRecordLine {
    id : string
    no : string
    maintenanceIssueTypeName : string
    description : string
    price : number // in currencyCode, as entered
    currencyCode : string
    billedAmount : number // in TZS; 0 without a bill
    noOfDays : number
    technicianName : string
    status : string // PENDING: a draft line, not billed yet; CLOSED: billed
    serviceSpecialist : string
    billNo : string
    payStatus : string
}

// The A4 invoice: the job's bills, what was paid and what is still due, with the company header
export interface IMaintenanceInvoice {
    invoiceNo : string
    invoiceDate : string
    companyName : string
    branchName : string
    physicalAddress : string
    postalAddress : string
    telephone : string
    mobile : string
    email : string
    website : string
    tin : string
    vrn : string
    logo : string
    bankAccounts : ICompanyBankAccount[] // from the company profile, empty when none is set
    customerName : string
    customerCompanyName : string
    customerPhoneNo : string
    customerAddress : string
    maintenanceNo : string
    jobCardNo : string
    chasisNo : string
    registrationNo : string
    vehicleEquipmentTypeName : string
    vehicleEquipmentColor : string
    technicianName : string
    checkedInAt : string
    lines : { sn : number, billNo : string, description : string, amount : number, cost : number, currencyCode : string }[] // amount in TZS, cost in currencyCode
    total : number
    paid : number
    due : number
    payStatus : string // UNPAID / PARTIAL / PAID
    paidAt : string // the last payment, '' when nothing is paid
    preparedBy : string
}
