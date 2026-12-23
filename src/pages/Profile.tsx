import { Trophy, Activity, Medal, Star, Flame, Award } from 'lucide-react';

const StatBadges = ({ stats, sport }: { stats: any, sport: string }) => {
  if (!stats) return null;
  const badges = [];
  
  if (sport === 'Cricket') {
    if ((stats.runs || 0) >= 1000) badges.push({ icon: <Flame className="w-4 h-4 text-orange-500" />, label: 'Run Machine', bg: 'bg-orange-50', text: 'text-orange-700' });
    if ((stats.highestScore || stats.highest_score || 0) >= 100) badges.push({ icon: <Star className="w-4 h-4 text-amber-500" />, label: 'Centurion', bg: 'bg-amber-50', text: 'text-amber-700' });
    if ((stats.highestScore || stats.highest_score || 0) >= 50 && (stats.highestScore || stats.highest_score || 0) < 100) badges.push({ icon: <Star className="w-4 h-4 text-amber-500" />, label: 'Half-Centurion', bg: 'bg-amber-50', text: 'text-amber-700' });
    if ((stats.wickets || 0) >= 50) badges.push({ icon: <Activity className="w-4 h-4 text-rose-500" />, label: 'Golden Arm', bg: 'bg-rose-50', text: 'text-rose-700' });
  } else if (sport === 'Football' || sport === 'Hockey') {
    if ((stats.goals || 0) >= 50) badges.push({ icon: <Flame className="w-4 h-4 text-orange-500" />, label: 'Top Scorer', bg: 'bg-orange-50', text: 'text-orange-700' });
    if ((stats.assists || 0) >= 30) badges.push({ icon: <Award className="w-4 h-4 text-blue-500" />, label: 'Playmaker', bg: 'bg-blue-50', text: 'text-blue-700' });
    if ((stats.cleanSheets || 0) >= 20) badges.push({ icon: <ShieldCheck className="w-4 h-4 text-emerald-500" />, label: 'The Wall', bg: 'bg-emerald-50', text: 'text-emerald-700' });
  } else if (sport === 'Basketball') {
    if ((stats.points || 0) >= 500) badges.push({ icon: <Flame className="w-4 h-4 text-orange-500" />, label: 'Scoring Machine', bg: 'bg-orange-50', text: 'text-orange-700' });
    if ((stats.assists || 0) >= 100) badges.push({ icon: <Award className="w-4 h-4 text-blue-500" />, label: 'Floor General', bg: 'bg-blue-50', text: 'text-blue-700' });
    if ((stats.rebounds || 0) >= 200) badges.push({ icon: <Activity className="w-4 h-4 text-emerald-500" />, label: 'Board Crasher', bg: 'bg-emerald-50', text: 'text-emerald-700' });
  } else if (sport === 'Tennis' || sport === 'Badminton' || sport === 'Pickleball' || sport === 'Table Tennis') {
    if ((stats.matches || 0) >= 50) badges.push({ icon: <Star className="w-4 h-4 text-amber-500" />, label: 'Veteran', bg: 'bg-amber-50', text: 'text-amber-700' });
    if ((stats.wins || 0) >= 25) badges.push({ icon: <Trophy className="w-4 h-4 text-yellow-500" />, label: 'Champion', bg: 'bg-yellow-50', text: 'text-yellow-700' });
  }

  if (badges.length === 0) return null;

  return (
    <div className="mt-6">
      <h3 className="text-sm font-bold text-slate-800 mb-3 uppercase tracking-wider">Career Achievements</h3>
      <div className="flex flex-wrap gap-2">
        {badges.map((badge, idx) => (
          <div key={idx} className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full ${badge.bg} ${badge.text} text-xs font-bold shadow-sm`}>
            {badge.icon}
            <span>{badge.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { MapPin, Calendar, LogOut, Phone, ShieldCheck, Loader2, User as UserIcon, FileText, ChevronRight, Bell, HelpCircle, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ProBadge } from '../components/ProBadge';
import { CountryCodeSelect } from '../components/CountryCodeSelect';
import { TermsConsentModal } from '../components/TermsConsentModal';
import { SubscriptionManagement } from '../components/SubscriptionManagement';
import { auth, requestNotificationPermission } from '../lib/firebase';
import { deleteUser } from 'firebase/auth';
import { useToast } from '../components/ToastContext';
import { dbService } from '../lib/database';
import { ExportService } from '../services/ExportService';
import { X, CreditCard, Receipt } from 'lucide-react';


import { Logo } from '../components/Logo';

interface InvoiceViewData {
  invoiceNumber: string;
  dateLabel: string;
  status: string;
  currency: string;
  paymentMethod: string;
  orderId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  lineItems: Array<{ description: string; qty: number; unitPrice: number; total: number }>;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  shippingAddress?: string;
  loadingDetails?: boolean;
}

const toValidDate = (raw: any): Date | null => {
  if (!raw) return null;
  if (typeof raw?.toDate === 'function') {
    const d = raw.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof raw?.seconds === 'number') {
    const d = new Date(raw.seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatTxCurrency = (amount: any, currency?: string): string => {
  const num = Number(amount || 0);
  const safeNum = Number.isFinite(num) ? num : 0;
  const code = String(currency || 'USD').toUpperCase();
  const symbol = code === 'INR' ? '₹' : code === 'EUR' ? '€' : code === 'GBP' ? '£' : '$';
  return `${symbol}${safeNum.toFixed(2)}`;
};

const inferPaymentMethod = (tx: any): string => {
  if (tx.payment_method) return String(tx.payment_method).toUpperCase();
  const desc = String(tx.description || '').toLowerCase();
  if (desc.includes('razorpay')) return 'Razorpay (UPI / Card)';
  if (desc.includes('stripe')) return 'Stripe Card';
  if (desc.includes('upi')) return 'UPI Transfer';
  if (desc.includes('paypal')) return 'PayPal';
  if (desc.includes('bank')) return 'Bank Transfer';
  if (desc.includes('admin')) return 'Admin Grant / Offline';
  return 'Online Payment';
};

const Profile = ({ setFullScreenView }: { setFullScreenView?: (view: string | null) => void }) => {
  const { user, logOut, signInWithGoogle, signInWithPhone, verifyOtp, isPro, isAdmin, mockPhoneLogin } = useAuth();
  const { showToast } = useToast();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [stats, setStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [dbUser, setDbUser] = useState<any>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('Batsman');
  const [editDob, setEditDob] = useState('');
  const [editIsPublic, setEditIsPublic] = useState(true);
  const [statsSport, setStatsSport] = useState('Cricket');
  const [savingEdit, setSavingEdit] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [pendingLoginAction, setPendingLoginAction] = useState<(() => void) | null>(null);
  const [isLoginMode, setIsLoginMode] = useState(true);

  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceViewData | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setTransactions([]);
      setLoadingTransactions(false);
      return;
    }

    setLoadingTransactions(true);
    let isMounted = true;

    const sortTransactions = (list: any[]) =>
      [...list].sort((a, b) => {
        const aTime = toValidDate(a.created_at)?.getTime() || 0;
        const bTime = toValidDate(b.created_at)?.getTime() || 0;
        return bTime - aTime;
      });

    dbService.getAll('transactions', { user_id: user.uid })
      .then((data) => {
        if (isMounted) {
          setTransactions(sortTransactions(Array.isArray(data) ? data : []));
          setLoadingTransactions(false);
        }
      })
      .catch((e) => {
        console.warn('Error fetching transactions', e);
        if (isMounted) setLoadingTransactions(false);
      });

    const unsubscribe = dbService.subscribe('transactions', { user_id: user.uid }, (data) => {
      if (isMounted) {
        setTransactions(sortTransactions(Array.isArray(data) ? data : []));
        setLoadingTransactions(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setDbUser(null);
      return;
    }

    let isMounted = true;
    dbService.get('profiles', user.uid)
      .then((data) => {
        if (isMounted && data) setDbUser(data);
      })
      .catch((e) => console.warn('Error fetching user profile', e));

    const unsubscribeProfile = dbService.subscribeDoc('profiles', user.uid, (data) => {
      if (isMounted && data) setDbUser(data);
    });

    const emptyStats = {
      matches: 0,
      runs: 0,
      wickets: 0,
      highest_score: 0,
      best_bowling: '-',
      average: 0,
      strike_rate: 0,
      economy: 0
    };

    let perfData: any = null;
    let playerData: any = null;

    const applyMergedStats = () => {
      if (!isMounted) return;
      if (!perfData && !playerData) {
        setStats(emptyStats);
      } else {
        setStats({
          ...emptyStats,
          ...(playerData || {}),
          ...(perfData || {}),
        });
      }
      setLoadingStats(false);
    };

    Promise.all([
      dbService.get('performance_stats', user.uid).catch(() => null),
      dbService.get('player_stats', user.uid).catch(() => null),
    ]).then(([perf, player]) => {
      perfData = perf || null;
      playerData = player || null;
      applyMergedStats();
    });

    const unsubscribePerfStats = dbService.subscribeDoc('performance_stats', user.uid, (data) => {
      perfData = data || null;
      applyMergedStats();
    });

    return () => {
      isMounted = false;
      unsubscribeProfile();
      unsubscribePerfStats();
    };
  }, [user?.uid]);

  
  const handleSaveProfile = async () => {
    if (!user) return;
    setSavingEdit(true);
    try {
      // Sync profiles table via API first (handles name and phone and server-side checks)
      const token = await user.getIdToken();
      
      await dbService.upsert('profiles', {
        id: user.uid,
        full_name: editName,
        phone: user.phoneNumber || ''
      });


      // Then update additional fields directly (or via API fallback inside dbService)
      await dbService.update('profiles', user.uid, {
        full_name: editName,
        username: editName,
        cricket_role: editRole,
        date_of_birth: editDob,
        is_public: editIsPublic,
        updated_at: new Date().toISOString()
      });

      setDbUser(prev => ({ 
        ...prev, 
        full_name: editName, 
        username: editName, 
        cricket_role: editRole,
        date_of_birth: editDob,
        is_public: editIsPublic,
        phone: user.phoneNumber, 
        email: user.email 
      }));
      setIsEditModalOpen(false);
    } catch(err) {
      console.error('Error saving profile:', err);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleOpenInvoice = async (tx: any) => {
    const parsedDate = toValidDate(tx.created_at);
    const dateLabel = parsedDate ? parsedDate.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent';
    const rawRef = String(tx.order_id || tx.id || `TX-${Date.now()}`);
    const invoiceNumber = rawRef.startsWith('INV-') ? rawRef : `INV-${rawRef.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 14).toUpperCase()}`;
    const totalNum = Number(tx.amount || 0);
    const safeTotal = Number.isFinite(totalNum) ? totalNum : 0;
    const currency = String(tx.currency || 'USD').toUpperCase();

    const baseInvoice: InvoiceViewData = {
      invoiceNumber,
      dateLabel,
      status: String(tx.status || 'completed').toUpperCase(),
      currency,
      paymentMethod: inferPaymentMethod(tx),
      orderId: tx.order_id || tx.id,
      customerName: dbUser?.full_name || dbUser?.username || user?.displayName || 'Streamlify Member',
      customerEmail: user?.email || dbUser?.email || '',
      customerPhone: user?.phoneNumber || dbUser?.phone || '',
      lineItems: [
        {
          description: tx.description || 'Streamlify Pro Subscription',
          qty: 1,
          unitPrice: safeTotal,
          total: safeTotal,
        },
      ],
      subtotal: safeTotal,
      discount: 0,
      shipping: 0,
      total: safeTotal,
      loadingDetails: Boolean(tx.order_id && user?.uid),
    };

    setSelectedInvoice(baseInvoice);

    if (tx.order_id && user?.uid) {
      try {
        const orders = await dbService.getAll('store_orders', { user_id: user.uid, order_number: tx.order_id });
        const matched = Array.isArray(orders) && orders.length > 0 ? orders[0] : null;
        if (matched && Array.isArray(matched.items) && matched.items.length > 0) {
          setSelectedInvoice((prev) => {
            if (!prev || prev.invoiceNumber !== invoiceNumber) return prev;
            return {
              ...prev,
              customerName: matched.customer_name || prev.customerName,
              customerEmail: matched.customer_email || prev.customerEmail,
              customerPhone: matched.customer_phone || prev.customerPhone,
              paymentMethod: inferPaymentMethod({ ...tx, payment_method: matched.payment_method }),
              lineItems: matched.items.map((item: any) => ({
                description: `${item.name || item.product_name || 'Store Gear'}${item.brand ? ` (${item.brand})` : ''}`,
                qty: Number(item.qty || 1),
                unitPrice: Number(item.unit_price || item.price || 0),
                total: Number(item.line_total || (Number(item.qty || 1) * Number(item.unit_price || item.price || 0))),
              })),
              subtotal: Number(matched.subtotal ?? safeTotal),
              discount: Number(matched.discount ?? 0),
              shipping: Number(matched.shipping_fee ?? 0),
              total: Number(matched.total ?? safeTotal),
              shippingAddress: matched.shipping_address || undefined,
              loadingDetails: false,
            };
          });
          return;
        }
      } catch (e) {
        console.warn('Could not load store order breakdown for invoice:', e);
      }
      setSelectedInvoice((prev) => (prev && prev.invoiceNumber === invoiceNumber ? { ...prev, loadingDetails: false } : prev));
    }
  };

  const handleDeleteProfile = async () => {
    if (!user?.uid) return;
    setSavingEdit(true);
    let authCredentialNeedsReauth = false;

    try {
      const uid = user.uid;

      // 1. Delete primary profile document first while session/auth is active
      const profileRemoved = await dbService.remove('profiles', uid);
      if (!profileRemoved) {
        throw new Error('Unable to remove your profile document. Please ensure you are signed in and try again.');
      }

      // 2. Remove related user-owned records across collections (non-blocking per secondary collection)
      const deleteOwnedCollection = async (collectionName: string, filterKey: string) => {
        const docs = await dbService.getAll(collectionName, { [filterKey]: uid });
        if (Array.isArray(docs) && docs.length > 0) {
          await Promise.allSettled(
            docs.filter((d: any) => d?.id).map((d: any) => dbService.remove(collectionName, d.id))
          );
        }
      };

      await Promise.allSettled([
        dbService.remove('performance_stats', uid),
        dbService.remove('player_stats', uid),
        dbService.remove('community_profiles', uid),
        deleteOwnedCollection('store_wishlist', 'user_id'),
        deleteOwnedCollection('store_payment_methods', 'user_id'),
        deleteOwnedCollection('store_restock_requests', 'user_id'),
        deleteOwnedCollection('support_tickets', 'user_id'),
        deleteOwnedCollection('coach_plans', 'owner_id'),
        deleteOwnedCollection('looking_posts', 'author_id'),
        deleteOwnedCollection('notifications', 'user_id'),
      ]);

      // 3. Clean user-scoped browser storage entries
      try {
        localStorage.removeItem('mock_user');
        localStorage.removeItem(`youtube_stream_key_${uid}`);
        const removeMatchingLocalList = (key: string) => {
          const raw = localStorage.getItem(key);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            localStorage.setItem(key, JSON.stringify(parsed.filter((item: any) => item?.user_id !== uid)));
          }
        };
        removeMatchingLocalList('streamlify_store_orders');
        removeMatchingLocalList('streamlify_store_saved_payments');
        removeMatchingLocalList('streamlify_store_wishlist');
      } catch {
        // ignore localStorage cleanup errors
      }

      // 4. Delete Firebase Auth account if signed in via Firebase Auth
      if (auth.currentUser && auth.currentUser.uid === uid) {
        try {
          await deleteUser(auth.currentUser);
        } catch (authErr: any) {
          if (authErr?.code === 'auth/requires-recent-login') {
            authCredentialNeedsReauth = true;
          } else {
            console.warn('Firebase Auth deleteUser skipped:', authErr);
          }
        }
      }

      // 5. Clear component state and sign out
      setDbUser(null);
      setStats(null);
      setTransactions([]);
      setSelectedInvoice(null);
      setIsEditModalOpen(false);
      setConfirmDeleteOpen(false);

      await logOut();

      if (authCredentialNeedsReauth) {
        showToast('Profile data deleted. Sign in again if you want to remove your login credential.', 'info');
      } else {
        showToast('Profile and personal data permanently deleted.');
      }
    } catch (err: any) {
      console.error('Error deleting profile:', err);
      showToast(`Failed to delete profile: ${err?.message || 'Unknown error'}`, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  
  if (!user) {
    return (
      <div className="flex flex-col h-full bg-slate-50 p-6 items-center justify-center pb-20">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <div className="flex justify-center mb-6">
            <Logo size={48} className="text-slate-900" />
          </div>
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
              {isLoginMode ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-sm text-slate-500">
              {isLoginMode ? 'Sign in using your preferred method' : 'Sign up to get started'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-xl text-xs font-semibold border border-red-100">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {/* Phone Login Form */}
            <div className="space-y-3">
              {!confirmationResult ? (
                <>
                  {!isLoginMode && (
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Display Name</label>
                      <input
                        type="text"
                        placeholder="Enter your full name"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#d11a2a] focus:ring-1 focus:ring-[#d11a2a]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Phone Number</label>
                    <div className="flex space-x-2">
                      <CountryCodeSelect value={countryCode} onChange={setCountryCode} />
                      <input
                        type="tel"
                        placeholder="99999 99999"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#d11a2a] focus:ring-1 focus:ring-[#d11a2a]"
                      />
                    </div>
                  </div>
                  
                  <div id="recaptcha-container"></div>

                  <button
                    onClick={async () => {
                      if (!phone) {
                        setError('Please enter a phone number');
                        return;
                      }
                      try {
                        setLoading(true);
                        setError('');
                        const fullPhone = countryCode + phone.replace(/\D/g, '');
                        
                        // Check user existence
                        try {
                          const existingProfiles = await dbService.getAll('profiles', { phone: fullPhone });
                          const userExists = existingProfiles && existingProfiles.length > 0;
                          
                          if (!isLoginMode && userExists) {
                            setIsLoginMode(true);
                            showToast("An account with this number already exists. Proceeding to sign in.");
                          } else if (isLoginMode && !userExists) {
                            setIsLoginMode(false);
                            showToast("No account found with this number. Please enter your name to register.");
                            setLoading(false);
                            return;
                          }
                        } catch (dbErr) {
                          console.warn("Failed to check existing profiles", dbErr);
                        }

                        const result = await signInWithPhone(fullPhone);
                        setConfirmationResult(result);
                      } catch (e: any) {
                        if (e.code === 'auth/operation-not-allowed' || e.message?.includes('SMS unable to be sent until this region enabled by the app developer')) {
                          setError('Phone authentication issue: Region not enabled. Using bypass mock login for now...');
                          setTimeout(async () => {
                            try {
                              const fullPhone = countryCode + phone.replace(/\D/g, '');
                              await mockPhoneLogin(fullPhone, username || null);
                              localStorage.setItem('terms_accepted', 'true');
                            } catch (err: any) {
                              setError(err.message || 'Fallback login failed');
                            }
                          }, 1500);
                        } else if (e.code === 'auth/too-many-requests') {
                          setError('Too many requests. Please try again later.');
                        } else {
                          setError(e.message || 'Phone login failed');
                        }
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                    className="w-full py-2.5 bg-[#d11a2a] hover:bg-red-700 text-white rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg disabled:opacity-75 flex justify-center items-center"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (isLoginMode ? 'Sign In with Phone' : 'Register with Phone')}
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Enter Verification Code</label>
                    <input
                      type="text"
                      placeholder="123456"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#d11a2a] focus:ring-1 focus:ring-[#d11a2a] tracking-widest text-center text-lg font-bold"
                    />
                  </div>

                  <button
                    onClick={async () => {
                      if (!otp) {
                        setError('Please enter the verification code');
                        return;
                      }
                      try {
                        setLoading(true);
                        setError('');
                        await verifyOtp(confirmationResult, otp, isLoginMode ? undefined : username);
                        localStorage.setItem('terms_accepted', 'true');
                      } catch (e: any) {
                        setError('Invalid verification code');
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                    className="w-full py-2.5 bg-[#d11a2a] hover:bg-red-700 text-white rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg disabled:opacity-75 flex justify-center items-center"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify Code'}
                  </button>
                  <button
                    onClick={() => {
                      setConfirmationResult(null);
                      setOtp('');
                      setError('');
                    }}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-colors mt-2"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>

          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
            <button
              type="button"
              onClick={async () => {
                try {
                  setLoading(true);
                  setError('');
                  await signInWithGoogle();
                } catch (e: any) {
                  setError(e?.message || 'Google sign-in failed');
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              className="w-full py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="mt-5 text-center">
            <button
              onClick={() => {
                setIsLoginMode(!isLoginMode);
                setError('');
              }}
              className="text-xs font-bold text-[#d11a2a] hover:underline"
            >
              {isLoginMode ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
<div className="flex items-start justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="relative">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Profile" className="w-20 h-20 rounded-full object-cover border border-slate-200 shadow-sm" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-[#d11a2a] flex items-center justify-center shadow-sm">
                  <span className="text-3xl font-bold text-white">{user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}</span>
                </div>
              )}
              <div className="flex space-x-6 mt-4">
                <div className="flex flex-col items-center">
                  <span className="text-xl font-bold text-slate-900">{dbUser?.followers_count || 0}</span>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Followers</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xl font-bold text-slate-900">{dbUser?.following_count || 0}</span>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Following</span>
                </div>
              </div>
              <div 
                onClick={() => {
                  setEditName(dbUser?.full_name || dbUser?.username || user.displayName || '');
                  setEditRole(dbUser?.cricket_role || 'Player');
                  setEditDob(dbUser?.date_of_birth || '');
                  setEditIsPublic(dbUser?.is_public !== false);
                  setIsEditModalOpen(true);
                }}
                className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-slate-900 text-white text-[10px] px-3 py-0.5 rounded-full font-bold cursor-pointer hover:bg-slate-800 shadow-sm">Edit</div>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center space-x-3">
                <span>{dbUser?.full_name || dbUser?.username || user.displayName || 'Guest User'}</span>
                {(isPro || isAdmin) && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-gradient-to-r from-amber-300 to-yellow-500 text-amber-950 border border-amber-400 shadow-sm">
                    {isAdmin && !isPro ? 'ADMIN PRO' : 'PRO'}
                  </span>
                )}
              </h1>
              {dbUser?.cricket_role && (
                <div className="flex items-center text-slate-500 text-sm mt-1 font-medium bg-slate-100 w-max px-2 py-0.5 rounded-full">
                   {dbUser.cricket_role}
                </div>
              )}
              <div className="flex items-center text-slate-500 text-sm mt-1.5 font-medium">
                <Phone size={14} className="mr-1.5 text-slate-400" /> {user.phoneNumber || 'No mobile linked'}
              </div>
              <div className="flex items-center text-slate-500 text-sm mt-1 font-medium">
                <Calendar size={14} className="mr-1.5 text-slate-400" /> Joined {new Date(user?.metadata?.creationTime || Date.now()).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </div>
            </div>
          </div>
          <div className="flex flex-col space-y-2">
            <button 
              onClick={async () => {
                try {
                  const token = await requestNotificationPermission();
                  if (token && user) {
                    await dbService.update('profiles', user.uid, { fcm_token: token });
                    if (token.startsWith('mock_token')) {
                      showToast('In-app notification preferences saved. Open in a standalone browser tab for native background push.');
                    } else {
                      showToast('Push notifications enabled successfully!');
                    }
                  } else {
                    showToast('Please grant browser notification permission to enable push alerts.', 'error');
                  }
                } catch (e) {
                  console.error(e);
                  showToast('Error enabling notifications.', 'error');
                }
              }} 
              className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors shadow-sm flex items-center justify-center"
            >
              <Bell size={16} className="mr-1.5" /> Notifications
            </button>
            <button onClick={logOut} className="bg-slate-100 text-slate-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-slate-200 transition-colors shadow-sm flex items-center justify-center">
              <LogOut size={16} className="mr-1.5" /> Logout
            </button>
          </div>
        </div>
      <div className="p-6">
        

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center">
              <Trophy className="w-5 h-5 text-teal-600 mr-2" />
              <h2 className="font-bold text-slate-800">Career Statistics</h2>
            </div>
            <select 
              value={statsSport}
              onChange={(e) => setStatsSport(e.target.value)}
              className="px-2 py-1 bg-white border border-slate-200 rounded text-xs font-medium text-slate-600 focus:outline-none focus:border-[#d11a2a]"
            >
              <option value="Cricket">Cricket</option>
              <option value="Football">Football</option>
              <option value="Basketball">Basketball</option>
              <option value="Hockey">Hockey</option>
              <option value="Tennis">Tennis</option>
              <option value="Volleyball">Volleyball</option>
              <option value="Badminton">Badminton</option>
              <option value="Table Tennis">Table Tennis</option>
              <option value="Pickleball">Pickleball</option>
            </select>
          </div>
          
          <div className="p-4">
            {!(isPro || isAdmin) ? (
              <div className="p-8 flex flex-col items-center justify-center text-center">
                <Trophy className="w-10 h-10 text-slate-300 mb-3" />
                <h2 className="text-xl font-bold text-slate-800 mb-2">Advanced Statistics Locked</h2>
                <p className="text-slate-500 text-sm mb-4">Upgrade to PRO to unlock advanced career stats, performance insights, and historical tracking.</p>
                <button 
                  onClick={() => window.dispatchEvent(new CustomEvent('openProModal', { detail: 'Career Stats' }))} 
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-6 rounded-full transition-colors text-sm shadow-md shadow-indigo-200"
                >
                  Unlock Pro
                </button>
              </div>
            ) : loadingStats ? (
              <div className="flex justify-center py-8 text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                    <Activity className="w-4 h-4 text-teal-500 mr-1.5" />
                    Matches
                  </div>
                  <div className="text-2xl font-black text-slate-800">{stats?.matches || 0}</div>
                </div>
                
                {statsSport === 'Cricket' && (
                  <>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        <Medal className="w-4 h-4 text-teal-500 mr-1.5" />
                        Runs
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.runs || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Wickets
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.wickets || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Highest Score
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.highest_score ?? stats?.highestScore ?? 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Batting Avg
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.average ?? stats?.battingAvg ?? 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Strike Rate
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.strike_rate ?? stats?.strikeRate ?? 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Economy
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.economy || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Best Bowling
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.best_bowling ?? stats?.bestBowling ?? '-'}</div>
                    </div>
                  </>
                )}
                
                {(statsSport === 'Football' || statsSport === 'Hockey') && (
                  <>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        <Medal className="w-4 h-4 text-teal-500 mr-1.5" />
                        Goals
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.goals || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Assists
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.assists || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Clean Sheets
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.cleanSheets || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Yellow Cards
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.yellowCards || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Red Cards
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.redCards || 0}</div>
                    </div>
                  </>
                )}
                
                {(statsSport === 'Basketball') && (
                  <>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        <Medal className="w-4 h-4 text-teal-500 mr-1.5" />
                        Points
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.points || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Rebounds
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.rebounds || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Assists
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.assists || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Steals
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.steals || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Blocks
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.blocks || 0}</div>
                    </div>
                  </>
                )}
                
                {(['Tennis', 'Volleyball', 'Badminton', 'Table Tennis', 'Pickleball'].includes(statsSport)) && (
                  <>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        <Medal className="w-4 h-4 text-teal-500 mr-1.5" />
                        Win Rate
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.winRate || '0%'}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Sets Won
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.setsWon || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Sets Lost
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.setsLost || 0}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-col justify-center text-center">
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-center">
                        Aces / Points
                      </div>
                      <div className="text-2xl font-black text-slate-800">{stats?.points || 0}</div>
                    </div>
                  </>
                )}              </div>
            )}
            {(isPro || isAdmin) && !loadingStats && <StatBadges stats={stats} sport={statsSport} />}
          </div>
        </div>


        <SubscriptionManagement />
        {/* Payment History Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mt-6">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center">
              <CreditCard className="w-5 h-5 mr-2 text-[#d11a2a]" />
              Payment History
            </h2>
          </div>
          <div className="p-0">
            {loadingTransactions ? (
              <div className="p-8 text-center text-slate-500 animate-pulse">Loading transactions...</div>
            ) : transactions.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {transactions.map((tx: any, idx: number) => {
                  const txDate = toValidDate(tx.created_at);
                  return (
                    <div key={tx.id || idx} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                      <div>
                        <p className="font-semibold text-slate-900">{tx.description || 'Premium Subscription'}</p>
                        <div className="flex items-center text-sm text-slate-500 mt-1 space-x-3">
                          <span className="flex items-center">
                            <Calendar className="w-3 h-3 mr-1" />
                            {txDate ? txDate.toLocaleDateString() : 'Recent'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-xs font-medium border border-emerald-100 capitalize">
                            {tx.status || 'Paid'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-2.5">
                        <div className="text-lg font-bold text-slate-900 mr-1">
                          {formatTxCurrency(tx.amount, tx.currency)}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenInvoice(tx)}
                          className="flex items-center text-sm font-medium text-[#d11a2a] hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors border border-red-100"
                        >
                          <Receipt className="w-4 h-4 mr-1.5" />
                          Invoice
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              const parsedDate = toValidDate(tx.created_at);
                              const dateLabel = parsedDate ? parsedDate.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent';
                              const rawRef = String(tx.order_id || tx.id || `TX-${Date.now()}`);
                              const invoiceNumber = rawRef.startsWith('INV-') ? rawRef : `INV-${rawRef.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 14).toUpperCase()}`;
                              const totalNum = Number(tx.amount || 0);
                              const safeTotal = Number.isFinite(totalNum) ? totalNum : 0;
                              ExportService.exportInvoiceToPDF({
                                invoiceNumber,
                                dateLabel,
                                status: String(tx.status || 'completed').toUpperCase(),
                                currency: String(tx.currency || 'USD').toUpperCase(),
                                paymentMethod: inferPaymentMethod(tx),
                                orderId: tx.order_id || tx.id,
                                customerName: dbUser?.full_name || dbUser?.username || user?.displayName || 'Streamlify Member',
                                customerEmail: user?.email || dbUser?.email || '',
                                customerPhone: user?.phoneNumber || dbUser?.phone || '',
                                lineItems: [{
                                  description: tx.description || 'Streamlify Pro Subscription',
                                  qty: 1,
                                  unitPrice: safeTotal,
                                  total: safeTotal,
                                }],
                                subtotal: safeTotal,
                                discount: 0,
                                shipping: 0,
                                total: safeTotal,
                              });
                              showToast('Invoice PDF downloaded.');
                            } catch (err: any) {
                              console.error('Invoice download error:', err);
                              showToast(err?.message ? `Failed to download invoice: ${err.message}` : 'Failed to download invoice.', 'error');
                            }
                          }}
                          className="flex items-center text-sm font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors border border-slate-200"
                          title="Download PDF Invoice"
                        >
                          <Download className="w-4 h-4 mr-1" />
                          PDF
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center">
                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3 border border-slate-100">
                  <Receipt className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-slate-500 text-sm font-medium">No transaction history found</p>
                <p className="text-slate-400 text-xs mt-1">Your past payments and invoices will appear here</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <button 
            onClick={() => setConfirmDeleteOpen(true)} 
            disabled={savingEdit}
            className="text-red-500 hover:text-red-700 font-semibold text-sm transition-colors border border-red-500 hover:bg-red-50 px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {savingEdit ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Deleting...
              </>
            ) : (
              'Delete Profile'
            )}
          </button>
        </div>

        {/* Support & Legal Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mt-6 mb-12">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900 flex items-center">
              <ShieldCheck className="w-5 h-5 mr-2 text-indigo-600" />
              Support & Legal
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            <button 
              onClick={() => {
                if (setFullScreenView) setFullScreenView('Help Center & FAQ');
                else window.location.href = "?page=help";
              }}
              className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center">
                <div className="w-8 h-8 bg-red-50 rounded-full flex items-center justify-center mr-3">
                  <HelpCircle className="w-4 h-4 text-[#d11a2a]" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">Help Center & FAQ</p>
                  <p className="text-xs text-slate-500">Search FAQs and track support tickets</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button 
              onClick={() => window.location.href = "?page=terms"}
              className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center">
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center mr-3">
                  <FileText className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">Terms & Conditions</p>
                  <p className="text-xs text-slate-500">Read our terms of service</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button 
              onClick={() => window.location.href = "?page=privacy"}
              className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center">
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center mr-3">
                  <FileText className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">Privacy Policy</p>
                  <p className="text-xs text-slate-500">How we safeguard your information</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button 
              onClick={() => window.location.href = "?page=refund-policy"}
              className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center">
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center mr-3">
                  <FileText className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">Payment & Refund Policy</p>
                  <p className="text-xs text-slate-500">Read our refund and cancellation policies</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button 
              onClick={() => window.location.href = "?page=delete-account"}
              className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center">
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center mr-3">
                  <FileText className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">Account Deletion Policy</p>
                  <p className="text-xs text-slate-500">Data deletion scope and timelines</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            
            <button 
              onClick={() => {
                localStorage.removeItem('location_tracking_accepted');
                localStorage.removeItem('location_accepted');
                window.location.reload();
              }}
              className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center">
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center mr-3">
                  <MapPin className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">Privacy & Cookies</p>
                  <p className="text-xs text-slate-500">Manage location and data preferences</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[320]">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Delete Your Profile?</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  This permanently deletes your profile, career stats, saved payment methods, wishlist items, support tickets, and signs you out. This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={savingEdit}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProfile}
                disabled={savingEdit}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5 disabled:opacity-60"
              >
                {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{savingEdit ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-[320]">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="bg-[#d11a2a] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-bold text-red-100">Streamlify Billing Invoice</p>
                  <h3 className="text-lg font-black">{selectedInvoice.invoiceNumber}</h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
                aria-label="Close invoice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Billed To</p>
                  <p className="font-bold text-slate-900 mt-1">{selectedInvoice.customerName}</p>
                  {selectedInvoice.customerEmail && (
                    <p className="text-xs text-slate-500">{selectedInvoice.customerEmail}</p>
                  )}
                  {selectedInvoice.customerPhone && (
                    <p className="text-xs text-slate-500">{selectedInvoice.customerPhone}</p>
                  )}
                  {selectedInvoice.shippingAddress && (
                    <p className="text-xs text-slate-500 mt-1">{selectedInvoice.shippingAddress}</p>
                  )}
                </div>
                <div className="text-right space-y-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" />
                    {selectedInvoice.status}
                  </span>
                  <p className="text-xs text-slate-500 pt-1">Date: <span className="font-semibold text-slate-800">{selectedInvoice.dateLabel}</span></p>
                  <p className="text-xs text-slate-500">Method: <span className="font-semibold text-slate-800">{selectedInvoice.paymentMethod}</span></p>
                  {selectedInvoice.orderId && (
                    <p className="text-[11px] text-slate-400 break-all">Ref: {selectedInvoice.orderId}</p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Itemized Details</h4>
                  {selectedInvoice.loadingDetails && (
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Loading order items...
                    </span>
                  )}
                </div>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase">
                      <tr>
                        <th className="px-3 py-2.5 font-bold">Description</th>
                        <th className="px-3 py-2.5 font-bold text-center">Qty</th>
                        <th className="px-3 py-2.5 font-bold text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedInvoice.lineItems.map((item, i) => (
                        <tr key={i} className="bg-white">
                          <td className="px-3 py-3 font-medium text-slate-800">{item.description}</td>
                          <td className="px-3 py-3 text-center text-slate-600">{item.qty}</td>
                          <td className="px-3 py-3 text-right font-semibold text-slate-900">
                            {formatTxCurrency(item.total, selectedInvoice.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>{formatTxCurrency(selectedInvoice.subtotal, selectedInvoice.currency)}</span>
                </div>
                {selectedInvoice.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span>-{formatTxCurrency(selectedInvoice.discount, selectedInvoice.currency)}</span>
                  </div>
                )}
                {selectedInvoice.shipping > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Shipping</span>
                    <span>{formatTxCurrency(selectedInvoice.shipping, selectedInvoice.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-base font-black text-slate-900">
                  <span>Total Paid</span>
                  <span>{formatTxCurrency(selectedInvoice.total, selectedInvoice.currency)}</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 bg-slate-100 transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    ExportService.exportInvoiceToPDF(selectedInvoice);
                    showToast('Invoice PDF downloaded.');
                  } catch (err: any) {
                    console.error('Invoice download failed:', err);
                    showToast(err?.message ? `Failed to download invoice: ${err.message}` : 'Failed to download invoice.', 'error');
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#d11a2a] hover:bg-red-700 transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      <TermsConsentModal 
        isOpen={showTermsModal} 
        onAccept={() => {
          setShowTermsModal(false);
          if (pendingLoginAction) {
            pendingLoginAction();
            setPendingLoginAction(null);
          }
        }}
        onDecline={() => {
          setShowTermsModal(false);
          setPendingLoginAction(null);
        }}
      />

      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-900">Edit Profile</h3>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 bg-white hover:bg-slate-100 rounded-full p-1.5 transition-colors shadow-sm border border-slate-200"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Display Name</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#d11a2a] focus:ring-1 focus:ring-[#d11a2a]"
                  placeholder="Enter your name"
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Date of Birth</label>
                <input 
                  type="date" 
                  value={editDob}
                  onChange={(e) => setEditDob(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#d11a2a] focus:ring-1 focus:ring-[#d11a2a]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Primary Sport Role</label>
                <select 
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#d11a2a] focus:ring-1 focus:ring-[#d11a2a] appearance-none"
                >
                  <optgroup label="General">
                    <option value="Player">Player</option>
                    <option value="Captain">Captain</option>
                    <option value="Coach">Coach</option>
                  </optgroup>
                  <optgroup label="Cricket">
                    <option value="Batsman">Batsman</option>
                    <option value="Bowler">Bowler</option>
                    <option value="All-Rounder">All-Rounder</option>
                    <option value="Wicket-Keeper">Wicket-Keeper</option>
                  </optgroup>
                  <optgroup label="Football / Hockey">
                    <option value="Forward">Forward</option>
                    <option value="Midfielder">Midfielder</option>
                    <option value="Defender">Defender</option>
                    <option value="Goalkeeper">Goalkeeper</option>
                  </optgroup>
                  <optgroup label="Basketball">
                    <option value="Point Guard">Point Guard</option>
                    <option value="Shooting Guard">Shooting Guard</option>
                    <option value="Small Forward">Small Forward</option>
                    <option value="Power Forward">Power Forward</option>
                    <option value="Center">Center</option>
                  </optgroup>
                  <optgroup label="Racquet Sports">
                    <option value="Singles Player">Singles Player</option>
                    <option value="Doubles Player">Doubles Player</option>
                  </optgroup>
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Public Profile</h4>
                    <p className="text-xs text-slate-500">Allow anyone to view your stats and profile.</p>
                  </div>
                  <button 
                    onClick={() => setEditIsPublic(!editIsPublic)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${editIsPublic ? 'bg-green-500' : 'bg-slate-300'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${editIsPublic ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
              </div>

              <button 
                onClick={handleSaveProfile}
                disabled={savingEdit}
                className="w-full py-3 mt-2 bg-[#d11a2a] hover:bg-red-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95 disabled:opacity-70 flex justify-center items-center"
              >
                {savingEdit ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save Profile'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setConfirmDeleteOpen(true);
                }}
                disabled={savingEdit}
                className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl font-bold text-xs transition-colors"
              >
                Delete Profile & Data
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Profile;
