package com.orbix.api.api.vehicleandequipmentparking;

import lombok.Data;

/**
 * One row of an uploaded Excel list of vehicle types, with its values as typed in the file
 */
@Data
public class VehicleEquipmentTypeUploadRowDTO {
	/** The row's number in the file, to point the user to it */
	private int rowNo;
	/** Empty for a new type */
	private String code;
	private String name;
	private String dailyPrice;
	/** Active or Inactive; empty to leave it as it is */
	private String active;
}
