package com.orbix.api.api.vehicleandequipmentparking;

import java.net.URI;
import java.util.List;
import java.util.Optional;

import javax.servlet.http.HttpServletRequest;
import javax.transaction.Transactional;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.orbix.api.api.commons.ApiCustomResponse;
import com.orbix.api.modules.adminunits.Company;
import com.orbix.api.modules.identityandaccess.UserService;
import com.orbix.api.modules.audit.Audited;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/orbix-business-api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Transactional
public class VehicleEquipmentTypeResource {
	
	private final VehicleEquipmentTypeService vehicleEquipmentTypeService;
	private final UserService userService;
	private final VehicleEquipmentTypeRepository vehicleEquipmentTypeRepository;
	
	@GetMapping("/vehicle_equipment_types")
	public ResponseEntity<List<VehicleEquipmentTypeResponseDTO>>getAll(HttpServletRequest request){
		return ResponseEntity.ok().body(vehicleEquipmentTypeService.getAllVehicleEquipmentTypes(request));
	}
	
	@GetMapping("/vehicle_equipment_types/get_all_company_active")
	public ResponseEntity<List<VehicleEquipmentTypeResponseDTO>>getAllCompanyActive(HttpServletRequest request){		
		return ResponseEntity.ok().body(vehicleEquipmentTypeService.getAllCompanyActiveVehicleEquipmentTypes(request));
	}
	
	
	@GetMapping("/vehicle_equipment_types/get")
	public ResponseEntity<VehicleEquipmentTypeResponseDTO>get(
			Long id,
			HttpServletRequest request){		
		return ResponseEntity.ok().body(vehicleEquipmentTypeService.get(id, request));		
	}
	
	@PostMapping("/vehicle_equipment_types/create")
	@Audited(category = "SETTINGS", action = "RECORD_CREATED", entityType = "VehicleEquipmentType", summary = "Created vehicle/equipment type {ref}")
	//@PreAuthorize("hasAnyAuthority('COM-ALL')")
	public ResponseEntity<VehicleEquipmentTypeResponseDTO>create(
			@RequestBody VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest,
			HttpServletRequest request){		
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/vehicle_equipment_types/create").toUriString());
		return ResponseEntity.created(uri).body(vehicleEquipmentTypeService.createVehicleEquipmentType(vehicleEquipmentTypeRequest, request));
	}
	
	@PostMapping("/vehicle_equipment_types/update")
	@Audited(category = "SETTINGS", action = "RECORD_UPDATED", entityType = "VehicleEquipmentType", summary = "Updated vehicle/equipment type {ref}", changeOf = VehicleEquipmentType.class, changeId = "vehicleEquipmentTypeRequest.id", changedFieldPattern = "(?i).*price.*", changedAction = "PRICE_CHANGED")
	//@PreAuthorize("hasAnyAuthority('COM-ALL')")
	public ResponseEntity<VehicleEquipmentTypeResponseDTO>update(
			@RequestBody VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest,
			HttpServletRequest request){		
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/vehicle_equipment_types/update").toUriString());
		return ResponseEntity.created(uri).body(vehicleEquipmentTypeService.updateVehicleEquipmentType(vehicleEquipmentTypeRequest, request));
	}
	
	/**
	 * Tells what an uploaded list would change, without saving anything
	 */
	@PostMapping("/vehicle_equipment_types/upload/check")
	public ResponseEntity<VehicleEquipmentTypeUploadResultDTO>checkUpload(
			@RequestBody List<VehicleEquipmentTypeUploadRowDTO> rows,
			HttpServletRequest request){
		return ResponseEntity.ok().body(vehicleEquipmentTypeService.checkUpload(rows, request));
	}

	/**
	 * Adds and updates types from an uploaded list: every row, or none if any row has a problem
	 */
	@PostMapping("/vehicle_equipment_types/upload")
	@Audited(category = "SETTINGS", action = "VEHICLE_TYPES_UPLOADED", entityType = "VehicleEquipmentType", entityId = "", summary = "Uploaded vehicle/equipment types from Excel: {result.created} added, {result.updated} updated", details = {"result.created", "result.updated", "result.changes"})
	public ResponseEntity<VehicleEquipmentTypeUploadResultDTO>upload(
			@RequestBody List<VehicleEquipmentTypeUploadRowDTO> rows,
			HttpServletRequest request){
		return ResponseEntity.ok().body(vehicleEquipmentTypeService.upload(rows, request));
	}

	@PostMapping("/vehicle_equipment_types/activate")
	@Audited(category = "SETTINGS", action = "RECORD_ACTIVATED", entityType = "VehicleEquipmentType", entityId = "vehicleEquipmentTypeRequest.id", summary = "Activated vehicle/equipment type {ref}", changeOf = VehicleEquipmentType.class, changeId = "vehicleEquipmentTypeRequest.id")
	//@PreAuthorize("hasAnyAuthority('COM-ALL')")
	public ResponseEntity<ApiCustomResponse>activate(
			@RequestBody VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest,
			HttpServletRequest request){
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/vehicle_equipment_types/activate").toUriString());
		return ResponseEntity.created(uri).body(vehicleEquipmentTypeService.activateVehicleEquipmentType(vehicleEquipmentTypeRequest, request));
	}
	
	
	@PostMapping("/vehicle_equipment_types/deactivate")
	@Audited(category = "SETTINGS", action = "RECORD_DEACTIVATED", entityType = "VehicleEquipmentType", entityId = "vehicleEquipmentTypeRequest.id", summary = "Deactivated vehicle/equipment type {ref}", changeOf = VehicleEquipmentType.class, changeId = "vehicleEquipmentTypeRequest.id")
	//@PreAuthorize("hasAnyAuthority('COM-ALL')")
	public ResponseEntity<ApiCustomResponse>deactivate(
			@RequestBody VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest,
			HttpServletRequest request){
		URI uri = URI.create(ServletUriComponentsBuilder.fromCurrentContextPath().path("/orbix-business-api/vehicle_equipment_types/deactivate").toUriString());
		return ResponseEntity.created(uri).body(vehicleEquipmentTypeService.deactivateVehicleEquipmentType(vehicleEquipmentTypeRequest, request));
	}
	
	
}
