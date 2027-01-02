package com.orbix.api.modules.vehicleandequipmentmaintenance;

import java.util.List;

import javax.servlet.http.HttpServletRequest;
import javax.transaction.Transactional;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.orbix.api.api.commons.PageResponseDTO;
import com.orbix.api.modules.audit.Audited;

import lombok.RequiredArgsConstructor;

/** Reception › Maintenance, the maintenance history and the A4 invoice (RECEPTION_MAINTENANCE_PLAN.md) */
@RestController
@RequestMapping("/orbix-business-api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Transactional
public class ReceptionMaintenanceResource {

	private final ReceptionMaintenanceService receptionMaintenanceService;

	@PostMapping("/maintenances/reception/create")
	@PreAuthorize("hasAnyAuthority('MTNC-RECEPTION')")
	@Audited(category = "OPERATIONS", action = "MAINTENANCE_OPENED", entityType = "Maintenance", entityRef = "result.no", summary = "Opened reception maintenance {result.no} ({result.chasisNo})", details = {"result.chasisNo", "result.registrationNo", "result.jobCardNo"})
	public ResponseEntity<MaintenanceRecordDTO> create(@RequestBody MaintenanceRequestDTO maintenanceRequest, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.create(maintenanceRequest, request));
	}

	@PostMapping("/maintenances/reception/update")
	@PreAuthorize("hasAnyAuthority('MTNC-RECEPTION')")
	@Audited(category = "OPERATIONS", action = "MAINTENANCE_EDITED", entityType = "Maintenance", entityRef = "result.no", summary = "Edited reception maintenance {result.no} ({result.chasisNo})", details = {"result.chasisNo", "result.registrationNo"})
	public ResponseEntity<MaintenanceRecordDTO> update(@RequestBody MaintenanceRequestDTO maintenanceRequest, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.update(maintenanceRequest, request));
	}

	@PostMapping("/maintenances/reception/add_problem")
	@PreAuthorize("hasAnyAuthority('MTNC-RECEPTION')")
	@Audited(category = "OPERATIONS", action = "JOB_CARD_PROBLEM_ADDED", entityType = "Maintenance", entityRef = "result.no", summary = "Added a problem to job card {result.jobCardNo} of {result.no}", details = {"problemRequest.maintenanceIssueTypeName", "problemRequest.price", "problemRequest.noOfDays", "problemRequest.technicianName"})
	public ResponseEntity<MaintenanceRecordDTO> addProblem(@RequestBody ReceptionProblemRequestDTO problemRequest, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.addProblem(problemRequest, request));
	}

	@PostMapping("/maintenances/reception/remove_problem")
	@PreAuthorize("hasAnyAuthority('MTNC-RECEPTION')")
	@Audited(category = "OPERATIONS", action = "JOB_CARD_PROBLEM_REMOVED", entityType = "Maintenance", entityRef = "result.no", summary = "Removed a problem from job card {result.jobCardNo} of {result.no}", details = {"result.chasisNo", "result.jobCardNo"})
	public ResponseEntity<MaintenanceRecordDTO> removeProblem(@RequestBody ReceptionProblemRequestDTO problemRequest, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.removeProblem(problemRequest.getId(), request));
	}

	@PostMapping("/maintenances/reception/close_job_card")
	@PreAuthorize("hasAnyAuthority('MTNC-RECEPTION')")
	@Audited(category = "OPERATIONS", action = "JOB_CARD_CLOSED", entityType = "Maintenance", entityRef = "result.no", summary = "Submitted job card {result.jobCardNo} of {result.no}, {result.totalAmount} sent to the cashier", details = {"result.chasisNo", "result.jobCardNo", "result.technicianName", "result.totalAmount"})
	public ResponseEntity<MaintenanceRecordDTO> closeJobCard(@RequestBody MaintenanceRequestDTO maintenanceRequest, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.closeJobCard(maintenanceRequest.getId(), request));
	}

	@PostMapping("/maintenances/reception/check_out")
	@PreAuthorize("hasAnyAuthority('MTNC-RECEPTION')")
	@Audited(category = "OPERATIONS", action = "CHECKED_OUT", entityType = "Maintenance", entityRef = "result.no", summary = "Checked out reception maintenance {result.no} ({result.chasisNo})", details = {"result.chasisNo", "result.totalAmount", "result.paidAmount"})
	public ResponseEntity<MaintenanceRecordDTO> checkOut(@RequestBody MaintenanceRequestDTO maintenanceRequest, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.checkOut(maintenanceRequest.getId(), request));
	}

	@PostMapping("/maintenances/reception/reopen_job_card")
	@PreAuthorize("hasAnyAuthority('MTNC-REOPEN')")
	@Audited(category = "OPERATIONS", action = "JOB_CARD_REOPENED", entityType = "Maintenance", entityRef = "result.no", summary = "Reopened job card {result.jobCardNo} of {result.no}, its unpaid bills removed", details = {"result.chasisNo", "result.jobCardNo"})
	public ResponseEntity<MaintenanceRecordDTO> reopenJobCard(@RequestBody MaintenanceRequestDTO maintenanceRequest, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.reopenJobCard(maintenanceRequest.getId(), request));
	}

	@GetMapping("/maintenances/reception/page")
	@PreAuthorize("hasAnyAuthority('MTNC-RECEPTION')")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<PageResponseDTO<MaintenanceRecordDTO>> page(
			@RequestParam(name = "page") int page,
			@RequestParam(name = "size") int size,
			@RequestParam(name = "search", defaultValue = "") String search,
			HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.page(page, size, search, request));
	}

	@GetMapping("/maintenances/reception/get")
	@PreAuthorize("hasAnyAuthority('MTNC-RECEPTION')")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<MaintenanceRecordDTO> get(@RequestParam(name = "id") Long id, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.get(id, request));
	}

	@GetMapping("/maintenances/history")
	@PreAuthorize("hasAnyAuthority('MTNC-HISTORY')")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<MaintenanceRecordDTO>> history(@RequestParam(name = "chasis_no", required = false) String chasisNo,
			@RequestParam(name = "registration_no", required = false) String registrationNo, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.history(chasisNo, registrationNo, request));
	}

	// Also for Maintenance History, where the invoice of a job that has left is printed again
	@GetMapping("/maintenances/invoice")
	@PreAuthorize("hasAnyAuthority('FINCMTNC-ACCESS','MTNC-HISTORY')")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<MaintenanceInvoiceDTO> invoice(@RequestParam(name = "id") Long id, HttpServletRequest request) {
		return ResponseEntity.ok().body(receptionMaintenanceService.invoice(id, request));
	}
}
