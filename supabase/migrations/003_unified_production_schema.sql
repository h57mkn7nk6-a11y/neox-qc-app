-- ============================================================
-- NEOX FALCO QC — UNIFIED PRODUCTION SCHEMA (003)
-- Single source of truth. Run this ONLY on fresh database.
-- ============================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS
DROP TYPE IF EXISTS app_role CASCADE;
CREATE TYPE app_role AS ENUM ('Admin', 'QC', 'Production', 'Maintenance', 'Warehouse', 'Viewer');

DROP TYPE IF EXISTS record_status CASCADE;
CREATE TYPE record_status AS ENUM ('PASS', 'DEFECT', 'REPAIR_PENDING', 'REPAIR_COMPLETED', 'FINAL_QC');

DROP TYPE IF EXISTS wo_status CASCADE;
CREATE TYPE wo_status AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_PARTS', 'COMPLETED', 'VERIFIED', 'CANCELLED');

DROP TYPE IF EXISTS priority CASCADE;
CREATE TYPE priority AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

DROP TYPE IF EXISTS severity CASCADE;
CREATE TYPE severity AS ENUM ('Low', 'Medium', 'High', 'Critical');

DROP TYPE IF EXISTS image_type CASCADE;
CREATE TYPE image_type AS ENUM ('BEFORE', 'AFTER', 'LABEL', 'PACKAGING', 'SERIAL_NUMBER', 'DOCUMENT', 'OTHER');

-- 3. CORE TABLES

