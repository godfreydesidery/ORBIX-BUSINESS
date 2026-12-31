package com.orbix.api.modules.adminunits;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import com.orbix.api.exceptions.InvalidEntryException;

import lombok.RequiredArgsConstructor;

/** The bank accounts of the company profile */
@Component
@RequiredArgsConstructor
public class CompanyBankAccounts {

	private final CompanyBankAccountRepository companyBankAccountRepository;

	public List<CompanyBankAccountDTO> of(Company company) {
		List<CompanyBankAccountDTO> accounts = new ArrayList<>();
		for(CompanyBankAccount account : companyBankAccountRepository.findAllByCompanyOrderByIdAsc(company)) {
			accounts.add(new CompanyBankAccountDTO(account.getBankName(), account.getAccountNo(), trim(account.getAccountName())));
		}
		return accounts;
	}

	/** Makes the given list the company's accounts. No list (a caller that does not know of accounts) changes nothing */
	public void replace(Company company, List<CompanyBankAccountDTO> requested) {
		if(requested == null) return;
		List<CompanyBankAccountDTO> accounts = validated(requested);
		if(accounts.equals(of(company))) return;
		companyBankAccountRepository.deleteAll(companyBankAccountRepository.findAllByCompanyOrderByIdAsc(company));
		for(CompanyBankAccountDTO row : accounts) {
			CompanyBankAccount account = new CompanyBankAccount();
			account.setCompany(company);
			account.setBankName(row.getBankName());
			account.setAccountNo(row.getAccountNo());
			account.setAccountName(row.getAccountName());
			companyBankAccountRepository.save(account);
		}
	}

	// Trimmed, without the empty rows
	private static List<CompanyBankAccountDTO> validated(List<CompanyBankAccountDTO> requested) {
		List<CompanyBankAccountDTO> accounts = new ArrayList<>();
		for(CompanyBankAccountDTO row : requested) {
			CompanyBankAccountDTO account = new CompanyBankAccountDTO(trim(row.getBankName()), trim(row.getAccountNo()), trim(row.getAccountName()));
			if(account.getBankName().isEmpty() && account.getAccountNo().isEmpty() && account.getAccountName().isEmpty()) continue;
			if(account.getBankName().isEmpty() || account.getAccountNo().isEmpty()) {
				throw new InvalidEntryException("Each bank account needs a bank name and an account number");
			}
			if(account.getBankName().length() > 100 || account.getAccountNo().length() > 50 || account.getAccountName().length() > 150) {
				throw new InvalidEntryException("Bank account details are too long");
			}
			accounts.add(account);
		}
		return accounts;
	}

	private static String trim(String value) {
		return value == null ? "" : value.trim();
	}
}
