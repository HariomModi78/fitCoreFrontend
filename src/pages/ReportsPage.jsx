import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download, IndianRupee, TrendingUp, TrendingDown, AlertCircle, Printer } from 'lucide-react';
import Button from '../components/ui/Button';
import apiClient from '../api/apiClient';

export const ReportsPage = () => {
  const { data: reportResponse, isLoading } = useQuery({
    queryKey: ['financialReport'],
    queryFn: async () => {
      const res = await apiClient.get('/reports/financial');
      return res.data;
    },
  });

  const summary = reportResponse?.summary || {
    totalCollectedRevenue: 0,
    totalRecordedExpenses: 0,
    netCashMovement: 0,
    totalOutstandingDues: 0,
    paymentCount: 0,
    expenseCount: 0,
  };

  const paymentMethods = reportResponse?.paymentMethods || {};
  const expenseCategories = reportResponse?.expenseCategories || {};
  const outstandingList = reportResponse?.outstandingDuesList || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Financial Reports & Net Cash Movement</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Real cash flow: collected payments minus logged expenditures.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Printer className="w-3.5 h-3.5" />}
          onClick={() => window.print()}
        >
          Print Report
        </Button>
      </div>

      {/* Net Cash Movement Hero Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Collections
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-[#171717]">
              ₹{summary.totalCollectedRevenue.toLocaleString()}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">{summary.paymentCount} verified payments</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Expenses
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-rose-600">
              ₹{summary.totalRecordedExpenses.toLocaleString()}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">{summary.expenseCount} logged expenditures</p>
          </div>
        </div>

        <div className="bg-[#171717] rounded-2xl p-6 text-white border border-neutral-800 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
              Net Cash Movement
            </span>
            <div className="w-8 h-8 rounded-lg bg-neutral-800 text-[#FF7A00] flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div
              className={`text-3xl font-extrabold ${
                summary.netCashMovement >= 0 ? 'text-[#10B981]' : 'text-rose-400'
              }`}
            >
              {summary.netCashMovement >= 0 ? '+' : ''}₹{summary.netCashMovement.toLocaleString()}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Real operational surplus</p>
          </div>
        </div>
      </div>

      {/* Breakdowns Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Payment Method Breakdown */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-subtle">
          <h3 className="text-base font-bold text-[#171717] mb-4">Payment Methods Volume</h3>
          {Object.keys(paymentMethods).length === 0 ? (
            <p className="text-xs text-gray-400 py-4 text-center">No payment data recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(paymentMethods).map(([method, amount]) => {
                const pct =
                  summary.totalCollectedRevenue > 0
                    ? Math.round((amount / summary.totalCollectedRevenue) * 100)
                    : 0;
                return (
                  <div key={method}>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="uppercase text-gray-700">{method}</span>
                      <span className="text-gray-900 font-mono">
                        ₹{amount.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className="bg-[#FF7A00] h-2 rounded-full"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Expense Categories Breakdown */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-subtle">
          <h3 className="text-base font-bold text-[#171717] mb-4">Expense Categories</h3>
          {Object.keys(expenseCategories).length === 0 ? (
            <p className="text-xs text-gray-400 py-4 text-center">No expenses recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(expenseCategories).map(([cat, amount]) => {
                const pct =
                  summary.totalRecordedExpenses > 0
                    ? Math.round((amount / summary.totalRecordedExpenses) * 100)
                    : 0;
                return (
                  <div key={cat}>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="capitalize text-gray-700">{cat.replace('_', ' ')}</span>
                      <span className="text-gray-900 font-mono">
                        ₹{amount.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className="bg-neutral-800 h-2 rounded-full"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Outstanding Dues Ledger */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-subtle overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <h3 className="text-base font-bold text-[#171717]">Outstanding Receivables</h3>
          </div>
          <span className="text-xs font-bold text-red-500 font-mono">
            Total Dues: ₹{summary.totalOutstandingDues.toLocaleString()}
          </span>
        </div>

        {outstandingList.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-400">
            All member subscriptions are fully paid! Zero outstanding dues.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase font-semibold text-[10px]">
                  <tr>
                    <th className="py-3 px-5">Member</th>
                    <th className="py-3 px-4">Plan</th>
                    <th className="py-3 px-4">Payable</th>
                    <th className="py-3 px-4">Paid</th>
                    <th className="py-3 px-5 text-right text-red-600">Due Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {outstandingList.map((d, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="py-3 px-5">
                        <p className="font-bold text-gray-900">{d.memberName}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{d.memberCode} • {d.phone}</p>
                      </td>
                      <td className="py-3 px-4 text-gray-700">{d.planName}</td>
                      <td className="py-3 px-4 font-mono">₹{d.payableAmount.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-emerald-600">₹{d.amountPaid.toLocaleString()}</td>
                      <td className="py-3 px-5 text-right font-mono font-bold text-red-600">
                        ₹{d.dueAmount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card/Box View (Never overflows X-axis) */}
            <div className="md:hidden divide-y divide-gray-100">
              {outstandingList.map((d, idx) => (
                <div key={idx} className="p-4 space-y-2.5 bg-white w-full">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{d.memberName}</p>
                      <p className="text-[11px] text-gray-400 font-mono">{d.memberCode} • {d.phone}</p>
                    </div>
                    <span className="font-extrabold text-red-600 text-sm">
                      ₹{d.dueAmount.toLocaleString()} Due
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-2 bg-gray-50/80 rounded-xl text-xs text-center">
                    <div>
                      <span className="text-[10px] text-gray-400 block font-semibold">Plan</span>
                      <span className="font-semibold text-gray-800 truncate block">{d.planName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block font-semibold">Payable</span>
                      <span className="font-semibold text-gray-700">₹{d.payableAmount.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block font-semibold">Paid</span>
                      <span className="font-semibold text-emerald-600">₹{d.amountPaid.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
