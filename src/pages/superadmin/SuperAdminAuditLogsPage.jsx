import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert, Clock, Building2, User } from 'lucide-react';
import apiClient from '../../api/apiClient';

export const SuperAdminAuditLogsPage = () => {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['superadmin-audit-logs'],
    queryFn: async () => {
      const res = await apiClient.get('/superadmin/audit-logs');
      return res.data;
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Platform Security & Audit Logs
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Immutable event log tracing sensitive operational activities across tenant gyms.
        </p>
      </div>

      <div className="bg-[#111827] border border-gray-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-gray-400 uppercase tracking-wider bg-gray-900/60 border-b border-gray-800">
              <tr>
                <th className="py-3.5 px-4">Action Event</th>
                <th className="py-3.5 px-4">Gym Tenant</th>
                <th className="py-3.5 px-4">Operator</th>
                <th className="py-3.5 px-4">Metadata</th>
                <th className="py-3.5 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-500">
                    Loading security telemetry...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-500">
                    No audit records logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="hover:bg-gray-800/30 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">
                      <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[10px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {log.gymId?.name || 'Global'}
                    </td>
                    <td className="py-3.5 px-4 text-gray-300">
                      <div>{log.userId?.name || 'System Operator'}</div>
                      <span className="text-[10px] text-gray-500 font-mono">
                        {log.userId?.email || ''}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-[11px] font-mono text-gray-400">
                      {log.details ? JSON.stringify(log.details) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[11px] text-gray-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Rows */}
        <div className="md:hidden divide-y divide-gray-800/80">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-gray-500">
              Loading security telemetry...
            </div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-500">
              No audit records logged yet.
            </div>
          ) : (
            logs.map((log) => (
              <div key={log._id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-mono font-bold text-indigo-400">
                    {log.action}
                  </span>
                  <span className="text-[10px] font-mono text-gray-500 shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 bg-gray-900/60 rounded-xl text-xs">
                  <div className="min-w-0">
                    <span className="text-[10px] text-gray-500 block font-semibold">Gym Tenant</span>
                    <span className="font-semibold text-white truncate block">
                      {log.gymId?.name || 'Global'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] text-gray-500 block font-semibold">Operator</span>
                    <span className="text-gray-200 truncate block">
                      {log.userId?.name || 'System Operator'}
                    </span>
                    {log.userId?.email && (
                      <span className="text-[10px] text-gray-500 font-mono truncate block">
                        {log.userId.email}
                      </span>
                    )}
                  </div>
                  {log.details && (
                    <div className="col-span-2 pt-2 border-t border-gray-800/80 text-[11px] font-mono text-gray-400 break-all">
                      {JSON.stringify(log.details)}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SuperAdminAuditLogsPage;
