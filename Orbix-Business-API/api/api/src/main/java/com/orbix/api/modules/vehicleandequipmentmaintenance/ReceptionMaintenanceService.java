package com.orbix.api.modules.vehicleandequipmentmaintenance;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import javax.servlet.http.HttpServletRequest;
import javax.transaction.Transactional;

import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.orbix.api.api.commons.PageRequests;
import com.orbix.api.api.commons.PageResponseDTO;
import com.orbix.api.api.commons.PayStatus;
import com.orbix.api.api.vehicleandequipmentparking.VehicleEquipment;
import com.orbix.api.api.vehicleandequipmentparking.VehicleEquipmentRepository;
import com.orbix.api.api.vehicleandequipmentparking.VehicleEquipmentType;
import com.orbix.api.api.vehicleandequipmentparking.VehicleEquipmentTypeRepository;
import com.orbix.api.exceptions.InvalidEntryException;
import com.orbix.api.exceptions.InvalidOperationException;
import com.orbix.api.exceptions.NotFoundException;
import com.orbix.api.modules.adminunits.Branch;
import com.orbix.api.modules.adminunits.Company;
import com.orbix.api.modules.adminunits.CompanyBankAccounts;
import com.orbix.api.modules.adminunits.CurrencyCodes;
import com.orbix.api.modules.adminunits.CurrencyRates;
import com.orbix.api.modules.adminunits.DayService;
import com.orbix.api.modules.adminunits.SystemProfile;
import com.orbix.api.modules.adminunits.SystemProfileService;
import com.orbix.api.modules.finance.BillReceivable;
import com.orbix.api.modules.finance.BillReceivableRepository;
import com.orbix.api.modules.identityandaccess.User;
import com.orbix.api.modules.identityandaccess.UserService;

import lombok.RequiredArgsConstructor;

