-- =============================================================================
-- ORBIX Business - bank accounts of the company profile
-- =============================================================================
-- One new, empty table; no existing table or data is changed. A company can have
-- several accounts; they are printed under PAYMENT DETAILS on the maintenance invoice.
--
-- Run it BEFORE starting the application version that uses this table, on the
-- application database (USE <database>; first). Run it once: a second run stops with
-- "Table already exists", which means the table is already there.
-- =============================================================================

-- Before: should return no row
SHOW TABLES LIKE 'company_bank_accounts';

CREATE TABLE company_bank_accounts (
  id BIGINT NOT NULL AUTO_INCREMENT,
  company_id BIGINT NOT NULL,
  bank_name VARCHAR(100) NOT NULL,
  account_no VARCHAR(50) NOT NULL,
  account_name VARCHAR(150) NULL,
  PRIMARY KEY (id),
  KEY idx_company_bank_accounts_company (company_id),
  CONSTRAINT fk_company_bank_accounts_company FOREIGN KEY (company_id) REFERENCES companies (id)
) ENGINE = InnoDB;

-- After: should return five rows
SHOW COLUMNS FROM company_bank_accounts;
