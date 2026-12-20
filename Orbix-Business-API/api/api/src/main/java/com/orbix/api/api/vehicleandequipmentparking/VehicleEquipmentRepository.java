package com.orbix.api.api.vehicleandequipmentparking;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.orbix.api.modules.adminunits.Branch;

public interface VehicleEquipmentRepository extends JpaRepository<VehicleEquipment, Long> {

	List<VehicleEquipment> findAllByActiveTrue();

	List<VehicleEquipment> findTop2000ByActiveTrue();

	@Query("SELECT v.chasisNo FROM VehicleEquipment v WHERE v.active = true ORDER BY v.id")
	List<String> getActiveChasisNos(Pageable pageable);

	//Optional<VehicleEquipment> findByChasisNoAndActiveTrue(String chasisNo);
	
	Optional<VehicleEquipment> findFirstByChasisNoAndActiveTrue(String chasisNo);

	/** A vehicle with this chassis in the branch that has never had a parking: registered, its inspection not yet submitted */
	@Query("SELECT CASE WHEN COUNT(v) > 0 THEN true ELSE false END FROM VehicleEquipment v WHERE v.chasisNo = :chasisNo AND v.branch = :branch"
			+ " AND NOT EXISTS (SELECT p.id FROM Parking p WHERE p.vehicleEquipment = v)")
	boolean existsAwaitingInspection(@Param("chasisNo") String chasisNo, @Param("branch") Branch branch);

	/** Vehicles with this chassis in the branch that have never had a parking, newest first */
	@Query("SELECT v FROM VehicleEquipment v WHERE v.chasisNo = :chasisNo AND v.branch = :branch"
			+ " AND NOT EXISTS (SELECT p.id FROM Parking p WHERE p.vehicleEquipment = v) ORDER BY v.id DESC")
	List<VehicleEquipment> findAwaitingInspection(@Param("chasisNo") String chasisNo, @Param("branch") Branch branch);

	/** The same, for a vehicle with no chassis number: found by its reg number */
	@Query("SELECT v FROM VehicleEquipment v WHERE v.registrationNo = :registrationNo AND (v.chasisNo IS NULL OR v.chasisNo = '') AND v.branch = :branch"
			+ " AND NOT EXISTS (SELECT p.id FROM Parking p WHERE p.vehicleEquipment = v) ORDER BY v.id DESC")
	List<VehicleEquipment> findAwaitingInspectionByRegistrationNo(@Param("registrationNo") String registrationNo, @Param("branch") Branch branch);

	List<VehicleEquipment> findAllByBranchAndChasisNoContainingIgnoreCase(Branch userBranch, String chasisNoLike);

	/** Vehicles of the branch whose chassis or registration number contains the text, newest first */
	@Query("SELECT v FROM VehicleEquipment v WHERE v.branch = :branch"
			+ " AND (LOWER(v.chasisNo) LIKE LOWER(CONCAT('%', :text, '%')) OR LOWER(v.registrationNo) LIKE LOWER(CONCAT('%', :text, '%'))) ORDER BY v.id DESC")
	List<VehicleEquipment> findAllByBranchAndChasisOrRegistrationNoContaining(@Param("branch") Branch branch, @Param("text") String text);

}
