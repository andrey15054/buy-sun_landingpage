-- Leads to amoCRM. Leads already in the database are not sent there
-- ('skipped'); new ones are ('pending').
ALTER TABLE "leads" ADD COLUMN "amo_status" "DeliveryStatus" NOT NULL DEFAULT 'skipped',
ADD COLUMN "amo_lead_id" INTEGER,
ADD COLUMN "amo_note_id" INTEGER,
ADD COLUMN "amo_error" TEXT;

ALTER TABLE "leads" ALTER COLUMN "amo_status" SET DEFAULT 'pending';
