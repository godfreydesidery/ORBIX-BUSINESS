package com.orbix.api.modules.vehicleandequipmentmaintenance;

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
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.orbix.api.modules.adminunits.CurrencyCodes;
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
@Table(name = "maintenance_job_card_issues", indexes = {
		@Index(name = "ix_mjci_specialist_status_closed", columnList = "service_specialist_user_id, status, closedDateTime")
})
public class MaintenanceJobCardIssue {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	@Column(unique = true, nullable = false)
	private String no;
	
	@NotBlank
	private String name;
	
	private String description;
	
	@Column(length = 1000)
	private String comments;
	
	@NotBlank
	private String status = "PENDING";
	
	@NotNull 
	double noOfDays = 1;
	
	@NotNull 
	double price = 0;
	
	/** ISO 4217 code of the amounts; empty in older rows, which are in TZS */
	@Column(length = 3)
	private String currencyCode;
	
	public String getCurrencyCode() {
		return CurrencyCodes.orDefault(currencyCode);
	}
	
	@ManyToOne(targetEntity = User.class, fetch = FetchType.EAGER,  optional = false)
    @JoinColumn(name = "created_by_user_id", nullable = false , updatable = false)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
	@ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User createdByUser;	
	private LocalDateTime createdDateTime = LocalDateTime.now();
	
	@ManyToOne(targetEntity = User.class, fetch = FetchType.EAGER,  optional = true)
    @JoinColumn(name = "opened_by_user_id", nullable = true , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
	@ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User openedByUser;	
	private LocalDateTime openedDateTime = null;
	
	@ManyToOne(targetEntity = User.class, fetch = FetchType.EAGER,  optional = true)
    @JoinColumn(name = "closed_by_user_id", nullable = true , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
	@ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User closedByUser;	
	private LocalDateTime closedDateTime = null;
	
	/** Reception jobs: the technician who did this problem, a name only (no user, nothing is sent to them) */
	private String technicianName;

	// Reception jobs have no technician user (only technicianName), so this is empty for them.
	// The existing column needs: ALTER TABLE maintenance_job_card_issues MODIFY service_specialist_user_id BIGINT NULL;
	@ManyToOne(targetEntity = User.class, fetch = FetchType.EAGER,  optional = true)
    @JoinColumn(name = "service_specialist_user_id", nullable = true , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
    private User serviceSpecialistUser;
	
	@ManyToOne(targetEntity = MaintenanceIssueType.class, fetch = FetchType.EAGER,  optional = false)
    @JoinColumn(name = "maintenance_issue_type_id", nullable = false , updatable = true)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
    private MaintenanceIssueType maintenanceIssueType;
	
	@ManyToOne(targetEntity = MaintenanceJobCard.class, fetch = FetchType.EAGER,  optional = false)
    @JoinColumn(name = "maintenance_job_card_id", nullable = false , updatable = false)
    @OnDelete(action = OnDeleteAction.NO_ACTION)
    private MaintenanceJobCard maintenanceJobCard;
}
