package com.orbix.api.modules.adminunits;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.TreeMap;

import com.orbix.api.exceptions.InvalidEntryException;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * The currencies an amount may be entered in: every ISO 4217 currency in use by a country today, TZS first.
 * A record saved without a currency (everything before currencies were added) is in TZS.
 */
public final class CurrencyCodes {

	public static final String DEFAULT = "TZS";

	private static final List<CurrencyResponseDTO> ALL = load();

	private CurrencyCodes() {}

	public static List<CurrencyResponseDTO> all() {
		return ALL;
	}

	/** The stored code, or TZS when there is none */
	public static String orDefault(String code) {
		return code == null || code.trim().isEmpty() ? DEFAULT : code;
	}

	/** The code typed or chosen, checked; TZS when nothing was chosen */
	public static String validated(String code) {
		String wanted = orDefault(code).trim().toUpperCase(Locale.ROOT);
		for(CurrencyResponseDTO currency : ALL) if(currency.getCode().equals(wanted)) return wanted;
		throw new InvalidEntryException("Currency " + wanted + " is not known");
	}

	private static List<CurrencyResponseDTO> load() {
		TreeMap<String, CurrencyResponseDTO> byCode = new TreeMap<>();
		for(String country : Locale.getISOCountries()) {
			// Null for a territory without a currency
			java.util.Currency currency = java.util.Currency.getInstance(new Locale("", country));
			if(currency != null) byCode.put(currency.getCurrencyCode(), new CurrencyResponseDTO(currency.getCurrencyCode(), currency.getDisplayName(Locale.ENGLISH)));
		}
		List<CurrencyResponseDTO> list = new ArrayList<>();
		list.add(byCode.remove(DEFAULT));
		list.addAll(byCode.values());
		return Collections.unmodifiableList(list);
	}

	@Data
	@AllArgsConstructor
	public static class CurrencyResponseDTO {
		private String code;
		private String name;
	}
}
