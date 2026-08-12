import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { DashboardStats, DefectLocationStat, DefectTypeStat, TechnicianStat, DailyTrend } from '@/types';
import { getToday, getWeekStart, getWeekEnd, getMonthStart, getMonthEnd, calculateDefectRate } from '@/lib/utils';

export function useDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [defectLocations, setDefectLocations] = useState<DefectLocationStat[]>([]);
  const [defectTypes, setDefectTypes] = useState<DefectTypeStat[]>([]);
  const [technicianStats, setTechnicianStats] = useState<TechnicianStat[]>([]);
  const [dailyTrend, setDailyTrend] = useState<DailyTrend[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDashboard = useCallback(async (dateFrom?: string, dateTo?: string) => {
    setLoading(true);
    try {
      const from = dateFrom || getToday();
      const to = dateTo || getToday();

      // Fetch all records in date range
      const { data: records } = await supabase
        .from('production_records')
        .select('status, technician_id, technician:technicians(technician_name)')
        .gte('date', from)
        .lte('date', to);

      const recs = records || [];
      const passed = recs.filter(r => r.status === 'PASS').length;
      const defective = recs.filter(r => r.status === 'DEFECT').length;
      const repairPending = recs.filter(r => r.status === 'REPAIR_PENDING').length;
      const repairCompleted = recs.filter(r => r.status === 'REPAIR_COMPLETED').length;
      const total = recs.length;

      setStats({
        totalProcessed: total,
        passed,
        defective,
        repairPending,
        repairCompleted,
        defectRate: calculateDefectRate(defective, total),
        firstPassYield: total > 0 ? Math.round((passed / total) * 1000) / 10 : 0,
      });

      // Defect locations
      const { data: locData } = await supabase
        .from('production_records')
        .select('defect_location_id, defect_location:defect_locations(location_name)')
        .gte('date', from)
        .lte('date', to)
        .not('defect_location_id', 'is', null);

      const locMap = new Map<string, number>();
      (locData || []).forEach((r: any) => {
        const name = r.defect_location?.location_name || 'Unknown';
        locMap.set(name, (locMap.get(name) || 0) + 1);
      });
      const locTotal = Array.from(locMap.values()).reduce((a, b) => a + b, 0);
      setDefectLocations(
        Array.from(locMap.entries())
          .map(([location_name, count]) => ({ location_name, count, percentage: locTotal > 0 ? Math.round((count / locTotal) * 1000) / 10 : 0 }))
          .sort((a, b) => b.count - a.count)
      );

      // Defect types
      const { data: typeData } = await supabase
        .from('defects')
        .select('defect_type_id, defect_type:defect_types(type_name)')
        .gte('created_at', from)
        .lte('created_at', to + 'T23:59:59');

      const typeMap = new Map<string, number>();
      (typeData || []).forEach((d: any) => {
        const name = d.defect_type?.type_name || 'Unknown';
        typeMap.set(name, (typeMap.get(name) || 0) + 1);
      });
      const typeTotal = Array.from(typeMap.values()).reduce((a, b) => a + b, 0);
      setDefectTypes(
        Array.from(typeMap.entries())
          .map(([type_name, count]) => ({ type_name, count, percentage: typeTotal > 0 ? Math.round((count / typeTotal) * 1000) / 10 : 0 }))
          .sort((a, b) => b.count - a.count)
      );

      // Technician stats
      const techMap = new Map<string, { total: number; passed: number; defective: number }>();
      recs.forEach((r: any) => {
        const name = r.technician?.technician_name || 'Unknown';
        const existing = techMap.get(name) || { total: 0, passed: 0, defective: 0 };
        existing.total++;
        if (r.status === 'PASS') existing.passed++;
        if (r.status === 'DEFECT') existing.defective++;
        techMap.set(name, existing);
      });
      setTechnicianStats(
        Array.from(techMap.entries())
          .map(([technician_name, s]) => ({ 
            technician_name, 
            total: s.total, 
            passed: s.passed, 
            defective: s.defective,
            repair_rate: s.total > 0 ? Math.round((s.defective / s.total) * 1000) / 10 : 0 
          }))
          .sort((a, b) => b.total - a.total)
      );

      // Daily trend
      const { data: trendData } = await supabase
        .from('production_records')
        .select('date, status')
        .gte('date', from)
        .lte('date', to)
        .order('date', { ascending: true });

      const trendMap = new Map<string, { total: number; passed: number; defective: number; repair_completed: number }>();
      (trendData || []).forEach((r: any) => {
        const existing = trendMap.get(r.date) || { total: 0, passed: 0, defective: 0, repair_completed: 0 };
        existing.total++;
        if (r.status === 'PASS') existing.passed++;
        if (r.status === 'DEFECT') existing.defective++;
        if (r.status === 'REPAIR_COMPLETED') existing.repair_completed++;
        trendMap.set(r.date, existing);
      });
      setDailyTrend(
        Array.from(trendMap.entries()).map(([date, s]) => ({ date, ...s }))
      );
    } catch (err) {
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    stats,
    defectLocations,
    defectTypes,
    technicianStats,
    dailyTrend,
    loading,
    fetchDashboard,
  };
}
