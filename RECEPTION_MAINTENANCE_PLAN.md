# Reception Maintenance: Plan

Source: the client's write-up (Swahili, 2026-12-09): "Tunatengeneza Batani nyingine itaitwa Reception Maintenance…".
Branch: `reception-maintenance`, from `feature`.

## Flow

```
Reception            Reception › Maintenance
                       [New Vehicle]      owner, then vehicle (type, colour), condition checklist, card no, comments
                       [Existing Vehicle] search by chassis -> straight to the job page (Edit opens the form)
                       [Save]                                   -> maintenance CHECKED-IN, job card OPEN
                     Job page
                       left:  Edit, Maintenance History, Check Out; owner, last visit, condition checklist
                       right: vehicle; Open Job Card: Issue / Cost / Days (1) / Technician / [Add]
                              each Add is saved at once as a draft line (no bill); [Delete] a draft line
                       [Submit]                                 -> each line CLOSED with its own bill (UNPAID); card CLOSED
                       [Reopen] (MTNC-REOPEN)                   only while no bill is paid; bills withdrawn, lines back to draft
                       [Check Out]                              only with no draft lines and every bill PAID
Cashier              Finance › Maintenance Billing (vehicle panel, billed / paid / outstanding)
                       [Make Payment]      pays every unpaid bill, then prints the receipt (thermal)
                       [Generate Invoice]  prints an A4 portrait invoice, company header; also after payment, marked PAID
Vehicle file         Maintenance History page, opened from Vehicle Register › Existing and the job page
Management           Cash Collections: services and cashiers shown by permission
Reports              one privilege per report group (RPRT-*), Maintenance Collection report
```

## Decisions

- **Invoice = the job's bills, printed before or after payment.** No credit, no stored invoice. Check-out stays
  blocked until paid. It shows the total, what was paid and the balance; once paid it is marked PAID with the date.
  After the vehicle has left, it is printed from Maintenance History.
  The invoice number is taken from the maintenance: `INV/MTC/{id}`.
- **Job card lines are drafts until Submit.** A draft line (PENDING) has no bill and can be deleted; Submit bills
  each line separately (amount = cost). Days default to 1. The technician is a name per line: no user, no
  notification.
- **Reception checks the vehicle out** from the job page or the yard list, once nothing is a draft and every bill is
  paid. A job with no work at all may leave (its empty card is closed). Paid jobs are not hidden automatically.
- **Cash collection** is limited by service and by cashier. A service's money (summary row and details) needs its
  `CASH-*` privilege **and** its report group; without `CASH-ALLCASHIERS` a user sees only their own collections.
  Enforced by the API, not just the screen.

  | Service | Cash privilege | Report group |
  |---|---|---|
  | Parking (and parking services) | `CASH-PKNG` | `RPRT-PKNG` |
  | Maintenance | `CASH-MTNC` | `RPRT-MTNC` |
  | Storage, Bond | `CASH-STRG`, `CASH-BOND` | `RPRT-STORES` |
  | Shop sales, Restaurant | `CASH-SALES`, `CASH-RSTRNT` | `RPRT-SALES` |
  | Weigh Bridge, Workshop, general payments | `CASH-WEGH`, `CASH-WKSHP`, `CASH-OTHER` | `RPRT-FINC` |
- **Reports are gated per group**, not per report: `RPRT-PKNG`, `RPRT-FINC`, `RPRT-SALES`, `RPRT-STORES`,
  `RPRT-PRCMT`, `RPRT-MNGNT`, `RPRT-MTNC`. The menu hides a report without its group, the route refuses it, and the
  API refuses its data. The Vehicle Trips Report keeps `PKNG-TRIPS`; the dashboard totals stay open (the mobile app
  uses them).
