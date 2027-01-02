-- 016 -- Tenant scoping for the financial module
--
-- The financial tables (accounts, transactions, invoices, payments, expenses,
-- payroll, tax_rules) previously carried no hospital column, so a caller with
-- financial:* permission could read and write every hospital's records.
-- `hospital_id` is added to each table so queries can be confined to the
-- caller's tenant. Columns are nullable and added only when missing, so the
-- file is re-runnable. Existing rows are backfilled where a natural link to a
-- hospital exists (invoices via patients, payments via invoices, expenses via
-- the creating user, payroll via staff); accounts, transactions and tax rules
-- have no such link and are left for the deployment to backfill.

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'accounts'
    AND COLUMN_NAME = 'hospital_id'
);

SET @statement := IF(
  @column_exists > 0,
  'SELECT 1',
  'ALTER TABLE accounts ADD COLUMN hospital_id BIGINT UNSIGNED NULL AFTER id'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'transactions'
    AND COLUMN_NAME = 'hospital_id'
);

SET @statement := IF(
  @column_exists > 0,
  'SELECT 1',
  'ALTER TABLE transactions ADD COLUMN hospital_id BIGINT UNSIGNED NULL AFTER account_id'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'invoices'
    AND COLUMN_NAME = 'hospital_id'
);

SET @statement := IF(
  @column_exists > 0,
  'SELECT 1',
  'ALTER TABLE invoices ADD COLUMN hospital_id BIGINT UNSIGNED NULL AFTER patient_id'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'payments'
    AND COLUMN_NAME = 'hospital_id'
);

SET @statement := IF(
  @column_exists > 0,
  'SELECT 1',
  'ALTER TABLE payments ADD COLUMN hospital_id BIGINT UNSIGNED NULL AFTER invoice_id'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'expenses'
    AND COLUMN_NAME = 'hospital_id'
);

SET @statement := IF(
  @column_exists > 0,
  'SELECT 1',
  'ALTER TABLE expenses ADD COLUMN hospital_id BIGINT UNSIGNED NULL AFTER created_by'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'payroll'
    AND COLUMN_NAME = 'hospital_id'
);

SET @statement := IF(
  @column_exists > 0,
  'SELECT 1',
  'ALTER TABLE payroll ADD COLUMN hospital_id BIGINT UNSIGNED NULL AFTER staff_id'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @column_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'tax_rules'
    AND COLUMN_NAME = 'hospital_id'
);

SET @statement := IF(
  @column_exists > 0,
  'SELECT 1',
  'ALTER TABLE tax_rules ADD COLUMN hospital_id BIGINT UNSIGNED NULL AFTER id'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

-- Indexes so the tenant filter is not a full table scan.
SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'accounts'
    AND INDEX_NAME = 'idx_accounts_hospital'
);

SET @statement := IF(
  @index_exists > 0,
  'SELECT 1',
  'CREATE INDEX idx_accounts_hospital ON accounts (hospital_id)'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'transactions'
    AND INDEX_NAME = 'idx_transactions_hospital'
);

SET @statement := IF(
  @index_exists > 0,
  'SELECT 1',
  'CREATE INDEX idx_transactions_hospital ON transactions (hospital_id)'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'invoices'
    AND INDEX_NAME = 'idx_invoices_hospital'
);

SET @statement := IF(
  @index_exists > 0,
  'SELECT 1',
  'CREATE INDEX idx_invoices_hospital ON invoices (hospital_id)'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'payments'
    AND INDEX_NAME = 'idx_payments_hospital'
);

SET @statement := IF(
  @index_exists > 0,
  'SELECT 1',
  'CREATE INDEX idx_payments_hospital ON payments (hospital_id)'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'expenses'
    AND INDEX_NAME = 'idx_expenses_hospital'
);

SET @statement := IF(
  @index_exists > 0,
  'SELECT 1',
  'CREATE INDEX idx_expenses_hospital ON expenses (hospital_id)'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'payroll'
    AND INDEX_NAME = 'idx_payroll_hospital'
);

SET @statement := IF(
  @index_exists > 0,
  'SELECT 1',
  'CREATE INDEX idx_payroll_hospital ON payroll (hospital_id)'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

SET @index_exists := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'tax_rules'
    AND INDEX_NAME = 'idx_tax_rules_hospital'
);

SET @statement := IF(
  @index_exists > 0,
  'SELECT 1',
  'CREATE INDEX idx_tax_rules_hospital ON tax_rules (hospital_id)'
);

PREPARE prepared_statement FROM @statement;
EXECUTE prepared_statement;
DEALLOCATE PREPARE prepared_statement;

-- Backfill rows that can be attributed to a hospital through an existing link.
UPDATE invoices i
  JOIN patients p ON p.id = i.patient_id
   SET i.hospital_id = p.hospital_id
 WHERE i.hospital_id IS NULL;

UPDATE payments py
  JOIN invoices i ON i.id = py.invoice_id
   SET py.hospital_id = i.hospital_id
 WHERE py.hospital_id IS NULL;

UPDATE expenses e
  JOIN users u ON u.id = e.created_by
   SET e.hospital_id = u.hospital_id
 WHERE e.hospital_id IS NULL;

UPDATE payroll pr
  JOIN staff s ON s.id = pr.staff_id
   SET pr.hospital_id = s.hospital_id
 WHERE pr.hospital_id IS NULL;
