package com.orbix.api.api.vehicleandequipmentparking;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.orbix.api.exceptions.InvalidOperationException;
import com.orbix.api.modules.adminunits.Company;
import com.orbix.api.modules.adminunits.DayService;
import com.orbix.api.modules.identityandaccess.UserService;

public class VehicleEquipmentTypeUploadTest {

	private final VehicleEquipmentTypeRepository repository = mock(VehicleEquipmentTypeRepository.class);
	private final UserService userService = mock(UserService.class);
	private final VehicleEquipmentTypeServiceController service = new VehicleEquipmentTypeServiceController(
			repository, null, null, null, userService, mock(DayService.class));

	private final List<VehicleEquipmentType> saved = new ArrayList<>();
	private VehicleEquipmentType ist;
	private VehicleEquipmentType aqua;

	@BeforeEach
	public void setUp() {
		Company company = new Company();
		company.setId(1L);
		ist = type(1L, "TOYOTA IST", 5000);
		aqua = type(4L, "TOYOTA AQUA", 5000);
		when(userService.getUserCompany(any())).thenReturn(company);
		when(repository.findAllByCompany(company)).thenReturn(List.of(ist, aqua));
		when(repository.save(any())).thenAnswer(call -> {
			VehicleEquipmentType type = call.getArgument(0);
			if(type.getId() == null) {
				type.setId(429L);
			}
			saved.add(type);
			return type;
		});
	}

	@Test
	public void unchangedListChangesNothing() {
		VehicleEquipmentTypeUploadResultDTO result = upload(row(2, "VEQ/1", "TOYOTA IST", "5000", "Active"), row(3, "VEQ/4", "TOYOTA AQUA", "5,000.00", ""));
		assertEquals(2, result.getUnchanged());
		assertTrue(result.getRows().isEmpty());
		verify(repository, never()).save(any());
	}

	@Test
	public void updatesPriceNameAndStatusByCode() {
		VehicleEquipmentTypeUploadResultDTO result = upload(row(2, "veq/1", "TOYOTA IST NEW", "6,500.50", "inactive"));
		assertEquals(1, result.getUpdated());
		assertEquals("TOYOTA IST NEW", ist.getName());
		assertEquals(6500.5, ist.getDailyPrice());
		assertFalse(ist.isActive());
		assertEquals(List.of("VEQ/1 TOYOTA IST NEW: name TOYOTA IST -> TOYOTA IST NEW; price 5000 -> 6500.5; Active -> Inactive"), result.getChanges());
	}

	@Test
	public void rowWithoutCodeUpdatesTheTypeOfThatName() {
		VehicleEquipmentTypeUploadResultDTO result = upload(row(2, "", " toyota aqua ", "7000", ""));
		assertEquals(1, result.getUpdated());
		assertEquals(7000, aqua.getDailyPrice());
		assertEquals("TOYOTA AQUA", aqua.getName());
		assertTrue(aqua.isActive());
	}

	@Test
	public void addsNewTypes() {
		VehicleEquipmentTypeUploadResultDTO result = upload(row(2, "", "MAZDA CX5", "8000", "Yes"));
		assertEquals(1, result.getCreated());
		VehicleEquipmentType created = saved.get(saved.size() - 1);
		assertEquals("VEQ/429", created.getCode());
		assertEquals("MAZDA CX5", created.getName());
		assertTrue(created.isActive());
		assertEquals("VEQ/429", result.getRows().get(0).getCode());
	}

	@Test
	public void newTypeIsInactiveUnlessTheFileSaysActive() {
		upload(row(2, "", "MAZDA CX5", "8000", ""));
		assertFalse(saved.get(0).isActive());
	}

	@Test
	public void checkSavesNothing() {
		VehicleEquipmentTypeUploadResultDTO result = service.checkUpload(List.of(row(2, "VEQ/1", "TOYOTA IST", "9000", ""), row(3, "", "MAZDA CX5", "8000", "")), null);
		assertEquals(1, result.getUpdated());
		assertEquals(1, result.getCreated());
		assertEquals(5000, ist.getDailyPrice());
		verify(repository, never()).save(any());
	}

	@Test
	public void oneProblemStopsTheWholeUpload() {
		assertThrows(InvalidOperationException.class, () -> upload(row(2, "VEQ/1", "TOYOTA IST", "9000", ""), row(3, "VEQ/4", "TOYOTA AQUA", "abc", "")));
		assertEquals(5000, ist.getDailyPrice());
		verify(repository, never()).save(any());
	}

	@Test
	public void findsProblems() {
		assertProblem("Type Code", row(2, "VEQ/99", "X", "1", ""));
		assertProblem("Type Name is missing", row(2, "VEQ/1", " ", "1", ""));
		assertProblem("Price", row(2, "VEQ/1", "TOYOTA IST", "", ""));
		assertProblem("Price", row(2, "VEQ/1", "TOYOTA IST", "-5", ""));
		assertProblem("Price", row(2, "VEQ/1", "TOYOTA IST", "5,5", ""));
		assertProblem("Active", row(2, "VEQ/1", "TOYOTA IST", "1", "maybe"));
		assertProblem("already used by VEQ/4", row(2, "VEQ/1", "Toyota Aqua", "1", ""));
		assertProblem("more than once", row(2, "VEQ/1", "TOYOTA IST", "1", ""), row(3, "", "TOYOTA IST", "2", ""));
		assertProblem("more than once", row(2, "", "MAZDA", "1", ""), row(3, "", "mazda", "2", ""));
	}

	private void assertProblem(String expected, VehicleEquipmentTypeUploadRowDTO... rows) {
		VehicleEquipmentTypeUploadResultDTO result = service.checkUpload(List.of(rows), null);
		assertEquals(1, result.getProblems(), expected);
		VehicleEquipmentTypeUploadResultDTO.Row last = result.getRows().get(result.getRows().size() - 1);
		assertEquals("PROBLEM", last.getResult());
		assertTrue(last.getMessage().contains(expected), last.getMessage());
	}

	private VehicleEquipmentTypeUploadResultDTO upload(VehicleEquipmentTypeUploadRowDTO... rows) {
		return service.upload(List.of(rows), null);
	}

	private static VehicleEquipmentType type(Long id, String name, double price) {
		VehicleEquipmentType type = new VehicleEquipmentType();
		type.setId(id);
		type.setCode("VEQ/" + id);
		type.setName(name);
		type.setDailyPrice(price);
		type.setActive(true);
		return type;
	}

	private static VehicleEquipmentTypeUploadRowDTO row(int rowNo, String code, String name, String price, String active) {
		VehicleEquipmentTypeUploadRowDTO row = new VehicleEquipmentTypeUploadRowDTO();
		row.setRowNo(rowNo);
		row.setCode(code);
		row.setName(name);
		row.setDailyPrice(price);
		row.setActive(active);
		return row;
	}
}
