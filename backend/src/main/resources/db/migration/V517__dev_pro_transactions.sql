ALTER TABLE payment_transaction ALTER COLUMN course_id DROP NOT NULL;
ALTER TABLE payment_transaction ADD COLUMN IF NOT EXISTS plan_type VARCHAR(50);
