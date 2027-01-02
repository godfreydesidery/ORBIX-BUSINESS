package com.orbix.api.modules.warehouse;

import org.springframework.security.access.prepost.PreAuthorize;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import javax.servlet.http.HttpServletRequest;
import javax.transaction.Transactional;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.orbix.api.exceptions.InvalidOperationException;
import com.orbix.api.exceptions.NotFoundException;
import com.orbix.api.modules.identityandaccess.User;
import com.orbix.api.modules.identityandaccess.UserRepository;
import com.orbix.api.modules.identityandaccess.UserService;

import lombok.Data;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/orbix-business-api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Transactional
public class StorageReportResource {
	private final StorageRepository storageRepository;
	private final StorageBillReceivableRepository storageBillReceivableRepository;
	private final UserService userService;
	private final UserRepository userRepository;
	
	private final RemovedGoodRepository removedGoodRepository;
	
	
	@PostMapping("/storage_reports/get_totals_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<StorageTotalsResponseDTO>getTotalsByDates(
			@RequestBody DateRange dateRange,
			HttpServletRequest request){
		
		StorageTotalsResponseDTO storageTotalsResponse = new StorageTotalsResponseDTO();
		storageTotalsResponse.setCheckedIn(String.valueOf(storageRepository.countByStatus("CHECKED-IN")));
		
		return ResponseEntity.ok().body(storageTotalsResponse);
	}
	
	@PostMapping("/storage_reports/get_registration_report")
	@PreAuthorize("hasAnyAuthority('RPRT-STORES')")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<RegistrationResponseDTO>>getRegistrationReportByDateAndReceptionist(
			@RequestBody DateRange dateRange,
			@RequestParam(name = "nickname") String cashierName,
			HttpServletRequest request){
		
		User user = null;
		if(!cashierName.equals("")) {
			Optional<User> user_ = userRepository.findByNickname(cashierName);
			if(user_.isPresent()) {
				user = user_.get();
			}else {
				throw new NotFoundException("User not found");
			}
		}
		
		List<IStorageRegistration> storages = new ArrayList<>();
		List<String> statuses = new ArrayList<>();
		statuses.add("CHECKED-IN");
		statuses.add("CHECKED-OUT");
		if(user != null) {
			
			storages = storageRepository.getRegistrationReportByCreatedByUser(
			        user, 
			        dateRange.getFrom().atStartOfDay(),
			        dateRange.getTo().atTime(LocalTime.MAX),
			        statuses
			    );		
					
		}else {
			storages = storageRepository.getRegistrationReport(
			        dateRange.getFrom().atStartOfDay(),
			        dateRange.getTo().atTime(LocalTime.MAX),
			        statuses
			    );	
		}
		
		List<RegistrationResponseDTO> registrationResponses = new ArrayList<>();
		int sn = 1;
		for(IStorageRegistration storage : storages) {
			RegistrationResponseDTO registrationResponse = new RegistrationResponseDTO();
			registrationResponse.setRegisteredDate(storage.getCreatedDateTime().toString());
			registrationResponse.setRegisteredBy(storage.getCreatedByNickname());
			registrationResponse.setSn(String.valueOf(sn));
			registrationResponses.add(registrationResponse);
			sn++;
		}
		return ResponseEntity.ok().body(registrationResponses);
		
	}
	
