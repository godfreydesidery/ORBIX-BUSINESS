package com.orbix.api.modules.vehicleandequipmentmaintenance;

import java.time.LocalDateTime;
import java.util.List;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Index;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;
import javax.persistence.OneToMany;
import javax.persistence.Table;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;

import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.orbix.api.api.vehicleandequipmentparking.Parking;
import com.orbix.api.api.vehicleandequipmentparking.ParkingZone;
import com.orbix.api.api.vehicleandequipmentparking.VehicleEquipment;
import com.orbix.api.api.vehicleandequipmentparking.VehicleEquipmentType;
import com.orbix.api.modules.adminunits.Branch;
import com.orbix.api.modules.identityandaccess.User;
import com.orbix.api.modules.inventoryandprocurement.LpoDetail;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Data 
@NoArgsConstructor 
@AllArgsConstructor
@Table(name = "maintenances", indexes = {
		@Index(name = "ix_maintenances_status_checked_out", columnList = "status, checkedOutDateTime")
})
public class Maintenance {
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
	private Byte[] image;
	private String cardNo;
	
	private String comments;
	
	private String vehicleEquipmentCategory;
	private String vehicleEquipmentName;
	private String vehicleEquipmentColor;
	
	private LocalDateTime startBillingAt = LocalDateTime.now();
	
	@NotBlank
	private String status = "PENDING";
	
	/** RECEPTION: opened and billed by reception; WORKSHOP or empty (older rows): the workshop flow */
	private String source;
	public static final String SOURCE_RECEPTION = "RECEPTION";
	public static final String SOURCE_WORKSHOP = "WORKSHOP";
	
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
	
	@OneToMany(targetEntity = MaintenanceJobCard.class, mappedBy = "maintenance", fetch = FetchType.LAZY, orphanRemoval = true)
    @Valid
    @JsonIgnoreProperties("maintenance")
	@Fetch(FetchMode.SUBSELECT)
    private List<MaintenanceJobCard> maintenanceJobCards; //do not enable this, it will cause loads leading to very poor performance and break
}