/**
 * Reception maintenance (RECEPTION_MAINTENANCE_PLAN.md): reception opens the job, closes its job card with the
 * problems, their costs and the technician's name, and the bills go to the cashier. Nothing reaches the
 * technicians' My Jobs or the Verify page: reception problems have no technician user and are closed at once.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ReceptionMaintenanceService {

	private static final List<String> OPEN_MAINTENANCE = List.of("PENDING", "CHECKED-IN");
	private static final List<String> OPEN_JOB_CARD = List.of("PENDING", "OPEN");
	private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

	private final MaintenanceRepository maintenanceRepository;
	private final MaintenanceService maintenanceService;
	private final MaintenanceJobCardRepository maintenanceJobCardRepository;
	private final MaintenanceJobCardIssueRepository maintenanceJobCardIssueRepository;
	private final MaintenanceIssueTypeRepository maintenanceIssueTypeRepository;
	private final MaintenanceJobCardIssueBillReceivableRepository maintenanceJobCardIssueBillReceivableRepository;
	private final BillReceivableRepository billReceivableRepository;
	private final VehicleEquipmentRepository vehicleEquipmentRepository;
	private final VehicleEquipmentTypeRepository vehicleEquipmentTypeRepository;
	private final SystemProfileService systemProfileService;
	private final UserService userService;
	private final DayService dayService;
	private final CurrencyRates currencyRates;
	private final CompanyBankAccounts companyBankAccounts;

	/** New Vehicle (no vehicleEquipmentId) or Existing Vehicle: the maintenance is checked in and its job card opened */
	public MaintenanceRecordDTO create(MaintenanceRequestDTO request, HttpServletRequest httpRequest) {
		User user = userService.getUser(httpRequest);
		Company company = userService.getUserCompany(httpRequest);
		Branch branch = userService.getUserBranch(httpRequest);

		VehicleEquipment vehicleEquipment = null;
		if(request.getVehicleEquipmentId() != null) {
			vehicleEquipment = vehicleEquipmentRepository.findById(request.getVehicleEquipmentId())
					.orElseThrow(() -> new NotFoundException("Vehicle not found"));
			if(vehicleEquipment.getBranch() == null || !Objects.equals(vehicleEquipment.getBranch().getCompany().getId(), company.getId())) {
				throw new InvalidOperationException("The vehicle does not belong to this company");
			}
			// The chassis is the vehicle's, not what was typed
			request.setChasisNo(vehicleEquipment.getChasisNo());
			if(trim(request.getRegistrationNo()).isEmpty()) request.setRegistrationNo(vehicleEquipment.getRegistrationNo());
		}
		validate(request);
		String chasisNo = trim(request.getChasisNo());
		assertNotInMaintenance(chasisNo, trim(request.getRegistrationNo()), null);
		VehicleEquipmentType type = findType(request.getVehicleEquipmentTypeName(), company);
		LocalDateTime now = dayService.getTimeStamp();

		if(vehicleEquipment == null) {
			vehicleEquipment = new VehicleEquipment();
			vehicleEquipment.setNo("PKN/TEMP-" + java.util.UUID.randomUUID());
			copyOwner(request, vehicleEquipment);
			vehicleEquipment.setRegistrationNo(trim(request.getRegistrationNo()));
			vehicleEquipment.setChasisNo(chasisNo);
			vehicleEquipment.setCardNo(trim(request.getCardNo()));
			vehicleEquipment.setDeviceStatus(request.isDeviceStatus());
			vehicleEquipment.setActive(true);
			vehicleEquipment.setVehicleEquipmentColor(trim(request.getVehicleEquipmentColor()));
			vehicleEquipment.setVehicleEquipmentType(type);
			vehicleEquipment.setBranch(branch);
			vehicleEquipment.setCreatedByUser(user);
			vehicleEquipment.setCreatedDateTime(now);
			vehicleEquipment = vehicleEquipmentRepository.save(vehicleEquipment);
			vehicleEquipment.setNo("PKN/" + vehicleEquipment.getId());
			vehicleEquipment = vehicleEquipmentRepository.save(vehicleEquipment);
		}

		Maintenance maintenance = new Maintenance();
		maintenance.setNo("MTC/TEMP-" + java.util.UUID.randomUUID());
		copyForm(request, maintenance, type);
		maintenance.setChasisNo(chasisNo);
		maintenance.setVehicleEquipmentCategory("IN-TRANSIT"); // as the workshop flow sets it
		maintenance.setVehicleEquipment(vehicleEquipment);
		maintenance.setSource(Maintenance.SOURCE_RECEPTION);
		maintenance.setBranch(branch);
		maintenance.setCreatedByUser(user);
		maintenance.setCreatedDateTime(now);
		// Saving the reception form is the check-in
		maintenance.setStatus("CHECKED-IN");
		maintenance.setCheckedInByUser(user);
		maintenance.setCheckedInDateTime(now);
		maintenance = maintenanceRepository.save(maintenance);
		maintenance.setNo("MTC/" + maintenance.getId());
		maintenance = maintenanceRepository.save(maintenance);

		MaintenanceJobCard jobCard = new MaintenanceJobCard();
		jobCard.setNo("MJC/TEMP-" + java.util.UUID.randomUUID());
		jobCard.setMaintenance(maintenance);
		jobCard.setStatus("OPEN");
		jobCard.setCreatedByUser(user);
		jobCard.setCreatedDateTime(now);
		jobCard.setOpenedByUser(user);
		jobCard.setOpenedDateTime(now);
		jobCard = maintenanceJobCardRepository.save(jobCard);
		jobCard.setNo("MJC/" + jobCard.getId());
		maintenanceJobCardRepository.save(jobCard);

		return single(maintenance);
	}

	/** Edit: everything on the form, while the job card is still open */
	public MaintenanceRecordDTO update(MaintenanceRequestDTO request, HttpServletRequest httpRequest) {
		if(request.getId() == null) throw new InvalidEntryException("Maintenance not specified");
		Maintenance maintenance = findReceptionJob(request.getId(), httpRequest);
		openJobCard(maintenance); // closed: reopen it first
		validate(request);
		String chasisNo = trim(request.getChasisNo());
		assertNotInMaintenance(chasisNo, trim(request.getRegistrationNo()), maintenance);
		VehicleEquipmentType type = findType(request.getVehicleEquipmentTypeName(), userService.getUserCompany(httpRequest));
		copyForm(request, maintenance, type);
		maintenance.setChasisNo(chasisNo);
		return single(maintenanceRepository.save(maintenance));
	}

	/** Add: one problem line, saved at once as a draft (PENDING, no bill yet) on the open job card */
	public MaintenanceRecordDTO addProblem(ReceptionProblemRequestDTO request, HttpServletRequest httpRequest) {
		if(request.getMaintenanceId() == null) throw new InvalidEntryException("Maintenance not specified");
		Maintenance maintenance = findReceptionJob(request.getMaintenanceId(), httpRequest);
		MaintenanceJobCard jobCard = openJobCard(maintenance);
		String typeName = trim(request.getMaintenanceIssueTypeName());
		if(typeName.isEmpty()) throw new InvalidEntryException("Choose the issue");
		if(request.getPrice() == null || request.getPrice() <= 0) throw new InvalidEntryException("Enter a cost above zero");
		double days = request.getNoOfDays() == null ? 1 : request.getNoOfDays();
		if(days <= 0) throw new InvalidEntryException("Days must be 1 or more");
		String technicianName = trim(request.getTechnicianName());
		if(technicianName.isEmpty()) throw new InvalidEntryException("Enter the name of the technician");
		MaintenanceIssueType type = maintenanceIssueTypeRepository.findByNameAndCompany(typeName, userService.getUserCompany(httpRequest))
				.orElseThrow(() -> new NotFoundException("Issue " + typeName + " not found"));
		String description = trim(request.getDescription());
		User user = userService.getUser(httpRequest);
		LocalDateTime now = dayService.getTimeStamp();

		MaintenanceJobCardIssue issue = new MaintenanceJobCardIssue();
		issue.setNo("MIS/TEMP-" + java.util.UUID.randomUUID());
		issue.setMaintenanceJobCard(jobCard);
		issue.setMaintenanceIssueType(type);
		issue.setName(description.isEmpty() ? type.getName() : description);
		issue.setDescription(description);
		issue.setPrice(request.getPrice());
		issue.setCurrencyCode(CurrencyCodes.validated(request.getCurrencyCode()));
		currencyRates.toTzs(issue.getPrice(), issue.getCurrencyCode()); // without a rate it could not be billed: say so now
		issue.setNoOfDays(days);
		issue.setTechnicianName(technicianName);
		issue.setServiceSpecialistUser(null); // the technician is a name only: nothing reaches My Jobs
		issue.setCreatedByUser(user);
		issue.setCreatedDateTime(now);
		issue.setStatus("PENDING");
		issue = maintenanceJobCardIssueRepository.save(issue);
		issue.setNo("MIS/" + issue.getId());
		maintenanceJobCardIssueRepository.save(issue);
		return single(maintenance);
	}

	/** Delete: removes a draft line; a line already sent to the cashier can only change after Reopen */
	public MaintenanceRecordDTO removeProblem(Long issueId, HttpServletRequest httpRequest) {
		if(issueId == null) throw new InvalidEntryException("Problem not specified");
		MaintenanceJobCardIssue issue = maintenanceJobCardIssueRepository.findById(issueId).orElseThrow(() -> new NotFoundException("Problem not found"));
		Maintenance maintenance = findReceptionJob(issue.getMaintenanceJobCard().getMaintenance().getId(), httpRequest);
		openJobCard(maintenance);
		if(!"PENDING".equals(issue.getStatus())) throw new InvalidOperationException("This problem is already with the cashier: reopen the job card first");
		maintenanceJobCardIssueRepository.delete(issue);
		maintenanceJobCardIssueRepository.flush();
		return single(maintenance);
	}

	/** Submit: bills every draft line (one bill each, the cost only) and closes the job card */
	public MaintenanceRecordDTO closeJobCard(Long maintenanceId, HttpServletRequest httpRequest) {
		if(maintenanceId == null) throw new InvalidEntryException("Maintenance not specified");
		Maintenance maintenance = findReceptionJob(maintenanceId, httpRequest);
		MaintenanceJobCard jobCard = openJobCard(maintenance);
		List<MaintenanceJobCardIssue> drafts = new ArrayList<>();
		for(MaintenanceJobCardIssue issue : maintenanceJobCardIssueRepository.findAllByMaintenanceJobCardOrderByIdAsc(jobCard)) {
			if("PENDING".equals(issue.getStatus())) drafts.add(issue);
		}
		if(drafts.isEmpty()) throw new InvalidEntryException("Add at least one problem with its cost");

		User user = userService.getUser(httpRequest);
		LocalDateTime now = dayService.getTimeStamp();
		for(MaintenanceJobCardIssue issue : drafts) {
			issue.setOpenedByUser(user);
			issue.setOpenedDateTime(now);
			issue.setClosedByUser(user);
			issue.setClosedDateTime(now);
			issue.setStatus("CLOSED");
			issue = maintenanceJobCardIssueRepository.save(issue);

			// The same bill the workshop's Send creates, so the cashier pages and reports treat it alike
			String description = trim(issue.getDescription());
			// Bills are always in TZS: another currency is converted at the rate of this moment
			double amount = currencyRates.toTzs(issue.getPrice(), issue.getCurrencyCode());
			BillReceivable bill = new BillReceivable();
			bill.setNo("BR/TEMP-" + java.util.UUID.randomUUID());
			bill.setAmount(amount);
			bill.setPaid(0);
			bill.setDue(amount);
			bill.setBranch(maintenance.getBranch());
			bill.setCreatedDateTime(now);
			bill.setPayStatus(PayStatus.UNPAID);
			// The cashier and the receipt show this: a converted bill also says what it was on the job card, e.g. (USD 250.00)
			String cost = CurrencyCodes.DEFAULT.equals(issue.getCurrencyCode()) ? "" : String.format(java.util.Locale.ENGLISH, " (%s %,.2f)", issue.getCurrencyCode(), issue.getPrice());
			bill.setSummary("Maintenance " + issue.getNo() + ": " + issue.getMaintenanceIssueType().getName() + (description.isEmpty() ? "" : " - " + description) + cost);
			bill = billReceivableRepository.save(bill);
			bill.setNo("BR" + bill.getId());
			bill = billReceivableRepository.save(bill);

			MaintenanceJobCardIssueBillReceivable link = new MaintenanceJobCardIssueBillReceivable();
			link.setPrice(amount);
			link.setQty(1);
			link.setDiscount(0);
			link.setBillReceivable(bill);
			link.setMaintenanceJobCardIssue(issue);
			maintenanceJobCardIssueBillReceivableRepository.save(link);
		}

		jobCard.setStatus("CLOSED");
		jobCard.setClosedByUser(user);
		jobCard.setClosedDateTime(now);
		maintenanceJobCardRepository.save(jobCard);
		return single(maintenance);
	}

	/**
	 * Check Out: the vehicle leaves the yard (and Jobs in the Yard). Only when every bill is fully paid and no problem
	 * is left as a draft; a job with no problem at all (nothing was done) may also leave, its empty job card closed.
	 */
	public MaintenanceRecordDTO checkOut(Long maintenanceId, HttpServletRequest httpRequest) {
		if(maintenanceId == null) throw new InvalidEntryException("Maintenance not specified");
		Maintenance maintenance = findReceptionJob(maintenanceId, httpRequest);
		User user = userService.getUser(httpRequest);
		LocalDateTime now = dayService.getTimeStamp();

		List<MaintenanceJobCardIssue> issues = maintenanceJobCardIssueRepository.findAllByMaintenanceJobCard_MaintenanceOrderByIdAsc(maintenance);
		for(MaintenanceJobCardIssue issue : issues) {
			if("PENDING".equals(issue.getStatus())) {
				throw new InvalidOperationException("Can not check out: the job card has problems not yet submitted. Submit them, or delete them, first");
			}
		}
		if(!issues.isEmpty()) {
			for(MaintenanceJobCardIssueBillReceivable link : maintenanceJobCardIssueBillReceivableRepository.findAllByMaintenanceJobCardIssueIn(issues)) {
				BillReceivable bill = link.getBillReceivable();
				if(bill.getPayStatus() != PayStatus.PAID || bill.getDue() > 0) {
					throw new InvalidOperationException("Can not check out: the bill is not fully paid. The cashier must receive the payment first");
				}
			}
		}
		// Nothing was done: the empty job card is closed with the job
		maintenanceJobCardRepository.findFirstByMaintenanceAndStatusIn(maintenance, OPEN_JOB_CARD).ifPresent(card -> {
			card.setStatus("CLOSED");
			card.setClosedByUser(user);
			card.setClosedDateTime(now);
			maintenanceJobCardRepository.save(card);
		});

		maintenance.setStatus("CHECKED-OUT");
		maintenance.setCheckedOutByUser(user);
		maintenance.setCheckedOutDateTime(now);
		return single(maintenanceRepository.save(maintenance));
	}

	/** Reopen (MTNC-REOPEN): only while nothing is paid; the unpaid bills are withdrawn and the lines become drafts again */
	public MaintenanceRecordDTO reopenJobCard(Long maintenanceId, HttpServletRequest httpRequest) {
		if(maintenanceId == null) throw new InvalidEntryException("Maintenance not specified");
		Maintenance maintenance = findReceptionJob(maintenanceId, httpRequest);
		if(maintenanceJobCardRepository.findFirstByMaintenanceAndStatusIn(maintenance, OPEN_JOB_CARD).isPresent()) {
			throw new InvalidOperationException("The job card is already open");
		}
		MaintenanceJobCard jobCard = maintenanceJobCardRepository.findFirstByMaintenanceAndStatusInOrderByIdDesc(maintenance, List.of("CLOSED"))
				.orElseThrow(() -> new NotFoundException("No closed job card to reopen"));

		List<MaintenanceJobCardIssue> issues = maintenanceJobCardIssueRepository.findAllByMaintenanceJobCardOrderByIdAsc(jobCard);
		List<MaintenanceJobCardIssueBillReceivable> links = issues.isEmpty() ? Collections.emptyList()
				: maintenanceJobCardIssueBillReceivableRepository.findAllByMaintenanceJobCardIssueIn(issues);
		for(MaintenanceJobCardIssueBillReceivable link : links) {
			if(link.getBillReceivable().getPayStatus() != PayStatus.UNPAID || link.getBillReceivable().getPaid() > 0) {
				throw new InvalidOperationException("Can not reopen: the cashier has already received payment for this job");
			}
		}
		List<BillReceivable> bills = new ArrayList<>();
		for(MaintenanceJobCardIssueBillReceivable link : links) bills.add(link.getBillReceivable());

		// The links point at the bills, so they go first; the bills were never paid
		maintenanceJobCardIssueBillReceivableRepository.deleteAll(links);
		maintenanceJobCardIssueBillReceivableRepository.flush();
		billReceivableRepository.deleteAll(bills);
		billReceivableRepository.flush();
		for(MaintenanceJobCardIssue issue : issues) {
			issue.setStatus("PENDING");
			issue.setOpenedByUser(null);
			issue.setOpenedDateTime(null);
			issue.setClosedByUser(null);
			issue.setClosedDateTime(null);
			maintenanceJobCardIssueRepository.save(issue);
		}

		jobCard.setStatus("OPEN");
		jobCard.setClosedByUser(null);
		jobCard.setClosedDateTime(null);
		maintenanceJobCardRepository.save(jobCard);
		return single(maintenance);
	}

	/** Reception › Maintenance list: the branch's reception jobs still in the yard, newest first */
	public PageResponseDTO<MaintenanceRecordDTO> page(int page, int size, String search, HttpServletRequest httpRequest) {
		Page<Maintenance> maintenances = maintenanceRepository.getReceptionPageByStatusIn(OPEN_MAINTENANCE, userService.getUserBranch(httpRequest),
				PageRequests.searchPattern(search), PageRequests.of(page, size, Sort.by(Sort.Direction.DESC, "id")));
		List<MaintenanceRecordDTO> records = new ArrayList<>();
		for(Maintenance maintenance : maintenances) records.add(record(maintenance));
		return new PageResponseDTO<>(records, maintenances.getTotalElements());
	}

	public MaintenanceRecordDTO get(Long id, HttpServletRequest httpRequest) {
		return single(maintenanceRepository.findById(id).orElseThrow(() -> new NotFoundException("Maintenance not found")));
	}

	/** Maintenance history: every maintenance of the chassis (or, with no chassis, of the registration number), reception and workshop, newest first */
	public List<MaintenanceRecordDTO> history(String chasisNo, String registrationNo, HttpServletRequest httpRequest) {
		if(trim(chasisNo).isEmpty() && trim(registrationNo).isEmpty()) throw new InvalidEntryException("Chassis or registration number not specified");
		Long companyId = userService.getUserCompany(httpRequest).getId();
		List<MaintenanceRecordDTO> records = new ArrayList<>();
		for(Maintenance maintenance : visitsOf(chasisNo, registrationNo)) {
			if(maintenance.getBranch() != null && Objects.equals(maintenance.getBranch().getCompany().getId(), companyId)) {
				records.add(record(maintenance));
			}
		}
		return records;
	}

	/**
	 * The A4 invoice: every bill of the maintenance, what was paid and what is still due, with the company header.
	 * It can be printed before and after payment. Nothing is stored.
	 */
	public MaintenanceInvoiceDTO invoice(Long maintenanceId, HttpServletRequest httpRequest) {
		Maintenance maintenance = maintenanceRepository.findById(maintenanceId).orElseThrow(() -> new NotFoundException("Maintenance not found"));
		// The header is of the branch that did the job, whoever prints it
		Branch branch = maintenance.getBranch();
		if(branch == null || !Objects.equals(branch.getCompany().getId(), userService.getUserCompany(httpRequest).getId())) {
			throw new InvalidOperationException("This maintenance belongs to another company");
		}
		MaintenanceRecordDTO record = record(maintenance);

		MaintenanceInvoiceDTO invoice = new MaintenanceInvoiceDTO();
		int sn = 0;
		double total = 0, due = 0;
		LocalDateTime lastPaid = null;
		List<MaintenanceJobCardIssueBillReceivable> links = maintenanceJobCardIssueBillReceivableRepository.findAllByMaintenanceJobCardIssue_MaintenanceJobCard_Maintenance(maintenance);
		links.sort((a, b) -> Long.compare(a.getId(), b.getId()));
		for(MaintenanceJobCardIssueBillReceivable link : links) {
			BillReceivable bill = link.getBillReceivable();
			MaintenanceJobCardIssue issue = link.getMaintenanceJobCardIssue();
			MaintenanceInvoiceLineDTO line = new MaintenanceInvoiceLineDTO();
			line.setSn(++sn);
			line.setBillNo(bill.getNo());
			String description = trim(issue.getDescription());
			line.setDescription(issue.getMaintenanceIssueType().getName() + (description.isEmpty() ? "" : " - " + description));
			line.setAmount(bill.getAmount());
			line.setCost(issue.getPrice());
			line.setCurrencyCode(issue.getCurrencyCode());
			total += bill.getAmount();
			if(bill.getPayStatus() != PayStatus.PAID) due += bill.getDue();
			LocalDateTime paidAt = bill.getPaidDateTime();
			if(paidAt != null && (lastPaid == null || paidAt.isAfter(lastPaid))) lastPaid = paidAt;
			invoice.getLines().add(line);
		}
		if(total <= 0) throw new InvalidOperationException("Nothing to invoice: there is no bill on this maintenance");

		invoice.setInvoiceNo("INV/" + maintenance.getNo());
		invoice.setInvoiceDate(dayService.getTimeStamp().format(DATE_TIME));
		invoice.setTotal(total);
		// Taken from what is due: a payment that completes a part payment keeps only its own amount on the bill
		invoice.setPaid(total - due);
		invoice.setDue(due);
		invoice.setPayStatus(due <= 0 ? "PAID" : due < total ? "PARTIAL" : "UNPAID");
		invoice.setPaidAt(format(lastPaid));
		invoice.setPreparedBy(userService.getUser(httpRequest).getNickname());

		// Header: the System Profile, each empty field taken from the branch's company
		SystemProfile profile = systemProfileService.getSystemProfile(httpRequest);
		Company company = branch.getCompany();
		invoice.setCompanyName(first(profile.getName(), company.getBrandName(), company.getName()));
		invoice.setBranchName(branch.getName());
		invoice.setPhysicalAddress(first(profile.getPhysicalAddress(), company.getPhysicalAddress()));
		// The full postal address: P.O. Box and the town, whichever of them is filled in
		String postCode = first(profile.getPostCode(), company.getPostalCode());
		String postAddress = first(profile.getPostAddress(), company.getPostalAddress());
		invoice.setPostalAddress(postCode.isEmpty() ? postAddress : postAddress.isEmpty() ? "P.O. Box " + postCode : "P.O. Box " + postCode + ", " + postAddress);
		invoice.setTelephone(first(profile.getTelephone(), company.getTelephone()));
		invoice.setMobile(first(profile.getMobile(), company.getMobile()));
		invoice.setEmail(first(profile.getEmail(), company.getEmail()));
		invoice.setWebsite(first(profile.getWebsite(), company.getWebsite()));
		invoice.setTin(first(profile.getTin(), company.getTin()));
		invoice.setVrn(first(profile.getVrn(), company.getVrn()));
		invoice.setLogo(dataUrl(profile.getLogo() != null && profile.getLogo().length > 0 ? profile.getLogo() : company.getLogo()));
		invoice.setBankAccounts(companyBankAccounts.of(company));

		invoice.setCustomerName(join(maintenance.getOwnerFirstName(), maintenance.getOwnerMiddleName(), maintenance.getOwnerLastName()));
		invoice.setCustomerCompanyName(trim(maintenance.getOwnerCompanyName()));
		invoice.setCustomerPhoneNo(trim(maintenance.getOwnerPhoneNo()));
		invoice.setCustomerAddress(trim(maintenance.getOwnerAddress()));

		invoice.setMaintenanceNo(maintenance.getNo());
		invoice.setJobCardNo(record.getJobCardNo());
		invoice.setChasisNo(trim(maintenance.getChasisNo()));
		invoice.setRegistrationNo(trim(maintenance.getRegistrationNo()));
		invoice.setVehicleEquipmentTypeName(maintenance.getVehicleEquipmentType() != null ? maintenance.getVehicleEquipmentType().getName() : "");
		invoice.setVehicleEquipmentColor(trim(maintenance.getVehicleEquipmentColor()));
		invoice.setTechnicianName(record.getTechnicianName());
		invoice.setCheckedInAt(record.getCheckedInAt());
		return invoice;
	}

	// ---------------------------------------------------------------------------------------------------------

	/** One job, with the vehicle's last visit: its previous maintenance by chassis */
	private MaintenanceRecordDTO single(Maintenance maintenance) {
		MaintenanceRecordDTO record = record(maintenance);
		record.setLastVisitAt("");
		record.setLastVisitNo("");
		for(Maintenance previous : visitsOf(maintenance.getChasisNo(), maintenance.getRegistrationNo())) {
			if(previous.getId() < maintenance.getId()) {
				record.setLastVisitAt(format(previous.getCheckedInDateTime() != null ? previous.getCheckedInDateTime() : previous.getCreatedDateTime()));
				record.setLastVisitNo(previous.getNo());
				break;
			}
		}
		return record;
	}

	/** A vehicle is known by its chassis number, or by its registration number when it has no chassis number */
	private List<Maintenance> visitsOf(String chasisNo, String registrationNo) {
		if(!trim(chasisNo).isEmpty()) return maintenanceRepository.findAllByChasisNoNewestFirst(trim(chasisNo));
		if(!trim(registrationNo).isEmpty()) return maintenanceRepository.findAllByRegistrationNoNewestFirst(trim(registrationNo));
		return new ArrayList<>();
	}

	/** A vehicle can be in only one open maintenance at a time; current is the job being edited, if any */
	private void assertNotInMaintenance(String chasisNo, String registrationNo, Maintenance current) {
		if(!chasisNo.isEmpty()) {
			boolean same = current != null && chasisNo.equalsIgnoreCase(trim(current.getChasisNo()));
			if(!same && maintenanceRepository.existsByChasisNoAndStatusIn(chasisNo, OPEN_MAINTENANCE)) {
				throw new InvalidOperationException("Chassis " + chasisNo + " is already in maintenance: open it from the list instead");
			}
		} else if(!registrationNo.isEmpty()) {
			boolean same = current != null && registrationNo.equalsIgnoreCase(trim(current.getRegistrationNo()));
			if(!same && maintenanceRepository.existsByRegistrationNoAndStatusIn(registrationNo, OPEN_MAINTENANCE)) {
				throw new InvalidOperationException("Registration " + registrationNo + " is already in maintenance: open it from the list instead");
			}
		}
	}

	private MaintenanceRecordDTO record(Maintenance maintenance) {
		MaintenanceRecordDTO record = new MaintenanceRecordDTO();
		BeanUtils.copyProperties(maintenanceService.get(maintenance.getId(), null), record);
		record.setVehicleEquipmentId(maintenance.getVehicleEquipment() != null ? maintenance.getVehicleEquipment().getId().toString() : "");
		record.setCreatedAt(format(maintenance.getCreatedDateTime()));
		record.setCreatedBy(maintenance.getCreatedByUser() != null ? maintenance.getCreatedByUser().getNickname() : "");
		record.setCheckedInAt(format(maintenance.getCheckedInDateTime()));
		record.setCheckedInBy(maintenance.getCheckedInByUser() != null ? maintenance.getCheckedInByUser().getNickname() : "");
		record.setCheckedOutAt(format(maintenance.getCheckedOutDateTime()));
		record.setCheckedOutBy(maintenance.getCheckedOutByUser() != null ? maintenance.getCheckedOutByUser().getNickname() : "");

		// The latest job card is the one reception works on
		List<MaintenanceJobCard> jobCards = maintenanceJobCardRepository.findAllByMaintenanceOrderByIdAsc(maintenance);
		MaintenanceJobCard jobCard = jobCards.isEmpty() ? null : jobCards.get(jobCards.size() - 1);
		if(jobCard != null) {
			record.setJobCardId(jobCard.getId().toString());
			record.setJobCardNo(jobCard.getNo());
			record.setJobCardStatus(jobCard.getStatus());
			record.setClosedBy(jobCard.getClosedByUser() != null ? jobCard.getClosedByUser().getNickname() : "");
			record.setClosedAt(format(jobCard.getClosedDateTime()));
		} else {
			record.setJobCardStatus("");
		}

		List<MaintenanceJobCardIssue> issues = maintenanceJobCardIssueRepository.findAllByMaintenanceJobCard_MaintenanceOrderByIdAsc(maintenance);
		Map<Long, BillReceivable> billByIssue = new HashMap<>();
		if(!issues.isEmpty()) {
			for(MaintenanceJobCardIssueBillReceivable link : maintenanceJobCardIssueBillReceivableRepository.findAllByMaintenanceJobCardIssueIn(issues)) {
				billByIssue.put(link.getMaintenanceJobCardIssue().getId(), link.getBillReceivable());
			}
		}
		Set<String> technicians = new LinkedHashSet<>();
		double total = 0, paid = 0, due = 0;
		for(MaintenanceJobCardIssue issue : issues) {
			MaintenanceRecordLineDTO line = new MaintenanceRecordLineDTO();
			line.setId(issue.getId().toString());
			line.setNo(issue.getNo());
			line.setMaintenanceIssueTypeName(issue.getMaintenanceIssueType() != null ? issue.getMaintenanceIssueType().getName() : "");
			line.setDescription(trim(issue.getDescription()).isEmpty() ? trim(issue.getName()) : issue.getDescription());
			line.setPrice(issue.getPrice());
			line.setCurrencyCode(issue.getCurrencyCode());
			line.setNoOfDays(issue.getNoOfDays());
			line.setStatus(issue.getStatus());
			line.setServiceSpecialist(issue.getServiceSpecialistUser() != null ? issue.getServiceSpecialistUser().getNickname() : "");
			// Reception lines carry a typed name; workshop lines a technician user
			String technician = !trim(issue.getTechnicianName()).isEmpty() ? issue.getTechnicianName().trim() : line.getServiceSpecialist();
			line.setTechnicianName(technician);
			if(!technician.isEmpty()) technicians.add(technician);
			BillReceivable bill = billByIssue.get(issue.getId());
			line.setBillNo(bill != null ? bill.getNo() : "");
			line.setPayStatus(bill != null ? bill.getPayStatus().toString() : "NA");
			if(bill != null) {
				total += bill.getAmount();
				paid += bill.getPaid();
				due += bill.getDue();
				line.setBilledAmount(bill.getAmount());
			}
			record.getLines().add(line);
		}
		record.setTechnicianName(String.join(", ", technicians));
		record.setTotalAmount(total);
		record.setPaidAmount(paid);
		record.setDueAmount(due);
		record.setPayStatus(billByIssue.isEmpty() ? "NONE" : due <= 0 ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID");
		return record;
	}

	private Maintenance findReceptionJob(Long id, HttpServletRequest httpRequest) {
		Maintenance maintenance = maintenanceRepository.findById(id).orElseThrow(() -> new NotFoundException("Maintenance not found"));
		if(!Maintenance.SOURCE_RECEPTION.equals(maintenance.getSource())) {
			throw new InvalidOperationException("This maintenance is run by the workshop, not by reception");
		}
		if(!Objects.equals(maintenance.getBranch().getId(), userService.getUserBranch(httpRequest).getId())) {
			throw new InvalidOperationException("This maintenance belongs to another branch");
		}
		if(!"CHECKED-IN".equals(maintenance.getStatus())) {
			throw new InvalidOperationException("This maintenance is " + maintenance.getStatus() + " and can no longer be changed");
		}
		return maintenance;
	}

	private MaintenanceJobCard openJobCard(Maintenance maintenance) {
		return maintenanceJobCardRepository.findFirstByMaintenanceAndStatusIn(maintenance, OPEN_JOB_CARD)
				.orElseThrow(() -> new InvalidOperationException("The job card is closed and sent to the cashier: it must be reopened to change it"));
	}

	private void validate(MaintenanceRequestDTO request) {
		// The chassis number is optional, but the vehicle must be identifiable by one or the other
		if(trim(request.getChasisNo()).isEmpty() && trim(request.getRegistrationNo()).isEmpty()) {
			throw new InvalidEntryException("Enter the chassis number or the registration number");
		}
		if(trim(request.getVehicleEquipmentTypeName()).isEmpty()) throw new InvalidEntryException("Choose the vehicle type");
		// Required by the database
		if(trim(request.getOwnerFirstName()).isEmpty() || trim(request.getOwnerLastName()).isEmpty()) {
			throw new InvalidEntryException("Enter the owner's first and last name");
		}
	}

	private VehicleEquipmentType findType(String name, Company company) {
		VehicleEquipmentType type = vehicleEquipmentTypeRepository.findByNameAndCompany(trim(name), company)
				.orElseThrow(() -> new NotFoundException("Vehicle type not found"));
		if(!Objects.equals(type.getCompany().getId(), company.getId())) throw new InvalidOperationException("Vehicle type does not belong to this company");
		return type;
	}

	private static void copyOwner(MaintenanceRequestDTO request, VehicleEquipment vehicleEquipment) {
		vehicleEquipment.setOwnerFirstName(trim(request.getOwnerFirstName()));
		vehicleEquipment.setOwnerMiddleName(trim(request.getOwnerMiddleName()));
		vehicleEquipment.setOwnerLastName(trim(request.getOwnerLastName()));
		vehicleEquipment.setOwnerCompanyName(trim(request.getOwnerCompanyName()));
		vehicleEquipment.setOwnerIdNo(trim(request.getOwnerIdNo()));
		vehicleEquipment.setOwnerIdType(trim(request.getOwnerIdType()));
		vehicleEquipment.setOwnerPhoneNo(trim(request.getOwnerPhoneNo()));
		vehicleEquipment.setOwnerEmail(trim(request.getOwnerEmail()));
		vehicleEquipment.setOwnerAddress(trim(request.getOwnerAddress()));
	}

	private static void copyForm(MaintenanceRequestDTO request, Maintenance maintenance, VehicleEquipmentType type) {
		maintenance.setOwnerFirstName(trim(request.getOwnerFirstName()));
		maintenance.setOwnerMiddleName(trim(request.getOwnerMiddleName()));
		maintenance.setOwnerLastName(trim(request.getOwnerLastName()));
		maintenance.setOwnerCompanyName(trim(request.getOwnerCompanyName()));
		maintenance.setOwnerIdNo(trim(request.getOwnerIdNo()));
		maintenance.setOwnerIdType(trim(request.getOwnerIdType()));
		maintenance.setOwnerPhoneNo(trim(request.getOwnerPhoneNo()));
		maintenance.setOwnerEmail(trim(request.getOwnerEmail()));
		maintenance.setOwnerAddress(trim(request.getOwnerAddress()));
		maintenance.setRegistrationNo(trim(request.getRegistrationNo()));
		maintenance.setCardNo(trim(request.getCardNo()));
		maintenance.setLeftFrontLamp(request.isLeftFrontLamp());
		maintenance.setRightFrontLamp(request.isRightFrontLamp());
		maintenance.setLeftRearLamp(request.isLeftRearLamp());
		maintenance.setRightRearLamp(request.isRightRearLamp());
		maintenance.setLeftSideMirror(request.isLeftSideMirror());
		maintenance.setRightSideMirror(request.isRightSideMirror());
		maintenance.setLeftWiper(request.isLeftWiper());
		maintenance.setRightWiper(request.isRightWiper());
		maintenance.setBackWiper(request.isBackWiper());
		maintenance.setFuelCap(request.isFuelCap());
		maintenance.setSpareTire(request.isSpareTire());
		maintenance.setBattery(request.isBattery());
		maintenance.setStarter(request.isStarter());
		maintenance.setAerial(request.isAerial());
		maintenance.setWheelCap(request.isWheelCap());
		maintenance.setRoundMirror(request.isRoundMirror());
		maintenance.setTireIndicator(request.isTireIndicator());
		maintenance.setHasKeys(request.isHasKeys());
		maintenance.setDeviceStatus(request.isDeviceStatus());
		maintenance.setComments(trim(request.getComments()));
		maintenance.setVehicleEquipmentType(type);
		maintenance.setVehicleEquipmentName(type.getName());
		maintenance.setVehicleEquipmentColor(trim(request.getVehicleEquipmentColor()));
	}

	private static String trim(String value) {
		return value == null ? "" : value.trim();
	}

	// The first real value: the System Profile is created with placeholders ("System Name", "NA"), which count as empty
	private static String first(String... values) {
		for(String value : values) {
			String v = trim(value);
			if(!v.isEmpty() && !v.equalsIgnoreCase("NA") && !v.equalsIgnoreCase("N/A") && !v.equalsIgnoreCase("System Name") && !v.equalsIgnoreCase("Contact Name")) return v;
		}
		return "";
	}

	private static String join(String... parts) {
		List<String> words = new ArrayList<>();
		for(String part : parts) if(!trim(part).isEmpty()) words.add(part.trim());
		return String.join(" ", words);
	}

	private static String format(LocalDateTime dateTime) {
		return dateTime == null ? "" : dateTime.format(DATE_TIME);
	}

	// pdfmake takes PNG and JPEG images as data URLs
	private static String dataUrl(byte[] image) {
		if(image == null || image.length < 4) return "";
		String type;
		if((image[0] & 0xFF) == 0x89 && image[1] == 'P' && image[2] == 'N' && image[3] == 'G') type = "image/png";
		else if((image[0] & 0xFF) == 0xFF && (image[1] & 0xFF) == 0xD8) type = "image/jpeg";
		else return "";
		return "data:" + type + ";base64," + Base64.getEncoder().encodeToString(image);
	}
}
