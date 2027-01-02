             /**
 * 
 */
package com.orbix.api.security;

/**
 * @author GODFREY
 *
 */
public class Object_ {
	
	/**
	 * List of authorities not allowed
	 * ACCESS ALL CREATE READ UPDATE DELETE ACTIVATE APPROVE VERIFY CANCEL
	 * C R U D T V Y X
	 * Format: OBJECT-LIST OF NOT ALLOWED AUTHORITIES 
	 */
	
	public static String USER = "USER-ALL CREATE READ UPDATE";
	public static String ADMIN = "ADMIN-ACCESS";	
	public static String ROLE = "ROLE-ALL CREATE READ UPDATE";
	public static String COM = "COM-ALL"; // create, update, activate and deactivate companies and upload the logo; the profile has the bank accounts printed on invoices
	
	public static String RCPTN = "RCPTN-ACCESS";
	public static String PKNG = "PKNG-ACCESS MODIFY ARCHIVE SENDOUT SENDIN TRIPS INSPECT REGISTER"; // SENDOUT/SENDIN: temporary trips out of the yard; TRIPS: trip report; INSPECT: inspect arriving vehicles; REGISTER: register and check them in
	public static String BND = "BND-MODIFY ARCHIVE";
	public static String MTNC = "MTNC-ACCESS RECEPTION REOPEN HISTORY"; // RECEPTION: reception maintenance jobs; REOPEN: reopen a closed job card; HISTORY: a vehicle's maintenance history
	public static String TCHN = "TCHN-ACCESS";
	public static String FINC = "FINC-ACCESS";
	public static String SERVBAY = "SERVBAY-ACCESS";
	public static String FINCPKNG = "FINCPKNG-ACCESS";
	public static String FINCDISC = "FINCDISC-ACCESS";
	public static String BNDDISC = "BNDDISC-ACCESS";
	public static String PKNGDISC = "PKNGDISC-ACCESS";
	public static String STRGDISC = "STRGDISC-ACCESS";
	public static String FINCSTRG = "FINCSTRG-ACCESS";
	public static String FINCBND = "FINCBND-ACCESS";
	public static String FINCWEGH = "FINCWEGH-ACCESS";
	public static String FINCMTNC = "FINCMTNC-ACCESS";
	public static String FINCRPRT = "FINCRPRT-ACCESS";
	public static String FINCSERVBAY = "FINCSERVBAY-ACCESS";
	public static String SHOP = "SHOP-ACCESS";
	public static String RESTAURANT = "RESTAURANT-ACCESS SALE ADMIN"; 
	public static String WRHOUSE = "WRHOUSE-ACCESS";
	public static String BNDZN = "BNDZN-ACCESS";
	public static String WEGH = "WEGH-ACCESS";
	public static String STRG = "STRG-UPDATE ARCHIVE";
	public static String PRCMT = "PRCMT-ACCESS";
	public static String MNGNT = "MNGNT-ACCESS"; 
	public static String RPRT = "RPRT-PKNG FINC SALES STORES PRCMT MNGNT MTNC"; // reports, one per group: parking, finance (collections), sales, stores, procurement, management, maintenance
	public static String CASH = "CASH-ALLCASHIERS PKNG MTNC STRG BOND WEGH WKSHP RSTRNT SALES OTHER"; // cash collections: one per service; ALLCASHIERS shows every cashier, without it only one's own
	public static String SHPSTK = "SHPSTK-ALL UPDATE";
	public static String SHPPRDCT = "SHPPRDCT-ALL CREATE UPDATE DELETE";
	public static String AUDIT = "AUDIT-ACCESS READ UPDATE"; // audit log: view entries; UPDATE turns recording on and off
	
	
//	public static String BILL = "BILL-ALL CREATE";
//	
//	public static String CASHIER_SERVICE = "CASHIER_SERVICE-ACCESS";
//	
//	public static String WAREHOUSE_SERVICE = "WAREHOUSE_SERVICE-ACCESS";
//	public static String PROCUREMENT_SERVICE = "PROCUREMENT_SERVICE-ACCESS";
//	
//	public static String HR_SERVICE = "HR_SERVICE-ACCESS";
//	public static String EMPLOYEE = "EMPLOYEE-ALL CREATE READ UPDATE";
//	public static String PAYROLL = "PAYROLL-ALL CREATE READ UPDATE DELETE CANCEL VERIFY APPROVE ARCHIVE";
//	
//	public static String STORE_ORDER = "STORE_ORDER-ALL CREATE READ UPDATE DELETE CANCEL VERIFY APPROVE ARCHIVE";
//
//	public static String LOCAL_PURCHASE_ORDER = "LOCAL_PURCHASE_ORDER-ALL CREATE READ UPDATE DELETE CANCEL VERIFY APPROVE ARCHIVE";
//	public static String GOODS_RECEIVED_NOTE = "GOODS_RECEIVED_NOTE-ALL CREATE READ UPDATE DELETE CANCEL VERIFY APPROVE ARCHIVE";
//	public static String SUPPLIER_PRICE_LIST = "SUPPLIER_PRICE_LIST-ALL CREATE READ UPDATE DELETE";
//	
//	public static String MANAGEMENT_GENERAL = "MANAGEMENT_GENERAL-ACCESS";
//	public static String MANAGEMENT_FINANCE = "MANAGEMENT_FINANCE-ACCESS";
//	public static String MANAGEMENT_OPERATIONS = "MANAGEMENT_OPERATIONS-ACCESS";
//	
//	public static String REPORT_SERVICE = "REPORT_SERVICE-ACCESS";
//	
//
//	public static String DEMAND_ORDER = "DEMAND_ORDER";
//	public static String GRN = "GRN";
//	
//	public static String LPO = "LPO";
//	
//	public static String COMPANY_PROFILE = "COMPANY_PROFILE";
//	public static String DAY = "DAY";
//	public static String SUPPLIER = "SUPPLIER";	
}
