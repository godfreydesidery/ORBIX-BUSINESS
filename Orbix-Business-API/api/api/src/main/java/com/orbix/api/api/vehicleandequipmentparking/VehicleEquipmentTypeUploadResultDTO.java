package com.orbix.api.api.vehicleandequipmentparking;

import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * What an uploaded list of vehicle types changes, or would change
 */
@Data
public class VehicleEquipmentTypeUploadResultDTO {
	private int created = 0;
	private int updated = 0;
	private int unchanged = 0;
	private int problems = 0;
	/** The rows that change something or have a problem; unchanged rows are only counted */
	private List<Row> rows = new ArrayList<>();
	/** One line per change, for the audit log */
	private List<String> changes = new ArrayList<>();

	@Data
	@AllArgsConstructor
	public static class Row {
		private int rowNo;
		private String code;
		private String name;
		/** NEW, UPDATED or PROBLEM */
		private String result;
		private String message;
	}
}
