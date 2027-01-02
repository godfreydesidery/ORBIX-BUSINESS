package com.orbix.api.api.vehicleandequipmentparking;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

import javax.servlet.http.HttpServletRequest;
import javax.transaction.Transactional;

import org.springframework.stereotype.Service;

import com.orbix.api.api.commons.ApiCustomResponse;
import com.orbix.api.exceptions.InvalidEntryException;
import com.orbix.api.exceptions.InvalidOperationException;
import com.orbix.api.exceptions.NotFoundException;
import com.orbix.api.modules.adminunits.Branch;
import com.orbix.api.modules.adminunits.BranchRepository;
import com.orbix.api.modules.adminunits.Company;
import com.orbix.api.modules.adminunits.CompanyRepository;
import com.orbix.api.modules.adminunits.DayService;
import com.orbix.api.modules.adminunits.SystemProfileRepository;
import com.orbix.api.modules.identityandaccess.UserService;

import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class VehicleEquipmentTypeServiceController implements VehicleEquipmentTypeService {

	private final VehicleEquipmentTypeRepository vehicleEquipmentTypeRepository;
	private final CompanyRepository companyRepository;
	private final BranchRepository branchRepository;
	private final SystemProfileRepository systemProfileRepository;
	private final UserService userService;
	private final DayService dayService;
	
	

	@Override
	public List<VehicleEquipmentTypeResponseDTO> getAllVehicleEquipmentTypes(HttpServletRequest request) {
		List<VehicleEquipmentType> vehicleEquipmentTypes = vehicleEquipmentTypeRepository.findAll();
		List<VehicleEquipmentTypeResponseDTO> vehicleEquipmentTypeResponses = new ArrayList<>();

		for(VehicleEquipmentType vehicleEquipmentType : vehicleEquipmentTypes) {
			vehicleEquipmentTypeResponses.add(vehicleEquipmentTypeResponseDTOMapper(vehicleEquipmentType));					
		}		
		return vehicleEquipmentTypeResponses;
	}
	
	@Override
	public List<VehicleEquipmentTypeResponseDTO> getAllCompanyActiveVehicleEquipmentTypes(
			HttpServletRequest request) {
		Company company = userService.getUser(request).getCompany();	
		List<VehicleEquipmentType> vehicleEquipmentTypes = vehicleEquipmentTypeRepository.findAllByCompanyAndActive(company, true);
		List<VehicleEquipmentTypeResponseDTO> vehicleEquipmentTypeResponses = new ArrayList<>();

		for(VehicleEquipmentType vehicleEquipmentType : vehicleEquipmentTypes) {
			vehicleEquipmentTypeResponses.add(vehicleEquipmentTypeResponseDTOMapper(vehicleEquipmentType));					
		}		
		return vehicleEquipmentTypeResponses;
	}

	@Override
	public VehicleEquipmentTypeResponseDTO get(Long id, HttpServletRequest request) {		
	Optional<VehicleEquipmentType> vehicleEquipmentType_ = vehicleEquipmentTypeRepository.findById(id);
	if(vehicleEquipmentType_.isEmpty()) {
		throw new NotFoundException("Parking Zone not found");
	}		
	return vehicleEquipmentTypeResponseDTOMapper(vehicleEquipmentType_.get());	
	}

	@Override
	public VehicleEquipmentTypeResponseDTO createVehicleEquipmentType(VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest, HttpServletRequest request) {
		
		/**Validate data*/		
		if(!validateVehicleEquipmentTypeData(vehicleEquipmentTypeRequest)) {
			throw new InvalidEntryException("Validation failed");
		}
		
		Optional<Company> company_ = companyRepository.findById(userService.getUserCompany(request).getId());
		if(company_.isEmpty()) {
			throw new NotFoundException("Company not found");
		}
		Optional<Branch> branch_ = branchRepository.findById(userService.getUserBranch(request).getId());
		if(branch_.isEmpty()) {
			throw new NotFoundException("Branch not found");
		}
		
		/**New parking zone*/
		VehicleEquipmentType vehicleEquipmentType = new VehicleEquipmentType();		
		vehicleEquipmentType.setCode(String.valueOf(Math.random()));
		vehicleEquipmentType.setName(vehicleEquipmentTypeRequest.getName());
		vehicleEquipmentType.setDailyPrice(vehicleEquipmentTypeRequest.getDailyPrice());
		vehicleEquipmentType.setCompany(company_.get());
		
		vehicleEquipmentType.setCreatedByUser(userService.getUser(request));
		vehicleEquipmentType.setCreatedDateTime(dayService.getTimeStamp());
		
		vehicleEquipmentType = vehicleEquipmentTypeRepository.save(vehicleEquipmentType);
		/**Create  parking zone code*/
		vehicleEquipmentType.setCode("VEQ/"+ vehicleEquipmentType.getId().toString());
		vehicleEquipmentType = vehicleEquipmentTypeRepository.save(vehicleEquipmentType);
		
		return vehicleEquipmentTypeResponseDTOMapper(vehicleEquipmentType);		
	}

	@Override
	public VehicleEquipmentTypeResponseDTO updateVehicleEquipmentType(VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest, HttpServletRequest request) {
		
		Optional<VehicleEquipmentType> vehicleEquipmentType_ = vehicleEquipmentTypeRepository.findById(vehicleEquipmentTypeRequest.getId());
		if(vehicleEquipmentType_.isEmpty()) {
			throw new NotFoundException("Parking Zone not found in database");
		}
		
		if(!validateVehicleEquipmentTypeData(vehicleEquipmentTypeRequest)) {
			throw new InvalidEntryException("Could not validate data");
		}
		
		VehicleEquipmentType vehicleEquipmentType = vehicleEquipmentType_.get();
		vehicleEquipmentType.setName(vehicleEquipmentTypeRequest.getName());
		vehicleEquipmentType.setDailyPrice(vehicleEquipmentTypeRequest.getDailyPrice());
				
		vehicleEquipmentType = vehicleEquipmentTypeRepository.save(vehicleEquipmentType);
		
		return vehicleEquipmentTypeResponseDTOMapper(vehicleEquipmentType);	
		
	}

	@Override
	public ApiCustomResponse activateVehicleEquipmentType(VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest, HttpServletRequest request) {
		Optional<VehicleEquipmentType> vehicleEquipmentType_ = vehicleEquipmentTypeRepository.findById(vehicleEquipmentTypeRequest.getId());		
		if(vehicleEquipmentType_.isEmpty()) {
			throw new NotFoundException("Type not found");
		}		
		if(vehicleEquipmentType_.get().isActive() == true) {
			throw new InvalidOperationException("Parking Zone already active");
		}
		vehicleEquipmentType_.get().setActive(true);
		vehicleEquipmentTypeRepository.save(vehicleEquipmentType_.get());		
		return new ApiCustomResponse(200, "OK", "Success", "Type Activated successifully");
	}

	@Override
	public ApiCustomResponse deactivateVehicleEquipmentType(VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest, HttpServletRequest request) {
		Optional<VehicleEquipmentType> vehicleEquipmentType_ = vehicleEquipmentTypeRepository.findById(vehicleEquipmentTypeRequest.getId());		
		if(vehicleEquipmentType_.isEmpty()) {
			throw new NotFoundException("Type not found");
		}		
		if(vehicleEquipmentType_.get().isActive() == false) {
			throw new InvalidOperationException("Parking Zone already inactive");
		}
		vehicleEquipmentType_.get().setActive(false);
		vehicleEquipmentTypeRepository.save(vehicleEquipmentType_.get());		
		return new ApiCustomResponse(200, "OK", "Success", "Type dectivated successifully");
	}
	
	
	// 5000, 5000.50 or 5,000.50
	private static final Pattern PRICE = Pattern.compile("(\\d{1,12}|\\d{1,3}(,\\d{3}){1,3})(\\.\\d+)?");
	private static final int MAX_UPLOAD_ROWS = 5000;
	// The audit log keeps the changes of one upload in a TEXT column (64 KB)
	private static final int MAX_CHANGES_BYTES = 50000;

	// A row of an upload that adds a type (type is null) or changes one
	@AllArgsConstructor
	private static class UploadChange {
		private final VehicleEquipmentTypeUploadResultDTO.Row row;
		private final VehicleEquipmentType type;
		private final String name;
		private final double price;
		private final boolean active;
	}

	@Override
	public VehicleEquipmentTypeUploadResultDTO checkUpload(List<VehicleEquipmentTypeUploadRowDTO> rows, HttpServletRequest request) {
		VehicleEquipmentTypeUploadResultDTO result = new VehicleEquipmentTypeUploadResultDTO();
		readUpload(rows, userCompany(request), result);
		return result;
	}

	@Override
	public VehicleEquipmentTypeUploadResultDTO upload(List<VehicleEquipmentTypeUploadRowDTO> rows, HttpServletRequest request) {
		Company company = userCompany(request);
		VehicleEquipmentTypeUploadResultDTO result = new VehicleEquipmentTypeUploadResultDTO();
		List<UploadChange> changes = readUpload(rows, company, result);

		// Every row or none: the list may have changed since it was checked
		for(VehicleEquipmentTypeUploadResultDTO.Row row : result.getRows()) {
			if(row.getResult().equals("PROBLEM")) {
				throw new InvalidOperationException("Nothing was uploaded. Row " + row.getRowNo() + ": " + row.getMessage());
			}
		}

		for(UploadChange change : changes) {
			VehicleEquipmentType type = change.type;
			if(type == null) {
				type = new VehicleEquipmentType();
				type.setCode(String.valueOf(Math.random()));
				type.setCompany(company);
				type.setCreatedByUser(userService.getUser(request));
				type.setCreatedDateTime(dayService.getTimeStamp());
			}
			type.setName(change.name);
			type.setDailyPrice(change.price);
			type.setActive(change.active);
			type = vehicleEquipmentTypeRepository.save(type);
			if(change.type == null) {
				/**The code is made from the id, as for a type added by hand*/
				type.setCode("VEQ/"+ type.getId().toString());
				type = vehicleEquipmentTypeRepository.save(type);
				change.row.setCode(type.getCode());
			}
			result.getChanges().add(type.getCode() + " " + type.getName() + ": " + change.row.getMessage());
		}

		int bytes = 0;
		for(String change : result.getChanges()) {
			bytes = bytes + change.getBytes(StandardCharsets.UTF_8).length + 3;
		}
		if(bytes > MAX_CHANGES_BYTES) {
			throw new InvalidOperationException("Nothing was uploaded. The file has too many changes for one upload, please split it into smaller files");
		}
		return result;
	}

	private Company userCompany(HttpServletRequest request) {
		Company company = userService.getUserCompany(request);
		if(company == null) {
			throw new NotFoundException("Company not found");
		}
		return company;
	}

	/**
	 * Compares the uploaded rows with the company's types and fills the result. Changes no record.
	 * A row is matched by its code or, without one, by its name; a name not found is a new type.
	 * Types that are not in the file are left as they are.
	 */
	private List<UploadChange> readUpload(List<VehicleEquipmentTypeUploadRowDTO> rows, Company company, VehicleEquipmentTypeUploadResultDTO result) {
		if(rows == null || rows.isEmpty()) {
			throw new InvalidOperationException("The file has no vehicle types");
		}
		if(rows.size() > MAX_UPLOAD_ROWS) {
			throw new InvalidOperationException("The file has more than " + MAX_UPLOAD_ROWS + " rows, please split it into smaller files");
		}
		Map<String, VehicleEquipmentType> byCode = new HashMap<>();
		Map<String, VehicleEquipmentType> byName = new HashMap<>();
		for(VehicleEquipmentType type : vehicleEquipmentTypeRepository.findAllByCompany(company)) {
			byCode.put(key(type.getCode()), type);
			byName.put(key(type.getName()), type);
		}

		List<UploadChange> changes = new ArrayList<>();
		Set<Long> typesInFile = new HashSet<>();
		Set<String> namesInFile = new HashSet<>();
		for(VehicleEquipmentTypeUploadRowDTO uploaded : rows) {
			String code = trim(uploaded.getCode());
			String name = trim(uploaded.getName());
			String price = trim(uploaded.getDailyPrice());
			String status = key(uploaded.getActive());
			VehicleEquipmentType sameName = byName.get(key(name));
			VehicleEquipmentType type = code.isEmpty() ? sameName : byCode.get(key(code));

			String problem = null;
			if(!code.isEmpty() && type == null) {
				problem = "Type Code " + code + " was not found. To add a new type, leave its code empty";
			}else if(name.isEmpty()) {
				problem = "Type Name is missing";
			}else if(name.length() > 255) {
				problem = "Type Name is too long";
			}else if(!PRICE.matcher(price).matches()) {
				problem = price.isEmpty() ? "Price is missing" : "Price " + price + " is not a valid amount";
			}else if(!Set.of("", "active", "yes", "inactive", "no").contains(status)) {
				problem = "Active must be Active or Inactive, not " + trim(uploaded.getActive());
			}else if(type != null && sameName != null && !sameName.getId().equals(type.getId())) {
				problem = "Type Name " + name + " is already used by " + sameName.getCode();
			}else if((type != null && !typesInFile.add(type.getId())) | !namesInFile.add(key(name))) {
				problem = "This type is in the file more than once";
			}
			if(problem != null) {
				result.setProblems(result.getProblems() + 1);
				result.getRows().add(new VehicleEquipmentTypeUploadResultDTO.Row(uploaded.getRowNo(), code, name, "PROBLEM", problem));
				continue;
			}

			double newPrice = Double.parseDouble(price.replace(",", ""));
			boolean active = status.isEmpty() ? type != null && type.isActive() : status.equals("active") || status.equals("yes");
			if(type == null) {
				result.setCreated(result.getCreated() + 1);
				VehicleEquipmentTypeUploadResultDTO.Row row = new VehicleEquipmentTypeUploadResultDTO.Row(uploaded.getRowNo(), "", name, "NEW",
						"new, price " + amount(newPrice) + ", " + activeText(active));
				result.getRows().add(row);
				changes.add(new UploadChange(row, null, name, newPrice, active));
				continue;
			}
			// Found by its name: the name stays as it was written before
			String newName = code.isEmpty() ? type.getName() : name;
			List<String> differences = new ArrayList<>();
			if(!newName.equals(type.getName())) {
				differences.add("name " + type.getName() + " -> " + newName);
			}
			if(newPrice != type.getDailyPrice()) {
				differences.add("price " + amount(type.getDailyPrice()) + " -> " + amount(newPrice));
			}
			if(active != type.isActive()) {
				differences.add(activeText(type.isActive()) + " -> " + activeText(active));
			}
			if(differences.isEmpty()) {
				result.setUnchanged(result.getUnchanged() + 1);
				continue;
			}
			result.setUpdated(result.getUpdated() + 1);
			VehicleEquipmentTypeUploadResultDTO.Row row = new VehicleEquipmentTypeUploadResultDTO.Row(uploaded.getRowNo(), type.getCode(), newName, "UPDATED",
					String.join("; ", differences));
			result.getRows().add(row);
			changes.add(new UploadChange(row, type, newName, newPrice, active));
		}
		return changes;
	}

	private static String trim(String value) {
		return value == null ? "" : value.trim();
	}

	// Codes and names are compared as the database does, ignoring upper and lower case
	private static String key(String value) {
		return trim(value).toLowerCase(Locale.ROOT);
	}

	private static String amount(double value) {
		return BigDecimal.valueOf(value).stripTrailingZeros().toPlainString();
	}

	private static String activeText(boolean active) {
		return active ? "Active" : "Inactive";
	}

	private VehicleEquipmentTypeResponseDTO vehicleEquipmentTypeResponseDTOMapper(VehicleEquipmentType vehicleEquipmentType) {
		VehicleEquipmentTypeResponseDTO vehicleEquipmentTypeResponse = new VehicleEquipmentTypeResponseDTO();
		
		vehicleEquipmentTypeResponse.setId(vehicleEquipmentType.getId().toString());
		vehicleEquipmentTypeResponse.setCode(vehicleEquipmentType.getCode());
		vehicleEquipmentTypeResponse.setName(vehicleEquipmentType.getName());
		vehicleEquipmentTypeResponse.setDailyPrice(String.valueOf(vehicleEquipmentType.getDailyPrice()));
		vehicleEquipmentTypeResponse.setCompanyName(vehicleEquipmentType.getCompany().getName());
	
		if(vehicleEquipmentType.isActive()) {
			vehicleEquipmentTypeResponse.setActive("Active");
		}else {
			vehicleEquipmentTypeResponse.setActive("Inactive");
		}
		
		return vehicleEquipmentTypeResponse;
	}
	
	boolean validateVehicleEquipmentTypeData(VehicleEquipmentTypeRequestDTO vehicleEquipmentTypeRequest) {
		
		return true;
	}

	

}