	@PostMapping("/storage_reports/get_storage_report")
	@PreAuthorize("hasAnyAuthority('RPRT-STORES')")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<StorageResponseDTO>>getStorageReportByDateAndReceptionist(
			@RequestBody DateRange dateRange,
			@RequestParam(name = "status") String status,
			HttpServletRequest request){
		
		
		List<IStorageReportRow> storages = new ArrayList<>();
		List<String> statuses = new ArrayList<>();
		if(status.equals("") || status.equals("--All--")) {
			statuses.add("CHECKED-IN");
			statuses.add("CHECKED-OUT");
		}else if(status.equals("Checked In")) {
			statuses.add("CHECKED-IN");
		}else if(status.equals("Checked Out")) {
			statuses.add("CHECKED-OUT");
		}else {
			throw new InvalidOperationException("Invalid Option selected");
		}
		
		storages = storageRepository.getStorageReport(
		        dateRange.getFrom().atStartOfDay(),
		        dateRange.getTo().atTime(LocalTime.MAX),
		        statuses
		    );
		
		List<StorageResponseDTO> storageResponses = new ArrayList<>();
		int sn = 1;
		for(IStorageReportRow storage : storages) {
			StorageResponseDTO storageResponse = new StorageResponseDTO();
			storageResponse.setNo(storage.getNo());
			storageResponse.setGoodName(storage.getGoodName());
			storageResponse.setOwnerFirstName(storage.getOwnerFirstName());
			storageResponse.setOwnerLastName(storage.getOwnerLastName());
			storageResponse.setOwnerPhoneNo(storage.getOwnerPhoneNo());
			storageResponse.setBillingAmount(String.valueOf(storage.getBillingAmount()));
			storageResponse.setInitialQty(String.valueOf(storage.getInitialQty()));
			storageResponse.setBillingType(storage.getBillingType());
			storageResponse.setCheckedInAt(
				    Optional.ofNullable(storage.getCheckedInDateTime())
				            .map(Object::toString)
				            .orElse("")
				);
				storageResponse.setCheckedOutAt(
				    Optional.ofNullable(storage.getCheckedOutDateTime())
				            .map(Object::toString)
				            .orElse("")
				);
			storageResponse.setSn(String.valueOf(sn));
			storageResponse.setStatus(storage.getStatus());
			storageResponse.setCreatedBy(storage.getCreatedByNickname());
			
			if(storage.getCheckedInByNickname() != null) {
				storageResponse.setCheckedInBy(storage.getCheckedInByNickname());
			}
			
			if(storage.getCheckedOutByNickname() != null) {
				storageResponse.setCheckedOutBy(storage.getCheckedOutByNickname());
			}
			
			storageResponses.add(storageResponse);
						
			sn++;
			
		}
		return ResponseEntity.ok().body(storageResponses);
		
	}
	
	@PostMapping("/storage_reports/get_goods_removed_report")
	@PreAuthorize("hasAnyAuthority('RPRT-STORES')")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<GoodsRemovedResponseDTO>>getGoodsRemovedReport(
			@RequestBody DateRange dateRange,
			HttpServletRequest request){
		
		List<RemovedGood> removedGoods = removedGoodRepository.findAllByCreatedDateTimeBetween(dateRange.getFrom().atStartOfDay(),
		        dateRange.getTo().atTime(LocalTime.MAX));
		
		List<GoodsRemovedResponseDTO> goodRemovedResponses = new ArrayList<>();
		
		int sn = 1;
		for(RemovedGood removedGood : removedGoods) {
			GoodsRemovedResponseDTO goodsRemovedResponse = new GoodsRemovedResponseDTO();
			goodsRemovedResponse.setSn(String.valueOf(sn));
			goodsRemovedResponse.setCustomerName(removedGood.getStorage().getOwnerFirstName() + " " + removedGood.getStorage().getOwnerLastName());
			if(removedGood.getStorage().getOwnerPhoneNo() != null) {
				goodsRemovedResponse.setPhoneNo(removedGood.getStorage().getOwnerPhoneNo());
			}else {
				goodsRemovedResponse.setPhoneNo("");
			}
			
			if(removedGood.getStorage().getGoodName() != null) {
				goodsRemovedResponse.setGoodName(removedGood.getStorage().getGoodName());
			}else {
				goodsRemovedResponse.setGoodName("");
			}
			
			goodsRemovedResponse.setQty(String.valueOf(removedGood.getQty()));
			goodsRemovedResponse.setReason(removedGood.getReason());
			goodsRemovedResponse.setDateTime(removedGood.getCreatedDateTime().toString());
			goodsRemovedResponse.setRegisteredBy(removedGood.getStorage().getCheckedInByUser().getNickname());
			goodsRemovedResponse.setRemovedBy(removedGood.getCreatedByUser().getNickname());
			goodRemovedResponses.add(goodsRemovedResponse);
			sn++;
		}
		return ResponseEntity.ok().body(goodRemovedResponses);
		
	}
}

@Data
class StorageTotalsResponseDTO{
	String checkedIn;	
}

@Data
class DateRange {
	LocalDate from;
	LocalDate to;
}

@Data
class RegistrationResponseDTO{
	String sn;
	String chassisNo;
	String vehicleType;
	String keyStatus;
	String registeredDate;
	String registeredBy;	
}

@Data
class GoodsRemovedResponseDTO{
	String sn;
	String customerName;
	String phoneNo;
	String goodName;
	String qty;
	String reason;
	String dateTime;
	String registeredBy;
	String removedBy;
}
