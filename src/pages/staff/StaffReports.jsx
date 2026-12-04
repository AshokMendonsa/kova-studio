import React, { useState, useMemo } from 'react';
import { BarChart3, Download, Clock, Lock } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useStoreData } from '../../stores/storeData';

export function StaffReports() {
  const user = useAuthStore((s) => s.user);
  const activityLogs = useStoreData((s) => s.activityLogs) || [];
  const staffTasks = useStoreData((s) => s.staffTasks) || [];

  const [windowFilter, setWindowFilter] = useState('30d'); // '7d' | '30d' | 'all'
  const isAdmin = user?.role === 'admin';
  const canViewReports = isAdmin || Boolean(user?.permissions?.can_view_reports);

  const personalLogs = useMemo(() => {
    const now = Date.now();
    const cutoffMs =
      windowFilter === '7d'
        ? now - 7 * 86400 * 1000
        : windowFilter === '30d'
        ? now - 30 * 86400 * 1000
        : 0;

    return activityLogs.filter((l) => {
      const timeOk = !cutoffMs || new Date(l.created_at).getTime() >= cutoffMs;
      if (!timeOk) return false;
      return isAdmin || l.actor_id === user?.id || l.actor === user?.full_name;
    });
  }, [activityLogs, windowFilter, isAdmin, user]);

  const metrics = useMemo(() => {
    const ordersHandled = personalLogs.filter((l) => l.entity === 'orders').length;
    const stockUpdates = personalLogs.filter((l) => l.entity === 'products').length;
    const ticketsHandled = personalLogs.filter((l) => l.entity === 'support_tickets').length;
    const tasksCompleted = staffTasks.filter(
      (t) =>
        t.status === 'done' && (isAdmin || !t.assigned_to || t.assigned_to === user?.id)
    ).length;
    return { ordersHandled, stockUpdates, ticketsHandled, tasksCompleted };
  }, [personalLogs, staffTasks, isAdmin, user]);

  const handleExportCsv = () => {
    const rows = [
      ['Timestamp', 'Actor', 'Role', 'Action', 'Entity', 'Message'],
      ...personalLogs.map((l) => [
        l.created_at,
        l.actor || '',
        l.role || '',
        l.action || '',
        l.entity || '',
        String(l.message || '').replace(/"/g, '""'),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kova-staff-activity-${windowFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Work History &amp; Operational Throughput
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Activity Log &amp; Reports</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['7d', '30d', 'all'].map((win) => (
            <button
              key={win}
              type="button"
              onClick={() => setWindowFilter(win)}
              className={`px-3 py-1.5 font-mono text-[11px] uppercase border cursor-pointer ${
                windowFilter === win
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B]'
              }`}
            >
              {win === 'all' ? 'All Time' : `Last ${win}`}
            </button>
          ))}
          {canViewReports && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#111111] text-white font-mono text-[11px] uppercase cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Performance Summary Cards */}
      {canViewReports ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E5E0] p-5">
            <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Orders / Shipments</p>
            <p className="font-mono text-2xl font-semibold mt-1">{metrics.ordersHandled}</p>
          </div>
          <div className="bg-white border border-[#E5E5E0] p-5">
            <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Inventory Updates</p>
            <p className="font-mono text-2xl font-semibold mt-1">{metrics.stockUpdates}</p>
          </div>
          <div className="bg-white border border-[#E5E5E0] p-5">
            <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Support Actions</p>
            <p className="font-mono text-2xl font-semibold mt-1">{metrics.ticketsHandled}</p>
          </div>
          <div className="bg-white border border-[#E5E5E0] p-5">
            <p className="font-mono text-[10px] uppercase text-[#6B6B6B]">Tasks Completed</p>
            <p className="font-mono text-2xl font-semibold mt-1">{metrics.tasksCompleted}</p>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E5E0] p-4 flex items-center gap-3 text-xs text-[#6B6B6B]">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Productivity summary &amp; CSV report export require{' '}
            <code className="font-mono text-[#111111]">can_view_reports</code> permission.
            Personal work history remains visible below.
          </span>
        </div>
      )}

      {/* Personal Work History Table */}
      <div className="bg-white border border-[#E5E5E0] divide-y divide-[#E5E5E0]">
        <div className="px-6 py-4 bg-[#F9F8F6] flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            {canViewReports ? <BarChart3 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            Work History ({personalLogs.length})
          </h2>
        </div>

        {personalLogs.length === 0 ? (
          <p className="p-8 text-center text-xs text-[#6B6B6B]">
            No activity recorded in this window.
          </p>
        ) : (
          personalLogs.map((log) => (
            <div key={log.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-[11px]">{log.action}</span>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 bg-[#F9F8F6] border border-[#E5E5E0]">
                    {log.entity}
                  </span>
                </div>
                <p className="text-[#111111] mt-1">{log.message}</p>
              </div>
              <span className="font-mono text-[11px] text-[#6B6B6B] shrink-0">
                {new Date(log.created_at).toLocaleString('en-IN')}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default StaffReports;
