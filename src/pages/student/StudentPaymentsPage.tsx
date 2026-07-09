// =============================================================================
// STUDENT PAYMENTS PAGE – Real API
// =============================================================================
import React, { useEffect, useState } from 'react';
import { CreditCard, CheckCircle, Loader2, DollarSign } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { paymentsApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { format } from 'date-fns';
import { cn } from '../../utils/cn';

const METHOD_ICONS: Record<string, string> = {
  card: '💳', paypal: '🅿️', bank: '🏦', upi: '📱',
};

export const StudentPaymentsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!user) return;
    paymentsApi.getHistory()
      .then(setPayments)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const total = payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.amount, 0);

  return (
    <DashboardLayout role="student">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payment History</h1>
          <p className="text-slate-500 text-sm mt-1">Your course purchases and transactions</p>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Spent</p>
                <p className="text-xl font-bold text-slate-900">${total.toFixed(2)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Transactions</p>
                <p className="text-xl font-bold text-slate-900">{payments.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Courses Purchased</p>
                <p className="text-xl font-bold text-slate-900">{payments.filter(p => p.status === 'completed').length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Transaction History</h2>
          </div>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
          ) : payments.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <CreditCard className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No payment history yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {payments.map(p => (
                <div key={p.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="text-2xl">{METHOD_ICONS[p.method] || '💳'}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate">{p.courseTitle || p.course_title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {p.transactionId || p.transaction_id} •{' '}
                      {format(new Date(p.created_at || p.createdAt), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-slate-900">${p.amount.toFixed(2)}</p>
                    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium',
                      p.status === 'completed' ? 'bg-emerald-50 text-emerald-700' :
                      p.status === 'pending'   ? 'bg-amber-50 text-amber-700' :
                      'bg-red-50 text-red-700'
                    )}>
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
