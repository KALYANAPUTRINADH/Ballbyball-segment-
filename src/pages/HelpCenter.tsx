import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Radio,
  Trophy,
  CreditCard,
  UserCheck,
  Mail,
  ArrowLeft,
  CheckCircle2,
  BookOpen,
  Sparkles,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Clock,
  FileText,
  Trash2,
  AlertCircle,
  Send
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../contexts/AuthContext';
import { dbService } from '../lib/database';

interface FAQItem {
  id: string;
  category: 'scoring' | 'streaming' | 'store' | 'billing' | 'tournament' | 'account';
  question: string;
  answer: string;
}

const FAQ_DATA: FAQItem[] = [
  // Multi-Sport Scoring
  {
    id: 'sc-1',
    category: 'scoring',
    question: 'How do I start scoring a live match across different sports?',
    answer:
      'Open "Start A Match" from the menu, choose your sport (Cricket, Football, Basketball, Tennis, Badminton, Pickleball, Volleyball, Hockey, Table Tennis, and more), enter the participating teams, and launch scoring. Streamlify automatically loads sport-specific score controls, periods or overs, and real-time player statistics.'
  },
  {
    id: 'sc-2',
    category: 'scoring',
    question: 'Can I undo an accidental ball, goal, or point entry?',
    answer:
      'Yes. Click the Undo control inside the Live Scoring workspace at any time to step backward cleanly without corrupting player stats, deliveries, or broadcast overlays.'
  },
  {
    id: 'sc-3',
    category: 'scoring',
    question: 'How do player stats and leaderboards stay synchronized?',
    answer:
      'Every match event updates player tallies (runs, wickets, strike rate, goals, assists, points, sets won) directly in Firestore so leaderboards, player cards, and Pro Analytics reflect verified match activity.'
  },
  {
    id: 'sc-4',
    category: 'scoring',
    question: 'Can another scorer take over scoring mid-match?',
    answer:
      'Yes. Match owners can transfer active scoring permissions from inside Live Scoring so organizers or assistant scorers can continue updating the live feed without interrupting viewers.'
  },

  // OBS & Live Streaming
  {
    id: 'st-1',
    category: 'streaming',
    question: 'How do I connect Streamlify scoreboards to OBS or vMix?',
    answer:
      'Open Streaming Setup or OBS Live Stream, select your active match, and copy the overlay URL. Add it as a Browser Source (1920x1080) inside OBS Studio or vMix so score updates render transparently over your camera feed.'
  },
  {
    id: 'st-2',
    category: 'streaming',
    question: 'Why does my OBS overlay lag or stop updating?',
    answer:
      'Verify that the match ID in your Browser Source URL matches the active match being scored and confirm both devices have active network connectivity. Refreshing the OBS Browser Source cache reconnects the live listener immediately.'
  },
  {
    id: 'st-3',
    category: 'streaming',
    question: 'Can I broadcast directly from a phone or webcam without OBS?',
    answer:
      'Yes. Use the built-in camera and screen-capture streaming workflow inside Live Scoring or Match Streamer with integrated WebRTC peer viewing and transparent score overlays.'
  },

  // Sports Store, Direct Bank & QR Payments
  {
    id: 'sr-1',
    category: 'store',
    question: 'Which sports are covered in the Streamlify Gear Store?',
    answer:
      'The Store stocks equipment, footwear, apparel, nets, tables, and accessories across outdoor and indoor sports—including Cricket, Football, Basketball, Tennis, Badminton, Table Tennis, Pickleball, Volleyball, Hockey, and Chess—with side-by-side product comparison and sport/category filters.'
  },
  {
    id: 'sr-2',
    category: 'store',
    question: 'How do Direct Bank Transfers and Payment QR Codes work at checkout?',
    answer:
      'At checkout, you can pay with Stripe, Razorpay, Saved Cards, or select Direct Bank Transfer / Payment QR. You will see the seller’s active receiving bank details (or merchant UPI / PayPal QR code) right on the final checkout screen so you can scan or transfer directly and record your transaction reference.'
  },
  {
    id: 'sr-3',
    category: 'store',
    question: 'Who can leave product reviews or get out-of-stock alerts?',
    answer:
      'Verified buyers with completed orders can submit star ratings and written reviews on purchased gear. For out-of-stock products, tap "Notify Me" to register an email restock alert tracked in the Store Admin dashboard.'
  },

  // Pro Plan & Billing
  {
    id: 'bl-1',
    category: 'billing',
    question: 'What does Streamlify Pro cost and what does it include?',
    answer:
      'Streamlify Pro is $2.99/month or $29.90/year (with localized currency support including ₹249/month or ₹2,490/year via Razorpay). It unlocks Tournament Hub management, Pro Dashboard telemetry, My Performance analytics, and priority broadcast controls.'
  },
  {
    id: 'bl-2',
    category: 'billing',
    question: 'What payment options can I use to upgrade to Pro?',
    answer:
      'Pro upgrades support Stripe (international cards, Apple Pay, Google Pay) and Razorpay (UPI, Netbanking, cards in India) when configured on the deployment.'
  },
  {
    id: 'bl-3',
    category: 'billing',
    question: 'How do I cancel Pro or request a refund?',
    answer:
      'Open Profile > Subscription & Billing to modify or cancel your plan anytime. For refund eligibility and timelines, review our Refund Policy or submit a billing support ticket below.'
  },

  // Tournaments & Standings
  {
    id: 'tr-1',
    category: 'tournament',
    question: 'How do I organize a tournament or league table?',
    answer:
      'Open Tournament Hub (Pro & Admin), create a tournament with your sport and format (League or Knockout), add teams, schedule fixtures, and track automatically updated standings.'
  },
  {
    id: 'tr-2',
    category: 'tournament',
    question: 'How are Cricket Net Run Rate (NRR) and points calculated?',
    answer:
      'Standings update from completed match results stored in Firestore. Wins award match points while Cricket Net Run Rate compares runs scored per over faced against runs conceded per over bowled.'
  },

  // Account & Privacy
  {
    id: 'ac-1',
    category: 'account',
    question: 'How do I edit my profile details or manage privacy preferences?',
    answer:
      'Open Profile > Edit to update your display name, role, date of birth, or public visibility. To reset location or cookie preferences, select Privacy & Cookies in Profile or More.'
  },
  {
    id: 'ac-2',
    category: 'account',
    question: 'How do I permanently delete my Streamlify account?',
    answer:
      'Open Profile and click "Delete Profile" inside your account view, or email support@streamlify.in from your registered contact address referencing our Account Deletion Policy.'
  }
];

