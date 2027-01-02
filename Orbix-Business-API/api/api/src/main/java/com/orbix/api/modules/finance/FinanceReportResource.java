package com.orbix.api.modules.finance;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import javax.servlet.http.HttpServletRequest;
import javax.transaction.Transactional;

import org.springframework.data.repository.query.Param;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.orbix.api.api.vehicleandequipmentparking.ParkingBillReceivableRepository;
import com.orbix.api.api.vehicleandequipmentparking.ParkingRepository;

import lombok.Data;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/orbix-business-api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Transactional
public class FinanceReportResource {
	private final ParkingRepository parkingRepository;
	private final ParkingBillReceivableRepository parkingBillReceivableRepository;
	
	private final CollectionRepository collectionRepository;
	private final BillReceivableCollectionRepository billReceivableCollectionRepository;
	private final CashCollectionAccess cashCollectionAccess; // which services and cashiers the caller may see
	
	
	@PostMapping("/finance_reports/get_cash_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IBillReceivableCollection>>getCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<IBillReceivableCollection> collections;
		
		collections = collectionRepository.findTotalCollectionByDateRangeAndCashier(
                dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1),
                cashCollectionAccess.cashier(nickname, request)
        );

	    return ResponseEntity.ok().body(cashCollectionAccess.filterSummary(collections));

	}
	
	@PostMapping("/finance_reports/get_cashier_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ICashierCollection>>getCashierCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<ICashierCollection> collections;
		
		if(!cashCollectionAccess.allowed(CashCollectionAccess.PARKING)) return ResponseEntity.ok().body(new java.util.ArrayList<>());
		String cashier = cashCollectionAccess.cashier(nickname, request);
		collections = billReceivableCollectionRepository.getCashierCollectionsByDateAndCashier(
                dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1),
                cashier == null ? "" : cashier
        );

	    return ResponseEntity.ok().body(collections);

	}
	
	
	@PostMapping("/finance_reports/get_parking_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IParkingCollection>>getParkingDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<IParkingCollection> collections;
		
		collections = collectionRepository.findParkingCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1)
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.PARKING, IParkingCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));

	}
	
	@PostMapping("/finance_reports/get_parking_service_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IParkingServiceCollection>>getParkingServiceDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<IParkingServiceCollection> collections;
		
		collections = collectionRepository.findParkingServiceCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1)
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.PARKING, IParkingServiceCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));
	}
	
	@PostMapping("/finance_reports/get_sales_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<ISalesCollection>>getSalesDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<ISalesCollection> collections;
		
		collections = collectionRepository.findSalesCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1)
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.SALES, ISalesCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));

	}
	
	@PostMapping("/finance_reports/get_restaurant_sales_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IRestaurantSalesCollection>>getRestaurantSalesDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<IRestaurantSalesCollection> collections;
		
		collections = collectionRepository.findRestaurantSalesCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1)
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.RESTAURANT, IRestaurantSalesCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));

	}
	
	@PostMapping("/finance_reports/get_storage_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IStorageCollection>>getStorageDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<IStorageCollection> collections;
		
		collections = collectionRepository.findStorageCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1)
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.STORAGE, IStorageCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));

	}
	
	@PostMapping("/finance_reports/get_bond_item_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IBondItemCollection>>getBondItemDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
	        @RequestParam(name = "bond_zone_id", required = false) Long bondZoneId,
			HttpServletRequest request){
		
		List<IBondItemCollection> collections;
		
		collections = collectionRepository.findBondItemCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1),
                bondZoneId
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.BOND, IBondItemCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));

	}
	
	@PostMapping("/finance_reports/get_maintenance_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IMaintenanceCollection>>getMaintenanceDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<IMaintenanceCollection> collections;
		
		collections = collectionRepository.findMaintenanceCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1)
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.MAINTENANCE, IMaintenanceCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));

	}
	
	@PostMapping("/finance_reports/get_weigh_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IWeighCollection>>getWeighDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<IWeighCollection> collections;
		
		collections = collectionRepository.findWeighCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1),
                dateRange.getNickname()
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.WEIGH, IWeighCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));

	}
	
	@PostMapping("/finance_reports/get_workshop_detailed_collections_by_dates")
	@org.springframework.transaction.annotation.Transactional(readOnly = true)
	public ResponseEntity<List<IWorkshopCollection>>getWorkshopDetailedCollectionByDates(
			@RequestBody DateRange dateRange,
	        @RequestParam(name = "nickname", required = false) String nickname,
			HttpServletRequest request){
		
		List<IWorkshopCollection> collections;
		
		collections = collectionRepository.findWorkshopCollectionsBetweenDates(
				dateRange.getFrom().atStartOfDay(),
                dateRange.getTo().atStartOfDay().plusDays(1),
                dateRange.getNickname()
				);
	    return ResponseEntity.ok().body(cashCollectionAccess.filter(collections, CashCollectionAccess.WORKSHOP, IWorkshopCollection::getCashierName, nickname != null ? nickname : dateRange.getNickname(), request));
	}
	
}

@Data
class CollectionResponseDTO{
	String reason;
	String amount;
	String paymentType;
	String cashierName;
}

@Data
class DateRange {
	LocalDate from;
	LocalDate to;
	String nickname;
}

