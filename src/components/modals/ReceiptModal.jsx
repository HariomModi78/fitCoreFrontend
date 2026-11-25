import React, { useRef } from 'react';
import { X, Printer, Dumbbell, CheckCircle2 } from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

export const ReceiptModal = ({ isOpen, onClose, receipt }) => {
  const receiptRef = useRef();

  if (!isOpen || !receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-lg">
      {/* Modal Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
        <h3 className="text-sm font-bold text-[#171717]">Payment Receipt</h3>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Printer className="w-3.5 h-3.5" />}
            onClick={handlePrint}
          >
            Print
          </Button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-400 hover:text-[#171717] hover:bg-gray-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Printable Area */}
      <div ref={receiptRef} className="p-4 sm:p-8 overflow-y-auto space-y-6 text-xs text-gray-800 flex-1 min-h-0 overscroll-contain">
          {/* Gym Header */}
          <div className="flex items-start justify-between border-b border-gray-200 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#171717] text-[#FF7A00] flex items-center justify-center">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#171717]">
                  {receipt.gym?.name || 'Vikram Gym'}
                </h2>
                <p className="text-[11px] text-gray-500">
                  {receipt.gym?.address?.city || 'Mumbai'}, {receipt.gym?.address?.state || 'Maharashtra'}
                </p>
                <p className="text-[11px] text-gray-400">{receipt.gym?.phone}</p>
              </div>
            </div>

            <div className="text-right">
              <span
                className={`inline-block px-2.5 py-1 rounded-full font-bold text-[10px] uppercase tracking-wider border ${
                  (receipt.subscription?.remainingBalance || 0) > 0
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : (receipt.subscription?.remainingBalance || 0) < 0
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {(receipt.subscription?.remainingBalance || 0) > 0
                  ? `Partially Paid (₹${(receipt.subscription?.remainingBalance || 0).toLocaleString()} Due)`
                  : (receipt.subscription?.remainingBalance || 0) < 0
                  ? `Advance Credit (₹${Math.abs(receipt.subscription?.remainingBalance || 0).toLocaleString()})`
                  : 'Payment Received'}
              </span>
              <p className="font-mono font-bold text-xs text-gray-900 mt-2">
                {receipt.receiptNumber}
              </p>
              <p className="text-[10px] text-gray-400">
                {new Date(receipt.paymentDate).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Member Details */}
          <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                Billed To
              </p>
              <p className="font-bold text-sm text-[#171717] mt-0.5">
                {receipt.member?.name}
              </p>
              <p className="text-[11px] font-mono text-gray-600">
                Code: {receipt.member?.code}
              </p>
              <p className="text-[11px] text-gray-500">{receipt.member?.phone}</p>
            </div>

            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                Payment Info
              </p>
              <p className="font-semibold text-xs text-gray-800 mt-0.5 uppercase">
                Method: {receipt.paymentMethod}
              </p>
              {receipt.transactionReference && (
                <p className="text-[11px] font-mono text-gray-500">
                  Ref: {receipt.transactionReference}
                </p>
              )}
              <p className="text-[11px] text-gray-400">
                Recorded by: {receipt.recordedBy || 'Gym Staff'}
              </p>
            </div>
          </div>

          {/* Subscription Breakdown */}
          <table className="w-full text-left">
            <thead className="border-b border-gray-200 text-[10px] uppercase font-bold text-gray-400">
              <tr>
                <th className="py-2">Description</th>
                <th className="py-2">Duration</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              <tr>
                <td className="py-3">
                  <p className="font-bold text-gray-900">
                    {receipt.subscription?.planName || 'Membership Plan'}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    Period: {new Date(receipt.subscription?.startDate).toLocaleDateString()} –{' '}
                    {new Date(receipt.subscription?.endDate).toLocaleDateString()}
                  </p>
                </td>
                <td className="py-3 text-gray-600">Active Period</td>
                <td className="py-3 text-right font-bold text-gray-900">
                  ₹{(receipt.subscription?.payableAmount || receipt.amount).toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Totals Box */}
          <div className="border-t border-gray-200 pt-3 space-y-1.5 font-mono">
            {receipt.subscription?.originalPrice && (
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Plan Base Price:</span>
                <span className="font-semibold text-gray-900">
                  ₹{Number(receipt.subscription.originalPrice).toLocaleString()}
                </span>
              </div>
            )}

            {receipt.subscription?.discountAmount > 0 && (
              <div className="flex justify-between text-xs text-emerald-600 font-semibold">
                <span>Discount Applied:</span>
                <span>-₹{Number(receipt.subscription.discountAmount).toLocaleString()}</span>
              </div>
            )}

            <div className="flex justify-between text-xs font-bold pt-1 border-t border-gray-100">
              <span className="text-gray-700">Total Payable:</span>
              <span className="text-gray-900">
                ₹{(receipt.subscription?.payableAmount || receipt.amount).toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between text-xs text-emerald-600 font-bold">
              <span>Amount Paid This Receipt:</span>
              <span>₹{receipt.amount.toLocaleString()}</span>
            </div>

            {receipt.subscription?.amountPaidTotal !== undefined && (
              <div className="flex justify-between text-xs text-gray-500 font-medium">
                <span>Cumulative Paid on this Receipt:</span>
                <span className="text-gray-800 font-bold">
                  ₹{Number(receipt.subscription.amountPaidTotal).toLocaleString()}
                </span>
              </div>
            )}

            <div className="flex justify-between text-xs border-t border-gray-200 pt-2 text-gray-800 font-bold">
              <span>
                {(receipt.subscription?.remainingBalance || 0) < 0
                  ? 'Advance Credit Balance:'
                  : (receipt.subscription?.remainingBalance || 0) > 0
                  ? 'Remaining Balance Due:'
                  : 'Balance Status:'}
              </span>
              <span
                className={
                  (receipt.subscription?.remainingBalance || 0) > 0
                    ? 'text-red-500 font-extrabold'
                    : (receipt.subscription?.remainingBalance || 0) < 0
                    ? 'text-blue-600 font-extrabold'
                    : 'text-emerald-600 font-extrabold'
                }
              >
                {(receipt.subscription?.remainingBalance || 0) < 0 ? '+' : ''}
                ₹{Math.abs(receipt.subscription?.remainingBalance || 0).toLocaleString()}
                {(receipt.subscription?.remainingBalance || 0) < 0
                  ? ' (Credit)'
                  : (receipt.subscription?.remainingBalance || 0) === 0
                  ? ' (Settled)'
                  : ''}
              </span>
            </div>

            {receipt.subscription?.dueReminderDate && (receipt.subscription?.remainingBalance || 0) > 0 && (
              <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-900 font-sans space-y-0.5">
                <div className="flex items-center justify-between font-bold">
                  <span>Balance Payment Promised By:</span>
                  <span>{new Date(receipt.subscription.dueReminderDate).toLocaleDateString()}</span>
                </div>
                {receipt.subscription?.dueReminderNotes && (
                  <p className="text-amber-700 italic">Note: "{receipt.subscription.dueReminderNotes}"</p>
                )}
              </div>
            )}
          </div>

          <div className="text-center pt-4 border-t border-gray-100 text-[10px] text-gray-400">
            Thank you for being part of {receipt.gym?.name || 'FitCore Gym'}. Work hard, stay strong!
          </div>
        </div>
    </Modal>
  );
};

export default ReceiptModal;
