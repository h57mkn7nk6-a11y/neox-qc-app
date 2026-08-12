import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { useAppStore } from '@/hooks/useStore';
import { useReferenceData } from '@/hooks/useReferenceData';
import { WorkOrder, WorkOrderFilters, WOStatus, Priority } from '@/types';
import { formatDateTime } from '@/lib/utils';
import { WO_STATUS_COLORS, PRIORITY_COLORS } from '@/lib/constants';
import { ClipboardList, Plus, Search, Filter, Eye, Pencil, CheckCircle, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function WorkOrders() {
  const { user } = useAuth();
  const { technicians } = useReferenceData();
  const { addNotification } = useAppStore();
  const canCreate = usePermission('canManageWorkOrders');
  const canAssign = usePermission('canAssignWorkOrders');
  const canVerify = usePermission('canVerifyWorkOrders');

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<WorkOrderFilters>({});
  const [showCreate, setShowCreate] = useState(false);
  const [newWO, setNewWO] = useState({
    device_id: '',
    description: '',
    priority: 'NORMAL' as Priority,
    assigned_to: '',
  });

  const fetchWorkOrders = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('work_orders')
        .select('*, device:devices(*), assigned_technician:technicians!assigned_to(technician_name), verified_by_technician:technicians!verified_by(technician_name)')
        .order('created_at', { ascending: false });

      if (filters.status && filters.status !== 'ALL') query = query.eq('status', filters.status);
      if (filters.priority && filters.priority !== 'ALL') query = query.eq('priority', filters.priority);
      if (filters.assignedTo) query = query.eq('assigned_to', filters.assignedTo);
      if (filters.search) query = query.or(`wo_number.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      if (filters.dateFrom) query = query.gte('created_at', filters.dateFrom);
      if (filters.dateTo) query = query.lte('created_at', filters.dateTo);

      const { data, error } = await query;
      if (error) throw error;
      setWorkOrders(data as WorkOrder[] || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch work orders';
      addNotification(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, addNotification]);

  useEffect(() => { fetchWorkOrders(); }, [fetchWorkOrders]);

  const createWO = async () => {
    try {
      const { data: woNum, error: woErr } = await supabase.rpc('generate_wo_number');
      if (woErr) throw woErr;

      const { error } = await supabase.from('work_orders').insert({
        wo_number: woNum,
        device_id: newWO.device_id || null,
        description: newWO.description,
        priority: newWO.priority,
        assigned_to: newWO.assigned_to || null,
        created_by: user?.id,
        status: 'OPEN',
      });
      if (error) throw error;

      addNotification('Work Order created successfully', 'success');
      setShowCreate(false);
      setNewWO({ device_id: '', description: '', priority: 'NORMAL', assigned_to: '' });
      fetchWorkOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create work order';
      addNotification(msg, 'error');
    }
  };

  const updateStatus = async (id: string, status: WOStatus) => {
    try {
      const updates: Record<string, unknown> = { status };
      if (status === 'IN_PROGRESS') updates.started_at = new Date().toISOString();
      if (status === 'COMPLETED') updates.completed_at = new Date().toISOString();
      if (status === 'VERIFIED') updates.verified_at = new Date().toISOString();

      const { error } = await supabase.from('work_orders').update(updates).eq('id', id);
      if (error) throw error;
      addNotification(`Work Order updated to ${status}`, 'success');
      fetchWorkOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Update failed';
      addNotification(msg, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ClipboardList className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold">Work Orders</h2>
        </div>
        {canCreate && (
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            <Plus className="w-4 h-4" /> New Work Order
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-neox-card rounded-xl border border-gray-200 dark:border-gray-800 p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search WO number or description..." className="w-full pl-10 pr-4 py-2"
              value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          </div>
          <select value={filters.status || 'ALL'} onChange={(e) => setFilters({ ...filters, status: e.target.value as WOStatus | 'ALL' })} className="px-3 py-2">
            <option value="ALL">All Status</option>
            <option value="OPEN">Open</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="WAITING_PARTS">Waiting Parts</option>
            <option value="COMPLETED">Completed</option>
            <option value="VERIFIED">Verified</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select value={filters.priority || 'ALL'} onChange={(e) => setFilters({ ...filters, priority: e.target.value as Priority | 'ALL' })} className="px-3 py-2">
            <option value="ALL">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="NORMAL">Normal</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
          <button onClick={fetchWorkOrders} className="px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neox-card rounded-xl p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-bold">Create Work Order</h3>
            <textarea value={newWO.description} onChange={(e) => setNewWO({ ...newWO, description: e.target.value })} 
              className="w-full px-4 py-3" rows={3} placeholder="Describe the problem..." />
            <select value={newWO.priority} onChange={(e) => setNewWO({ ...newWO, priority: e.target.value as Priority })} className="w-full px-4 py-2">
              <option value="LOW">Low Priority</option>
              <option value="NORMAL">Normal Priority</option>
              <option value="HIGH">High Priority</option>
              <option value="URGENT">Urgent Priority</option>
            </select>
            {canAssign && (
              <select value={newWO.assigned_to} onChange={(e) => setNewWO({ ...newWO, assigned_to: e.target.value })} className="w-full px-4 py-2">
                <option value="">Assign to...</option>
                {technicians.map((t) => <option key={t.id} value={t.id}>{t.technician_name}</option>)}
              </select>
            )}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
              <button onClick={createWO} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Work Orders Table */}
      <div className="bg-white dark:bg-neox-card rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase font-bold text-gray-500">
              <tr>
                <th className="px-4 py-3">WO Number</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12">Loading...</td></tr>
              ) : workOrders.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-500">No work orders found</td></tr>
              ) : (
                workOrders.map((wo) => {
                  const statusCfg = WO_STATUS_COLORS[wo.status];
                  const priCfg = PRIORITY_COLORS[wo.priority];
                  return (
                    <tr key={wo.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                      <td className="px-4 py-3 font-mono font-bold">{wo.wo_number}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusCfg.bg.replace('bg-', 'bg-opacity-20 text-')}`}>
                          <span className={`w-2 h-2 rounded-full inline-block mr-1 ${statusCfg.bg}`} />
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs font-bold ${priCfg}`}>{wo.priority}</span></td>
                      <td className="px-4 py-3">{wo.device?.device_sn || '-'}</td>
                      <td className="px-4 py-3">{wo.assigned_technician?.technician_name || 'Unassigned'}</td>
                      <td className="px-4 py-3 text-xs">{formatDateTime(wo.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {canCreate && wo.status === 'OPEN' && (
                            <button onClick={() => updateStatus(wo.id, 'ASSIGNED')} className="p-1.5 rounded hover:bg-blue-100 text-blue-600" title="Assign"><Eye className="w-4 h-4" /></button>
                          )}
                          {wo.status === 'ASSIGNED' && (
                            <button onClick={() => updateStatus(wo.id, 'IN_PROGRESS')} className="p-1.5 rounded hover:bg-amber-100 text-amber-600" title="Start"><Clock className="w-4 h-4" /></button>
                          )}
                          {wo.status === 'IN_PROGRESS' && (
                            <button onClick={() => updateStatus(wo.id, 'COMPLETED')} className="p-1.5 rounded hover:bg-green-100 text-green-600" title="Complete"><CheckCircle className="w-4 h-4" /></button>
                          )}
                          {canVerify && wo.status === 'COMPLETED' && (
                            <button onClick={() => updateStatus(wo.id, 'VERIFIED')} className="p-1.5 rounded hover:bg-emerald-100 text-emerald-600" title="Verify"><CheckCircle className="w-4 h-4" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
