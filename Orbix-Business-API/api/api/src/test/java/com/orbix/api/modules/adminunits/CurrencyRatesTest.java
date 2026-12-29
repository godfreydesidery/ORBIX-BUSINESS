package com.orbix.api.modules.adminunits;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Currency;

import org.junit.jupiter.api.Test;

import com.orbix.api.exceptions.InvalidOperationException;

public class CurrencyRatesTest {

	private final CurrencyConversionRepository repository = mock(CurrencyConversionRepository.class);
	private final CurrencyRates rates = new CurrencyRates(repository);

	@Test
	public void shillingsNeedNoRate() {
		assertEquals(50000, rates.toTzs(50000, "TZS"));
	}

	@Test
	public void theRateIsFinalValuePerSourceValue() {
		rate("USD", 1, 2600, true);
		rate("KES", 100, 2015, true);
		assertEquals(650000, rates.toTzs(250, "USD"));
		assertEquals(10075, rates.toTzs(500, "KES"));
	}

	@Test
	public void aMissingInactiveOrZeroRateIsRefused() {
		assertThrows(InvalidOperationException.class, () -> rates.toTzs(1, "EUR"));
		rate("USD", 1, 2600, false);
		assertThrows(InvalidOperationException.class, () -> rates.toTzs(1, "USD"));
		rate("GBP", 1, 0, true);
		assertThrows(InvalidOperationException.class, () -> rates.toTzs(1, "GBP"));
	}

	private void rate(String code, double source, double target, boolean active) {
		CurrencyConversion conversion = new CurrencyConversion();
		conversion.setSourceCurrencyValue(source);
		conversion.setFinalCurrencyValue(target);
		conversion.setActive(active);
		when(repository.findBySourceCurrencyCodeAndFinalCurrencyCode(Currency.getInstance(code), Currency.getInstance("TZS"))).thenReturn(conversion);
	}
}
