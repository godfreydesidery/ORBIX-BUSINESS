package com.orbix.api.api.vehicleandequipmentparking;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import javax.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.orbix.api.modules.identityandaccess.User;
import com.orbix.api.api.commons.PayStatus;

public interface ParkingRepository extends JpaRepository<Parking, Long> {

	List<Parking> findAllByStatusIn(List<String> statuses);

	/** The parking, locked until the transaction ends, for changes that must not run twice at once */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT p FROM Parking p WHERE p.id = :id")
	Optional<Parking> findByIdForUpdate(@Param("id") Long id);

	/** Registered and checked-in parkings per zone, as [zone id, count], for the zones' free space (a slot is held from
	 * registration until check-out; a vehicle out on a trip keeps its space) */
	@Query("SELECT p.parkingZone.id, COUNT(p) FROM Parking p WHERE p.status IN ('REGISTERED', 'CHECKED-IN') AND p.parkingZone IN :zones GROUP BY p.parkingZone.id")
	List<Object[]> countCheckedInByZone(@Param("zones") List<ParkingZone> zones);

	long countByParkingZoneAndStatus(ParkingZone parkingZone, String status);

	long countByParkingZoneAndStatusIn(ParkingZone parkingZone, List<String> statuses);

	/** How many of the zone's slots 1..max are held by registered or checked-in vehicles (vehicles parked before slots
	 * existed have no slot number and hold none) */
	@Query("SELECT COUNT(DISTINCT p.parkingSlotNo) FROM Parking p WHERE p.status IN ('REGISTERED', 'CHECKED-IN') AND p.parkingZone = :zone"
			+ " AND p.parkingSlotNo IS NOT NULL AND p.parkingSlotNo BETWEEN 1 AND :max")
	long countTakenSlots(@Param("zone") ParkingZone zone, @Param("max") Integer max);

	/** Slots taken by registered and checked-in vehicles, as [zone id, slot no] */
	@Query("SELECT p.parkingZone.id, p.parkingSlotNo FROM Parking p WHERE p.status IN ('REGISTERED', 'CHECKED-IN') AND p.parkingZone IN :zones AND p.parkingSlotNo IS NOT NULL")
	List<Object[]> getTakenSlots(@Param("zones") List<ParkingZone> zones);

	/** Whether another registered or checked-in vehicle holds this slot (excluding the given parking, which may already hold it) */
	@Query("SELECT CASE WHEN COUNT(p) > 0 THEN true ELSE false END FROM Parking p WHERE p.status IN ('REGISTERED', 'CHECKED-IN') AND p.parkingZone = :zone AND p.parkingSlotNo = :slotNo AND p.id <> :excludeId")
	boolean isSlotTaken(@Param("zone") ParkingZone zone, @Param("slotNo") Integer slotNo, @Param("excludeId") Long excludeId);

	List<Parking> findAllByVehicleEquipmentAndStatusIn(VehicleEquipment vehicleEquipment, List<String> statuses);

	@Query("SELECT p.id FROM Parking p WHERE p.vehicleEquipment = :vehicleEquipment AND p.status IN :statuses ORDER BY p.id")
	List<Long> getIdsByVehicleEquipmentAndStatusIn(@Param("vehicleEquipment") VehicleEquipment vehicleEquipment, @Param("statuses") List<String> statuses);
	
	
	@Query("SELECT COUNT(p) FROM Parking p WHERE p.checkedInDateTime BETWEEN :startDate AND :endDate AND status IN :statuses")
    long countByDateRangeAndRegistered(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate, List<String> statuses);

	@Query("SELECT COUNT(p) FROM Parking p WHERE p.checkedOutDateTime BETWEEN :startDate AND :endDate AND status IN :statuses")
    long countByDateRangeAndCheckedOut(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate, List<String> statuses);

	
	@Query("SELECT COUNT(p) FROM Parking p WHERE p.status = 'CHECKED-IN'")
    long countRegistered();

	List<Parking> findAllByCreatedByUserAndCreatedDateTimeBetweenAndStatusIn(User user, LocalDateTime atStartOfDay,
			LocalDateTime plusDays, List<String> statuses);

	List<Parking> findAllByCreatedDateTimeBetweenAndStatusIn(LocalDateTime atStartOfDay, LocalDateTime plusDays,
			List<String> statuses);
	
