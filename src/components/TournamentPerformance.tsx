import React, { useState, useEffect } from 'react';
import { dbService } from '../lib/database';
import {
  BarChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar, ScatterChart, Scatter, ZAxis
} from 'recharts';
import {
  TrendingUp, Flame, Zap, Award, Crown, Shield, Target,
  ArrowUpRight, HelpCircle
} from 'lucide-react';

interface TournamentPerformanceProps {
  tournamentId: any;
  sportType: string;
}

export function TournamentPerformance({ tournamentId, sportType = 'Cricket' }: TournamentPerformanceProps) {
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState<string>('All Teams');

  const [teamMatrixData, setTeamMatrixData] = useState<any[]>([]);
  const [playerEfficiencyData, setPlayerEfficiencyData] = useState<any[]>([]);
  const [scoringVelocityData, setScoringVelocityData] = useState<any[]>([]);
  const [dismissalDistribution, setDismissalDistribution] = useState<any[]>([]);
  const [insights, setInsights] = useState<string[]>([]);

  const COLORS = ['#d11a2a', '#1e293b', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6'];

  useEffect(() => {
    fetchPerformanceData();
  }, [tournamentId, sportType]);

  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      const [stats, teams, matches] = await Promise.all([
        dbService.getAll('player_stats'),
        dbService.getAll('teams'),
        dbService.getAll('tournament_matches', tournamentId ? { tournamentId } : undefined),
      ]);

      const teamList = Array.isArray(teams) ? teams : [];
      const statList = Array.isArray(stats) ? stats : [];
      const matchList = Array.isArray(matches) ? matches : [];

      const processedTeams = teamList
        .filter((t: any) => !tournamentId || !t.tournamentId || String(t.tournamentId) === String(tournamentId))
        .filter((t: any) => t.batting || t.bowling || t.fielding || t.consistency)
        .map((t: any) => ({
          name: t.name || 'Unnamed Team',
          batting: Number(t.batting || 0),
          bowling: Number(t.bowling || 0),
          fielding: Number(t.fielding || 0),
          depth: Number(t.depth || 0),
          consistency: Number(t.consistency || 0),
        }));
      setTeamMatrixData(processedTeams);

      // Build scoring velocity from real match deliveries if present
      const phaseBuckets: Record<string, Record<string, number>> = {};
      const dismissalCounts: Record<string, number> = {};

      matchList.forEach((m: any) => {
        const deliveries = Array.isArray(m.deliveries) ? m.deliveries : [];
        const teamLabel = m.teamA || m.team_a || 'Match';
        deliveries.forEach((d: any) => {
          if (sportType === 'Cricket') {
            const ov = Number(d.over ?? 0);
            const stage = ov < 6 ? 'Powerplay (1-6 Ov)' : ov < 15 ? 'Middle (7-15 Ov)' : 'Death (16-20 Ov)';
            phaseBuckets[stage] = phaseBuckets[stage] || {};
            phaseBuckets[stage][teamLabel] = (phaseBuckets[stage][teamLabel] || 0) + Number(d.runs ?? 0);
            if (d.wicket) {
              const mode = d.dismissalType || 'Wicket';
              dismissalCounts[mode] = (dismissalCounts[mode] || 0) + 1;
            }
          }
        });
      });

      const velocityArr = Object.entries(phaseBuckets).map(([stage, teamScores]) => ({ stage, ...teamScores }));
      setScoringVelocityData(velocityArr);

      const dismissalArr = Object.entries(dismissalCounts).map(([name, value]) => ({ name, value }));
      setDismissalDistribution(dismissalArr);

      const players = statList
        .filter((s: any) => (Number(s.runs || 0) > 0 || Number(s.matches || 0) > 0))
        .map((s: any) => {
          const runs = Number(s.runs || 0);
          const matchesPlayed = Number(s.matches || 1);
          const avg = Number(s.average ?? (matchesPlayed > 0 ? (runs / matchesPlayed).toFixed(1) : 0));
          const sr = Number(s.strike_rate ?? s.strikeRate ?? 0);
          return {
            name: s.playerName || s.name || String(s.id || '').substring(0, 8) || 'Player',
            avg,
            sr,
            impact: Math.round((avg * 1.5) + (sr * 0.8)),
            team: s.teamName || 'Unassigned',
          };
        });
      setPlayerEfficiencyData(players);

      const generatedInsights: string[] = [];
      if (players.length > 0) {
        const top = [...players].sort((a, b) => b.impact - a.impact)[0];
        generatedInsights.push(
          `${top.name} (${top.team}) leads recorded impact with an average of ${top.avg} and strike rate of ${top.sr}.`
        );
      }
      if (dismissalArr.length > 0) {
        const topDismissal = [...dismissalArr].sort((a, b) => b.value - a.value)[0];
        generatedInsights.push(`Most frequent recorded dismissal mode in logged deliveries: ${topDismissal.name} (${topDismissal.value}).`);
      }
      if (matchList.length > 0) {
        generatedInsights.push(`${matchList.length} tournament match record(s) loaded from Firestore.`);
      }
      if (generatedInsights.length === 0) {
        generatedInsights.push('Record tournament matches and player statistics to unlock live tactical insights.');
      }
      setInsights(generatedInsights);
    } catch (e) {
      console.warn('Failed to process performance metrics:', e);
    } finally {
      setLoading(false);
    }
  };

  const filteredPlayers = selectedTeam === 'All Teams'
    ? playerEfficiencyData
    : playerEfficiencyData.filter(p => p.team === selectedTeam);

  const getTeamList = () => {
    const teams = new Set(playerEfficiencyData.map(p => p.team));
    return ['All Teams', ...Array.from(teams)];
  };

  const topMvp = playerEfficiencyData.length > 0
    ? Math.max(...playerEfficiencyData.map(p => p.impact)).toFixed(1)
    : '--';

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="w-10 h-10 border-4 border-[#d11a2a] border-t-transparent rounded-full animate-spin"></div>
        <span className="ml-3 text-slate-600 font-medium">Loading Performance Analytics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 rounded-xl p-6 text-white border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-amber-500 text-slate-900 font-extrabold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center">
                <Crown className="w-3 h-3 mr-1 fill-slate-900" /> Pro Features
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {tournamentId ? `Tournament #${tournamentId}` : 'All Recorded Tournaments'}
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight mt-1">Tournament Performance Analytics</h2>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Team indices, scoring velocity, and player contribution matrices derived from saved match records.
            </p>
          </div>
          <div className="mt-4 md:mt-0 flex space-x-2">
            <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-3 text-center min-w-[100px]">
              <span className="text-slate-400 text-[10px] block font-mono uppercase">Players</span>
              <span className="text-lg font-bold text-white font-mono flex items-center justify-center">
                <TrendingUp className="w-4 h-4 mr-1 text-emerald-500" /> {playerEfficiencyData.length}
              </span>
            </div>
            <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-3 text-center min-w-[100px]">
              <span className="text-slate-400 text-[10px] block font-mono uppercase">Top Impact</span>
              <span className="text-lg font-bold text-amber-500 font-mono">{topMvp}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-bold text-slate-900 flex items-center">
                <Shield className="w-4 h-4 mr-2 text-[#d11a2a]" /> Tactical Team Fingerprints
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Recorded team capability metrics</p>
            </div>
          </div>
          {teamMatrixData.length > 0 ? (
            <div className="h-72 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={teamMatrixData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} />
                  <Radar name="Batting Index" dataKey="batting" stroke="#d11a2a" fill="#d11a2a" fillOpacity={0.15} />
                  <Radar name="Bowling Index" dataKey="bowling" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.15} />
                  <Radar name="Consistency" dataKey="consistency" stroke="#10b981" fill="#10b981" fillOpacity={0.15} />
                  <Tooltip />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4">
              No team capability ratings recorded yet.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-bold text-slate-900 flex items-center">
                <Flame className="w-4 h-4 mr-2 text-amber-500" /> Scoring Velocity Matrix
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {sportType === 'Cricket' ? 'Runs scored by match phase from ball-by-ball logs' : 'Scoring tempo over match periods'}
              </p>
            </div>
          </div>
          {scoringVelocityData.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={scoringVelocityData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="stage" tick={{ fill: '#64748b', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                  <Tooltip />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                  {Object.keys(scoringVelocityData[0] || {})
                    .filter(k => k !== 'stage')
                    .slice(0, 3)
                    .map((teamKey, idx) => (
                      <Area
                        key={teamKey}
                        type="monotone"
                        dataKey={teamKey}
                        stroke={COLORS[idx % COLORS.length]}
                        fill={COLORS[idx % COLORS.length]}
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                    ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4">
              Log ball-by-ball deliveries in tournament matches to plot phase velocity.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h3 className="font-bold text-slate-900 flex items-center">
                <Award className="w-4 h-4 mr-2 text-indigo-500" /> Player MVP Efficiency Quadrant
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {sportType === 'Cricket' ? 'Strike Rate vs Average mapping from saved player profiles.' : 'Contribution metrics from saved player records.'}
              </p>
            </div>
            <div className="flex items-center space-x-2 self-start sm:self-center">
              <span className="text-xs font-semibold text-slate-500 font-mono">Team:</span>
              <select
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#d11a2a]"
              >
                {getTeamList().map(team => (
                  <option key={team} value={team}>{team}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredPlayers.length > 0 ? (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-2 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" dataKey="avg" name="Average" tick={{ fill: '#64748b', fontSize: 10 }} />
                    <YAxis type="number" dataKey="sr" name="Strike Rate" unit="%" tick={{ fill: '#64748b', fontSize: 10 }} />
                    <ZAxis type="number" dataKey="impact" range={[50, 400]} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter name="Players" data={filteredPlayers} fill="#d11a2a">
                      {filteredPlayers.map((entry, index) => {
                        const teamIndex = teamMatrixData.findIndex(t => t.name === entry.team);
                        const color = teamIndex !== -1 ? COLORS[teamIndex % COLORS.length] : '#10b981';
                        return <Cell key={`cell-${index}`} fill={color} />;
                      })}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center">
                    <Zap className="w-3.5 h-3.5 mr-1 text-amber-500" /> High-Impact Performers
                  </h4>
                  <div className="space-y-3">
                    {[...filteredPlayers]
                      .sort((a, b) => b.impact - a.impact)
                      .slice(0, 3)
                      .map((p, i) => (
                        <div key={`${p.name}-${i}`} className="flex items-center justify-between border-b border-slate-200/60 pb-2 last:border-0 last:pb-0">
                          <div className="flex items-center space-x-2">
                            <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                              {i + 1}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-slate-900">{p.name}</p>
                              <p className="text-[10px] text-slate-500 font-mono">{p.team}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-black text-[#d11a2a] font-mono">{p.impact}</span>
                            <span className="text-[9px] block text-slate-400 font-mono">IMP index</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-start space-x-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>Impact score combines recorded batting average and strike rate.</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4">
              No saved player statistics available for this quadrant yet.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-bold text-slate-900 flex items-center">
                <Target className="w-4 h-4 mr-2 text-red-500" /> Dismissal Breakdown
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Recorded wicket types across tournament matches</p>
            </div>
          </div>
          {dismissalDistribution.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dismissalDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {dismissalDistribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4">
              No dismissals logged in tournament matches yet.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center">
                  <Crown className="w-4 h-4 mr-2 text-amber-500" /> Tactical Insights
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Derived directly from recorded match &amp; player telemetry</p>
              </div>
            </div>
            <div className="space-y-3">
              {insights.map((insight, idx) => (
                <div key={idx} className="flex items-start space-x-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="w-6 h-6 rounded-full bg-red-50 border border-red-100 flex items-center justify-center text-red-600 font-mono text-xs font-bold shrink-0">
                    {idx + 1}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed font-semibold">{insight}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500">
            <span>Streamlify Match Telemetry</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
