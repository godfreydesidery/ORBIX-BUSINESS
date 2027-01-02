-- =============================================================================
-- ORBIX Business - currency of maintenance job card lines
-- =============================================================================
-- One empty (NULL) column; no existing data is changed. NULL means TZS, so every
-- older line stays in TZS. Bills need no column: they are always in TZS.
--
-- Run it BEFORE starting the application version that uses this column, on the
-- application database (USE <database>; first). Run it once: a second run stops with
-- "Duplicate column name", which means the column is already there.
-- =============================================================================

-- Before: should return no row
SHOW COLUMNS FROM maintenance_job_card_issues LIKE 'currency_code';

ALTER TABLE maintenance_job_card_issues ADD COLUMN currency_code VARCHAR(3) NULL;

-- After: should return one row, varchar(3), Null = YES
SHOW COLUMNS FROM maintenance_job_card_issues LIKE 'currency_code';
