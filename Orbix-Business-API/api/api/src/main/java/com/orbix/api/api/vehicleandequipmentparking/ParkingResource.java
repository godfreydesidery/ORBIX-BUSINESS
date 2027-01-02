package com.orbix.api.api.vehicleandequipmentparking;

import java.net.URI;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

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
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.orbix.api.api.commons.ApiCustomResponse;
import com.orbix.api.api.commons.PageResponseDTO;
import com.orbix.api.modules.audit.Audited;

import lombok.Data;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/orbix-business-api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Transactional
public class ParkingResource {
	
	private final ParkingService parkingService;
	
	private final ParkingBillReceivableRepository parkingBillReceivableRepository;
	
	private final ParkingRepository parkingRepository;
	
	@GetMapping("/parkings")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ParkingResponseDTO>>getAll(HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getAllParkings(request));
	}
	
	@GetMapping("/parkings/get_all_pending_or_checked_in")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ParkingResponseDTO>>getAllPendingAndCheckedIn(HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getAllPendingOrCheckedInParkings(request));
	}
	
	@GetMapping("/parkings/get_all_checked_in")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ParkingResponseDTO>>getAllCheckedIn(HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getAllCheckedInParkings(request));
	}
	
	@GetMapping("/parkings/get_all_with_discounts")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ParkingResponseDTO>>getAllWithDiscounts(HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getAllWithDiscounts(request));
	}
	
	@GetMapping("/parkings/get_all_cleared")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ParkingResponseDTO>>getAllCleared(HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getAllCleared(request));
	}
	
	@GetMapping("/parkings/get_today_checked_out")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ParkingResponseDTO>>getTodayCheckedOut(HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getTodayCheckedOut(request));
	}
	
	@GetMapping("/parkings/get_recent_checked_out")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ParkingResponseDTO>>getRecentCheckedOut(HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getRecentCheckedOut(request));
	}

	@GetMapping("/parkings/get_all_pending_or_checked_in_page")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<PageResponseDTO<ParkingResponseDTO>>getPendingAndCheckedInPage(
			@RequestParam(name = "page") int page,
			@RequestParam(name = "size") int size,
			@RequestParam(name = "search", defaultValue = "") String search,
			@RequestParam(name = "status", defaultValue = "") String status,
			HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getPendingOrCheckedInParkingPage(page, size, search, status, request));
	}

	@GetMapping("/parkings/get_all_checked_in_page")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<PageResponseDTO<ParkingResponseDTO>>getCheckedInPage(
			@RequestParam(name = "page") int page,
			@RequestParam(name = "size") int size,
			@RequestParam(name = "search", defaultValue = "") String search,
			HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getCheckedInParkingPage(page, size, search, request));
	}

	@GetMapping("/parkings/get_all_with_discounts_page")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<PageResponseDTO<ParkingResponseDTO>>getWithDiscountsPage(
			@RequestParam(name = "page") int page,
			@RequestParam(name = "size") int size,
			@RequestParam(name = "search", defaultValue = "") String search,
			HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getWithDiscountsParkingPage(page, size, search, request));
	}

	@GetMapping("/parkings/get_recent_checked_out_page")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<PageResponseDTO<ParkingResponseDTO>>getRecentCheckedOutPage(
			@RequestParam(name = "page") int page,
			@RequestParam(name = "size") int size,
			@RequestParam(name = "search", defaultValue = "") String search,
			HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getRecentCheckedOutParkingPage(page, size, search, request));
	}
	
	@PostMapping("/parkings/remove")
	@Audited(category = "OPERATIONS", action = "VEHICLE_REMOVED", entityType = "Parking", entityId = "parkingId", summary = "Removed the vehicle of parking {ref}: {reason}", details = {"reason"}, changeOf = Parking.class, changeId = "parkingId")
	//@PreAuthorize("hasAnyAuthority('COM-ALL')")
	public void remove(
			@RequestParam(name = "parking_id") Long parkingId,
			@RequestParam(name = "reason") String reason,
			HttpServletRequest request){		
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/parkings/remove").toUriString());
		parkingService.removeVehicleEquipment(parkingId, reason, request);
	}
	
	@GetMapping("/parkings/get_parking_summary")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<MonthlyParkingStatusResponseDTO>>getParkingSummary(
			@RequestParam(name = "year") int year,
			HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getMonthlyStats(year, request));
	}
	
	
	@GetMapping("/parkings/get")
	public ResponseEntity<ParkingResponseDTO>get(
			Long id,
			HttpServletRequest request){		
		return ResponseEntity.ok().body(parkingService.get(id, request));		
	}
	
	@GetMapping("/parkings/get_parking_bill_receivables")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ParkingBillReceivableResponseDTO>>getParkingBillReceivables(
			@RequestParam(name = "parking_id") Long id,
			HttpServletRequest request){		
		return ResponseEntity.ok().body(parkingService.getParkingBillReceivables(id, request));		
	}
	
	@GetMapping("/parkings/get_inspection")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<ParkingInspectionResponseDTO>getInspection(
			@RequestParam(name = "id") Long id,
			HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.getInspection(id, request));
	}
	
	/**
	 * Submits a vehicle's inspection. With its registration (owner, driver, parking zone and slot) it is REGISTERED,
	 * waiting for check-in; without it (the old flow) PENDING, waiting for registration
	 */
	@PostMapping("/parkings/create")
	@Audited(category = "OPERATIONS", action = "VEHICLE_INSPECTED", entityType = "Parking", entityId = "result.id", entityRef = "result.no", summary = "Inspected parking {result.no} ({result.chasisNo}), now {result.status}", details = {"result.chasisNo", "result.registrationNo", "result.driverName", "result.parkingZoneName", "result.parkingSlotNo"})
	@PreAuthorize("hasAnyAuthority('PKNG-INSPECT')")
	public ResponseEntity<ParkingResponseDTO>create(
			@RequestBody ParkingRequestDTO parkingRequest,
			HttpServletRequest request){		
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/parkings/create").toUriString());
		return ResponseEntity.created(uri).body(parkingService.createParking(parkingRequest, request));
	}
	
	/** Edits the inspection (and, with includesRegistration, the registration) of a vehicle not yet checked in; no new signatures */
	@PostMapping("/parkings/update")
	@Audited(category = "OPERATIONS", action = "INSPECTION_EDITED", entityType = "Parking", entityRef = "result.no", summary = "Edited the inspection of parking {ref}", changeOf = Parking.class, changeId = "parkingRequest.id")
	@PreAuthorize("hasAnyAuthority('PKNG-INSPECT')")
	public ResponseEntity<ParkingResponseDTO>update(
			@RequestBody ParkingRequestDTO parkingRequest,
			HttpServletRequest request){		
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/parkings/update").toUriString());
		return ResponseEntity.created(uri).body(parkingService.updateParking(parkingRequest, request));
	}
	
	@PostMapping("/parkings/modify")
	@Audited(category = "OPERATIONS", action = "RECORD_MODIFIED", entityType = "Parking", entityRef = "result.no", summary = "Modified parking {ref}", changeOf = Parking.class, changeId = "parkingRequest.id")
	//@PreAuthorize("hasAnyAuthority('COM-ALL')")
	public ResponseEntity<ParkingResponseDTO>modify(
			@RequestBody ParkingRequestDTO parkingRequest,
			HttpServletRequest request){		
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/parkings/modify").toUriString());
		return ResponseEntity.created(uri).body(parkingService.modifyParking(parkingRequest, request));
	}
	
	/** Registers an inspected vehicle: owner, agent, Sub T1, driver, parking zone and slot, signed by the registrar; it then waits for check-in */
	@PostMapping("/parkings/register")
	@Audited(category = "OPERATIONS", action = "VEHICLE_REGISTERED", entityType = "Parking", entityRef = "result.no", summary = "Registered parking {result.no} ({result.chasisNo}) in zone {result.parkingZoneName}, slot {result.parkingSlotNo}", details = {"result.chasisNo", "result.driverName", "result.tformNumber", "result.parkingZoneName", "result.parkingSlotNo"})
	@PreAuthorize("hasAnyAuthority('PKNG-REGISTER')")
	public ResponseEntity<ParkingResponseDTO>register(
			@RequestBody ParkingRequestDTO parkingRequest,
			HttpServletRequest request){
		return ResponseEntity.ok().body(parkingService.registerParking(parkingRequest, request));
	}

	/** Checks a registered vehicle in: card, keys and the day billing starts (the zone and slot come from registration) */
	@PostMapping("/parkings/check_in")
	@Audited(category = "OPERATIONS", action = "CHECKED_IN", entityType = "Parking", entityRef = "result.no", summary = "Checked in parking {result.no} ({result.chasisNo}), card {result.cardNo}", details = {"result.chasisNo", "result.parkingZoneName", "result.parkingSlotNo", "result.cardNo"})
	@PreAuthorize("hasAnyAuthority('PKNG-REGISTER')")
	public ResponseEntity<ParkingResponseDTO>checkIn(
			@RequestBody ParkingRequestDTO parkingRequest,
			HttpServletRequest request){		
		return ResponseEntity.ok().body(parkingService.checkIn(parkingRequest, request));		
	}
	
	@PostMapping("/parkings/check_out")
	@Audited(category = "OPERATIONS", action = "CHECKED_OUT", entityType = "Parking", entityRef = "result.no", summary = "Checked out parking {result.no} ({result.chasisNo})", details = {"result.chasisNo"})
	public ResponseEntity<ParkingResponseDTO>checkOut(
			@RequestBody ParkingRequestDTO parkingRequest,
			HttpServletRequest request){		
		return ResponseEntity.ok().body(parkingService.checkOut(parkingRequest, request));		
	}
	
	
	@GetMapping("/parkings/get_last_parking_bill_date")
	public Model getLastParkingBillDate(
			@RequestParam Long id,
			HttpServletRequest request){
		
		Model model = new Model();
		
		Optional<Parking> p = parkingRepository.findById(id);
		
		try {
			// Only the last bill is needed
			ParkingBillReceivable lastParkingBillReceivable = parkingBillReceivableRepository.findFirstByParkingOrderByIdDesc(p.get()).get();
			model.setStringData((lastParkingBillReceivable.getEndedAt().minusDays(1)).toString());
		}catch(Exception e) {
			model.setStringData("");
		}
		
		return model;	
	}
	
	@PostMapping("/parkings/create_parking_bill_receivable")
	@Audited(category = "FINANCE", action = "BILL_CREATED", entityType = "ParkingBillReceivable", entityRef = "result.parkingId", summary = "Created parking bill {result.id} for parking {result.parkingId}: {result.qty} x {result.price}, discount {result.discount}", details = {"result.parkingId", "result.qty", "result.price", "result.discount", "result.amount", "result.startedAt", "result.endedAt"})
	//@PreAuthorize("hasAnyAuthority('COM-ALL')")
	public ResponseEntity<ParkingBillReceivableResponseDTO>createParkingBillReceivable(
			@RequestBody ParkingBillReceivableRequestDTO parkingBillReceivableRequest,
			HttpServletRequest request){		
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/parkings/create").toUriString());
		
		String dateString = parkingBillReceivableRequest.getStartedAt() + " 00:00:00";
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
		LocalDateTime startedAt = LocalDateTime.parse(dateString, formatter);
		dateString = parkingBillReceivableRequest.getEndedAt() + " 00:00:00";
		LocalDateTime endedAt = LocalDateTime.parse(dateString, formatter);

		
		return ResponseEntity.created(uri).body(parkingService.createParkingBillReceivable(parkingBillReceivableRequest.getParkingId(), startedAt, endedAt, parkingBillReceivableRequest.getBillingType(), parkingBillReceivableRequest.getQty(), parkingBillReceivableRequest.getPrice(), parkingBillReceivableRequest.getDiscount(), parkingBillReceivableRequest.getAutoBilling(), request));
	}	
}

@Data
class Model{
	String stringData = "";
}