const CATEGORIES = [
  { id: 'all', label: 'All Topics', icon: HelpCircle },
  { id: 'scoring', label: 'Live Scoring', icon: Trophy },
  { id: 'streaming', label: 'Streaming & OBS', icon: Radio },
  { id: 'store', label: 'Gear Store & Pay', icon: ShoppingBag },
  { id: 'billing', label: 'Pro & Billing', icon: CreditCard },
  { id: 'tournament', label: 'Tournaments', icon: Sparkles },
  { id: 'account', label: 'Account & Privacy', icon: UserCheck }
] as const;

export default function HelpCenter({ setFullScreenView }: { setFullScreenView?: (view: string | null) => void }) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>('sc-1');

  // Support Ticket Form State
  const [ticketCategory, setTicketCategory] = useState<string>('scoring');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedTicketNumber, setSubmittedTicketNumber] = useState<string | null>(null);
  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  useEffect(() => {
    if (user?.email && !contactEmail) {
      setContactEmail(user.email);
    }
  }, [user?.email]);

  useEffect(() => {
    if (!user?.uid) {
      setMyTickets([]);
      return;
    }
    setLoadingTickets(true);
    const unsub = dbService.subscribe(
      'support_tickets',
      { user_id: user.uid },
      (items) => {
        const sorted = [...items].sort(
          (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        );
        setMyTickets(sorted);
        setLoadingTickets(false);
      }
    );
    return () => unsub();
  }, [user?.uid]);

  const handleBack = () => {
    if (setFullScreenView) {
      setFullScreenView(null);
    } else if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('page')) {
      window.location.href = '/';
    } else if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/';
    }
  };

  const openLegalOrPage = (viewName: string, queryPage: string) => {
    if (setFullScreenView && ['Rules Handbook', 'About Us', 'Contact'].includes(viewName)) {
      setFullScreenView(viewName);
    } else {
      window.location.href = `?page=${queryPage}`;
    }
  };

  const filteredFaqs = FAQ_DATA.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      q === '' ||
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) {
      setSubmitError('Please sign in first to submit and track a support ticket.');
      return;
    }
    const cleanSubject = contactSubject.trim();
    const cleanMessage = contactMessage.trim();
    const cleanEmail = (contactEmail || user.email || '').trim();
    if (!cleanSubject || !cleanMessage) return;

    try {
      setSubmitting(true);
      setSubmitError(null);
      const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}`;
      const now = new Date().toISOString();
      await dbService.create('support_tickets', {
        ticket_number: ticketNumber,
        user_id: user.uid,
        user_name: user.displayName || 'Streamlify Member',
        user_email: cleanEmail || 'no-email@streamlify.in',
        category: ticketCategory,
        subject: cleanSubject,
        message: cleanMessage,
        status: 'open',
        created_at: now,
        updated_at: now
      });
      setSubmittedTicketNumber(ticketNumber);
      setContactSubject('');
      setContactMessage('');
    } catch (err: any) {
      console.error('Failed to create support ticket:', err);
      setSubmitError(err?.message || 'Unable to submit ticket right now. Please email support@streamlify.in.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeCategoryLabel = CATEGORIES.find((c) => c.id === selectedCategory)?.label || 'All Topics';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* Header Bar */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={handleBack}
            className="flex items-center space-x-3 text-left focus:outline-none group"
          >
            <Logo size={28} className="text-white" />
            <span className="font-extrabold text-xl tracking-tight text-white">Streamlify</span>
            <span className="text-xs font-semibold text-slate-400 border-l border-slate-700 pl-3">
              Help Center & FAQ
            </span>
          </button>
          <button
            onClick={handleBack}
            className="flex items-center space-x-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg transition-colors border border-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to App</span>
          </button>
        </div>
      </header>

      {/* Hero Search Section */}
      <section className="bg-slate-900 text-white py-12 px-4 border-b border-slate-800">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <p className="text-xs font-bold uppercase tracking-widest text-red-400">
            Knowledge Base & Player Support
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            How can we help you today?
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Search guides for multi-sport live scoring, OBS overlays, direct bank & QR store payments, Pro billing, and account settings.
          </p>

          {/* Search Box */}
          <div className="max-w-xl mx-auto pt-1">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search (e.g. OBS overlay, QR payment, $2.99 plan, undo ball)..."
                className="w-full bg-slate-800 border border-slate-700 text-white pl-12 pr-16 py-3.5 rounded-xl text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 shadow-lg"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 rounded-lg px-2.5 py-1 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="max-w-5xl w-full mx-auto px-4 py-10 space-y-10 flex-1">
        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* FAQ Accordion List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {selectedCategory === 'all' ? 'Frequently Asked Questions' : `${activeCategoryLabel} FAQs`}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {filteredFaqs.length} {filteredFaqs.length === 1 ? 'article' : 'articles'}
              </p>
            </div>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No matching questions found</p>
              <p className="text-xs text-slate-500">
                Try a different search term or submit a support ticket below.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="border border-slate-200 rounded-xl overflow-hidden transition-colors"
                  >
                    <button
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full flex items-center justify-between p-4 text-left bg-slate-50/70 hover:bg-slate-100/80 transition-colors"
                      aria-expanded={isOpen}
                    >
                      <span className="font-semibold text-sm text-slate-900 pr-4">
                        {faq.question}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="p-4 bg-white text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Resources & Legal Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <a
            href="?page=rules"
            onClick={(e) => {
              e.preventDefault();
              openLegalOrPage('Rules Handbook', 'rules');
            }}
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex items-center space-x-3 group"
          >
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-100 transition-colors">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-xs text-slate-900">Rules Handbook</h3>
              <p className="text-[11px] text-slate-500">Official multi-sport scoring specs</p>
            </div>
          </a>

          <a
            href="?page=about"
            onClick={(e) => {
              e.preventDefault();
              openLegalOrPage('About Us', 'about');
            }}
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex items-center space-x-3 group"
          >
            <div className="p-2.5 bg-red-50 text-red-600 rounded-lg group-hover:bg-red-100 transition-colors">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-xs text-slate-900">About Streamlify</h3>
              <p className="text-[11px] text-slate-500">Platform mission & capabilities</p>
            </div>
          </a>

          <a
            href="?page=terms"
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex items-center space-x-3 group"
          >
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-100 transition-colors">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-xs text-slate-900">Terms of Service</h3>
              <p className="text-[11px] text-slate-500">Platform usage guidelines</p>
            </div>
          </a>

          <a
            href="?page=privacy"
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex items-center space-x-3 group"
          >
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-100 transition-colors">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-xs text-slate-900">Privacy Policy</h3>
              <p className="text-[11px] text-slate-500">How your data is protected</p>
            </div>
          </a>

          <a
            href="?page=refund-policy"
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex items-center space-x-3 group"
          >
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg group-hover:bg-amber-100 transition-colors">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-xs text-slate-900">Refund Policy</h3>
              <p className="text-[11px] text-slate-500">Pro & Store cancellation policy</p>
            </div>
          </a>

          <a
            href="?page=delete-account"
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition-all flex items-center space-x-3 group"
          >
            <div className="p-2.5 bg-slate-100 text-slate-600 rounded-lg group-hover:bg-slate-200 transition-colors">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-xs text-slate-900">Account Deletion</h3>
              <p className="text-[11px] text-slate-500">Steps to remove your data</p>
            </div>
          </a>
        </div>

        {/* User Support Ticket History */}
        {user && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">My Support Tickets</h2>
                <p className="text-xs text-slate-500 mt-0.5">Live status updates from the Streamlify support team</p>
              </div>
              <span className="text-xs font-bold text-slate-500">{myTickets.length} total</span>
            </div>

            {loadingTickets ? (
              <p className="text-xs text-slate-500 py-4">Loading your tickets...</p>
            ) : myTickets.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                You have not submitted any support tickets yet. Use the form below whenever you need help.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myTickets.map((ticket) => (
                  <div key={ticket.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {ticket.ticket_number || ticket.id.slice(0, 8)}
                        </span>
                        <span className="font-bold text-sm text-slate-900">{ticket.subject}</span>
                      </div>
                      <span
                        className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded ${
                          ticket.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : ticket.status === 'in_progress'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {(ticket.status || 'open').replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{ticket.message}</p>
                    {ticket.admin_reply && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700">
                        <span className="font-bold text-slate-900">Support Reply: </span>
                        {ticket.admin_reply}
                      </div>
                    )}
                    <div className="flex items-center space-x-3 text-[11px] text-slate-400">
                      <span className="flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {ticket.created_at ? new Date(ticket.created_at).toLocaleString() : 'Just now'}
                      </span>
                      <span className="capitalize">{ticket.category || 'general'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Contact Support Form Section */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
            <div className="p-3 bg-red-500/20 text-red-400 rounded-xl">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Submit a Support Request</h2>
              <p className="text-xs text-slate-400">Tickets are saved directly to your account for tracking</p>
            </div>
          </div>

          {!user ? (
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-white">Sign in to create and track support tickets</p>
              <p className="text-xs text-slate-400">
                Or email us directly at{' '}
                <a href="mailto:support@streamlify.in" className="text-red-400 hover:underline font-semibold">
                  support@streamlify.in
                </a>
                .
              </p>
              {setFullScreenView && (
                <button
                  onClick={() => setFullScreenView('Profile')}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg transition-colors"
                >
                  Sign In via Profile
                </button>
              )}
            </div>
          ) : submittedTicketNumber ? (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-6 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <h3 className="font-bold text-base text-white">
                Ticket {submittedTicketNumber} Submitted
              </h3>
              <p className="text-xs text-slate-300">
                Your support request is saved and visible under My Support Tickets above. Our team responds within 24 hours.
              </p>
              <button
                onClick={() => setSubmittedTicketNumber(null)}
                className="mt-3 text-xs font-bold text-emerald-400 hover:underline"
              >
                Submit another request
              </button>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              {submitError && (
                <div className="bg-red-500/15 border border-red-500/40 text-red-200 px-3.5 py-2.5 rounded-lg text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Topic Category
                  </label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3.5 py-2.5 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="scoring">Live Scoring</option>
                    <option value="streaming">Streaming & OBS</option>
                    <option value="store">Gear Store & Direct Payments</option>
                    <option value="billing">Pro Subscription & Billing</option>
                    <option value="tournament">Tournaments</option>
                    <option value="account">Account & Privacy</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3.5 py-2.5 rounded-lg text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Subject / Summary
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  placeholder="e.g. OBS scoreboard sync or bank transfer verification"
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3.5 py-2.5 rounded-lg text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Message / Details
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Describe what happened, the sport or order number involved, and how we can assist..."
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3.5 py-2.5 rounded-lg text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div className="flex items-center space-x-2 text-slate-400 text-xs">
                  <Mail className="w-4 h-4 text-red-400" />
                  <span>
                    Direct email:{' '}
                    <a href="mailto:support@streamlify.in" className="text-red-400 hover:underline">
                      support@streamlify.in
                    </a>
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold text-xs px-6 py-2.5 rounded-lg transition-colors shadow-md inline-flex items-center justify-center space-x-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Submitting...' : 'Submit Support Ticket'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 py-6 px-4 text-center text-xs">
        <div className="max-w-5xl mx-auto space-y-2">
          <div className="flex justify-center items-center space-x-2">
            <Logo size={20} className="text-slate-400" />
            <span className="font-bold text-slate-200">Streamlify Sports Media</span>
          </div>
          <p>© {new Date().getFullYear()} Streamlify. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
