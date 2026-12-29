package com.orbix.api.modules.adminunits;

import java.util.Currency;

import org.springframework.stereotype.Component;

import com.orbix.api.exceptions.InvalidOperationException;

import lombok.RequiredArgsConstructor;

/** Changes an amount to TZS, the currency of every bill, with the rates of the Currency Conversion page */
@Component
@RequiredArgsConstructor
public class CurrencyRates {

	private final CurrencyConversionRepository currencyConversionRepository;

	public double toTzs(double amount, String currencyCode) {
		if(CurrencyCodes.DEFAULT.equals(currencyCode)) return amount;
		CurrencyConversion rate = currencyConversionRepository.findBySourceCurrencyCodeAndFinalCurrencyCode(
				Currency.getInstance(currencyCode), Currency.getInstance(CurrencyCodes.DEFAULT));
		if(rate == null || !rate.isActive() || !positive(rate.getSourceCurrencyValue()) || !positive(rate.getFinalCurrencyValue())) {
			throw new InvalidOperationException("There is no active rate from " + currencyCode + " to TZS. Set it in Currency Conversion first");
		}
		return Math.round(amount * rate.getFinalCurrencyValue() / rate.getSourceCurrencyValue() * 100) / 100.0;
	}

	private static boolean positive(Double value) {
		return value != null && value > 0;
	}
}
