package com.orbix.api.modules.adminunits;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/orbix-business-api")
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class CurrencyResource {

	/** Every currency to choose from, TZS first */
	@GetMapping("/currencies")
	public ResponseEntity<List<CurrencyCodes.CurrencyResponseDTO>> getAll() {
		return ResponseEntity.ok().body(CurrencyCodes.all());
	}
}
