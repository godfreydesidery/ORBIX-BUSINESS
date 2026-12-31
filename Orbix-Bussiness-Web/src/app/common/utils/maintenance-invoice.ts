import { DEFAULT_CURRENCY, costText } from 'src/app/common/utils/currency-totals';
import { IMaintenanceInvoice } from 'src/app/domain/maintenance-record';

// pdfmake and its fonts are loaded globally (angular.json scripts)
declare var pdfMake: any;

/**
 * Prints the A4 portrait invoice of a maintenance. Before payment it shows the amount due; after a part payment it is
 * marked PARTIALLY PAID with what was paid and the balance; after full payment it is marked PAID with the date paid.
 * Used by Maintenance Billing and Maintenance History.
 */
export function printMaintenanceInvoice(invoice : IMaintenanceInvoice) {
  const paid = invoice.payStatus === 'PAID'
  const partlyPaid = !paid && (invoice.payStatus === 'PARTIAL' || (+invoice.paid > 0 && +invoice.due > 0))
  const money = (value : number) => (+value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const line = (label : string, value : string) => value ? { text : [{ text : label + ': ', bold : true }, value], fontSize : 9 } : null
  const present = (items : any[]) => items.filter(item => item !== null)

  const companyLines = present([
    { text : invoice.companyName, fontSize : 16, bold : true },
    invoice.branchName ? { text : invoice.branchName, fontSize : 9 } : null,
    invoice.physicalAddress ? { text : invoice.physicalAddress, fontSize : 9 } : null,
    invoice.postalAddress ? { text : invoice.postalAddress, fontSize : 9 } : null,
    (invoice.telephone || invoice.mobile) ? { text : 'Tel: ' + [invoice.telephone, invoice.mobile].filter(v => v).join(' / '), fontSize : 9 } : null,
    invoice.email ? { text : 'Email: ' + invoice.email, fontSize : 9 } : null,
    invoice.website ? { text : invoice.website, fontSize : 9 } : null,
    (invoice.tin || invoice.vrn) ? { text : [invoice.tin ? 'TIN: ' + invoice.tin : '', invoice.vrn ? 'VRN: ' + invoice.vrn : ''].filter(v => v).join('    '), fontSize : 9, bold : true } : null,
  ])

  // Where to pay: every bank account of the company profile
  const paymentDetails = (invoice.bankAccounts ?? []).map((account, i) => ({
    stack : present([
      line('Bank Name', account.bankName),
      line('Acc No', account.accountNo),
      line('Name', account.accountName),
    ]),
    margin : [0, i === 0 ? 0 : 6, 0, 0],
  }))

  const rows : any[] = [[
    { text : '#', bold : true, fillColor : '#eeeeee' },
    { text : 'Description', bold : true, fillColor : '#eeeeee' },
    { text : 'Bill No', bold : true, fillColor : '#eeeeee' },
    { text : 'Amount (TZS)', bold : true, alignment : 'right', fillColor : '#eeeeee' },
  ]]
  invoice.lines.forEach(l => rows.push([ l.sn.toString(), l.description + (l.currencyCode === DEFAULT_CURRENCY ? '' : ' (' + costText(l) + ')'), l.billNo, { text : money(l.amount), alignment : 'right' } ]))
  const totalRow = (label : string, value : number) => rows.push([
    { text : '', border : [false, false, false, false] },
    { text : '', border : [false, false, false, false] },
    { text : label, bold : true },
    { text : money(value), bold : true, alignment : 'right' },
  ])
  totalRow('TOTAL', invoice.total)
  if (invoice.paid > 0) {
    totalRow('PAID', invoice.paid)
    totalRow('BALANCE', invoice.due)
  }

  const docDefinition = {
    pageSize : 'A4',
    pageOrientation : 'portrait',
    pageMargins : [40, 40, 40, 60],
    content : [
      {
        columns : [
          invoice.logo ? { image : invoice.logo, fit : [90, 90], width : 100 } : { text : '', width : 0 },
          { stack : companyLines, width : '*' },
          { stack : [
              { text : 'INVOICE', fontSize : 22, bold : true, color : '#1f3a5f', alignment : 'right' },
              { text : invoice.invoiceNo, fontSize : 10, alignment : 'right', margin : [0, 4, 0, 0] },
              // After payment this is a copy, so it says when it was printed
              { text : (paid ? 'Printed: ' : 'Date: ') + invoice.invoiceDate, fontSize : 9, alignment : 'right' },
              ...(paid ? [{ text : 'PAID', fontSize : 18, bold : true, color : '#1f7a4d', alignment : 'right', margin : [0, 6, 0, 0] }] : []),
              ...(partlyPaid ? [{ text : 'PARTIALLY PAID', fontSize : 14, bold : true, color : '#b35c00', alignment : 'right', margin : [0, 6, 0, 0] }] : []),
            ], width : 150 },
        ],
        columnGap : 12,
      },
      { canvas : [{ type : 'line', x1 : 0, y1 : 0, x2 : 515, y2 : 0, lineWidth : 1, lineColor : '#1f3a5f' }], margin : [0, 12, 0, 12] },
      {
        columns : [
          { stack : present([
              { text : 'BILL TO', bold : true, fontSize : 10, color : '#1f3a5f', margin : [0, 0, 0, 4] },
              { text : invoice.customerName, fontSize : 10, bold : true },
              invoice.customerCompanyName ? { text : invoice.customerCompanyName, fontSize : 9 } : null,
              invoice.customerPhoneNo ? { text : 'Tel: ' + invoice.customerPhoneNo, fontSize : 9 } : null,
              invoice.customerAddress ? { text : invoice.customerAddress, fontSize : 9 } : null,
            ]) },
          { stack : present([
              { text : 'VEHICLE', bold : true, fontSize : 10, color : '#1f3a5f', margin : [0, 0, 0, 4] },
              line('Chassis No', invoice.chasisNo),
              line('Reg No', invoice.registrationNo),
              line('Type', [invoice.vehicleEquipmentTypeName, invoice.vehicleEquipmentColor].filter(v => v).join(', ')),
              line('Job', [invoice.maintenanceNo, invoice.jobCardNo].filter(v => v).join(' / ')),
              line('Received', invoice.checkedInAt),
              line('Technician', invoice.technicianName),
            ]) },
          ...(paymentDetails.length > 0 ? [{ stack : [
              { text : 'PAYMENT DETAILS', bold : true, fontSize : 10, color : '#1f3a5f', margin : [0, 0, 0, 4] },
              ...paymentDetails,
            ] }] : []),
        ],
        columnGap : 12,
      },
      {
        margin : [0, 16, 0, 0],
        table : { headerRows : 1, widths : [20, '*', 70, 90], body : rows },
        layout : { hLineColor : () => '#cccccc', vLineColor : () => '#cccccc' },
        fontSize : 10,
      },
      ...(paid ? [
        { text : 'Paid in full' + (invoice.paidAt ? ' on ' + invoice.paidAt : ''), fontSize : 12, bold : true, color : '#1f7a4d', alignment : 'right', margin : [0, 12, 0, 0] },
      ] : partlyPaid ? [
        { text : 'Partially paid: TZS ' + money(invoice.paid) + ' of ' + money(invoice.total) + (invoice.paidAt ? ' (last payment ' + invoice.paidAt + ')' : ''), fontSize : 11, bold : true, color : '#b35c00', alignment : 'right', margin : [0, 12, 0, 0] },
        { text : 'Balance due: TZS ' + money(invoice.due), fontSize : 12, bold : true, alignment : 'right', margin : [0, 4, 0, 0] },
        { text : 'This invoice is not a receipt. The vehicle is released once the balance is paid.', fontSize : 9, italics : true, margin : [0, 20, 0, 0] },
      ] : [
        { text : 'Amount due: TZS ' + money(invoice.due), fontSize : 12, bold : true, alignment : 'right', margin : [0, 12, 0, 0] },
        { text : 'This invoice is not a receipt. The vehicle is released once payment is received.', fontSize : 9, italics : true, margin : [0, 20, 0, 0] },
      ]),
      { text : 'Prepared by: ' + invoice.preparedBy, fontSize : 9, margin : [0, 30, 0, 0] },
      { text : 'Signature: ..............................', fontSize : 9, margin : [0, 14, 0, 0] },
    ],
    footer : (currentPage : number, pageCount : number) => ({ text : invoice.invoiceNo + '  ·  Page ' + currentPage + ' of ' + pageCount, alignment : 'center', fontSize : 8, color : '#888888' }),
  }
  const win = window.open('', 'tempWinForPdf')
  pdfMake.createPdf(docDefinition).print({}, win)
}