-- Technicians (extends auth.users)
CREATE TABLE technicians (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  technician_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role app_role NOT NULL DEFAULT 'Viewer',
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Devices (central entity)
CREATE TABLE devices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  device_sn TEXT NOT NULL UNIQUE,
  model_no TEXT NOT NULL,
  model_name TEXT,
  current_status record_status DEFAULT 'PASS',
  first_seen_date DATE,
  last_seen_date DATE,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Models reference
CREATE TABLE models (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_no TEXT NOT NULL UNIQUE,
  model_name TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Defect Locations reference
CREATE TABLE defect_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  location_name TEXT NOT NULL UNIQUE,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Defect Types reference
CREATE TABLE defect_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type_name TEXT NOT NULL UNIQUE,
  category TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. PRODUCTION RECORDS (QC Inspections)
CREATE TABLE production_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  inspected_at TIMESTAMPTZ DEFAULT NOW(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  time TIME NOT NULL DEFAULT CURRENT_TIME,
  model_id UUID REFERENCES models(id) ON DELETE SET NULL,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
  device_sn TEXT NOT NULL,
  status record_status NOT NULL DEFAULT 'PASS',
  reason_for_replacement TEXT,
  defect_location_id UUID REFERENCES defect_locations(id) ON DELETE SET NULL,
  action_taken TEXT,
  work_order_id UUID,
  technician_id UUID REFERENCES technicians(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. DEFECTS (detailed defect tracking)
CREATE TABLE defects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  production_record_id UUID NOT NULL REFERENCES production_records(id) ON DELETE CASCADE,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
  defect_type_id UUID REFERENCES defect_types(id) ON DELETE SET NULL,
  defect_location_id UUID REFERENCES defect_locations(id) ON DELETE SET NULL,
  severity severity DEFAULT 'Medium',
  description TEXT,
  action_taken TEXT,
  result TEXT,
  technician_id UUID REFERENCES technicians(id) ON DELETE SET NULL,
  work_order_id UUID,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. RECORD IMAGES (single source of truth for all images)
CREATE TABLE record_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  production_record_id UUID REFERENCES production_records(id) ON DELETE CASCADE,
  defect_id UUID REFERENCES defects(id) ON DELETE CASCADE,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
  image_url TEXT NOT NULL,
  image_type image_type NOT NULL DEFAULT 'OTHER',
  storage_path TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  uploaded_by UUID REFERENCES technicians(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. WORK ORDERS
CREATE TABLE work_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wo_number TEXT NOT NULL UNIQUE,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
  production_record_id UUID REFERENCES production_records(id) ON DELETE SET NULL,
  defect_id UUID REFERENCES defects(id) ON DELETE SET NULL,
  assigned_to UUID REFERENCES technicians(id) ON DELETE SET NULL,
  status wo_status DEFAULT 'OPEN',
  priority priority DEFAULT 'NORMAL',
  description TEXT,
  problem_diagnosis TEXT,
  repair_action TEXT,
  parts_used TEXT,
  result TEXT,
  verified_by UUID REFERENCES technicians(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  created_by UUID REFERENCES technicians(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add FK from production_records to work_orders (after both tables exist)
ALTER TABLE production_records ADD CONSTRAINT fk_prod_record_wo 
  FOREIGN KEY (work_order_id) REFERENCES work_orders(id) ON DELETE SET NULL;

ALTER TABLE defects ADD CONSTRAINT fk_defect_wo 
  FOREIGN KEY (work_order_id) REFERENCES work_orders(id) ON DELETE SET NULL;

-- 8. MAINTENANCE LOGS
CREATE TABLE maintenance_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_order_id UUID REFERENCES work_orders(id) ON DELETE CASCADE,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
  technician_id UUID REFERENCES technicians(id) ON DELETE SET NULL,
  action_taken TEXT NOT NULL,
  problem_diagnosis TEXT,
  parts_used TEXT,
  notes TEXT,
  result TEXT,
  verified_by UUID REFERENCES technicians(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. WO SEQUENCES
CREATE TABLE wo_sequences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prefix TEXT NOT NULL DEFAULT 'P-G25B002N',
  current_number INTEGER NOT NULL DEFAULT 0,
  year INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. AUDIT LOGS (append-only)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES technicians(id) ON DELETE SET NULL,
  user_role app_role,
  action TEXT NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'VIEW')),
  record_id UUID,
  table_name TEXT NOT NULL,
  old_value JSONB,
  new_value JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES (Performance)
-- ============================================================
CREATE INDEX idx_devices_sn ON devices(device_sn);
CREATE INDEX idx_devices_status ON devices(current_status);
CREATE INDEX idx_devices_model ON devices(model_no);
CREATE INDEX idx_records_date ON production_records(date);
CREATE INDEX idx_records_status ON production_records(status);
CREATE INDEX idx_records_sn ON production_records(device_sn);
CREATE INDEX idx_records_device ON production_records(device_id);
CREATE INDEX idx_records_model ON production_records(model_id);
CREATE INDEX idx_records_technician ON production_records(technician_id);
CREATE INDEX idx_records_wo ON production_records(work_order_id);
CREATE INDEX idx_defects_record ON defects(production_record_id);
CREATE INDEX idx_defects_device ON defects(device_id);
CREATE INDEX idx_defects_wo ON defects(work_order_id);
CREATE INDEX idx_images_record ON record_images(production_record_id);
CREATE INDEX idx_images_defect ON record_images(defect_id);
CREATE INDEX idx_images_device ON record_images(device_id);
CREATE INDEX idx_work_orders_number ON work_orders(wo_number);
CREATE INDEX idx_work_orders_device ON work_orders(device_id);
CREATE INDEX idx_work_orders_status ON work_orders(status);
CREATE INDEX idx_work_orders_assigned ON work_orders(assigned_to);
CREATE INDEX idx_maintenance_wo ON maintenance_logs(work_order_id);
CREATE INDEX idx_maintenance_device ON maintenance_logs(device_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_record ON audit_logs(record_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);

-- Unique: one SN per day
CREATE UNIQUE INDEX idx_unique_sn_per_day ON production_records(device_sn, date);

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Safe WO Number Generator (prevents race conditions)
CREATE OR REPLACE FUNCTION generate_wo_number()
RETURNS TEXT AS $$
DECLARE
  new_number INTEGER;
  prefix TEXT;
  yr INTEGER;
  result TEXT;
  seq_row UUID;
BEGIN
  SELECT id, prefix, current_number, year
  INTO seq_row, prefix, new_number, yr
  FROM wo_sequences
  WHERE year = EXTRACT(YEAR FROM CURRENT_DATE)
  LIMIT 1
  FOR UPDATE;

  IF seq_row IS NULL THEN
    INSERT INTO wo_sequences (prefix, current_number, year)
    VALUES ('P-G25B002N', 1, EXTRACT(YEAR FROM CURRENT_DATE))
    RETURNING id, prefix, current_number, year INTO seq_row, prefix, new_number, yr;
  END IF;

  new_number := new_number + 1;

  UPDATE wo_sequences
  SET current_number = new_number, updated_at = NOW()
  WHERE id = seq_row;

  result := prefix || '-' || yr || '-' || LPAD(new_number::TEXT, 5, '0');
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Safe updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Audit trigger (no recursion)
CREATE OR REPLACE FUNCTION audit_trigger_fn()
RETURNS TRIGGER AS $$
DECLARE
  user_role app_role;
BEGIN
  SELECT role INTO user_role FROM technicians WHERE id = auth.uid();

  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (user_id, user_role, action, record_id, table_name, new_value)
    VALUES (auth.uid(), user_role, 'CREATE', NEW.id, TG_TABLE_NAME, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_logs (user_id, user_role, action, record_id, table_name, old_value, new_value)
    VALUES (auth.uid(), user_role, 'UPDATE', NEW.id, TG_TABLE_NAME, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs (user_id, user_role, action, record_id, table_name, old_value)
    VALUES (auth.uid(), user_role, 'DELETE', OLD.id, TG_TABLE_NAME, to_jsonb(OLD));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper: check authorized roles
CREATE OR REPLACE FUNCTION is_authorized_role(allowed_roles app_role[])
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM technicians
    WHERE id = auth.uid() AND role = ANY(allowed_roles) AND active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper: check admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM technicians WHERE id = auth.uid() AND role = 'Admin' AND active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper: get current user role
CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS app_role AS $$
DECLARE
  user_role app_role;
BEGIN
  SELECT role INTO user_role FROM technicians WHERE id = auth.uid();
  RETURN user_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- TRIGGERS (safe, no infinite loops)
-- ============================================================
CREATE TRIGGER trg_technicians_updated_at BEFORE UPDATE ON technicians
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_devices_updated_at BEFORE UPDATE ON devices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_models_updated_at BEFORE UPDATE ON models
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_records_updated_at BEFORE UPDATE ON production_records
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_defects_updated_at BEFORE UPDATE ON defects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_work_orders_updated_at BEFORE UPDATE ON work_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_maintenance_updated_at BEFORE UPDATE ON maintenance_logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Audit triggers
CREATE TRIGGER trg_audit_production_records
  AFTER INSERT OR UPDATE OR DELETE ON production_records
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
CREATE TRIGGER trg_audit_defects
  AFTER INSERT OR UPDATE OR DELETE ON defects
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
CREATE TRIGGER trg_audit_work_orders
  AFTER INSERT OR UPDATE OR DELETE ON work_orders
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();
CREATE TRIGGER trg_audit_maintenance_logs
  AFTER INSERT OR UPDATE OR DELETE ON maintenance_logs
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE technicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE models ENABLE ROW LEVEL SECURITY;
ALTER TABLE defect_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE defect_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE defects ENABLE ROW LEVEL SECURITY;
ALTER TABLE record_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE wo_sequences ENABLE ROW LEVEL SECURITY;

-- TECHNICIANS
CREATE POLICY "tech_select_all" ON technicians FOR SELECT TO authenticated USING (true);
CREATE POLICY "tech_insert_admin" ON technicians FOR INSERT TO authenticated WITH CHECK (is_admin());
CREATE POLICY "tech_update_admin" ON technicians FOR UPDATE TO authenticated USING (is_admin());
CREATE POLICY "tech_delete_admin" ON technicians FOR DELETE TO authenticated USING (is_admin());

-- DEVICES
CREATE POLICY "devices_select_all" ON devices FOR SELECT TO authenticated USING (true);
CREATE POLICY "devices_insert_auth" ON devices FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]));
CREATE POLICY "devices_update_auth" ON devices FOR UPDATE TO authenticated USING (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]));
CREATE POLICY "devices_delete_admin" ON devices FOR DELETE TO authenticated USING (is_admin());

-- MODELS
CREATE POLICY "models_select_all" ON models FOR SELECT TO authenticated USING (true);
CREATE POLICY "models_insert_auth" ON models FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','QC','Production']::app_role[]));
CREATE POLICY "models_update_auth" ON models FOR UPDATE TO authenticated USING (
  is_authorized_role(ARRAY['Admin','QC','Production']::app_role[]));
CREATE POLICY "models_delete_admin" ON models FOR DELETE TO authenticated USING (is_admin());

-- DEFECT LOCATIONS
CREATE POLICY "loc_select_all" ON defect_locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "loc_insert_auth" ON defect_locations FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','QC','Production']::app_role[]));
CREATE POLICY "loc_update_auth" ON defect_locations FOR UPDATE TO authenticated USING (
  is_authorized_role(ARRAY['Admin','QC','Production']::app_role[]));
CREATE POLICY "loc_delete_admin" ON defect_locations FOR DELETE TO authenticated USING (is_admin());

-- DEFECT TYPES
CREATE POLICY "dtype_select_all" ON defect_types FOR SELECT TO authenticated USING (true);
CREATE POLICY "dtype_insert_auth" ON defect_types FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','QC']::app_role[]));
CREATE POLICY "dtype_update_auth" ON defect_types FOR UPDATE TO authenticated USING (
  is_authorized_role(ARRAY['Admin','QC']::app_role[]));
CREATE POLICY "dtype_delete_admin" ON defect_types FOR DELETE TO authenticated USING (is_admin());

-- PRODUCTION RECORDS
CREATE POLICY "rec_select_all" ON production_records FOR SELECT TO authenticated USING (true);
CREATE POLICY "rec_insert_auth" ON production_records FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]));
CREATE POLICY "rec_update_auth" ON production_records FOR UPDATE TO authenticated USING (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]) OR technician_id = auth.uid());
CREATE POLICY "rec_delete_admin" ON production_records FOR DELETE TO authenticated USING (is_admin());

