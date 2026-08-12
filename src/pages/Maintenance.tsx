import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { useAppStore } from '@/hooks/useStore';
import { MaintenanceLog } from '@/types';
import { formatDateTime } from '@/lib/utils';
import { Wrench, Plus, Search, CheckCircle } from 'lucide-react';

export default function Maintenance() {
  const { user } = useAuth();
  const { addNotification } = useAppStore();
  const canCreate = usePermission('canManageMaintenance');
  const canVerify = usePermission('canVerifyWorkOrders');

  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newLog, setNewLog] = useState({
    work_order_id: '',
    device_id: '',
    action_taken: '',
    problem_diagnosis: '',
    parts_used: '',
    notes: '',
    result: '',
  });

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('maintenance_logs')
        .select('*, device:devices(*), technician:technicians!technician_id(technician_name), work_order:work_orders(wo_number)')
        .order('created_at', { ascending: false });

      if (search) query = query.or(`action_taken.ilike.%${search}%,notes.ilike.%${search}%,result.ilike.%${search}%`);

      const { data, error } = await query;
      if (error) throw error;
      setLogs(data as MaintenanceLog[] || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch maintenance logs';
      addNotification(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, addNotification]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const createLog = async () => {
    try {
      const { error } = await supabase.from('maintenance_logs').insert({
        ...newLog,
        technician_id: user?.id,
      });
      if (error) throw error;
      addNotification('Maintenance log created', 'success');
      setShowCreate(false);
      setNewLog({ work_order_id: '', device_id: '', action_taken: '', problem_diagnosis: '', parts_used: '', notes: '', result: '' });
      fetchLogs();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create log';
      addNotification(msg, 'error');
    }
  };

  const verifyLog = async (id: string) => {
    try {
      const { error } = await supabase.from('maintenance_logs').update({
        verified_by: user?.id,
        verified_at: new Date().toISOString(),
      }).eq('id', id);
      if (error) throw error;
      addNotification('Maintenance log verified', 'success');
      fetchLogs();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verification failed';
      addNotification(msg, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Wrench className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold">Maintenance Logs</h2>
        </div>
        {canCreate && (
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            <Plus className="w-4 h-4" /> New Log
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-neox-card rounded-xl border border-gray-200 dark:border-gray-800 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search maintenance logs..." className="w-full pl-10 pr-4 py-2"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neox-card rounded-xl p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold">New Maintenance Log</h3>
            <input value={newLog.action_taken} onChange={(e) => setNewLog({ ...newLog, action_taken: e.target.value })}
              className="w-full px-4 py-2" placeholder="Action Taken *" />
            <textarea value={newLog.problem_diagnosis} onChange={(e) => setNewLog({ ...newLog, problem_diagnosis: e.target.value })}
              className="w-full px-4 py-2" rows={2} placeholder="Problem Diagnosis" />
            <input value={newLog.parts_used} onChange={(e) => setNewLog({ ...newLog, parts_used: e.target.value })}
              className="w-full px-4 py-2" placeholder="Parts Used" />
            <textarea value={newLog.notes} onChange={(e) => setNewLog({ ...newLog, notes: e.target.value })}
              className="w-full px-4 py-2" rows={2} placeholder="Notes" />
            <input value={newLog.result} onChange={(e) => setNewLog({ ...newLog, result: e.target.value })}
              className="w-full px-4 py-2" placeholder="Result" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
              <button onClick={createLog} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-neox-card rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase font-bold text-gray-500">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Verified</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12">Loading...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-500">No maintenance logs found</td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <td className="px-4 py-3 font-medium">{log.action_taken}</td>
                    <td className="px-4 py-3">{log.device?.device_sn || '-'}</td>
                    <td className="px-4 py-3">{log.technician?.technician_name || '-'}</td>
                    <td className="px-4 py-3">{log.result || '-'}</td>
                    <td className="px-4 py-3">
                      {log.verified_at ? (
                        <span className="text-green-600 flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Verified</span>
                      ) : (
                        <span className="text-gray-400">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">{formatDateTime(log.created_at)}</td>
                    <td className="px-4 py-3">
                      {canVerify && !log.verified_at && (
                        <button onClick={() => verifyLog(log.id)} className="p-1.5 rounded hover:bg-green-100 text-green-600" title="Verify">
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
