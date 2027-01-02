package com.orbix.api.modules.finance;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.orbix.api.api.commons.PayCode;
import com.orbix.api.api.commons.PayStatus;
import com.orbix.api.api.vehicleandequipmentparking.ParkingBillReceivableRepository;
import com.orbix.api.api.vehicleandequipmentparking.ParkingRepository;
import com.orbix.api.api.vehicleandequipmentparking.ParkingServiceBillReceivableRepository;
import com.orbix.api.exceptions.InvalidOperationException;
import com.orbix.api.modules.adminunits.DayService;
import com.orbix.api.modules.bond.BondItemBillReceivableRepository;
import com.orbix.api.modules.bond.BondItemRepository;
import com.orbix.api.modules.identityandaccess.User;
import com.orbix.api.modules.identityandaccess.UserService;
import com.orbix.api.modules.salesandmarketing.RestaurantSaleDetailBillReceivableRepository;
import com.orbix.api.modules.servicebay.MachineRepository;
import com.orbix.api.modules.servicebay.MachineServiceBillReceivableRepository;
import com.orbix.api.modules.servicebay.MachineServiceRepository;
import com.orbix.api.modules.vehicleandequipmentmaintenance.MaintenanceJobCardIssueBillReceivable;
import com.orbix.api.modules.vehicleandequipmentmaintenance.MaintenanceJobCardIssueBillReceivableRepository;
import com.orbix.api.modules.vehicleandequipmentmaintenance.MaintenanceRepository;
import com.orbix.api.modules.warehouse.StorageBillReceivableRepository;
import com.orbix.api.modules.warehouse.StorageRepository;
import com.orbix.api.modules.weighbridge.WeighBillReceivableRepository;
import com.orbix.api.modules.weighbridge.WeighRepository;

/** Maintenance bills may be paid in parts; every other bill is still paid in full or not at all */
public class PartialBillPaymentTest {

	private final BillReceivableRepository billRepository = mock(BillReceivableRepository.class);
	private final MaintenanceJobCardIssueBillReceivableRepository maintenanceLinkRepository = mock(MaintenanceJobCardIssueBillReceivableRepository.class);
	private final BillReceivableCollectionRepository billCollectionRepository = mock(BillReceivableCollectionRepository.class);
	private final CollectionRepository collectionRepository = mock(CollectionRepository.class);
	private final UserService userService = mock(UserService.class);
	private final DayService dayService = mock(DayService.class);

	private final BillReceivableServiceController service = new BillReceivableServiceController(billRepository,
			mock(ParkingRepository.class), mock(StorageRepository.class), mock(BondItemRepository.class), mock(WeighRepository.class),
			mock(MachineRepository.class), mock(MaintenanceRepository.class), mock(ParkingBillReceivableRepository.class),
			mock(ParkingServiceBillReceivableRepository.class), mock(StorageBillReceivableRepository.class),
			mock(BondItemBillReceivableRepository.class), mock(WeighBillReceivableRepository.class), maintenanceLinkRepository,
			mock(InvoiceReceivableDetailRepository.class), mock(MachineServiceRepository.class),
			mock(MachineServiceBillReceivableRepository.class), mock(RestaurantSaleDetailBillReceivableRepository.class),
			billCollectionRepository, collectionRepository, userService, dayService);

	private final List<BillReceivableCollection> collections = new ArrayList<>();
	private final List<MaintenanceJobCardIssueBillReceivable> maintenanceLinks = new ArrayList<>();

	@BeforeEach
	public void setUp() {
		when(dayService.getTimeStamp()).thenReturn(LocalDateTime.of(2026, 12, 20, 9, 0));
		when(userService.getUser((javax.servlet.http.HttpServletRequest) null)).thenReturn(new User());
		when(collectionRepository.save(any(Collection.class))).thenAnswer(i -> i.getArgument(0));
		when(billRepository.save(any(BillReceivable.class))).thenAnswer(i -> i.getArgument(0));
		when(billCollectionRepository.save(any(BillReceivableCollection.class))).thenAnswer(i -> {
			collections.add(i.getArgument(0));
			return i.getArgument(0);
		});
		when(maintenanceLinkRepository.findAllByBillReceivableIn(any())).thenReturn(maintenanceLinks);
	}

	private BillReceivable bill(long id, double amount, double paid, boolean maintenance) {
		BillReceivable bill = new BillReceivable();
		bill.setId(id);
		bill.setNo("BL/" + id);
		bill.setAmount(amount);
		bill.setPaid(paid);
		bill.setDue(amount - paid);
		bill.setPayStatus(paid > 0 ? PayStatus.PARTIAL : PayStatus.UNPAID);
		when(billRepository.findById(id)).thenReturn(Optional.of(bill));
		when(billRepository.findAllById(any())).thenReturn(List.of(bill));
		if(maintenance) {
			MaintenanceJobCardIssueBillReceivable link = new MaintenanceJobCardIssueBillReceivable();
			link.setBillReceivable(bill);
			maintenanceLinks.add(link);
		}
		return bill;
	}

	private static List<BillReceivableRequestDTO> paying(long id, double amount) {
		BillReceivableRequestDTO request = new BillReceivableRequestDTO();
		request.setId(id);
		request.setAmount(amount);
		return List.of(request);
	}

	@Test
	public void maintenanceBillCanBePaidInParts() {
		BillReceivable bill = bill(1L, 100000, 0, true);

		service.confirmBillPayment(paying(1L, 40000), PayCode.CASH, "", 40000, null);

		assertEquals(PayStatus.PARTIAL, bill.getPayStatus());
		assertEquals(40000, bill.getPaid(), 0.001);
		assertEquals(60000, bill.getDue(), 0.001);
		assertEquals(40000, collections.get(0).getAmount(), 0.001);
		assertTrue(collections.get(0).isPartial());
	}

	@Test
	public void lastPartClearsTheMaintenanceBill() {
		BillReceivable bill = bill(2L, 100000, 40000, true);

		service.confirmBillPayment(paying(2L, 60000), PayCode.CASH, "", 60000, null);

		assertEquals(PayStatus.PAID, bill.getPayStatus());
		assertEquals(100000, bill.getPaid(), 0.001);
		assertEquals(0, bill.getDue(), 0.001);
		assertFalse(collections.get(0).isPartial());
	}

	@Test
	public void moreThanTheDueIsRefused() {
		bill(3L, 100000, 0, true);
		assertThrows(InvalidOperationException.class, () -> service.confirmBillPayment(paying(3L, 150000), PayCode.CASH, "", 150000, null));
	}

	@Test
	public void otherBillsAreStillPaidInFull() {
		bill(4L, 50000, 0, false);
		assertThrows(InvalidOperationException.class, () -> service.confirmBillPayment(paying(4L, 20000), PayCode.CASH, "", 20000, null));
	}

	@Test
	public void otherBillsPaidInFullAsBefore() {
		BillReceivable bill = bill(5L, 50000, 0, false);

		service.confirmBillPayment(paying(5L, 50000), PayCode.CASH, "", 50000, null);

		assertEquals(PayStatus.PAID, bill.getPayStatus());
		assertEquals(50000, bill.getPaid(), 0.001);
		assertEquals(0, bill.getDue(), 0.001);
	}
}
