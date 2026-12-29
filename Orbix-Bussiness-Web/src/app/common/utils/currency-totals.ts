/** Money without a currency code is in TZS (records from before currencies were added) */
export const DEFAULT_CURRENCY = 'TZS'

export interface ICurrencyAmount {
  currencyCode : string
  amount : number
}

export function currencyOf(row : any) : string {
  return row?.currencyCode || DEFAULT_CURRENCY
}

/** The sum of the rows for each currency, TZS first: amounts of different currencies are never added together */
export function totalsByCurrency<T>(rows : T[], amountOf : (row : T) => any) : ICurrencyAmount[] {
  const totals = new Map<string, number>()
  rows.forEach(r => totals.set(currencyOf(r), (totals.get(currencyOf(r)) ?? 0) + (+amountOf(r) || 0)))
  return Array.from(totals, ([currencyCode, amount]) => ({ currencyCode, amount })).sort(byCurrency)
}

function byCurrency(a : { currencyCode : string }, b : { currencyCode : string }) : number {
  if (a.currencyCode === b.currencyCode) return 0
  if (a.currencyCode === DEFAULT_CURRENCY) return -1
  if (b.currencyCode === DEFAULT_CURRENCY) return 1
  return a.currencyCode.localeCompare(b.currencyCode)
}

/** What a job card line cost in its own currency, beside its amount in TZS: "USD 250.00", or only "TZS" when nothing was converted */
export function costText(row : { currencyCode : string, cost : any }) : string {
  const currencyCode = currencyOf(row)
  return currencyCode === DEFAULT_CURRENCY ? currencyCode : currencyText([{ currencyCode, amount: row.cost }])
}

/** e.g. "TZS 50,000.00 + USD 100.00" */
export function currencyText(totals : ICurrencyAmount[]) : string {
  return (totals.length ? totals : [{ currencyCode: DEFAULT_CURRENCY, amount: 0 }])
    .map(t => t.currencyCode + ' ' + (+t.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    .join(' + ')
}
