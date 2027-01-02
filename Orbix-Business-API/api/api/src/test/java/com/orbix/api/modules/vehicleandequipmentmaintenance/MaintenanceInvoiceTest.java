package com.orbix.api.modules.vehicleandequipmentmaintenance;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.orbix.api.api.commons.PayStatus;
import com.orbix.api.exceptions.InvalidOperationException;
import com.orbix.api.modules.adminunits.Branch;
import com.orbix.api.modules.adminunits.Company;
import com.orbix.api.modules.adminunits.CompanyBankAccountDTO;
import com.orbix.api.modules.adminunits.CompanyBankAccounts;
import com.orbix.api.modules.adminunits.CurrencyCodes;
import com.orbix.api.modules.adminunits.DayService;
import com.orbix.api.modules.adminunits.SystemProfile;
import com.orbix.api.modules.adminunits.SystemProfileService;
import com.orbix.api.modules.finance.BillReceivable;
import com.orbix.api.modules.identityandaccess.User;
import com.orbix.api.modules.identityandaccess.UserService;

public class MaintenanceInvoiceTest {

	private static final LocalDateTime PAID_AT = LocalDateTime.of(2026, 12, 19, 10, 30);

	private final MaintenanceRepository maintenanceRepository = mock(MaintenanceRepository.class);
	private final MaintenanceService maintenanceService = mock(MaintenanceService.class);
	private final MaintenanceJobCardIssueBillReceivableRepository billLinkRepository = mock(MaintenanceJobCardIssueBillReceivableRepository.class);
	private final SystemProfileService systemProfileService = mock(SystemProfileService.class);
	private final UserService userService = mock(UserService.class);
	private final DayService dayService = mock(DayService.class);
	private final CompanyBankAccounts companyBankAccounts = mock(CompanyBankAccounts.class);
	private final ReceptionMaintenanceService service = new ReceptionMaintenanceService(maintenanceRepository, maintenanceService,
			mock(MaintenanceJobCardRepository.class), mock(MaintenanceJobCardIssueRepository.class), null, billLinkRepository,
			null, null, null, systemProfileService, userService, dayService, null, companyBankAccounts);

	private final List<MaintenanceJobCardIssueBillReceivable> links = new ArrayList<>();
	private final Company company = company(1L, "SIGHMAN SAFARI HAULAGE");

	@BeforeEach
	public void setUp() {
		Branch branch = new Branch();
		branch.setName("YARD");
		branch.setCompany(company);
		Maintenance maintenance = new Maintenance();
		maintenance.setId(7L);
		maintenance.setNo("MTC/7");
		maintenance.setBranch(branch);
		when(maintenanceRepository.findById(7L)).thenReturn(Optional.of(maintenance));
		when(maintenanceService.get(any(), any())).thenReturn(new MaintenanceResponseDTO());
		when(billLinkRepository.findAllByMaintenanceJobCardIssue_MaintenanceJobCard_Maintenance(maintenance)).thenReturn(links);
		when(systemProfileService.getSystemProfile(any())).thenReturn(new SystemProfile());
		when(userService.getUser(any(javax.servlet.http.HttpServletRequest.class))).thenReturn(new User());
		when(userService.getUser((javax.servlet.http.HttpServletRequest) null)).thenReturn(new User());
		when(userService.getUserCompany(any())).thenReturn(company);
		when(dayService.getTimeStamp()).thenReturn(LocalDateTime.of(2026, 12, 20, 9, 0));
	}

	@Test
	public void beforePaymentEverythingIsDue() {
		bill(1, 30000, 0, 30000, PayStatus.UNPAID, null);
		bill(2, 20000, 0, 20000, PayStatus.UNPAID, null);
		assertInvoice(2, 50000, 0, 50000, "UNPAID", "");
	}

	@Test
	public void afterPaymentEveryBillIsShownAsPaid() {
		bill(1, 30000, 30000, 0, PayStatus.PAID, PAID_AT.minusDays(1));
		bill(2, 20000, 20000, 0, PayStatus.PAID, PAID_AT);
		MaintenanceInvoiceDTO invoice = assertInvoice(2, 50000, 50000, 0, "PAID", "2026-12-19 10:30");
		assertEquals("INV/MTC/7", invoice.getInvoiceNo());
		assertEquals("SIGHMAN SAFARI HAULAGE", invoice.getCompanyName());
		assertEquals("YARD", invoice.getBranchName());
	}

