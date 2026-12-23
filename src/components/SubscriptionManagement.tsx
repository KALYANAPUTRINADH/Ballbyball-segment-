import React, { useState, useEffect } from 'react';
import { CreditCard, Calendar, Shield, X, AlertCircle, RefreshCw, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { dbService } from '../lib/database';
import { ProUpgradeModal } from './ProUpgradeModal';
import { useToast } from './ToastContext';

export function SubscriptionManagement() {
  const { user, isPro, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setProfile(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    let isMounted = true;

    dbService.get('profiles', user.uid)
      .then((data) => {
        if (isMounted) {
          setProfile(data);
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error('Error fetching profile:', error);
        if (isMounted) setLoading(false);
      });

    const unsubscribe = dbService.subscribeDoc('profiles', user.uid, (data) => {
      if (isMounted) {
        setProfile(data);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [user?.uid]);

  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const handleCancelSubscription = async () => {
    if (!user?.uid) {
      showToast('Please sign in to manage your subscription.', 'error');
      return;
    }

    try {
      setIsCancelling(true);
      const nowIso = new Date().toISOString();
      const cancelPayload = {
        subscription_status: 'cancelled',
        is_pro: false,
        pro_expiration_date: null,
        cancelled_at: nowIso,
        updated_at: nowIso
      };

      await dbService.update('profiles', user.uid, cancelPayload);
      setProfile((prev: any) => ({ ...(prev || { id: user.uid, uid: user.uid }), ...cancelPayload }));
      setShowCancelConfirm(false);
      showToast('Subscription cancelled. Pro features have been disabled.');
    } catch (error: any) {
      console.error('Error cancelling subscription:', error);
      showToast(error?.message ? `Error cancelling subscription: ${error.message}` : 'Error cancelling subscription', 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  if (loading) {
    return <div className="p-6 text-center text-slate-500 animate-pulse">Loading subscription details...</div>;
  }

  const parseBillingDate = (raw: any): Date | null => {
    if (!raw) return null;
    const d = typeof raw?.toDate === 'function'
      ? raw.toDate()
      : typeof raw?.seconds === 'number'
      ? new Date(raw.seconds * 1000)
      : new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const formatBillingDate = (raw: any): string | null => {
    const d = parseBillingDate(raw);
    return d ? d.toLocaleDateString() : null;
  };

  const expDateObj = parseBillingDate(profile?.pro_expiration_date);
  const expirationDate = expDateObj ? expDateObj.toLocaleDateString() : (isAdmin ? 'Admin Access' : 'Active');
  const cancelledDate = formatBillingDate(profile?.cancelled_at);
  const isCancelled = profile?.subscription_status === 'cancelled';
  const profileNotExpired = !expDateObj || expDateObj >= new Date();
  const profileHasPro = Boolean((profile?.is_pro === true || profile?.is_pro === 'true') && !isCancelled && profileNotExpired);
  const hasActivePro = Boolean(isPro || profileHasPro || (isAdmin && !isCancelled));
  const showCancelledState = Boolean(isCancelled && !hasActivePro);
  const planIntervalLabel =
    profile?.plan_interval === 'yearly'
      ? 'Yearly Plan'
      : profile?.plan_interval === 'monthly'
      ? 'Monthly Plan'
      : profile?.payment_provider
      ? String(profile.payment_provider)
      : null;

  const faqs = [
    {
      question: "What is included in the Streamlify Pro plan?",
      answer: "Pro unlocks our complete suite of multi-sport scoring and broadcasting tools: advanced AI match analytics, dynamic wagon-wheel overlays, customizable high-fidelity scoreboard themes for live streams across 15+ sports, tournament management, and high-bandwidth video rendering."
    },
    {
      question: "How do the $2.99/month and $29.90/year plans compare?",
      answer: "Both plans grant unrestricted access to all Pro features globally. The Monthly plan ($2.99/mo or ₹249/mo) offers maximum flexibility, while the Yearly plan ($29.90/yr or ₹2,490/yr) saves over 16% annually."
    },
    {
      question: "Can I upgrade, downgrade, or cancel at any time?",
      answer: "Yes. You can change your billing interval or cancel your subscription directly in this panel. If you cancel, your Pro features stop immediately with no further charges."
    },
    {
      question: "Is my payment information secure?",
      answer: "All Pro subscription payments are processed securely through encrypted Stripe and Razorpay gateways. Streamlify never stores raw card details on our servers."
    },
    {
      question: "Are there any hidden costs or streaming limits?",
      answer: "No. Cloud storage for match archives, broadcast overlay endpoints, and scoring sync are included under your selected plan."
    }
  ];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mt-6">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 flex items-center">
          <Shield className="w-5 h-5 mr-2 text-indigo-600" />
          Subscription & Billing
        </h2>
      </div>
      <div className="p-6 space-y-6">
        {/* Current Plan Status */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-slate-50 rounded-xl border border-slate-100">
          <div>
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Current Plan</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-2xl font-black ${hasActivePro ? 'text-indigo-600' : 'text-slate-700'}`}>
                {hasActivePro ? 'Pro Member' : 'Free Plan'}
              </span>
              {hasActivePro && (
                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200">
                  Active
                </span>
              )}
              {hasActivePro && planIntervalLabel && (
                <span className="px-2.5 py-1 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-200">
                  {planIntervalLabel}
                </span>
              )}
              {showCancelledState && (
                <span className="px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-lg border border-red-200">
                  Cancelled
                </span>
              )}
            </div>
            {hasActivePro && (
              <p className="text-sm text-slate-600 mt-2 flex items-center">
                <Calendar className="w-4 h-4 mr-1.5 text-slate-400" />
                Next billing date: <span className="font-semibold ml-1">{expirationDate}</span>
              </p>
            )}
            {!hasActivePro && (
              <p className="text-sm text-slate-600 mt-2">
                {showCancelledState
                  ? `Your subscription was cancelled${cancelledDate ? ` on ${cancelledDate}` : ''}, and Pro access has been terminated. Upgrade again to restore all premium features.`
                  : "Upgrade to Pro to unlock advanced analytics, exclusive tournaments, and more."}
              </p>
            )}
          </div>
          
          <div className="flex flex-col gap-2">
            {!hasActivePro ? (
              <button 
                onClick={() => setShowUpgradeModal(true)}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors shadow-sm whitespace-nowrap"
              >
                {isCancelled ? 'Reactivate Pro' : 'Upgrade to Pro'}
              </button>
            ) : (
              <>
                <button 
                  onClick={() => setShowUpgradeModal(true)}
                  className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Modify Plan
                </button>
                <button
                  onClick={() => setShowCancelConfirm(true)}
                  disabled={isCancelling}
                  className="px-6 py-2.5 text-red-600 hover:bg-red-50 rounded-xl font-bold text-sm transition-colors whitespace-nowrap flex items-center justify-center border border-red-200"
                >
                  {isCancelling ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : 'Cancel Subscription'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* FAQs Section */}
        <div className="border-t border-slate-100 pt-6">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center">
            <HelpCircle className="w-4 h-4 mr-2 text-indigo-500" />
            Frequently Asked Questions
          </h3>
          <div className="space-y-3" id="subscription-faqs">
            {faqs.map((faq, idx) => {
              const isExpanded = expandedFaq === idx;
              return (
                <div 
                  key={idx} 
                  className="border border-slate-100 rounded-xl overflow-hidden transition-all duration-200"
                >
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left bg-slate-50/50 hover:bg-slate-50 transition-colors focus:outline-none"
                    aria-expanded={isExpanded}
                  >
                    <span className="font-semibold text-sm text-slate-800 pr-4">{faq.question}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>
                  {isExpanded && (
                    <div className="px-5 py-4 bg-white border-t border-slate-50 text-xs leading-relaxed text-slate-600">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      
      {/* Upgrade / Modify Modal Integration */}
      <ProUpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        featureName="Subscription Management"
        onUpdated={(updated) => setProfile(updated)}
      />

      {showCancelConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[320] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-red-100 text-red-600 rounded-xl shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Cancel Pro Subscription?</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  You will lose access to Pro Analytics, Tournament Hub, and broadcast tools immediately.
                </p>
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setShowCancelConfirm(false)}
                disabled={isCancelling}
                className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Keep Pro Plan
              </button>
              <button
                onClick={handleCancelSubscription}
                disabled={isCancelling}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors flex items-center gap-1.5"
              >
                {isCancelling && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Cancellation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
