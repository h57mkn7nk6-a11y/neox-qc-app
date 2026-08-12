export const APP_NAME = 'NEOX FALCO';
export const DEPARTMENT = 'QUALITY CONTROL & PACKAGING';

export const STATUS_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  PASS: { bg: 'bg-green-500', text: 'text-green-500', label: 'Pass' },
  DEFECT: { bg: 'bg-red-500', text: 'text-red-500', label: 'Defect' },
  REPAIR_PENDING: { bg: 'bg-amber-500', text: 'text-amber-500', label: 'Repair Pending' },
  REPAIR_COMPLETED: { bg: 'bg-blue-500', text: 'text-blue-500', label: 'Repair Completed' },
  FINAL_QC: { bg: 'bg-purple-500', text: 'text-purple-500', label: 'Final QC' },
};

export const WO_STATUS_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  OPEN: { bg: 'bg-gray-500', text: 'text-gray-500', label: 'Open' },
  ASSIGNED: { bg: 'bg-blue-500', text: 'text-blue-500', label: 'Assigned' },
  IN_PROGRESS: { bg: 'bg-amber-500', text: 'text-amber-500', label: 'In Progress' },
  WAITING_PARTS: { bg: 'bg-orange-500', text: 'text-orange-500', label: 'Waiting Parts' },
  COMPLETED: { bg: 'bg-green-500', text: 'text-green-500', label: 'Completed' },
  VERIFIED: { bg: 'bg-emerald-500', text: 'text-emerald-500', label: 'Verified' },
  CANCELLED: { bg: 'bg-red-500', text: 'text-red-500', label: 'Cancelled' },
};

export const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'bg-gray-100 text-gray-700',
  NORMAL: 'bg-blue-100 text-blue-700',
  HIGH: 'bg-amber-100 text-amber-700',
  URGENT: 'bg-red-100 text-red-700',
};

export const SEVERITY_COLORS: Record<string, string> = {
  Low: 'bg-blue-100 text-blue-700',
  Medium: 'bg-amber-100 text-amber-700',
  High: 'bg-orange-100 text-orange-700',
  Critical: 'bg-red-100 text-red-700',
};

export const ACTION_OPTIONS = [
  'Repaired',
  'Replaced',
  'Adjusted',
  'Reassembled',
  'Sent to Assembly',
  'Sent to Maintenance',
  'Replaced Part',
  'Other',
];

export const ROLE_PERMISSIONS = {
  Admin: {
    canViewDashboard: true, canAddRecords: true, canEditRecords: true, canDeleteRecords: true,
    canUploadPhotos: true, canSearchRecords: true, canViewRecords: true, canViewReports: true,
    canViewAuditLog: true, canManageModels: true, canManageDefectLocations: true, canManageDefectTypes: true,
    canManageUsers: true, canManageSettings: true, canManageWorkOrders: true, canManageMaintenance: true,
    canViewAnalytics: true, canAssignWorkOrders: true, canVerifyWorkOrders: true, canViewDeviceHistory: true,
  },
  QC: {
    canViewDashboard: true, canAddRecords: true, canEditRecords: true, canDeleteRecords: false,
    canUploadPhotos: true, canSearchRecords: true, canViewRecords: true, canViewReports: true,
    canViewAuditLog: false, canManageModels: true, canManageDefectLocations: true, canManageDefectTypes: true,
    canManageUsers: false, canManageSettings: false, canManageWorkOrders: true, canManageMaintenance: false,
    canViewAnalytics: true, canAssignWorkOrders: true, canVerifyWorkOrders: true, canViewDeviceHistory: true,
  },
  Production: {
    canViewDashboard: true, canAddRecords: true, canEditRecords: true, canDeleteRecords: false,
    canUploadPhotos: true, canSearchRecords: true, canViewRecords: true, canViewReports: true,
    canViewAuditLog: false, canManageModels: false, canManageDefectLocations: false, canManageDefectTypes: false,
    canManageUsers: false, canManageSettings: false, canManageWorkOrders: true, canManageMaintenance: false,
    canViewAnalytics: true, canAssignWorkOrders: false, canVerifyWorkOrders: false, canViewDeviceHistory: true,
  },
  Maintenance: {
    canViewDashboard: true, canAddRecords: true, canEditRecords: true, canDeleteRecords: false,
    canUploadPhotos: true, canSearchRecords: true, canViewRecords: true, canViewReports: false,
    canViewAuditLog: false, canManageModels: false, canManageDefectLocations: false, canManageDefectTypes: false,
    canManageUsers: false, canManageSettings: false, canManageWorkOrders: true, canManageMaintenance: true,
    canViewAnalytics: false, canAssignWorkOrders: false, canVerifyWorkOrders: false, canViewDeviceHistory: true,
  },
  Warehouse: {
    canViewDashboard: true, canAddRecords: false, canEditRecords: false, canDeleteRecords: false,
    canUploadPhotos: false, canSearchRecords: true, canViewRecords: true, canViewReports: false,
    canViewAuditLog: false, canManageModels: false, canManageDefectLocations: false, canManageDefectTypes: false,
    canManageUsers: false, canManageSettings: false, canManageWorkOrders: false, canManageMaintenance: false,
    canViewAnalytics: false, canAssignWorkOrders: false, canVerifyWorkOrders: false, canViewDeviceHistory: true,
  },
  Viewer: {
    canViewDashboard: true, canAddRecords: false, canEditRecords: false, canDeleteRecords: false,
    canUploadPhotos: false, canSearchRecords: true, canViewRecords: true, canViewReports: false,
    canViewAuditLog: false, canManageModels: false, canManageDefectLocations: false, canManageDefectTypes: false,
    canManageUsers: false, canManageSettings: false, canManageWorkOrders: false, canManageMaintenance: false,
    canViewAnalytics: false, canAssignWorkOrders: false, canVerifyWorkOrders: false, canViewDeviceHistory: false,
  },
} as const;

export type PermissionKey = keyof typeof ROLE_PERMISSIONS['Admin'];

export const ROLE_HIERARCHY = ['Viewer', 'Warehouse', 'Maintenance', 'Production', 'QC', 'Admin'];

export function isRoleAtLeast(role: string, minimum: string): boolean {
  const idx = ROLE_HIERARCHY.indexOf(role);
  const minIdx = ROLE_HIERARCHY.indexOf(minimum);
  return idx >= minIdx;
}
