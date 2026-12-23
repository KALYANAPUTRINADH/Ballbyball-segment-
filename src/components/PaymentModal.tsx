import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, Loader2 } from 'lucide-react';
import { dbService } from '../lib/database';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './ToastContext';
import { detectUserCurrency } from '../utils/currency';
import { loadRazorpaySdk } from '../lib/razorpay';

interface PaymentModalProps {
  amount: number;
  description: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function PaymentModal({ amount, description, onSuccess, onClose }: PaymentModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [processing, setProcessing] = useState(false);
  const [region, setRegion] = useState<'india' | 'international'>('india');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [config, setConfig] = useState({ stripePublicKey: '', razorpayKeyId: '', stripeConfigured: false });

  useEffect(() => {
    fetch('/api/config')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch config');
        return res.json();
      })
      .then((data) =>
        setConfig({
          stripePublicKey: data.stripePublicKey || '',
          razorpayKeyId: data.razorpayKeyId || '',
          stripeConfigured: Boolean(data.stripeConfigured || data.stripePublicKey),
        })
      )
      .catch(() => {});
  }, []);

  const handleStripePayment = async () => {
    if (!config.stripeConfigured) {
      const msg = 'Stripe checkout is not configured on this server. Please select India (Razorpay) for instant payment.';
      setStatusError(msg);
      showToast(msg, 'error');
      return;
    }

    setProcessing(true);
    setStatusError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (user) {
        headers['Authorization'] = `Bearer ${await user.getIdToken()}`;
      }
      const currencyInfo = detectUserCurrency();
      const response = await fetch('/api/payments/stripe/create-checkout-session', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          amount: displayAmount,
          currency: currencyInfo.code,
          description,
        }),
      });

      const session = await response.text().then((t) => {
        try {
          return JSON.parse(t);
        } catch {
          return {};
        }
      });
      if (!response.ok || session.error) {
        throw new Error(session.error || 'Failed to initialize Stripe checkout.');
      }

      if (session.url) {
        window.location.href = session.url;
      }
    } catch (error: any) {
      const msg = error?.message || 'Unable to start Stripe checkout.';
      setStatusError(msg);
      showToast('Payment failed: ' + msg, 'error');
      setProcessing(false);
    }
  };

  const handleRazorpayPayment = async () => {
    setProcessing(true);
    setStatusError(null);
    try {
      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded || !(window as any).Razorpay) {
        throw new Error('Razorpay SDK failed to load. Please check your internet connection.');
      }

      let orderId: string | undefined;
      let orderAmount = Math.round(Number(amount) * 100);
      let orderCurrency = 'INR';

      const token = user ? await user.getIdToken() : null;
      if (token && !token.startsWith('mock_token:')) {
        const res = await fetch('/api/payments/razorpay/create-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ amount, description }),
        });
        if (res.ok) {
          const order = await res.json().catch(() => ({}));
          orderId = order.orderId || order.id;
          if (order.amount) orderAmount = order.amount;
          if (order.currency) orderCurrency = order.currency;
        }
      }

      let rzpKeyId = config.razorpayKeyId;
      if (!rzpKeyId) {
        const cfgRes = await fetch('/api/config');
        const cfgData = cfgRes.ok ? await cfgRes.json().catch(() => ({})) : {};
        rzpKeyId = cfgData.razorpayKeyId || '';
      }
      if (!rzpKeyId) {
        throw new Error('Razorpay key is not configured on the server.');
      }

      const options = {
        key: rzpKeyId,
        amount: orderAmount,
        currency: orderCurrency,
        name: 'Streamlify',
        description,
        ...(orderId ? { order_id: orderId } : {}),
        handler: async function (response: any) {
          if (user) {
            try {
              const isYearly = description.toLowerCase().includes('yearly') || amount >= 2000;
              const expiryDate = new Date();
              if (isYearly) {
                expiryDate.setFullYear(expiryDate.getFullYear() + 1);
              } else {
                expiryDate.setMonth(expiryDate.getMonth() + 1);
              }
              const nowIso = new Date().toISOString();

              if (description.toLowerCase().includes('pro')) {
                const existing = await dbService.get('profiles', user.uid);
                if (!existing) {
                  await dbService.create('profiles', {
                    id: user.uid,
                    uid: user.uid,
                    email: user.email || '',
                    phone: user.phoneNumber || '',
                    full_name: user.displayName || '',
                    role: 'user',
                    is_pro: false,
                    subscription_status: 'free',
                    created_at: nowIso,
                    updated_at: nowIso,
                  });
                }
                await dbService.update('profiles', user.uid, {
                  is_pro: true,
                  subscription_status: 'active',
                  plan_interval: isYearly ? 'yearly' : 'monthly',
                  pro_expiration_date: expiryDate.toISOString(),
                  cancelled_at: null,
                  updated_at: nowIso,
                });
              }

              await dbService.create('transactions', {
                user_id: user.uid,
                amount,
                currency: 'INR',
                status: 'completed',
                order_id: response?.razorpay_payment_id || `rzp_${Date.now()}`,
                description,
                created_at: nowIso,
              });

              showToast('Payment successful! Your features are now active.');
              onSuccess();
              onClose();
            } catch (e: any) {
              console.warn('Payment verification error', e);
              const errMsg = e?.message || 'Payment succeeded, but saving transaction details failed.';
              setStatusError(errMsg);
              showToast(errMsg, 'error');
            }
          } else {
            showToast('Payment successful!');
            onSuccess();
            onClose();
          }
        },
        prefill: {
          name: user?.displayName || 'User',
          email: user?.email || '',
          contact: user?.phoneNumber || '',
        },
        theme: {
          color: '#2563eb',
        },
      };

      const rzp1 = new (window as any).Razorpay(options);
      rzp1.on('payment.failed', function (response: any) {
        const msg = response?.error?.description || 'Payment failed or was cancelled.';
        setStatusError(msg);
        showToast(msg, 'error');
      });
      rzp1.open();
      setProcessing(false);
    } catch (error: any) {
      const msg = error?.message || 'Unable to process payment.';
      setStatusError(msg);
      showToast('Payment failed: ' + msg, 'error');
      setProcessing(false);
    }
  };

  const handlePay = () => {
    if (region === 'india') {
      handleRazorpayPayment();
    } else {
      handleStripePayment();
    }
  };

  const displayAmount = region === 'india' ? amount : parseFloat((amount / 83.0).toFixed(2));

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-[300] p-4">
      <div className="bg-white w-full max-w-sm rounded-xl overflow-hidden shadow-2xl relative">
        <div className="bg-blue-600 p-4 text-white flex justify-between items-center">
          <div>
            <div className="text-sm font-medium opacity-90">Secure Checkout</div>
            <div className="text-2xl font-bold">
              {region === 'india' ? '₹' : '$'}
              {displayAmount}
            </div>
          </div>
          <button onClick={onClose} className="opacity-80 hover:opacity-100">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
            <span className="font-semibold">Purpose:</span> {description}
          </div>

          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Select Payment Method
            </div>
            <div className="space-y-2">
              <label
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                  region === 'india' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="region"
                  value="india"
                  checked={region === 'india'}
                  onChange={() => {
                    setRegion('india');
                    setStatusError(null);
                  }}
                  className="mr-3 text-blue-600"
                />
                <span className="font-medium text-sm">Razorpay (Cards, UPI, NetBanking - ₹)</span>
              </label>
              <label
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                  region === 'international'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="region"
                  value="international"
                  checked={region === 'international'}
                  onChange={() => {
                    setRegion('international');
                    setStatusError(null);
                  }}
                  className="mr-3 text-blue-600"
                />
                <span className="font-medium text-sm">
                  Stripe (USD){!config.stripeConfigured ? ' — Not Configured' : ''}
                </span>
              </label>
            </div>
          </div>

          {statusError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {statusError}
            </div>
          )}

          <button
            onClick={handlePay}
            disabled={processing}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center justify-center transition-colors shadow-md disabled:opacity-70"
          >
            {processing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              `Pay ${region === 'india' ? '₹' : '$'}${displayAmount}`
            )}
          </button>

          <div className="flex items-center justify-center space-x-1 text-[10px] text-slate-400 font-medium pt-2">
            <ShieldCheck size={12} />
            <span>Secured by {region === 'india' ? 'Razorpay' : 'Stripe'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
