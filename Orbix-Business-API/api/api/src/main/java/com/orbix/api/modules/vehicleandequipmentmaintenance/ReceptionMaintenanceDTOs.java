package com.orbix.api.modules.vehicleandequipmentmaintenance;

import java.util.ArrayList;
import java.util.List;

import com.orbix.api.modules.adminunits.CompanyBankAccountDTO;

import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * Reception maintenance: one maintenance with its job card and problems, as the reception page, the maintenance
 * history and the invoice show it.
 */
@Data
@EqualsAndHashCode(callSuper = true)
class MaintenanceRecordDTO extends MaintenanceResponseDTO {
	String vehicleEquipmentId;
	String jobCardId;
	String jobCardNo;
	String jobCardStatus; // PENDING / OPEN / CLOSED, empty without a job card
	String technicianName; // the technicians of its problems, joined
	String lastVisitAt; // the vehicle's previous maintenance (by chassis), empty on a first visit
	String lastVisitNo;
	String closedBy;
	String closedAt;
	double totalAmount; // billed, paid and due are in TZS
	double paidAmount;
	double dueAmount;
	String payStatus; // NONE (no bills yet), UNPAID, PARTIAL, PAID
	List<MaintenanceRecordLineDTO> lines = new ArrayList<>();
}

@Data
class MaintenanceRecordLineDTO {
	String id;
	String no;
	String maintenanceIssueTypeName;
	String description;
	double price; // in currencyCode, as entered
	String currencyCode;
	double billedAmount; // in TZS; 0 without a bill
	double noOfDays;
	String technicianName; // reception: the name typed in; workshop: the technician user
	String status; // reception: PENDING while a draft line, CLOSED once sent to the cashier
	String serviceSpecialist;
	String billNo;
	String payStatus; // NA when the problem has no bill
}

/** Add (a draft problem line on the open job card) and Delete: Add uses maintenanceId, Delete the line's id */
@Data
class ReceptionProblemRequestDTO {
	Long id;
	Long maintenanceId;
	String maintenanceIssueTypeName;
	String description;
	Double price;
	String currencyCode; // TZS when empty
	Double noOfDays;
	String technicianName;
}

/** The A4 invoice: every bill of the job with what was paid and what is still due, printed before or after payment. Nothing is stored */
@Data
class MaintenanceInvoiceDTO {
	String invoiceNo;
	String invoiceDate;
	// Company header: the System Profile, each empty field filled from the branch's company
	String companyName;
	String branchName;
	String physicalAddress;
	String postalAddress;
	String telephone;
	String mobile;
	String email;
	String website;
	String tin;
	String vrn;
	String logo; // a data URL (PNG or JPEG), empty without a logo
	List<CompanyBankAccountDTO> bankAccounts = new ArrayList<>(); // Payment Details, from the company profile
	// Bill to
	String customerName;
	String customerCompanyName;
	String customerPhoneNo;
	String customerAddress;
	// Vehicle and job
	String maintenanceNo;
	String jobCardNo;
	String chasisNo;
	String registrationNo;
	String vehicleEquipmentTypeName;
	String vehicleEquipmentColor;
	String technicianName;
	String checkedInAt;
	List<MaintenanceInvoiceLineDTO> lines = new ArrayList<>();
	double total; // in TZS
	double paid;
	double due;
	String payStatus; // UNPAID, PARTIAL, PAID
	String paidAt; // the last payment, empty when nothing is paid
	String preparedBy;
}

@Data
class MaintenanceInvoiceLineDTO {
	int sn;
	String billNo;
	String description;
	double cost; // in currencyCode, as entered on the job card
	String currencyCode;
	double amount; // in TZS
}