-- DEFECTS
CREATE POLICY "def_select_all" ON defects FOR SELECT TO authenticated USING (true);
CREATE POLICY "def_insert_auth" ON defects FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]));
CREATE POLICY "def_update_auth" ON defects FOR UPDATE TO authenticated USING (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]));
CREATE POLICY "def_delete_admin" ON defects FOR DELETE TO authenticated USING (is_admin());

-- RECORD IMAGES
CREATE POLICY "img_select_all" ON record_images FOR SELECT TO authenticated USING (true);
CREATE POLICY "img_insert_auth" ON record_images FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]));
CREATE POLICY "img_delete_admin" ON record_images FOR DELETE TO authenticated USING (is_admin());

-- WORK ORDERS
CREATE POLICY "wo_select_all" ON work_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "wo_insert_auth" ON work_orders FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]));
CREATE POLICY "wo_update_auth" ON work_orders FOR UPDATE TO authenticated USING (
  is_authorized_role(ARRAY['Admin','QC','Production','Maintenance']::app_role[]) OR assigned_to = auth.uid());
CREATE POLICY "wo_delete_admin" ON work_orders FOR DELETE TO authenticated USING (is_admin());

-- MAINTENANCE LOGS
CREATE POLICY "maint_select_all" ON maintenance_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "maint_insert_auth" ON maintenance_logs FOR INSERT TO authenticated WITH CHECK (
  is_authorized_role(ARRAY['Admin','Maintenance','QC']::app_role[]));
