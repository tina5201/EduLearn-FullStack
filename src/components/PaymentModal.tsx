// =============================================================================
// PAYMENT MODAL – Mock payment gateway (academic project)
// Supports Card, PayPal, Bank Transfer, UPI
// =============================================================================
import React, { useState } from 'react';
import { X, CreditCard, Shield, Loader2, CheckCircle } from 'lucide-react';
import { paymentsApi } from '../lib/api';
import toast from 'react-hot-toast';
import { cn } from '../utils/cn';

interface Props {
  course: { id: string; title: string; price: number };
  onClose: () => void;
  onSuccess: (payment: any) => void;
}

type PayMethod = 'card' | 'paypal' | 'bank' | 'upi';

export const PaymentModal: React.FC<Props> = ({ course, onClose, onSuccess }) => {
  const [method, setMethod] = useState<PayMethod>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry]         = useState('');
  const [cvv, setCvv]               = useState('');
  const [cardName, setCardName]     = useState('');
  const [upiId, setUpiId]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [success, setSuccess]       = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);

  const formatCard = (val: string) =>
    val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

  const formatExpiry = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    // Basic validation
    if (method === 'card') {
      const clean = cardNumber.replace(/\s/g, '');
      if (clean.length !== 16) { toast.error('Enter a valid 16-digit card number'); return; }
      if (!/^\d{2}\/\d{2}$/.test(expiry)) { toast.error('Enter expiry in MM/YY format'); return; }
      if (cvv.length < 3)     { toast.error('Enter a valid CVV'); return; }
    }
    if (method === 'upi' && !upiId.includes('@')) {
      toast.error('Enter a valid UPI ID (e.g. name@bank)'); return;
    }

    setLoading(true);
    try {
      const payment = await paymentsApi.createPayment({
        courseId: course.id,
        method,
        cardNumber: cardNumber.replace(/\s/g, ''),
        expiry,
        cvv,
      });
      setPaymentData(payment);
      setSuccess(true);
      setTimeout(() => onSuccess(payment), 2000);
    } catch (err: any) {
      toast.error(err.message || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const METHODS: { id: PayMethod; label: string; icon: string }[] = [
    { id: 'card',   label: 'Credit/Debit Card', icon: '💳' },
    { id: 'paypal', label: 'PayPal',             icon: '🅿️' },
    { id: 'bank',   label: 'Bank Transfer',      icon: '🏦' },
    { id: 'upi',    label: 'UPI',                icon: '📱' },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-slate-900">Complete Enrollment</h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-xs">{course.title}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {success ? (
            // Success state
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Payment Successful! 🎉</h3>
              <p className="text-slate-500 text-sm mb-2">You are now enrolled in this course.</p>
              {paymentData && (
                <p className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-2 inline-block">
                  Transaction ID: {paymentData.transactionId || paymentData.transaction_id}
                </p>
              )}
              <p className="text-xs text-slate-400 mt-3">Redirecting to course...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Amount */}
              <div className="bg-indigo-50 rounded-xl p-3 flex items-center justify-between">
                <span className="text-sm text-slate-600">Amount to Pay</span>
                <span className="text-lg font-bold text-indigo-700">${course.price.toFixed(2)}</span>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-2">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  {METHODS.map(m => (
                    <button key={m.id} type="button" onClick={() => setMethod(m.id)}
                      className={cn('flex items-center gap-2 p-2.5 rounded-xl border text-sm font-medium transition-all',
                        method === m.id ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      )}>
                      <span>{m.icon}</span> {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Card fields */}
              {method === 'card' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Cardholder Name</label>
                    <input value={cardName} onChange={e => setCardName(e.target.value)}
                      placeholder="John Doe" required
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Card Number</label>
                    <input value={cardNumber} onChange={e => setCardNumber(formatCard(e.target.value))}
                      placeholder="1234 5678 9012 3456" required maxLength={19}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Expiry (MM/YY)</label>
                      <input value={expiry} onChange={e => setExpiry(formatExpiry(e.target.value))}
                        placeholder="12/26" required maxLength={5}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">CVV</label>
                      <input value={cvv} onChange={e => setCvv(e.target.value.replace(/\D/g,'').slice(0,4))}
                        placeholder="123" required type="password" maxLength={4}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  {/* Demo card hint */}
                  <p className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-2">
                    🔧 Demo: use any 16-digit card, e.g. <span className="font-mono font-medium">4242 4242 4242 4242</span>, 12/26, 123
                  </p>
                </div>
              )}

              {/* UPI field */}
              {method === 'upi' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">UPI ID</label>
                  <input value={upiId} onChange={e => setUpiId(e.target.value)}
                    placeholder="yourname@upi" required
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  <p className="text-xs text-slate-400 mt-1">Demo: enter any valid UPI format (e.g. demo@ybl)</p>
                </div>
              )}

              {/* PayPal / Bank */}
              {(method === 'paypal' || method === 'bank') && (
                <div className="bg-slate-50 rounded-xl p-4 text-center text-sm text-slate-500">
                  <p>This is a <strong>mock payment gateway</strong> for academic demonstration.</p>
                  <p className="mt-1 text-xs">Click Pay Now to simulate a successful payment.</p>
                </div>
              )}

              {/* Security note */}
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Shield className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                <span>Secure mock payment – no real transaction will occur</span>
              </div>

              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60">
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                ) : (
                  <><CreditCard className="w-4 h-4" /> Pay ${course.price.toFixed(2)}</>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