- **Nobody loses a report on go-live.** The first time a `RPRT-*` privilege is created at start-up, it is given to
  every role that could see those reports before (below). Later starts change nothing, so an administrator's
  removals stay.

  | Group | Given to roles holding |
  |---|---|
  | `RPRT-PKNG` | `RCPTN-ACCESS`, `MNGNT-ACCESS`, `ADMIN-ACCESS` |
  | `RPRT-FINC` | `FINCRPRT-ACCESS`, `WRHOUSE-ACCESS`, `BNDZN-ACCESS`, `SERVBAY-ACCESS` |
  | `RPRT-SALES` | `SHOP-ACCESS`, `RESTAURANT-ACCESS`, `MNGNT-ACCESS` |
  | `RPRT-STORES` | `WRHOUSE-ACCESS`, `BNDZN-ACCESS`, `MNGNT-ACCESS` |
  | `RPRT-PRCMT` | `PRCMT-ACCESS` |
  | `RPRT-MNGNT` | `MNGNT-ACCESS` |
  | `RPRT-MTNC` | `MTNC-ACCESS`, `FINCMTNC-ACCESS`, `MNGNT-ACCESS` |
- **History** is its own page, looked up by chassis number, so every vehicle record with that chassis counts. It is
  opened from a button and its Back returns to where it was opened; the chassis cannot be changed there. It is not
  in the side menu.
- The workshop flow (Send → My Jobs → Verify) stays. Reception jobs have `source = RECEPTION`; old rows have NULL
  and are read as WORKSHOP. Reception lines have no technician user, so they never reach My Jobs or Verify.
- Saving the reception form checks the vehicle in. There is no separate Check In click.
- The invoice header comes from the System Profile, falling back field by field to the branch's company. The
  profile's seeded placeholders ("System Name", "NA") count as empty.
- Vehicle colours are the 18 of Vehicle Register (`common/utils/vehicle-colours.ts`).
- **No mandatory database fields.** Every new column is nullable; "required" is checked by the form and the API.

## Database

Added by `ddl-auto = update`:
- `maintenances.source` (VARCHAR, nullable): RECEPTION / WORKSHOP
- `maintenance_job_card_issues.technician_name` (VARCHAR, nullable)

Manual, before deploying (ddl-auto never relaxes a constraint), after a backup:
```sql
ALTER TABLE maintenance_job_card_issues MODIFY service_specialist_user_id BIGINT NULL;
```

`maintenance_issue_type_id` stays required: reception picks a type for each line.

## API

All new endpoints check their privilege with `@PreAuthorize`.

| Endpoint | Privilege | Does |
|---|---|---|
| `POST /maintenances/reception/create` | `MTNC-RECEPTION` | New vehicle (no `vehicleEquipmentId`) or existing vehicle; creates the maintenance CHECKED-IN and its job card |
| `POST /maintenances/reception/update` | `MTNC-RECEPTION` | Edit the form while the job card is open |
| `POST /maintenances/reception/add_problem` | `MTNC-RECEPTION` | One draft line: issue type, cost > 0, days ≥ 1, technician name |
| `POST /maintenances/reception/remove_problem` | `MTNC-RECEPTION` | Delete a draft line of the open card |
| `POST /maintenances/reception/close_job_card` | `MTNC-RECEPTION` | Submit: one bill per draft line; card CLOSED |
| `POST /maintenances/reception/reopen_job_card` | `MTNC-REOPEN` | Only with no paid bill; withdraws the bills; lines back to draft; card OPEN |
| `POST /maintenances/reception/check_out` | `MTNC-RECEPTION` | No draft lines and every bill PAID; maintenance CHECKED-OUT |
| `GET /maintenances/reception/page` | `MTNC-RECEPTION` | Reception jobs still in the yard (CHECKED-IN), newest first |
| `GET /maintenances/reception/get?id=` | `MTNC-RECEPTION` | One job with its lines and last visit |
| `GET /maintenances/history?chasis_no=` | `MTNC-HISTORY` | Every maintenance of that chassis, newest first, with days and technician per line |
| `GET /maintenances/invoice?id=` | `FINCMTNC-ACCESS` or `MTNC-HISTORY` | Header (profile), customer, vehicle, every billed line, total, paid and due for the A4 invoice |
| `/finance_reports/*collections*` | `CASH-*` + report group | Rows limited to the caller's services and, without `CASH-ALLCASHIERS`, to the caller |
| Report endpoints (parking, sales, restaurant, storage, bond, LPO, GRN) | `RPRT-*` | The report's group |

