package com.orbix.api.modules.adminunits;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.orbix.api.exceptions.InvalidEntryException;

public class CompanyBankAccountsTest {

	private final CompanyBankAccountRepository repository = mock(CompanyBankAccountRepository.class);
	private final CompanyBankAccounts accounts = new CompanyBankAccounts(repository);
	private final Company company = new Company();

	@Test
	public void severalAccountsAreSavedTrimmedAndEmptyRowsSkipped() {
		accounts.replace(company, List.of(row(" CRDB ", " 0150 ", "Dr. Mazda"), row("", null, " "), row("NMB", "2071", null)));
		ArgumentCaptor<CompanyBankAccount> saved = ArgumentCaptor.forClass(CompanyBankAccount.class);
		verify(repository, times(2)).save(saved.capture());
		assertEquals("CRDB", saved.getAllValues().get(0).getBankName());
		assertEquals("0150", saved.getAllValues().get(0).getAccountNo());
		assertEquals("NMB", saved.getAllValues().get(1).getBankName());
	}

	@Test
	public void noListChangesNothing() {
		accounts.replace(company, null);
		verifyNoInteractions(repository);
	}

	@Test
	public void anEmptyListRemovesTheSavedAccounts() {
		List<CompanyBankAccount> saved = List.of(saved("CRDB", "0150"));
		when(repository.findAllByCompanyOrderByIdAsc(company)).thenReturn(saved);
		accounts.replace(company, List.of());
		verify(repository).deleteAll(saved);
		verify(repository, never()).save(any());
	}

	@Test
	public void theSameListIsNotWrittenAgain() {
		when(repository.findAllByCompanyOrderByIdAsc(company)).thenReturn(List.of(saved("CRDB", "0150")));
		accounts.replace(company, List.of(row("CRDB", "0150", "")));
		verify(repository, never()).deleteAll(any());
		verify(repository, never()).save(any());
	}

	@Test
	public void anIncompleteAccountIsRefusedBeforeAnythingIsDeleted() {
		assertThrows(InvalidEntryException.class, () -> accounts.replace(company, List.of(row("CRDB", "", "Dr. Mazda"))));
		assertThrows(InvalidEntryException.class, () -> accounts.replace(company, List.of(row("", "0150", ""))));
		verifyNoInteractions(repository);
	}

	private static CompanyBankAccountDTO row(String bank, String no, String name) {
		return new CompanyBankAccountDTO(bank, no, name);
	}

	private static CompanyBankAccount saved(String bank, String no) {
		CompanyBankAccount account = new CompanyBankAccount();
		account.setBankName(bank);
		account.setAccountNo(no);
		return account;
	}
}
