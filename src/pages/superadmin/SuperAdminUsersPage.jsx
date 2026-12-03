import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, Search, ShieldCheck, Mail, Phone, Calendar, Shield } from 'lucide-react';
import apiClient from '../../api/apiClient';
import useDebounce from '../../hooks/useDebounce';

export const SuperAdminUsersPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 350);
  const [page, setPage] = useState(1);

  const { data: userData, isLoading } = useQuery({
    queryKey: ['superadmin-users', debouncedSearch, page],
    queryFn: async () => {
      const res = await apiClient.get('/superadmin/users', {
        params: { search: debouncedSearch || undefined, page, limit: 20 },
      });
      return res.data;
    },
    staleTime: 60 * 1000,
  });

  const users = userData?.users || [];
  const pagination = userData?.pagination || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Gym Owners & Platform Admins
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Directory of registered gym owners, their gyms, and active SaaS subscription plans.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="bg-[#111827] border border-gray-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-gray-400 uppercase tracking-wider bg-gray-900/60 border-b border-gray-800">
              <tr>
                <th className="py-3.5 px-4">Owner / Admin</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Mobile Number</th>
                <th className="py-3.5 px-4">Gym & SaaS Plan</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4 text-right">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    Loading owners...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    No owners found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id} className="hover:bg-gray-800/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs">
                          {u.name ? u.name[0].toUpperCase() : 'U'}
                        </div>
                        <span className="font-bold text-white">{u.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-gray-400">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono text-gray-300">{u.phone || 'N/A'}</div>
                      {u.phoneVerified && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-bold">
                          <ShieldCheck className="w-3 h-3" /> WhatsApp Verified
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {u.gyms && u.gyms.length > 0 ? (
                        <div className="space-y-1">
                          {u.gyms.map((g) => (
                            <div key={g._id} className="text-[11px]">
                              <span className="font-bold text-white">{g.name}</span>
                              <span className="text-gray-400 ml-1.5">
                                ({g.saasPlanId?.name || g.saasStatus || 'Trial'})
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-500">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {u.isSuperAdmin ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/10 text-amber-300 border border-amber-400/30">
                          <Shield className="w-3 h-3 text-amber-400" /> Super Admin
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                          Gym Owner
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[11px] text-gray-500">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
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
            <div className="py-12 text-center text-xs text-gray-500">Loading owners...</div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-500">No owners found.</div>
          ) : (
            users.map((u) => (
              <div key={u._id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
                      {u.name ? u.name[0].toUpperCase() : 'U'}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-white text-sm truncate">{u.name}</p>
                      <p className="text-[11px] font-mono text-gray-400 truncate">{u.email}</p>
                    </div>
                  </div>
                  {u.isSuperAdmin ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/10 text-amber-300 border border-amber-400/30 shrink-0">
                      <Shield className="w-3 h-3 text-amber-400" /> Super Admin
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 shrink-0">
                      Gym Owner
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 bg-gray-900/60 rounded-xl text-xs">
                  <div className="min-w-0">
                    <span className="text-[10px] text-gray-500 block font-semibold">Mobile</span>
                    <span className="font-mono text-gray-200 block truncate">{u.phone || 'N/A'}</span>
                    {u.phoneVerified && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-bold mt-0.5">
                        <ShieldCheck className="w-3 h-3 shrink-0" /> Verified
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] text-gray-500 block font-semibold">Joined</span>
                    <span className="font-mono text-gray-300">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  {u.gyms && u.gyms.length > 0 && (
                    <div className="col-span-2 pt-2 border-t border-gray-800/80 space-y-1">
                      <span className="text-[10px] text-gray-500 block font-semibold">Gyms & Plans</span>
                      {u.gyms.map((g) => (
                        <div key={g._id} className="text-[11px] flex items-center justify-between gap-2">
                          <span className="font-bold text-white truncate">{g.name}</span>
                          <span className="text-gray-400 shrink-0">
                            {g.saasPlanId?.name || g.saasStatus || 'Trial'}
                          </span>
                        </div>
                      ))}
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

export default SuperAdminUsersPage;
