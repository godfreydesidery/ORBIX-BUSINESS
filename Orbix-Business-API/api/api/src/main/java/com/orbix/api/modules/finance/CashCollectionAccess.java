package com.orbix.api.modules.finance;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

import javax.servlet.http.HttpServletRequest;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import com.orbix.api.modules.identityandaccess.UserService;

import lombok.RequiredArgsConstructor;

/**
 * Who sees which cash collections (RECEPTION_MAINTENANCE_PLAN.md): one CASH-* privilege per service, plus that service's RPRT-* report group, and
 * CASH-ALLCASHIERS to see every cashier; without it a user sees only the money they collected themselves.
 * Applied to every cash collection report, whichever page asks.
 */
@Component
@RequiredArgsConstructor
class CashCollectionAccess {

	static final String ALL_CASHIERS = "CASH-ALLCASHIERS";
	static final String PARKING = "CASH-PKNG";
	static final String MAINTENANCE = "CASH-MTNC";
	static final String STORAGE = "CASH-STRG";
	static final String BOND = "CASH-BOND";
	static final String WEIGH = "CASH-WEGH";
	static final String WORKSHOP = "CASH-WKSHP";
	static final String RESTAURANT = "CASH-RSTRNT";
	static final String SALES = "CASH-SALES";
	static final String OTHER = "CASH-OTHER";

	// The reasons BillReceivableServiceController and the sales orders write on each collection
	private static final Map<String, String> SERVICE_BY_REASON = new HashMap<>();
	static {
		SERVICE_BY_REASON.put("Vehicle and Equipment/Parking", PARKING);
		SERVICE_BY_REASON.put("Vehicle and Equipment/Service", PARKING);
		SERVICE_BY_REASON.put("V/Eq Maintenance", MAINTENANCE);
		SERVICE_BY_REASON.put("Goods Storage", STORAGE);
		SERVICE_BY_REASON.put("Bond", BOND);
		SERVICE_BY_REASON.put("Weigh Bridge", WEIGH);
		SERVICE_BY_REASON.put("Machine/Vehicle Service", WORKSHOP);
		SERVICE_BY_REASON.put("Restaurant Sales", RESTAURANT);
		SERVICE_BY_REASON.put("Restaurant Service", RESTAURANT);
		SERVICE_BY_REASON.put("Product Sale", SALES);
	}

	// The report group each service's money also needs (one CASH-* privilege and its RPRT-* group)
	private static final Map<String, String> REPORT_GROUP_BY_SERVICE = new HashMap<>();
	static {
		REPORT_GROUP_BY_SERVICE.put(PARKING, "RPRT-PKNG");
		REPORT_GROUP_BY_SERVICE.put(MAINTENANCE, "RPRT-MTNC");
		REPORT_GROUP_BY_SERVICE.put(STORAGE, "RPRT-STORES");
		REPORT_GROUP_BY_SERVICE.put(BOND, "RPRT-STORES");
		REPORT_GROUP_BY_SERVICE.put(SALES, "RPRT-SALES");
		REPORT_GROUP_BY_SERVICE.put(RESTAURANT, "RPRT-SALES");
		REPORT_GROUP_BY_SERVICE.put(WEIGH, "RPRT-FINC");
		REPORT_GROUP_BY_SERVICE.put(WORKSHOP, "RPRT-FINC");
		REPORT_GROUP_BY_SERVICE.put(OTHER, "RPRT-FINC");
	}

	private final UserService userService;

	boolean has(String privilege) {
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		if(authentication == null) return false;
		for(GrantedAuthority authority : authentication.getAuthorities()) {
			if(privilege.equals(authority.getAuthority())) return true;
		}
		return false;
	}

	/** May the caller see this service's collections: its CASH-* privilege and its report group */
	boolean allowed(String service) {
		return has(service) && has(REPORT_GROUP_BY_SERVICE.getOrDefault(service, "RPRT-FINC"));
	}

	/** The service privilege of a collection reason; anything else (General Payment) is CASH-OTHER */
	static String serviceOf(String reason) {
		return reason == null ? OTHER : SERVICE_BY_REASON.getOrDefault(reason.trim(), OTHER);
	}

	/** The cashier to filter on: the one asked for, or the caller's own nickname without CASH-ALLCASHIERS */
	String cashier(String requested, HttpServletRequest request) {
		if(has(ALL_CASHIERS)) return requested == null ? "" : requested.trim();
		return userService.getUser(request).getNickname();
	}

	/** Detail rows of one service: none without its privileges, and only the chosen (or own) cashier's */
	<T> List<T> filter(List<T> rows, String service, Function<T, String> cashierOf, String requestedCashier, HttpServletRequest request) {
		if(!allowed(service) || rows == null) return Collections.emptyList();
		String cashier = cashier(requestedCashier, request);
		if(cashier.isEmpty()) return rows;
		List<T> filtered = new ArrayList<>();
		for(T row : rows) {
			if(cashier.equalsIgnoreCase(cashierOf.apply(row) == null ? "" : cashierOf.apply(row).trim())) filtered.add(row);
		}
		return filtered;
	}

	/** Summary rows: only the services the caller may see (the cashier is filtered by the query) */
	List<IBillReceivableCollection> filterSummary(List<IBillReceivableCollection> rows) {
		List<IBillReceivableCollection> filtered = new ArrayList<>();
		for(IBillReceivableCollection row : rows) {
			if(allowed(serviceOf(row.getReason()))) filtered.add(row);
		}
		return filtered;
	}
}
