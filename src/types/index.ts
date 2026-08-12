// ============================================================
// NEOX FALCO QC — TYPES (Single Source of Truth)
// Generated from: 003_unified_production_schema.sql
// ============================================================

export type AppRole = 'Admin' | 'QC' | 'Production' | 'Maintenance' | 'Warehouse' | 'Viewer';

export type RecordStatus = 'PASS' | 'DEFECT' | 'REPAIR_PENDING' | 'REPAIR_COMPLETED' | 'FINAL_QC';

export type WOStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'WAITING_PARTS' | 'COMPLETED' | 'VERIFIED' | 'CANCELLED';

export type Priority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export type Severity = 'Low' | 'Medium' | 'High' | 'Critical';

export type ImageType = 'BEFORE' | 'AFTER' | 'LABEL' | 'PACKAGING' | 'SERIAL_NUMBER' | 'DOCUMENT' | 'OTHER';

// Core Entities
export interface Technician {
  id: string;
  technician_name: string;
  email: string;
  role: AppRole;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Device {
  id: string;
  device_sn: string;
  model_no: string;
  model_name: string | null;
  current_status: RecordStatus;
  first_seen_date: string | null;
  last_seen_date: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Model {
  id: string;
  model_no: string;
  model_name: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DefectLocation {
  id: string;
  location_name: string;
  active: boolean;
  created_at: string;
}

export interface DefectType {
  id: string;
  type_name: string;
  category: string | null;
  active: boolean;
  created_at: string;
}

// Production / QC
export interface ProductionRecord {
  id: string;
  inspected_at: string;
  date: string;
  time: string;
  model_id: string | null;
  device_id: string | null;
  device_sn: string;
  status: RecordStatus;
  reason_for_replacement: string | null;
  defect_location_id: string | null;
  action_taken: string | null;
  work_order_id: string | null;
  technician_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  model?: Model;
  device?: Device;
  defect_location?: DefectLocation;
  technician?: Technician;
  work_order?: WorkOrder;
  images?: RecordImage[];
  defects?: Defect[];
}

export interface Defect {
  id: string;
  production_record_id: string;
  device_id: string | null;
  defect_type_id: string | null;
  defect_location_id: string | null;
  severity: Severity;
  description: string | null;
  action_taken: string | null;
  result: string | null;
  technician_id: string | null;
  work_order_id: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  defect_type?: DefectType;
  defect_location?: DefectLocation;
  technician?: Technician;
  work_order?: WorkOrder;
}

export interface RecordImage {
  id: string;
  production_record_id: string | null;
  defect_id: string | null;
  device_id: string | null;
  image_url: string;
  image_type: ImageType;
  storage_path: string;
  file_size: number | null;
  mime_type: string | null;
  uploaded_by: string | null;
  created_at: string;
}

// Work Orders
export interface WorkOrder {
  id: string;
  wo_number: string;
  device_id: string | null;
  production_record_id: string | null;
  defect_id: string | null;
  assigned_to: string | null;
  status: WOStatus;
  priority: Priority;
  description: string | null;
  problem_diagnosis: string | null;
  repair_action: string | null;
  parts_used: string | null;
  result: string | null;
  verified_by: string | null;
  started_at: string | null;
  completed_at: string | null;
  verified_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  device?: Device;
  assigned_technician?: Technician;
  verified_by_technician?: Technician;
  created_by_technician?: Technician;
}

// Maintenance
export interface MaintenanceLog {
  id: string;
  work_order_id: string | null;
  device_id: string | null;
  technician_id: string | null;
  action_taken: string;
  problem_diagnosis: string | null;
  parts_used: string | null;
  notes: string | null;
  result: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

// Audit
export interface AuditLog {
  id: string;
  user_id: string | null;
  user_role: AppRole | null;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'VIEW';
  record_id: string | null;
  table_name: string;
  old_value: unknown;
  new_value: unknown;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  technician?: Technician;
}

// Analytics
export interface DashboardStats {
  totalProcessed: number;
  passed: number;
  defective: number;
  repairPending: number;
  repairCompleted: number;
  defectRate: number;
  firstPassYield: number;
}

export interface DefectLocationStat {
  location_name: string;
  count: number;
  percentage: number;
}

export interface DefectTypeStat {
  type_name: string;
  count: number;
  percentage: number;
}

export interface TechnicianStat {
  technician_name: string;
  total: number;
  passed: number;
  defective: number;
  repair_rate: number;
}

export interface DailyTrend {
  date: string;
  total: number;
  passed: number;
  defective: number;
  repair_completed: number;
}

export interface DeviceHistory {
  device: Device;
  inspections: ProductionRecord[];
  defects: Defect[];
  work_orders: WorkOrder[];
  maintenance_logs: MaintenanceLog[];
}

// Offline
export interface OfflineQueueItem {
  id: string;
  type: 'RECORD' | 'IMAGE' | 'DEFECT' | 'WORK_ORDER';
  status: 'PENDING' | 'UPLOADING' | 'SYNCED' | 'FAILED';
  data: unknown;
  files?: { [key: string]: Blob };
  retry_count: number;
  error_message?: string;
  created_at: number;
  updated_at: number;
}

// Filters
export interface RecordFilters {
  search?: string;
  status?: RecordStatus | 'ALL';
  technicianId?: string;
  deviceId?: string;
  modelId?: string;
  defectLocationId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface WorkOrderFilters {
  search?: string;
  status?: WOStatus | 'ALL';
  priority?: Priority | 'ALL';
  assignedTo?: string;
  deviceId?: string;
  dateFrom?: string;
  dateTo?: string;
}