	List<Parking> findAllByCheckedInByUserAndCheckedInDateTimeBetweenAndStatusIn(User user, LocalDateTime atStartOfDay,
			LocalDateTime plusDays, List<String> statuses);
	
	List<Parking> findAllByCheckedInDateTimeBetweenAndStatusIn(LocalDateTime atStartOfDay, LocalDateTime plusDays,
			List<String> statuses);

	List<Parking> findAllByStatusInAndCheckedOutDateTimeBetween(List<String> statuses, LocalDateTime startOfYesterday,
			LocalDateTime endOfYesterday);

	//boolean existsByChasisNoAndStatus(String chasisNo, String string);

	boolean existsByChasisNoAndStatusIn(String chasisNo, List<String> statuses);

	/** A vehicle with no chassis number is known by its reg number */
	boolean existsByRegistrationNoAndStatusIn(String registrationNo, List<String> statuses);
	
	
	@Query(value = 
		    "SELECT " +
		    "    months.month AS month, " +
		    "    COALESCE(checked_in.count, 0) AS checkedIn, " +
		    "    COALESCE(checked_out.count, 0) AS checkedOut " +
		    "FROM ( " +
		    "    SELECT 1 AS month UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 " +
		    "    UNION SELECT 7 UNION SELECT 8 UNION SELECT 9 UNION SELECT 10 UNION SELECT 11 UNION SELECT 12 " +
		    ") AS months " +
		    "LEFT JOIN ( " +
		    "    SELECT MONTH(checked_in_date_time) AS month, COUNT(*) AS count " +
		    "    FROM parkings " +
		    "    WHERE checked_in_date_time IS NOT NULL AND YEAR(checked_in_date_time) = :year " +
		    "    GROUP BY MONTH(checked_in_date_time) " +
		    ") AS checked_in ON checked_in.month = months.month " +
		    "LEFT JOIN ( " +
		    "    SELECT MONTH(checked_out_date_time) AS month, COUNT(*) AS count " +
		    "    FROM parkings " +
		    "    WHERE checked_out_date_time IS NOT NULL AND YEAR(checked_out_date_time) = :year " +
		    "    GROUP BY MONTH(checked_out_date_time) " +
		    ") AS checked_out ON checked_out.month = months.month " +
		    "ORDER BY months.month",
		    nativeQuery = true)
		List<Object[]> getMonthlyStats(@Param("year") int year);

	// Report rows read only the columns the report shows, instead of loading whole entities with their eager relations
	@Query("SELECT p.chasisNo AS chasisNo, t.name AS vehicleEquipmentTypeName, p.createdDateTime AS createdDateTime, u.nickname AS createdByNickname, p.hasKeys AS hasKeys,"
			+ " p.vehicleEquipmentName AS vehicleEquipmentName, p.registrationNo AS registrationNo, p.ownerFirstName AS ownerFirstName, p.ownerLastName AS ownerLastName, p.ownerPhoneNo AS ownerPhoneNo FROM Parking p LEFT JOIN p.vehicleEquipmentType t LEFT JOIN p.createdByUser u WHERE p.createdDateTime BETWEEN :from AND :to AND p.status IN :statuses")
	List<IParkingRegistration> getRegistrationReport(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to, @Param("statuses") List<String> statuses);

	@Query("SELECT p.chasisNo AS chasisNo, t.name AS vehicleEquipmentTypeName, p.createdDateTime AS createdDateTime, u.nickname AS createdByNickname, p.hasKeys AS hasKeys,"
			+ " p.vehicleEquipmentName AS vehicleEquipmentName, p.registrationNo AS registrationNo, p.ownerFirstName AS ownerFirstName, p.ownerLastName AS ownerLastName, p.ownerPhoneNo AS ownerPhoneNo FROM Parking p LEFT JOIN p.vehicleEquipmentType t LEFT JOIN p.createdByUser u WHERE p.createdByUser = :user AND p.createdDateTime BETWEEN :from AND :to AND p.status IN :statuses")
	List<IParkingRegistration> getRegistrationReportByCreatedByUser(@Param("user") User user, @Param("from") LocalDateTime from, @Param("to") LocalDateTime to, @Param("statuses") List<String> statuses);