A chassis already in an open maintenance (PENDING / CHECKED-IN) cannot be opened again.

New privileges (`Object_.java`, seeded at start-up; each new operation name must also be in `Operation.java`, or
the start-up removes the privilege again):
- `MTNC-RECEPTION`, `MTNC-REOPEN`, `MTNC-HISTORY`
- `CASH-ALLCASHIERS`, `CASH-PKNG`, `CASH-MTNC`, `CASH-STRG`, `CASH-BOND`, `CASH-WEGH`, `CASH-WKSHP`, `CASH-RSTRNT`,
  `CASH-SALES`, `CASH-OTHER` (general payments)
- `RPRT-PKNG`, `RPRT-FINC`, `RPRT-SALES`, `RPRT-STORES`, `RPRT-PRCMT`, `RPRT-MNGNT`, `RPRT-MTNC`

## Web

- **Reception › Maintenance** (new page, `MTNC-RECEPTION`): the yard list (Open, Check Out), the New / Existing
  Vehicle form, and the job page described in the flow above.
- **Maintenance History** (new page): vehicle table, visits summary, each visit with its lines, days and technician, and
  its invoice.
- **Finance › Maintenance Billing**: the Checked In list (search, page size, Reception / Workshop source, a View with
  vehicle, owner and condition) and the billing page (vehicle panel, totals, job card items, payment). Make Payment
  prints the receipt straight away; Generate Invoice prints the A4 invoice.
- **Vehicle Register › Existing**: Maintenance History button.
- **Management › Cash Collections**: filter bar, totals, a summary with each row's share, and the per-service details
  (each service needs its cash privilege and report group). The menu item hides without any `CASH-*`.
- **Maintenance Collection** (new report, `RPRT-MTNC`; money needs `CASH-MTNC`): under Finance › Reports and
  Maintenance Mngmt.
- **Reports**: every report menu item, at every level, hides without its group; the route guard refuses it too.
- **Management Board**: the parking figures for the chosen dates, and what is in the yards right now, as separate
  groups; the yearly charts below.
- The footer shows the current year.
- The workshop's Maintenance page no longer lists reception jobs (they are run by reception).

## Roll-out

1. Back up the database, then run the `ALTER TABLE` above.
2. Deploy the API, then the web app. On its first start the API creates the `RPRT-*` privileges and gives them to
   the roles in the table above (logged as "Report access: … given to role …").
3. Fill in the System Profile (name, address, TIN, VRN, phone, logo) for the invoice header.
4. Give the `MTNC-*` and `CASH-*` privileges to roles. **Until then nobody sees any money under Cash Collections**,
   nor on the storage, bond, weigh bridge, workshop, parking and maintenance collection pages, which use the same
   reports. A role also needs the service's report group (table above), and `CASH-ALLCASHIERS` to see other
   cashiers. Reception users also need `RCPTN-ACCESS` to see the Reception menu.
5. Users log out and in again: privileges are read at login.

## Tested locally (2026-12-09, `orbtest`)

- Reception: create, duplicate chassis refused, edit; draft lines (refused without a technician, with zero cost, with
  0 days, with an unknown issue; submit with no lines refused); submit bills each line; changes after submit
  refused; invoice; reopen withdraws the bills; pay; reopen after payment refused; history with technician and days.
- Check-out: with nothing done (card closed), twice refused, with a draft refused, unpaid and part-paid refused,
  paid allowed and the job leaves the yard list, refused to a user without `MTNC-RECEPTION`, no changes afterwards.
- Reports: the first-start grants went to the expected roles; a full user gets every report; a limited user gets
  only its groups (LPO refused); dashboard totals stay open.
- Cash collections: maintenance rows and details shown with `RPRT-MTNC`, gone without it, back when restored; a user
  with only `CASH-MTNC` does not see parking money even with `RPRT-PKNG`.
