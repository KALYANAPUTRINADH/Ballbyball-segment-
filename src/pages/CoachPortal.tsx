import React, { useState, useEffect } from 'react';
import { FileText, Target, Activity, MessageSquare, Plus, Trash2, Send, Check } from 'lucide-react';
import { dbService } from '../lib/database';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/ToastContext';

interface CoachPlan {
  id: string;
  owner_id: string;
  title: string;
  sport_type?: string;
  strategy_type: 'strategy' | 'scouting';
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export default function CoachPortal() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [plans, setPlans] = useState<CoachPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [planType, setPlanType] = useState<'strategy' | 'scouting'>('strategy');
  const [sportType, setSportType] = useState('Cricket');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [showBroadcastBox, setShowBroadcastBox] = useState(false);
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const loadPlans = async () => {
    if (!user?.uid) {
      setPlans([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const rows = await dbService.getAll('coach_plans', { owner_id: user.uid });
      const sorted = (Array.isArray(rows) ? rows : []).sort((a: any, b: any) =>
        new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
      setPlans(sorted as CoachPlan[]);
    } catch (e) {
      console.warn('Failed to load coach plans:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
  }, [user?.uid]);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) {
      showToast('Please sign in to save coaching plans.');
      return;
    }
    if (!title.trim() || !notes.trim()) {
      showToast('Please enter a title and details.');
      return;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      await dbService.create('coach_plans', {
        owner_id: user.uid,
        title: title.trim().slice(0, 140),
        sport_type: sportType,
        strategy_type: planType,
        notes: notes.trim().slice(0, 2000),
        created_at: now,
        updated_at: now,
      });
      setTitle('');
      setNotes('');
      setShowCreateModal(false);
      showToast(planType === 'strategy' ? 'Tactical plan saved.' : 'Scouting report saved.');
      await loadPlans();
    } catch (err: any) {
      console.error('Failed to save coach plan:', err);
      showToast(err?.message || 'Failed to save plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlan = async (id: string) => {
    try {
      await dbService.remove('coach_plans', id);
      setPlans(prev => prev.filter(p => p.id !== id));
      showToast('Plan removed.');
    } catch (err) {
      console.error('Failed to delete coach plan:', err);
      showToast('Could not remove plan.');
    }
  };

  const handleSendTeamBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !broadcastMessage.trim()) return;
    setSendingBroadcast(true);
    try {
      await dbService.create('team_chat', {
        senderId: user.uid,
        senderName: user.displayName || user.email || 'Coach',
        message: `[Coach Broadcast] ${broadcastMessage.trim()}`,
        timestamp: Date.now(),
        createdAt: new Date().toISOString(),
      });
      setBroadcastMessage('');
      setShowBroadcastBox(false);
      showToast('Update sent to Team Chat.');
    } catch (err) {
      console.error('Broadcast error:', err);
      showToast('Unable to send team message.');
    } finally {
      setSendingBroadcast(false);
    }
  };

  const strategies = plans.filter(p => p.strategy_type === 'strategy');
  const scoutingReports = plans.filter(p => p.strategy_type === 'scouting');

  return (
    <div className="p-4 space-y-4 bg-slate-50 min-h-full pb-10">
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="font-bold text-lg text-gray-900">Tactical Adjustments</h2>
            <p className="text-sm text-gray-600">Create and manage match strategies for your squads.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlanType('strategy');
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d11a2a] text-white text-xs font-bold hover:bg-red-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> New Strategy
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="bg-blue-50/60 p-4 rounded-xl border border-blue-100">
            <Target className="text-blue-600 mb-2 w-6 h-6" />
            <div className="font-bold text-blue-900 text-sm">Active Strategies</div>
            <div className="text-xs text-blue-700 mt-1">{strategies.length} saved plan{strategies.length === 1 ? '' : 's'}</div>
          </div>
          <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-100">
            <Activity className="text-emerald-600 mb-2 w-6 h-6" />
            <div className="font-bold text-emerald-900 text-sm">Scouting Reports</div>
            <div className="text-xs text-emerald-700 mt-1">{scoutingReports.length} report{scoutingReports.length === 1 ? '' : 's'} logged</div>
          </div>
        </div>

        {strategies.length > 0 && (
          <div className="mt-4 space-y-2">
            {strategies.map(plan => (
              <div key={plan.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{plan.title}</span>
                    {plan.sport_type && (
                      <span className="text-[11px] font-semibold text-slate-500">{plan.sport_type}</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">{plan.notes}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePlan(plan.id)}
                  className="text-slate-400 hover:text-red-600 p-1 rounded"
                  title="Delete plan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileText className="text-[#d11a2a] w-5 h-5" />
            <h2 className="font-bold text-lg text-gray-900">Scouting Reports</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlanType('scouting');
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d11a2a] text-[#d11a2a] hover:bg-red-50 text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Report
          </button>
        </div>

        {loading ? (
          <div className="text-center py-6 text-sm text-gray-500">Loading scouting reports...</div>
        ) : scoutingReports.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-slate-200 rounded-lg bg-slate-50">
            <p className="text-sm text-gray-500">No scouting reports logged yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {scoutingReports.map(report => (
              <div key={report.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{report.title}</span>
                    {report.sport_type && (
                      <span className="text-[11px] font-semibold text-slate-500">{report.sport_type}</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">{report.notes}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePlan(report.id)}
                  className="text-slate-400 hover:text-red-600 p-1 rounded"
                  title="Delete report"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
        <h2 className="font-bold text-lg text-gray-900 mb-2">Team Communication</h2>
        <p className="text-sm text-gray-600 mb-4">Broadcast tactical updates directly to your squad's Team Chat.</p>
        {showBroadcastBox ? (
          <form onSubmit={handleSendTeamBroadcast} className="space-y-3">
            <textarea
              rows={3}
              value={broadcastMessage}
              onChange={(e) => setBroadcastMessage(e.target.value)}
              placeholder="Write a tactical update for the squad..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#d11a2a]"
              required
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowBroadcastBox(false)}
                className="flex-1 py-2 border border-slate-200 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sendingBroadcast || !broadcastMessage.trim()}
                className="flex-1 py-2 bg-slate-900 text-white rounded-lg font-bold text-sm hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                <Send className="w-4 h-4" /> {sendingBroadcast ? 'Sending...' : 'Send Broadcast'}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowBroadcastBox(true)}
            className="flex items-center justify-center w-full py-2.5 bg-slate-900 text-white rounded-lg font-bold text-sm hover:bg-slate-800 transition-colors"
          >
            <MessageSquare className="w-4 h-4 mr-2" /> Message Team
          </button>
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreatePlan} className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden border border-slate-200">
            <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">
                {planType === 'strategy' ? 'New Tactical Plan' : 'New Scouting Report'}
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
                Close
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Sport</label>
                <select
                  value={sportType}
                  onChange={(e) => setSportType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50"
                >
                  <option value="Cricket">Cricket</option>
                  <option value="Football">Football</option>
                  <option value="Basketball">Basketball</option>
                  <option value="Tennis">Tennis</option>
                  <option value="Badminton">Badminton</option>
                  <option value="Volleyball">Volleyball</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Title</label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={planType === 'strategy' ? 'e.g. Powerplay Bowling Plan' : 'e.g. Opponent Top Order Notes'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Notes</label>
                <textarea
                  rows={4}
                  required
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter match instructions, key matchups, or scouting observations..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2 bg-[#d11a2a] text-white rounded-lg text-sm font-bold hover:bg-red-700 inline-flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
