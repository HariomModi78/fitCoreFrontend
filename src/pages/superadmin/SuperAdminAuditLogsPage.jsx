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
        <div className="overflow-x-auto">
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
      </div>
    </div>
  );
};

export default SuperAdminAuditLogsPage;
