import React, { useState, useMemo, useEffect } from 'react';
import { X, Check, CreditCard, Globe, Calendar, RefreshCw, Sparkles, ArrowRight } from 'lucide-react';
import { dbService } from '../lib/database';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './ToastContext';
import { detectUserCurrency, formatCurrency } from '../utils/currency';
import { loadRazorpaySdk } from '../lib/razorpay';

interface ProUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName?: string;
  onUpdated?: (updatedProfile: any) => void;
}

export function ProUpgradeModal({
  isOpen,
  onClose,
  featureName = 'Streamlify Pro',
  onUpdated,
}: ProUpgradeModalProps) {
  const { user, isPro } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [gatewayConfig, setGatewayConfig] = useState<{
    razorpayKeyId: string;
    stripePublicKey: string;
    stripeConfigured: boolean;
  }>({
    razorpayKeyId: '',
    stripePublicKey: '',
    stripeConfigured: false,
  });

  const currencyInfo = useMemo(() => detectUserCurrency(), []);

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    setStatusError(null);

    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: any) => {
        if (!isMounted) return;
        setGatewayConfig({
          razorpayKeyId: data.razorpayKeyId || '',
          stripePublicKey: data.stripePublicKey || '',
          stripeConfigured: Boolean(data.stripeConfigured || data.stripePublicKey),
        });
      })
      .catch(() => {
        // Ignore config fetch failure; handled at payment trigger time
      });

    if (user?.uid) {
      dbService
        .get('profiles', user.uid)
        .then((prof) => {
          if (!isMounted || !prof) return;
          setProfile(prof);
          if (prof.plan_interval === 'monthly') {
            // Default to yearly when an active monthly member opens Modify Plan
            setSelectedPlan(prof.is_pro && prof.subscription_status !== 'cancelled' ? 'yearly' : 'monthly');
          } else if (prof.plan_interval === 'yearly') {
            setSelectedPlan('yearly');
          }
        })
        .catch(() => {
          // Non-fatal
        });
    } else {
      setProfile(null);
    }

    return () => {
      isMounted = false;
    };
  }, [isOpen, user?.uid]);

  if (!isOpen) return null;

  const isCancelled = profile?.subscription_status === 'cancelled';
  const profileHasPro = Boolean((profile?.is_pro === true || profile?.is_pro === 'true') && !isCancelled);
  const hasActivePro = Boolean(isPro || profileHasPro);
  const currentPlanInterval: 'monthly' | 'yearly' | null =
    hasActivePro && (profile?.plan_interval === 'monthly' || profile?.plan_interval === 'yearly')
      ? profile.plan_interval
      : hasActivePro
      ? 'yearly'
      : null;

  const formattedCurrentExpiry = (() => {
    if (!profile?.pro_expiration_date) return null;
    const d = new Date(profile.pro_expiration_date);
    return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString();
  })();

  const currentAmount = selectedPlan === 'monthly' ? currencyInfo.monthlyPrice : currencyInfo.yearlyPrice;
  const currentFormatted = formatCurrency(currentAmount, currencyInfo.code);
  const razorpayAmountInr = selectedPlan === 'monthly' ? 249 : 2490;

  const computeNextExpiry = (plan: 'monthly' | 'yearly'): string => {
    const existingExpiry = profile?.pro_expiration_date ? new Date(profile.pro_expiration_date) : null;
    const baseDate =
      hasActivePro && existingExpiry && !Number.isNaN(existingExpiry.getTime()) && existingExpiry > new Date()
        ? new Date(existingExpiry.getTime())
        : new Date();

    if (plan === 'yearly') {
      baseDate.setFullYear(baseDate.getFullYear() + 1);
    } else {
      baseDate.setMonth(baseDate.getMonth() + 1);
    }
    return baseDate.toISOString();
  };

  const ensureProfileUpdate = async (updatePayload: Record<string, any>) => {
    if (!user?.uid) return;
    const nowIso = new Date().toISOString();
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
    await dbService.update('profiles', user.uid, updatePayload);
  };

  const activateProSubscription = async (paymentMethod: string, paymentRef?: string) => {
    if (!user?.uid) {
      setStatusError('Please sign in to upgrade or modify your Pro plan.');
      return;
    }

    const nowIso = new Date().toISOString();
    const nextExpiryIso = computeNextExpiry(selectedPlan);

    const updatePayload = {
      is_pro: true,
      subscription_status: 'active',
      plan_interval: selectedPlan,
      pro_expiration_date: nextExpiryIso,
      cancelled_at: null,
      payment_provider: paymentMethod,
      ...(paymentRef ? { last_payment_reference: paymentRef } : {}),
      updated_at: nowIso,
    };

    await ensureProfileUpdate(updatePayload);

    const txAmount = paymentMethod === 'Razorpay' ? razorpayAmountInr : currentAmount;
    const txCurrency = paymentMethod === 'Razorpay' ? 'INR' : currencyInfo.code.toUpperCase();

    await dbService.create('transactions', {
      user_id: user.uid,
      amount: txAmount,
      currency: txCurrency,
      status: 'completed',
      order_id: paymentRef || `pro_${Date.now()}`,
      description: `Streamlify Pro ${selectedPlan === 'monthly' ? 'Monthly' : 'Yearly'} (${paymentMethod})`,
      created_at: nowIso,
    });

    const updatedProfile = { ...(profile || { id: user.uid, uid: user.uid }), ...updatePayload };
    setProfile(updatedProfile);
    onUpdated?.(updatedProfile);
    showToast(
      hasActivePro
        ? `Plan updated to Pro ${selectedPlan === 'yearly' ? 'Yearly' : 'Monthly'}!`
        : `Welcome to Streamlify Pro (${selectedPlan === 'yearly' ? 'Yearly' : 'Monthly'})!`
    );
    onClose();
  };

  const handleSwitchRenewalCycleOnly = async () => {
    if (!user?.uid || !hasActivePro) return;
    try {
      setLoading(true);
      setStatusError(null);
      const nowIso = new Date().toISOString();
      const updatePayload = {
        is_pro: true,
        subscription_status: 'active',
        plan_interval: selectedPlan,
        pro_expiration_date: profile?.pro_expiration_date || computeNextExpiry(selectedPlan),
        cancelled_at: null,
        updated_at: nowIso,
      };
      await ensureProfileUpdate(updatePayload);
      const updatedProfile = { ...(profile || { id: user.uid, uid: user.uid }), ...updatePayload };
      setProfile(updatedProfile);
      onUpdated?.(updatedProfile);
      showToast(
        `Billing plan preference updated to ${selectedPlan === 'yearly' ? 'Yearly' : 'Monthly'}. Your current access remains valid through ${formattedCurrentExpiry || 'the end of your cycle'}.`
      );
      onClose();
    } catch (e: any) {
      setStatusError(e?.message || 'Could not update billing cycle right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleStripeCheckout = async () => {
    if (!user) {
      setStatusError('Please sign in to upgrade or modify your Pro plan.');
      return;
    }
    if (!gatewayConfig.stripeConfigured) {
      setStatusError('Stripe card checkout is not configured on this server. Please use Razorpay (supports cards, UPI & netbanking).');
      return;
    }
    try {
      setLoading(true);
      setStatusError(null);
      const description = `Streamlify Pro ${selectedPlan === 'monthly' ? 'Monthly' : 'Yearly'} (${currentFormatted})`;
      const token = await user.getIdToken();

      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: currentAmount,
          currency: currencyInfo.code,
          plan: selectedPlan,
          description,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url && !data.simulated) {
        window.location.href = data.url;
      } else {
        setStatusError(data.error || 'Stripe checkout is currently unavailable. Please use Razorpay below.');
      }
    } catch (e: any) {
      setStatusError(e?.message || 'Unable to start Stripe checkout right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleRazorpayCheckout = async () => {
    if (!user) {
      setStatusError('Please sign in to upgrade or modify your Pro plan.');
      return;
    }
    try {
      setLoading(true);
      setStatusError(null);
      const description = `Streamlify Pro ${selectedPlan === 'monthly' ? 'Monthly' : 'Yearly'}`;

      let rzpKeyId = gatewayConfig.razorpayKeyId;
      if (!rzpKeyId) {
        const configRes = await fetch('/api/config');
        const configData = configRes.ok ? await configRes.json() : {};
        rzpKeyId = configData.razorpayKeyId || '';
      }
      if (!rzpKeyId) {
        setStatusError('Razorpay checkout key is not configured on the server.');
        return;
      }

      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded || !(window as any).Razorpay) {
        setStatusError('Unable to load Razorpay Checkout SDK. Please check your internet connection and try again.');
        return;
      }

      let orderId: string | undefined;
      let orderAmountPaise = razorpayAmountInr * 100;

      const token = await user.getIdToken();
      if (token && !token.startsWith('mock_token:')) {
        const res = await fetch('/api/payments/razorpay/create-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ amount: razorpayAmountInr, description, currency: 'INR' }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          orderId = data.orderId || data.id;
          if (data.amount) orderAmountPaise = data.amount;
        } else {
          const errData = await res.json().catch(() => ({}));
          // Only abort if server gave a hard non-auth error
          if (res.status !== 401 && errData.error) {
            setStatusError(errData.error);
            return;
          }
        }
      }

      const options = {
        key: rzpKeyId,
        amount: orderAmountPaise,
        currency: 'INR',
        name: 'Streamlify',
        description,
        ...(orderId ? { order_id: orderId } : {}),
        handler: async function (response: any) {
          try {
            setLoading(true);
            await activateProSubscription('Razorpay', response?.razorpay_payment_id);
          } catch (syncErr: any) {
            setStatusError(
              syncErr?.message || 'Payment succeeded, but updating your profile failed. Please retry or contact support.'
            );
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: user?.displayName || '',
          email: user?.email || '',
          contact: user?.phoneNumber || '',
        },
        theme: { color: '#4f46e5' },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (resp: any) {
        const msg = resp?.error?.description || 'Payment was declined or cancelled.';
        setStatusError(msg);
        showToast(msg, 'error');
      });
      rzp.open();
    } catch (e: any) {
      setStatusError(e?.message || 'Unable to start Razorpay checkout right now.');
    } finally {
      setLoading(false);
    }
  };

  const isSwitchingCycleDown =
    hasActivePro && currentPlanInterval === 'yearly' && selectedPlan === 'monthly';

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[300] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl animate-fade-in-up my-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors z-10"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-7 text-center text-white">
          <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 backdrop-blur-md">
            {hasActivePro ? <Sparkles className="w-7 h-7 text-white" /> : <CreditCard className="w-7 h-7 text-white" />}
          </div>
          <h2 className="text-2xl font-bold mb-1.5">
            {hasActivePro ? 'Modify Your Pro Plan' : `Unlock ${featureName}`}
          </h2>
          <p className="text-indigo-100 text-sm">
            {hasActivePro
              ? 'Switch billing interval or extend your Streamlify Pro membership'
              : 'Upgrade to Streamlify PRO to access advanced features'}
          </p>
        </div>

        <div className="p-6">
          {hasActivePro && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-emerald-900 block">
                  Current Plan: Pro {currentPlanInterval === 'yearly' ? 'Yearly' : 'Monthly'}
                </span>
                {formattedCurrentExpiry && (
                  <span className="text-emerald-700 flex items-center mt-0.5">
                    <Calendar className="w-3 h-3 mr-1" /> Active until {formattedCurrentExpiry}
                  </span>
                )}
              </div>
              <span className="px-2 py-0.5 bg-emerald-600 text-white font-bold rounded-full text-[10px] uppercase">
                Active
              </span>
            </div>
          )}

          <div className="mb-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              Pro Plan Includes:
            </h3>
            <ul className="space-y-2">
              {[
                'Full access to Tournament Hub & Management',
                'Advanced Player & Team Stats Analytics',
                'Career Performance Insights',
                'Priority Support',
              ].map((feature, i) => (
                <li key={i} className="flex items-start">
                  <div className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center mr-2.5 shrink-0 mt-0.5">
                    <Check className="w-2.5 h-2.5 text-emerald-600 font-bold" />
                  </div>
                  <span className="text-slate-700 text-xs sm:text-sm">{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Location / Currency Badge */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-3 bg-slate-50 p-2 rounded-lg border border-slate-100">
            <span className="flex items-center gap-1 font-medium text-slate-700">
              <Globe className="w-3.5 h-3.5 text-indigo-600" /> Currency:{' '}
              <strong className="text-slate-900">
                {currencyInfo.name} ({currencyInfo.code.toUpperCase()})
              </strong>
            </span>
            <span className="text-[10px] text-slate-400">Auto-detected</span>
          </div>

          {/* Plan Selector */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <button
              type="button"
              onClick={() => {
                setSelectedPlan('monthly');
                setStatusError(null);
              }}
              className={`p-3 rounded-xl border-2 text-left transition-all relative ${
                selectedPlan === 'monthly'
                  ? 'border-indigo-600 bg-indigo-50/40 text-indigo-900'
                  : 'border-slate-200 hover:border-slate-300 text-slate-600'
              }`}
            >
              {currentPlanInterval === 'monthly' && (
                <span className="absolute -top-2.5 left-2 bg-indigo-600 text-white font-bold text-[9px] px-1.5 py-0.5 rounded-full uppercase">
                  Current
                </span>
              )}
              <div className="font-bold text-sm">Monthly Plan</div>
              <div className="text-xl font-black mt-1">
                {currencyInfo.formattedMonthly}
                <span className="text-xs font-normal text-slate-500"> / mo</span>
              </div>
              {currencyInfo.code !== 'usd' && (
                <div className="text-[10px] text-slate-400 mt-1">($2.99 USD)</div>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedPlan('yearly');
                setStatusError(null);
              }}
              className={`p-3 rounded-xl border-2 text-left transition-all relative ${
                selectedPlan === 'yearly'
                  ? 'border-indigo-600 bg-indigo-50/40 text-indigo-900'
                  : 'border-slate-200 hover:border-slate-300 text-slate-600'
              }`}
            >
              <span className="absolute -top-2.5 right-2 bg-amber-400 text-yellow-950 font-black text-[9px] px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                {currentPlanInterval === 'yearly' ? 'Current' : 'Best Value'}
              </span>
              <div className="font-bold text-sm">Yearly Plan</div>
              <div className="text-xl font-black mt-1">
                {currencyInfo.formattedYearly}
                <span className="text-xs font-normal text-slate-500"> / yr</span>
              </div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                {currencyInfo.formattedYearlyMonthlyEquivalent}
              </div>
            </button>
          </div>

          {statusError && (
            <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 text-center">
              {statusError}
            </div>
          )}

          <div className="space-y-2.5">
            {isSwitchingCycleDown && (
              <button
                type="button"
                onClick={handleSwitchRenewalCycleOnly}
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-60 text-sm"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                <span>Switch Next Renewal to Monthly (No Charge Today)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRazorpayCheckout}
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 disabled:opacity-60 text-sm"
            >
              {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
              <span>
                {loading
                  ? 'Processing...'
                  : hasActivePro
                  ? `${currentPlanInterval === selectedPlan ? 'Extend' : 'Switch & Pay'} ${selectedPlan === 'monthly' ? '₹249' : '₹2,490'} via Razorpay`
                  : `Pay ${selectedPlan === 'monthly' ? '₹249' : '₹2,490'} with Razorpay (Cards / UPI)`}
              </span>
            </button>

            {gatewayConfig.stripeConfigured ? (
              <button
                type="button"
                onClick={handleStripeCheckout}
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 transition-all flex items-center justify-center text-xs disabled:opacity-60"
              >
                {loading
                  ? 'Processing...'
                  : `Pay ${currentFormatted} with Stripe (${currencyInfo.code.toUpperCase()})`}
              </button>
            ) : (
              <div className="text-center text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg py-2 px-3">
                International Stripe checkout is not configured on this server; Razorpay supports international cards & India UPI.
              </div>
            )}
          </div>

          <p className="text-center text-[10px] text-slate-400 mt-4">
            By upgrading, you agree to our{' '}
            <a href="?page=terms" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-600">
              Terms of Service
            </a>
            ,{' '}
            <a href="?page=privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-600">
              Privacy Policy
            </a>
            , and{' '}
            <a href="?page=refund-policy" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-600">
              Refund Policy
            </a>
            . Cancel anytime.
          </p>
        </div>
      </div>
    </div>
  );
}
