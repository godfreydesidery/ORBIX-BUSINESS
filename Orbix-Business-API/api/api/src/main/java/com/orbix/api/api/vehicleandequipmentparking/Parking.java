package com.orbix.api.api.vehicleandequipmentparking;

import java.time.LocalDateTime;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Index;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;
import javax.persistence.Table;
import javax.persistence.UniqueConstraint;
import javax.validation.constraints.NotBlank;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.orbix.api.modules.adminunits.Branch;
import com.orbix.api.modules.adminunits.Company;
import com.orbix.api.modules.identityandaccess.User;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Data 
@NoArgsConstructor 
@AllArgsConstructor
@Table(name = "parkings", indexes = {
		@Index(name = "ix_parkings_status_checked_out", columnList = "status, checkedOutDateTime"),
		@Index(name = "ix_parkings_checked_in_status", columnList = "checkedInDateTime, status"),
		@Index(name = "ix_parkings_chasis_no_status", columnList = "chasisNo, status"),
		@Index(name = "ix_parkings_created_status", columnList = "createdDateTime, status"),
		@Index(name = "ix_parkings_created_by_created", columnList = "created_by_user_id, createdDateTime"),
		@Index(name = "ix_parkings_checked_in_by_checked_in", columnList = "checked_in_by_user_id, checkedInDateTime")
})
public class Parking {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	
	@Column(unique = true, nullable = false)
	private String no;
	/** Owner information*/
	@Column(nullable = false)
	private String ownerFirstName;
	private String ownerMiddleName;
	@Column(nullable = false)
	private String ownerLastName;
	private String ownerCompanyName;
	private String ownerIdNo;
	private String ownerIdType;
	private String ownerPhoneNo;
	private String ownerEmail;
	private String ownerAddress;
	/**Agent Information*/
	private String agentName;
	private String agentAddress;
	private String agentPhoneNo;
	private String agentEmail;
	private String tformNumber;
	
	/**Vehicle or Equipment Information*/  ///Attention, change the boolean values to boolean instead of string, for database performance issues
	private String registrationNo;
	private String chasisNo;
	private boolean leftFrontLamp = true;
	private boolean rightFrontLamp = true;
	private boolean leftRearLamp = true;
	private boolean rightRearLamp = true;
	private boolean leftSideMirror = true;
	private boolean rightSideMirror = true;
	private boolean leftWiper = true;
	private boolean rightWiper = true;
	private boolean backWiper = true;
	private boolean fuelCap = true;
	private boolean spareTire = true;
	private boolean battery = true;
	private boolean starter = true;
	private boolean aerial = true;
	private boolean wheelCap = true;
	private boolean roundMirror = true;
	private boolean tireIndicator = true;
	private boolean hasKeys = true;
	private boolean deviceStatus = true;
	/** How many tracking devices are attached when deviceStatus says attached; empty for older records */
	private Integer deviceCount;
	/** The attached tracking devices' reference numbers, as entered (several separated by commas); empty for older records */
	@Column(length = 255)
	private String deviceReference;
	private Byte[] image;
	private String cardNo;
	
	private String comments;
	
	private String vehicleEquipmentCategory;
	private String vehicleEquipmentName;
	private String vehicleEquipmentColor;

	/**Inspection (all optional in the database; required ones are checked when the inspection is submitted)*/
	@Column(length = 1000)
	private String interiorDetails;
	@Column(length = 1000)
	private String bodyCondition;
	/** NEW, STILL-GOOD or WORN-OUT (checked in code, not in the database); empty on vehicles inspected before it was recorded */
	private String tyreCondition;
	/** The car's accessories (seats, radio): AVAILABLE or NOT-AVAILABLE (checked in code); empty before it was recorded */
	private String accessories;

	/**Driver who brought the vehicle in, recorded at registration*/
	private String driverName;
	private String driverPhoneNo;
	private String driverIdType;
	private String driverIdNo;

	private LocalDateTime startBillingAt = LocalDateTime.now();
	