	// Search on the columns the parking lists show (p is the parking, t its vehicle or equipment type)
	String PARKING_SEARCH = "(:search = '%%' OR LOWER(p.no) LIKE :search OR LOWER(p.chasisNo) LIKE :search OR LOWER(p.registrationNo) LIKE :search"
			+ " OR LOWER(p.ownerFirstName) LIKE :search OR LOWER(p.ownerMiddleName) LIKE :search OR LOWER(p.ownerLastName) LIKE :search"
			+ " OR LOWER(p.ownerPhoneNo) LIKE :search OR LOWER(p.agentName) LIKE :search OR LOWER(p.cardNo) LIKE :search"
			+ " OR LOWER(p.billingType) LIKE :search OR LOWER(p.status) LIKE :search OR LOWER(t.name) LIKE :search)";

	/*
	 * Newest first, as "p.id + 0" and not "p.id": sorted on the bare id, with a LIMIT, the database walks the whole table
	 * backwards by primary key and tests every parking ever recorded, about 0.3 s per search on 48,000 parkings. With the
	 * expression it reads only the parkings with the given statuses through the status index, then sorts those few.
	 * Callers pass an unsorted page, so this order is the only one.
	 */
	String NEWEST_FIRST = " ORDER BY p.id + 0 DESC";

	@Query(value = "SELECT p FROM Parking p LEFT JOIN p.vehicleEquipmentType t WHERE p.status IN :statuses AND " + PARKING_SEARCH + NEWEST_FIRST,
			countQuery = "SELECT COUNT(p) FROM Parking p LEFT JOIN p.vehicleEquipmentType t WHERE p.status IN :statuses AND " + PARKING_SEARCH)
	Page<Parking> getPageByStatusIn(@Param("statuses") List<String> statuses, @Param("search") String search, Pageable pageable);

	// Parkings with at least one bill whose discount has the given status
	@Query(value = "SELECT p FROM Parking p LEFT JOIN p.vehicleEquipmentType t WHERE p.status IN :statuses"
			+ " AND EXISTS (SELECT b.id FROM ParkingBillReceivable b WHERE b.parking = p AND b.discountStatus = :discountStatus) AND " + PARKING_SEARCH + NEWEST_FIRST,
			countQuery = "SELECT COUNT(p) FROM Parking p LEFT JOIN p.vehicleEquipmentType t WHERE p.status IN :statuses"
			+ " AND EXISTS (SELECT b.id FROM ParkingBillReceivable b WHERE b.parking = p AND b.discountStatus = :discountStatus) AND " + PARKING_SEARCH)
	Page<Parking> getPageByStatusInAndDiscountStatus(@Param("statuses") List<String> statuses, @Param("discountStatus") String discountStatus, @Param("search") String search, Pageable pageable);

	// Checked out in the period and cleared: no parking or service bill that is not paid
	@Query("SELECT p FROM Parking p LEFT JOIN p.vehicleEquipmentType t WHERE p.status IN :statuses AND p.checkedOutDateTime BETWEEN :from AND :to"
			+ " AND NOT EXISTS (SELECT b.id FROM ParkingBillReceivable b WHERE b.parking = p AND (b.billReceivable.payStatus IS NULL OR b.billReceivable.payStatus <> :paid))"
			+ " AND NOT EXISTS (SELECT sb.id FROM ParkingServiceBillReceivable sb WHERE sb.parking = p AND (sb.billReceivable.payStatus IS NULL OR sb.billReceivable.payStatus <> :paid))"
			+ " AND " + PARKING_SEARCH)
	Page<Parking> getClearedPageByStatusInAndCheckedOutDateTimeBetween(@Param("statuses") List<String> statuses, @Param("from") LocalDateTime from, @Param("to") LocalDateTime to, @Param("paid") PayStatus paid, @Param("search") String search, Pageable pageable);
}

interface IParkingRegistration {
	String getChasisNo();
	String getVehicleEquipmentTypeName();
	LocalDateTime getCreatedDateTime();
	String getCreatedByNickname();
	boolean getHasKeys();
	String getVehicleEquipmentName();
	String getRegistrationNo();
	String getOwnerFirstName();
	String getOwnerLastName();
	String getOwnerPhoneNo();
}
