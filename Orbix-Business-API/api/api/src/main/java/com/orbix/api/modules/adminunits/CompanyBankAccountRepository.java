package com.orbix.api.modules.adminunits;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CompanyBankAccountRepository extends JpaRepository<CompanyBankAccount, Long> {

	// In the order they were entered
	List<CompanyBankAccount> findAllByCompanyOrderByIdAsc(Company company);
}