	@NotBlank
	private String status = "PENDING";

	/**
	 * The owner's names are entered by the registrar, but the owner name columns are required (NOT NULL) and the
	 * record is created at inspection. Until registration the owner is therefore "PENDING REGISTRATION".
	 */
	public static final String OWNER_PENDING_FIRST_NAME = "PENDING";
	public static final String OWNER_PENDING_LAST_NAME = "REGISTRATION";

	/** The given name, or the placeholder when it is empty */
	public static String ownerFirstNameOrPending(String name) {
		return name == null || name.trim().isEmpty() ? OWNER_PENDING_FIRST_NAME : name.trim();
	}

	public static String ownerLastNameOrPending(String name) {
		return name == null || name.trim().isEmpty() ? OWNER_PENDING_LAST_NAME : name.trim();
	}

	/** Whether the owner is still the placeholder, waiting for the registrar */
	public static boolean isOwnerPending(String firstName, String lastName) {
		return OWNER_PENDING_FIRST_NAME.equals(firstName) && OWNER_PENDING_LAST_NAME.equals(lastName);
	}

	public static final String INSIDE = "INSIDE";
	public static final String OUTSIDE = "OUTSIDE";

	/**
	 * Where a checked-in vehicle physically is: INSIDE the yard, or OUTSIDE on a temporary trip (see ParkingTrip).
	 * Declared with a database default so the column is added filled in for existing parkings.
	 */
	@Column(columnDefinition = "VARCHAR(10) NOT NULL DEFAULT 'INSIDE'")
	private String custody = INSIDE;

	public boolean isOutside() {
		return OUTSIDE.equals(custody);
	}

	/**Billing*/
	private String billingType;
	private double billingAmount;
	
	/** The slot within the parking zone, numbered 1 to the zone's no of slots; empty for zones without a limit and older records */
	private Integer parkingSlotNo;

	@ManyToOne(targetEntity = ParkingZone.class, fetch = FetchType.EAGER,  optional = true)
    @JoinColumn(name = "parking_zone_id", nullable = true , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
    private ParkingZone parkingZone;
	
	@ManyToOne(targetEntity = VehicleEquipmentType.class, fetch = FetchType.EAGER,  optional = false)
    @JoinColumn(name = "vehicle_and_equipment_type_id", nullable = false , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
    private VehicleEquipmentType vehicleEquipmentType;
	
	@ManyToOne(targetEntity = VehicleEquipment.class, fetch = FetchType.EAGER,  optional = true)
    @JoinColumn(name = "vehicle_equipment_id", nullable = true , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
    private VehicleEquipment vehicleEquipment;
	
	@ManyToOne(targetEntity = User.class, fetch = FetchType.EAGER,  optional = false)
    @JoinColumn(name = "created_by_user_id", nullable = false , updatable = false)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
	@ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User createdByUser;
		
	private LocalDateTime createdDateTime = LocalDateTime.now();
	
	@ManyToOne(targetEntity = User.class, fetch = FetchType.EAGER,  optional = true)
    @JoinColumn(name = "checked_in_by_user_id", nullable = true , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
	@ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User checkedInByUser;
		
	private LocalDateTime checkedInDateTime;
	
	@ManyToOne(targetEntity = User.class, fetch = FetchType.EAGER,  optional = true)
    @JoinColumn(name = "checked_out_by_user_id", nullable = true , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
	@ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User checkedOutByUser;
		
	private LocalDateTime checkedOutDateTime;
	
	@ManyToOne(targetEntity = User.class, fetch = FetchType.EAGER,  optional = true)
    @JoinColumn(name = "canceled_by_user_id", nullable = true , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
	@ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User canceledByUser;
		
	private LocalDateTime canceledDateTime;
	
	@ManyToOne(targetEntity = Branch.class, fetch = FetchType.EAGER,  optional = false)
    @JoinColumn(name = "branch_id", nullable = false , updatable = false)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
    private Branch branch;
}
