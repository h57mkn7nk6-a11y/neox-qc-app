# NEOX FALCO — QC & Production Management System

## Production-Ready Quality Control System

### Tech Stack
- **Frontend:** React 18 + TypeScript + Tailwind CSS + Vite
- **Backend:** Supabase (PostgreSQL + Auth + Storage)
- **Charts:** Recharts
- **State:** Zustand
- **Offline:** IndexedDB

### Features
- ✅ Role-Based Access Control (6 roles)
- ✅ Row Level Security (RLS) on all tables
- ✅ Offline Mode with IndexedDB
- ✅ Image Compression & Upload
- ✅ Work Order Management
- ✅ Maintenance Logs
- ✅ Audit Trail
- ✅ Real-time Dashboard
- ✅ PWA Support

### Roles
| Role | Permissions |
|------|-------------|
| Admin | Full access |
| QC | Records + Defects + WO + Reports |
| Production | Records + WO |
| Maintenance | Repairs + WO + Maintenance |
| Warehouse | View only |
| Viewer | View only |

### Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create .env.local**
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. **Run Supabase migrations** (in order)
   - `003_unified_production_schema.sql`
   - `004_storage_policies.sql`

4. **Create Storage Bucket**
   - Name: `qc-defect-images`
   - Private: true

5. **Create first Admin user**
   - Sign up in Supabase Auth
   - Insert into `technicians` table with role = 'Admin'

6. **Run locally**
   ```bash
   npm run dev
   ```

7. **Deploy**
   ```bash
   npm run build
   ```

### Database Schema

```
technicians (users)
devices
models
defect_locations
defect_types
production_records
defects
record_images
work_orders
maintenance_logs
wo_sequences
audit_logs
```

### Security
- All tables have RLS enabled
- Policies enforce role-based access
- Audit logs track all changes
- Images stored in private bucket

### Offline Support
- IndexedDB for queue storage
- Automatic sync when online
- Photo storage offline
- Retry mechanism

### Contact
For issues or questions, contact the development team.