	@Test
	public void partPaymentShowsTheBalance() {
		bill(1, 30000, 30000, 0, PayStatus.PAID, PAID_AT);
		bill(2, 20000, 5000, 15000, PayStatus.PARTIAL, null);
		assertInvoice(2, 50000, 35000, 15000, "PARTIAL", "2026-12-19 10:30");
	}

	@Test
	public void aPaymentThatCompletedAPartPaymentCountsInFull() {
		// confirmBillPayment keeps only the last payment as paid
		bill(1, 20000, 15000, 0, PayStatus.PAID, PAID_AT);
		assertInvoice(1, 20000, 20000, 0, "PAID", "2026-12-19 10:30");
	}

	@Test
	public void aCostInDollarsIsInvoicedInShillings() {
		bill(1, 30000, 0, 30000, PayStatus.UNPAID, null);
		bill(2, 650000, 0, 650000, PayStatus.UNPAID, null);
		links.get(1).getMaintenanceJobCardIssue().setPrice(250);
		links.get(1).getMaintenanceJobCardIssue().setCurrencyCode("USD");
		MaintenanceInvoiceDTO invoice = assertInvoice(2, 680000, 0, 680000, "UNPAID", "");
		assertEquals("TZS", invoice.getLines().get(0).getCurrencyCode()); // none saved
		assertEquals("USD", invoice.getLines().get(1).getCurrencyCode());
		assertEquals(250, invoice.getLines().get(1).getCost());
		assertEquals(650000, invoice.getLines().get(1).getAmount());
	}

	@Test
	public void theCurrencyListStartsWithTzsAndRefusesUnknownCodes() {
		List<String> codes = new ArrayList<>();
		CurrencyCodes.all().forEach(c -> codes.add(c.getCode()));
		assertEquals("TZS", codes.get(0));
		assertEquals(true, codes.containsAll(List.of("USD", "EUR", "GBP", "KES", "UGX", "CNY")));
		assertEquals("TZS", CurrencyCodes.validated(null));
		assertEquals("USD", CurrencyCodes.validated("usd"));
		assertThrows(com.orbix.api.exceptions.InvalidEntryException.class, () -> CurrencyCodes.validated("XYZ"));
	}

	@Test
	public void theCompanysBankAccountsAreOnTheInvoice() {
		bill(1, 30000, 0, 30000, PayStatus.UNPAID, null);
		List<CompanyBankAccountDTO> accounts = List.of(new CompanyBankAccountDTO("CRDB", "0150", "Dr. Mazda"), new CompanyBankAccountDTO("NMB", "2071", ""));
		when(companyBankAccounts.of(company)).thenReturn(accounts);
		assertEquals(accounts, service.invoice(7L, null).getBankAccounts());
	}

	@Test
	public void nothingToInvoiceWithoutBills() {
		assertThrows(InvalidOperationException.class, () -> service.invoice(7L, null));
	}

	@Test
	public void anotherCompanyIsRefused() {
		bill(1, 30000, 0, 30000, PayStatus.UNPAID, null);
		when(userService.getUserCompany(any())).thenReturn(company(2L, "OTHER"));
		assertThrows(InvalidOperationException.class, () -> service.invoice(7L, null));
	}

	private MaintenanceInvoiceDTO assertInvoice(int lines, double total, double paid, double due, String payStatus, String paidAt) {
		MaintenanceInvoiceDTO invoice = service.invoice(7L, null);
		assertEquals(lines, invoice.getLines().size());
		assertEquals(total, invoice.getTotal());
		assertEquals(paid, invoice.getPaid());
		assertEquals(due, invoice.getDue());
		assertEquals(payStatus, invoice.getPayStatus());
		assertEquals(paidAt, invoice.getPaidAt());
		return invoice;
	}

	private void bill(long id, double amount, double paid, double due, PayStatus payStatus, LocalDateTime paidAt) {
		BillReceivable bill = new BillReceivable();
		bill.setNo("BL/" + id);
		bill.setAmount(amount);
		bill.setPaid(paid);
		bill.setDue(due);
		bill.setPayStatus(payStatus);
		bill.setPaidDateTime(paidAt);
		MaintenanceIssueType type = new MaintenanceIssueType();
		type.setName("Brakes");
		MaintenanceJobCardIssue issue = new MaintenanceJobCardIssue();
		issue.setMaintenanceIssueType(type);
		MaintenanceJobCardIssueBillReceivable link = new MaintenanceJobCardIssueBillReceivable();
		link.setId(id);
		link.setBillReceivable(bill);
		link.setMaintenanceJobCardIssue(issue);
		links.add(link);
	}

	private static Company company(Long id, String name) {
		Company company = new Company();
		company.setId(id);
		company.setBrandName(name);
		return company;
	}
}
