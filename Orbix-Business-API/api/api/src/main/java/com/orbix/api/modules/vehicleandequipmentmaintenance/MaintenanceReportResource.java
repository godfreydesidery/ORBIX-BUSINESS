package com.orbix.api.modules.vehicleandequipmentmaintenance;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import javax.servlet.http.HttpServletRequest;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.orbix.api.exceptions.InvalidEntryException;
import com.orbix.api.modules.finance.BillReceivable;
import com.orbix.api.modules.identityandaccess.UserService;

import lombok.Data;
import lombok.RequiredArgsConstructor;

/**
 * Assessment Report: every job card line billed in the period (reception and workshop), with the vehicle, its owner,
 * the issue, the amount and the technician who did it. The page filters by technician and totals the amounts,
 * which also answers what each technician has done and brought in.
 */
@RestController
@RequestMapping("/orbix-business-api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class MaintenanceReportResource {

	private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

	private final MaintenanceJobCardIssueBillReceivableRepository maintenanceJobCardIssueBillReceivableRepository;
	private final UserService userService;

	@PostMapping("/maintenance_reports/get_assessment_report")
	@PreAuthorize("hasAnyAuthority('RPRT-MTNC')")
	@Transactional(readOnly = true)
	public ResponseEntity<List<AssessmentRowDTO>> getAssessmentReport(@RequestBody AssessmentPeriod period, HttpServletRequest request) {
		if(period == null || period.getFrom() == null || period.getTo() == null) throw new InvalidEntryException("Choose the From and To dates");
		if(period.getFrom().isAfter(period.getTo())) throw new InvalidEntryException("From must not be after To");

		List<AssessmentRowDTO> rows = new ArrayList<>();
		int sn = 1;
		for(MaintenanceJobCardIssueBillReceivable link : maintenanceJobCardIssueBillReceivableRepository.findAllBilledBetween(
				period.getFrom().atStartOfDay(), period.getTo().atTime(LocalTime.MAX), userService.getUserCompany(request))) {
			MaintenanceJobCardIssue issue = link.getMaintenanceJobCardIssue();
			Maintenance maintenance = issue.getMaintenanceJobCard().getMaintenance();
			BillReceivable bill = link.getBillReceivable();

			AssessmentRowDTO row = new AssessmentRowDTO();
			row.setSn(sn++);
			row.setMaintenanceNo(maintenance.getNo());
			String vehicleName = trim(maintenance.getVehicleEquipmentName());
			row.setVehicleName(!vehicleName.isEmpty() ? vehicleName
					: maintenance.getVehicleEquipmentType() != null ? maintenance.getVehicleEquipmentType().getName() : "");
			row.setRegistrationNo(trim(maintenance.getRegistrationNo()));
			row.setChasisNo(trim(maintenance.getChasisNo()));
			row.setOwnerName((trim(maintenance.getOwnerFirstName()) + " " + trim(maintenance.getOwnerLastName())).trim());
			row.setPhoneNo(trim(maintenance.getOwnerPhoneNo()));
			row.setIssue(issue.getMaintenanceIssueType() != null ? issue.getMaintenanceIssueType().getName()
					: !trim(issue.getDescription()).isEmpty() ? issue.getDescription() : trim(issue.getName()));
			row.setCost(issue.getPrice());
			row.setCurrencyCode(issue.getCurrencyCode());
			row.setAmount(bill.getAmount());
			row.setPaid(bill.getPaid());
			row.setPayStatus(bill.getPayStatus() != null ? bill.getPayStatus().toString() : "");
			// Reception lines carry a typed name; workshop lines a technician user
			row.setTechnician(!trim(issue.getTechnicianName()).isEmpty() ? issue.getTechnicianName().trim()
					: issue.getServiceSpecialistUser() != null ? issue.getServiceSpecialistUser().getNickname() : "");
			row.setDate(bill.getCreatedDateTime() != null ? bill.getCreatedDateTime().format(DATE_TIME) : "");
			rows.add(row);
		}
		return ResponseEntity.ok().body(rows);
	}

	private static String trim(String value) {
		return value == null ? "" : value.trim();
	}
}

@Data
class AssessmentPeriod {
	LocalDate from;
	LocalDate to;
}

@Data
class AssessmentRowDTO {
	int sn;
	String maintenanceNo;
	String vehicleName;
	String registrationNo;
	String chasisNo;
	String ownerName;
	String phoneNo;
	String issue;
	double cost; // in currencyCode, as entered on the job card
	String currencyCode;
	double amount; // amount and paid are in TZS
	double paid;
	String payStatus;
	String technician;
	String date;
}
