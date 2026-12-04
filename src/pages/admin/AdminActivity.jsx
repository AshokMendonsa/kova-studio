import React, { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';

export function AdminActivity() {
  const activityLogs = useStoreData((s) => s.activityLogs) || [];
  const markAllLogsRead = useStoreData((s) => s.markAllLogsRead);
  const [entityFilter, setEntityFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('all');

  const actors = Array.from(new Set(activityLogs.map((l) => l.actor).filter(Boolean)));

  const filtered = activityLogs.filter((l) => {
    const entOk = entityFilter === 'all' || l.entity === entityFilter;
    const actOk = actorFilter === 'all' || l.actor === actorFilter;
    return entOk && actOk;
  });

  const unreadCount = activityLogs.filter((l) => l.unread).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E0] pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
            Audit Trail &amp; System Alerts
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">
            Notifications &amp; Activity Logs
          </h1>
        </div>
        <button
          type="button"
          onClick={markAllLogsRead}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#E5E5E0] bg-white text-xs font-mono uppercase tracking-[0.12em] hover:border-[#111111] cursor-pointer self-start sm:self-auto"
        >
          <CheckCheck className="w-4 h-4" /> Mark All Read ({unreadCount})
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            'all',
            'orders',
            'products',
            'staff_tasks',
            'support_tickets',
            'profiles',
            'store_settings',
          ].map((ent) => (
            <button
              key={ent}
              type="button"
              onClick={() => setEntityFilter(ent)}
              className={`px-3 py-1.5 font-mono text-[11px] uppercase border cursor-pointer ${
                entityFilter === ent
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white border-[#E5E5E0] text-[#6B6B6B]'
              }`}
            >
              {ent.replace('_', ' ')}
            </button>
          ))}
        </div>

        <select
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          className="px-3 py-1.5 bg-white border border-[#E5E5E0] font-mono text-xs"
        >
          <option value="all">All Staff / Actors</option>
          {actors.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E5E5E0] divide-y divide-[#E5E5E0]">
        {filtered.map((log) => (
          <div key={log.id} className="p-4 sm:px-6 flex items-start justify-between gap-4 text-xs">
            <div className="flex items-start gap-3">
              <Bell
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  log.unread ? 'text-[#2D4A3E]' : 'text-[#6B6B6B]'
                }`}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-[11px]">{log.action}</span>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 bg-[#F9F8F6] border border-[#E5E5E0]">
                    {log.entity}
                  </span>
                  {log.unread && (
                    <span className="font-mono text-[10px] uppercase text-[#2D4A3E]">
                      ● NEW
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#111111] mt-1">{log.message}</p>
                <p className="text-[#6B6B6B] mt-0.5">
                  Actor: {log.actor} ({log.role})
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] text-[#6B6B6B] shrink-0">
              {new Date(log.created_at).toLocaleString('en-IN')}
            </span>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="p-8 text-center text-xs text-[#6B6B6B]">
            No activity events recorded for this filter.
          </p>
        )}
      </div>
    </div>
  );
}

export default AdminActivity;
