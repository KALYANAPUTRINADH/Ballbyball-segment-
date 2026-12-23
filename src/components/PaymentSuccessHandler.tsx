import React, { useEffect } from 'react';
import { useToast } from './ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { dbService } from '../lib/database';

export function PaymentSuccessHandler() {
  const { showToast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const isSuccessParam =
      urlParams.get('success') === 'true' || urlParams.get('payment') === 'success';
    const isSuccessPath = window.location.pathname === '/success';

    if (!isSuccessParam && !isSuccessPath) return;

    const dedupKey = `payment_handled_${window.location.search}`;
    if (sessionStorage.getItem(dedupKey)) return;

    if (!user?.uid) {
      // Wait for auth to settle if returning from redirect
      return;
    }

    sessionStorage.setItem(dedupKey, '1');
    const planParam = urlParams.get('plan') === 'yearly' ? 'yearly' : 'monthly';
    const rawAmount = urlParams.get('amount');
    const paidAmount = rawAmount ? parseFloat(rawAmount) : planParam === 'yearly' ? 29.9 : 2.99;
    const currencyParam = (urlParams.get('currency') || 'USD').toUpperCase();
    const providerParam = urlParams.get('provider') || 'Stripe';

    const expiryDate = new Date();
    if (planParam === 'yearly') {
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    } else {
      expiryDate.setMonth(expiryDate.getMonth() + 1);
    }

    const nowIso = new Date().toISOString();

    (async () => {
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
        plan_interval: planParam,
        pro_expiration_date: expiryDate.toISOString(),
        cancelled_at: null,
        payment_provider: providerParam,
        updated_at: nowIso,
      });
      await dbService.create('transactions', {
        user_id: user.uid,
        amount: Number.isFinite(paidAmount) ? paidAmount : 2.99,
        currency: currencyParam,
        status: 'completed',
        order_id: `stripe_${Date.now()}`,
        description: `Streamlify Pro ${planParam === 'yearly' ? 'Yearly' : 'Monthly'} (${providerParam})`,
        created_at: nowIso,
      });
      showToast('Payment successful! Your Pro subscription is now active.');
    })().catch((err) => {
      console.warn('Failed to sync Pro status on payment return:', err);
      showToast('Payment received, but syncing subscription status failed.', 'error');
    });

    const targetPath = window.location.pathname === '/success' ? '/' : window.location.pathname;
    window.history.replaceState({}, document.title, targetPath);
  }, [user, showToast]);

  return null;
}
