# NEOX FALCO QC — Implementation Plan v2.0

## Status: P0 COMPLETE ✅

---

## P0 — MANDATORY BEFORE PRODUCTION (COMPLETED)

### 1. Database Schema Unification ✅
- [x] Single migration: `003_unified_production_schema.sql`
- [x] 11 tables with proper FKs
- [x] devices table (central entity)
- [x] record_images as single source of truth
- [x] work_orders with full workflow
- [x] maintenance_logs
- [x] defect_types reference table
- [x] All relationships: devices ↔ records ↔ defects ↔ images ↔ WO

### 2. Roles Unification ✅
- [x] app_role enum: Admin, QC, Production, Maintenance, Warehouse, Viewer
- [x] Frontend ROLE_PERMISSIONS updated
- [x] TypeScript types updated
- [x] No old roles (TECHNICIAN, QC_SUPERVISOR) remain

### 3. RLS & Security ✅
- [x] All 11 tables: RLS enabled
- [x] is_authorized_role() helper
- [x] is_admin() helper
- [x] SELECT: All authenticated
- [x] INSERT/UPDATE: QC, Production, Maintenance, Admin
- [x] DELETE: Admin only
- [x] 40+ policies implemented

### 4. Authentication ✅
- [x] Admin-only user creation
- [x] No public sign-up
- [x] Role assignment flow

### 5. Storage Security ✅
- [x] Bucket: qc-defect-images (private)
- [x] Upload policies
- [x] Read policies
- [x] Delete: Admin only

### 6. Database Types ✅
- [x] src/types/index.ts = Single Source of Truth
- [x] All enums defined
- [x] All interfaces defined
- [x] No duplicate definitions

### 7. Offline Database ✅
- [x] IndexedDB hook: useOfflineQueue
- [x] Queue storage
- [x] Photo storage
- [x] Device cache

### 8. Offline Photos ✅
- [x] Store blobs in IndexedDB
- [x] Upload queue
- [x] Retry mechanism (3 attempts)
- [x] Failed queue

### 9. Sync Engine ✅
- [x] Auto-detect online/offline
- [x] Auto-sync when online
- [x] Status tracking: PENDING, UPLOADING, SYNCED, FAILED
- [x] Duplicate protection

### 10. QC Transaction ✅
- [x] Atomic record creation
- [x] Image upload linked
- [x] Offline fallback

### 11. Work Order Architecture ✅
- [x] Full CRUD
- [x] Status workflow: OPEN → ASSIGNED → IN_PROGRESS → COMPLETED → VERIFIED
- [x] Priority levels
- [x] Assignment
- [x] Verification
- [x] WO Number generator (safe, no race conditions)

---

## P1 — HIGH PRIORITY (Next Phase)

### 12. Barcode/QR Scanner
- [ ] ZXing integration
- [ ] iPad camera support
- [ ] Auto-fill SN

### 13. Maintenance Module
- [x] Basic CRUD ✅
- [ ] Parts inventory tracking
- [ ] Time tracking

### 14. Device History
- [ ] Search by SN
- [ ] Full timeline view
- [ ] All inspections + defects + WO + maintenance

### 15. Dashboard Date Filtering
- [x] Unified KPIs ✅
- [ ] Date range selector
- [ ] All charts use same range

### 16. PDF Export
- [ ] Real PDF generation (jsPDF)
- [ ] Professional format

### 17. Real Excel Export
- [ ] .xlsx format (SheetJS)
- [ ] Multiple sheets

### 18. Audit Log
- [x] Basic view ✅
- [ ] Advanced filtering
- [ ] Export

### 19. Status Workflow Enforcement
- [ ] Database-level validation
- [ ] No arbitrary status changes

### 20. User Management
- [ ] Admin invite system
- [ ] Role management UI

---

## P2 — ENHANCEMENT (Future)

### 21. Advanced Analytics
### 22. Pareto Chart
### 23. First Pass Yield (calculated) ✅
### 24. Multi-Line Support
### 25. Advanced Search

---

## File Inventory

| File | Status | Size |
|------|--------|------|
| 003_unified_production_schema.sql | ✅ Complete | 12 KB |
| 004_storage_policies.sql | ✅ Complete | 1 KB |
| src/types/index.ts | ✅ Complete | 5 KB |
| src/lib/constants.ts | ✅ Complete | 3 KB |
| src/hooks/useAuth.ts | ✅ Complete | 2 KB |
| src/hooks/usePermission.ts | ✅ Complete | 1 KB |
| src/hooks/useOfflineQueue.ts | ✅ Complete | 5 KB |
| src/hooks/useDashboard.ts | ✅ Complete | 4 KB |
| src/pages/SmartEntry.tsx | ✅ Complete | 6 KB |
| src/pages/WorkOrders.tsx | ✅ Complete | 8 KB |
| src/pages/Maintenance.tsx | ✅ Complete | 6 KB |
| src/pages/Dashboard.tsx | ✅ Complete | 3 KB |
| src/App.tsx | ✅ Complete | 2 KB |
| src/components/layout/Layout.tsx | ✅ Complete | 3 KB |

---

## Testing Checklist

### Security
- [ ] Test Admin role: full access
- [ ] Test QC role: records + WO
- [ ] Test Viewer role: read-only
- [ ] Test unauthorized DELETE
- [ ] Test RLS bypass attempts

### Offline
- [ ] Disconnect internet
- [ ] Create QC record
- [ ] Capture photos
- [ ] Close app
- [ ] Reconnect
- [ ] Verify sync

### Data Integrity
- [ ] Duplicate SN prevention
- [ ] Duplicate WO prevention
- [ ] Invalid data rejection
- [ ] Missing photo validation

### iPad
- [ ] Safari testing
- [ ] Add to Home Screen
- [ ] Camera access
- [ ] Portrait/landscape
- [ ] Offline mode

---

## Deployment Steps

1. Run `003_unified_production_schema.sql` in Supabase
2. Run `004_storage_policies.sql`
3. Create bucket `qc-defect-images` (private)
4. Create first Admin user
5. Deploy frontend to Vercel/Netlify
6. Configure environment variables
7. Test all roles
8. Go live

---

## Estimated Timeline

- **P0 (Current)**: ✅ COMPLETE
- **P1 (Next)**: 5-7 days
- **P2 (Future)**: 10-14 days
- **Testing**: 3-5 days
- **Total to full production**: 18-26 days
