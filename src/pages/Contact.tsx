import React, { useState } from 'react';
import { Mail, Phone, Send, MessageSquare, CheckCircle2 } from 'lucide-react';
import { useToast } from '../components/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { dbService } from '../lib/database';

export default function Contact() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [subject, setSubject] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [msg, setMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketRef, setTicketRef] = useState<string | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) return;
    if (!user?.uid) {
      showToast('Please sign in first to submit a tracked support message.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}`;
      const now = new Date().toISOString();
      await dbService.create('support_tickets', {
        ticket_number: ticketNumber,
        user_id: user.uid,
        user_name: user.displayName || 'Streamlify Member',
        user_email: (email || user.email || 'no-email@streamlify.in').trim(),
        category: 'general',
        subject: subject.trim() || 'Contact Inquiry',
        message: msg.trim(),
        status: 'open',
        created_at: now,
        updated_at: now
      });
      setTicketRef(ticketNumber);
      showToast(`Support ticket ${ticketNumber} created.`);
      setSubject('');
      setMsg('');
    } catch (err: any) {
      console.error('Failed to send message:', err);
      showToast(err?.message || 'Unable to submit message. Please email support@streamlify.in.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-8">
      <div className="text-center mt-4">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Get in Touch</h1>
        <p className="text-slate-500">Have questions about Streamlify? We're here to help.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-start space-x-4">
            <Mail className="w-6 h-6 text-[#d11a2a] shrink-0 mt-1" />
            <div>
              <h3 className="font-bold text-slate-900">Email Us</h3>
              <p className="text-sm text-slate-500 mb-1">Our support team responds within 24 hours.</p>
              <a href="mailto:support@streamlify.in" className="text-sm font-semibold text-blue-600">support@streamlify.in</a>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-start space-x-4">
            <Phone className="w-6 h-6 text-[#d11a2a] shrink-0 mt-1" />
            <div>
              <h3 className="font-bold text-slate-900">Call Us</h3>
              <p className="text-sm text-slate-500 mb-1">Mon-Fri from 9am to 6pm IST.</p>
              <a href="tel:+916305605194" className="text-sm font-semibold text-blue-600">+91 63056 05194</a>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-900 mb-4 flex items-center">
            <MessageSquare className="w-5 h-5 mr-2 text-slate-400" /> Send a Message
          </h3>
          {ticketRef ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-slate-900">Ticket {ticketRef} Created</p>
              <p className="text-xs text-slate-600">View updates anytime inside Help Center & FAQ.</p>
              <button
                onClick={() => setTicketRef(null)}
                className="text-xs font-bold text-emerald-700 hover:underline mt-1"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSend} className="space-y-3">
              <input
                type="email"
                placeholder="Your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#d11a2a]"
              />
              <input
                type="text"
                placeholder="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#d11a2a]"
              />
              <textarea
                rows={4}
                required
                placeholder="How can we help you?"
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#d11a2a] focus:ring-1 focus:ring-[#d11a2a]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-slate-900 text-white py-3 rounded-lg font-bold text-sm shadow-sm hover:bg-slate-800 disabled:opacity-60 transition-colors flex items-center justify-center"
              >
                <Send className="w-4 h-4 mr-2" /> {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