CREATE POLICY "maint_update_auth" ON maintenance_logs FOR UPDATE TO authenticated USING (
  is_authorized_role(ARRAY['Admin','Maintenance','QC']::app_role[]));
CREATE POLICY "maint_delete_admin" ON maintenance_logs FOR DELETE TO authenticated USING (is_admin());

-- AUDIT LOGS (Admin only, append-only)
CREATE POLICY "audit_select_admin" ON audit_logs FOR SELECT TO authenticated USING (is_admin());

-- WO SEQUENCES
CREATE POLICY "wo_seq_select_all" ON wo_sequences FOR SELECT TO authenticated USING (true);
CREATE POLICY "wo_seq_update_admin" ON wo_sequences FOR UPDATE TO authenticated USING (is_admin());

-- ============================================================
-- SEED DATA
-- ============================================================
INSERT INTO models (model_no, model_name) VALUES
  ('7326', 'NX4148'),
  ('7946', 'NXR382')
ON CONFLICT (model_no) DO NOTHING;

INSERT INTO defect_locations (location_name) VALUES
  ('Rear Cover'), ('Bottom Edge'), ('Front Panel'), ('Inner Box'),
  ('Top Cover'), ('Side Panel'), ('Door'), ('Handle'),
  ('Display Panel'), ('Packaging'), ('Other')
ON CONFLICT (location_name) DO NOTHING;

INSERT INTO defect_types (type_name, category) VALUES
  ('Scratch', 'Cosmetic'), ('Dent', 'Cosmetic'), ('Crack', 'Structural'),
  ('Missing Part', 'Assembly'), ('Loose Component', 'Assembly'),
  ('Color Mismatch', 'Cosmetic'), ('Dimension Error', 'Dimensional'),
  ('Functional Failure', 'Functional'), ('Other', 'General')
ON CONFLICT (type_name) DO NOTHING;

INSERT INTO wo_sequences (prefix, current_number, year) VALUES
  ('P-G25B002N', 0, EXTRACT(YEAR FROM CURRENT_DATE))
ON CONFLICT DO NOTHING;
