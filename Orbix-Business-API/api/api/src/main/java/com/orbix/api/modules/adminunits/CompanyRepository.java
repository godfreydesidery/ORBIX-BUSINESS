package com.orbix.api.modules.adminunits;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface CompanyRepository extends JpaRepository<Company, Long> {

	Optional<Company> findByName(String name);

	// Only the names, so that the logo and related records are not loaded
	@Query("select c.brandName from Company c where c.active = true order by c.id")
	List<String> findActiveBrandNames();

	List<Company> findByActiveTrueOrderByIdAsc();

}
