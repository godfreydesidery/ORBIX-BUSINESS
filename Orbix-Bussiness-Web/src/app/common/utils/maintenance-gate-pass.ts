import { DEFAULT_CURRENCY, currencyText } from 'src/app/common/utils/currency-totals';
import { IMaintenanceRecord } from 'src/app/domain/maintenance-record';

// pdfmake and its fonts are loaded globally (angular.json scripts)
declare var pdfMake: any;

// Width of the receipt column, as on the other gate passes
const RECEIPT_WIDTH = 200

// Rows without padding or borders, so the pass uses as little POS paper as possible
const COMPACT = {
  hLineWidth: () => 0,
  vLineWidth: () => 0,
  paddingLeft: () => 0,
  paddingRight: () => 0,
  paddingTop: () => 0,
  paddingBottom: () => 1,
}

/**
 * Prints the gate pass of a reception maintenance that has been checked out, on the receipt (POS) layout of the
 * parking gate passes: the vehicle, its owner, the work done and that it is paid, so the gate can let it leave.
 * header is the branch receipt header (DataService.getBranchReceiptHeaderWithNoTinAndVrn).
 */
export function printMaintenanceGatePass(job: IMaintenanceRecord, header: any) {
  const line = (label: string, value: any, bold = false) =>
    [{ text: label + ': ' + (value ?? ''), alignment: 'left', fontSize: 9, bold: bold }]
  // A section closed by a thin line under its last row
  const section = (body: any[]) => ({
    layout: { ...COMPACT, hLineWidth: (i: number, node: any) => i === node.table.body.length ? 0.5 : 0, paddingBottom: (i: number, node: any) => i === node.table.body.length - 1 ? 3 : 1 },
    margin: [0, 0, 0, 2],
    table: { headerRows: 0, widths: [RECEIPT_WIDTH], body: body }
  })
  const owner = [job.ownerFirstName, job.ownerMiddleName, job.ownerLastName].filter(n => n?.trim()).join(' ')
  const lines = job.lines ?? []

  const work = lines.length === 0
    ? [[{ text: 'No work recorded', fontSize: 8, italics: true }]]
    : lines.map((l, i) => [{
        columns: [
          { text: (i + 1) + '. ' + (l.maintenanceIssueTypeName || l.description || ''), fontSize: 8, width: '*' },
          { text: currencyText([{ currencyCode: l.currencyCode, amount: l.price }]), fontSize: 8, alignment: 'right', width: 80 },
        ]
      }])

  const docDefinition = {
    header: '',
    content: [
      { layout: COMPACT, table: header },
      { text: '==============================', margin: [0, 2, 0, 2] },
      section([
        [{ text: 'GATE PASS', alignment: 'center', fontSize: 11, bold: true }],
        [{ text: 'Maintenance', alignment: 'center', fontSize: 8, italics: true }],
        line('Job No', job.no, true),
        line('Job Card', job.jobCardNo),
        line('Vehicle', job.vehicleEquipmentTypeName),
        line('Color', job.vehicleEquipmentColor),
        line('Reg No', job.registrationNo, true),
        line('Chassis No', job.chasisNo, true),
      ]),
      section([
        [{ text: 'Owner', alignment: 'center', fontSize: 9, bold: true }],
        line('Name', owner),
        line('Phone', job.ownerPhoneNo),
      ]),
      section([
        [{ text: 'Work Done', alignment: 'center', fontSize: 9, bold: true }],
        ...work,
        line('Total', currencyText([{ currencyCode: DEFAULT_CURRENCY, amount: job.totalAmount }]), true),
        line('Paid', currencyText([{ currencyCode: DEFAULT_CURRENCY, amount: job.paidAmount }]), true),
      ]),
      {
        layout: COMPACT,
        table: {
          headerRows: 0, widths: [RECEIPT_WIDTH], body: [
            line('Checked In', job.checkedInAt),
            line('Checked Out', job.checkedOutAt, true),
            line('Issued By', job.checkedOutBy || localStorage.getItem('user-name'), true),
          ]
        }
      },
      { text: 'Gate Signature: ........................', fontSize: 9, margin: [0, 8, 0, 0] },
      {
        layout: COMPACT,
        margin: [0, 4, 0, 0],
        table: {
          headerRows: 0,
          widths: [210],
          body: [
            [{ text: '==============================' }],
            [{ text: 'Developed By @Davaghana', fontSize: 10, bold: true, alignment: 'center' }],
            [{ text: '***End of Document***', fontSize: 9, alignment: 'center' }]
          ]
        }
      },
    ],
    pageMargins: 10,
  }
  const win = window.open('', 'tempWinForPdf')
  pdfMake.createPdf(docDefinition).print({}, win)
}
