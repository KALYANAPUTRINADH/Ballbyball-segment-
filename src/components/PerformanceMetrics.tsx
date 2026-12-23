import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { TrendingUp, Activity, BarChart2, Target, PieChart as PieChartIcon } from 'lucide-react';

interface PerformanceMetricsProps {
  activeSport: string;
  playerStats?: any;
}

const COLORS = ['#4f46e5', '#ec4899', '#10b981', '#f59e0b', '#ef4444'];

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="h-56 rounded-lg border border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-center px-4">
      <BarChart2 className="w-7 h-7 text-slate-300 mb-2" />
      <p className="text-xs font-semibold text-slate-600">{message}</p>
      <p className="text-[11px] text-slate-400 mt-0.5">Save your statistics below to visualize live metrics here.</p>
    </div>
  );
}

export function PerformanceMetrics({ activeSport, playerStats }: PerformanceMetricsProps) {
  const s = playerStats || {};

  const hasCricketData =
    (s.runs || 0) > 0 ||
    (s.strike_rate || 0) > 0 ||
    (s.average || 0) > 0 ||
    (s.wickets || 0) > 0 ||
    (s.matches || 0) > 0;

  const cricketBattingData = hasCricketData
    ? [
        { metric: 'Average', value: Number(s.average || 0) },
        { metric: 'Strike Rate', value: Number(s.strike_rate || 0) },
        { metric: 'High Score', value: Number(s.highest_score || 0) },
      ]
    : [];

  const cricketBowlingData =
    (s.wickets || 0) > 0 || (s.economy || 0) > 0
      ? [{ label: 'Career', wickets: Number(s.wickets || 0), economy: Number(s.economy || 0) }]
      : [];

  const milestoneData = [
    { name: 'Runs', value: Number(s.runs || 0) },
    { name: 'Fifties (x50)', value: Number(s.fifties || 0) * 50 },
    { name: 'Hundreds (x100)', value: Number(s.hundreds || 0) * 100 },
  ].filter(d => d.value > 0);

  const footballRadarData =
    (s.goals_per_game || 0) > 0 ||
    (s.assists_per_game_fb || 0) > 0 ||
    (s.pass_accuracy || 0) > 0 ||
    (s.tackles_per_game || 0) > 0 ||
    (s.interceptions_per_game || 0) > 0
      ? [
          { name: 'Goals/G', value: Number(s.goals_per_game || 0) },
          { name: 'Assists/G', value: Number(s.assists_per_game_fb || 0) },
          { name: 'Tackles/G', value: Number(s.tackles_per_game || 0) },
          { name: 'Intercept/G', value: Number(s.interceptions_per_game || 0) },
          { name: 'Pass %', value: Number(s.pass_accuracy || 0) },
        ]
      : [];

  const basketballData =
    (s.points_per_game || 0) > 0 ||
    (s.rebounds_per_game || 0) > 0 ||
    (s.assists_per_game || 0) > 0 ||
    (s.field_goal_pct || 0) > 0
      ? [
          { metric: 'PPG', value: Number(s.points_per_game || 0) },
          { metric: 'RPG', value: Number(s.rebounds_per_game || 0) },
          { metric: 'APG', value: Number(s.assists_per_game || 0) },
          { metric: 'FG%', value: Number(s.field_goal_pct || 0) },
          { metric: '3PT%', value: Number(s.three_point_pct || 0) },
        ]
      : [];

  const tennisData =
    (s.aces || 0) > 0 || (s.win_pct || 0) > 0
      ? [
          { metric: 'Aces', value: Number(s.aces || 0) },
          { metric: 'Win %', value: Number(s.win_pct || 0) },
        ]
      : [];

  const genericData =
    activeSport === 'Volleyball'
      ? [
          { metric: 'Kills/S', value: Number(s.kills_per_set || 0) },
          { metric: 'Blocks/S', value: Number(s.blocks_per_set || 0) },
          { metric: 'Digs/S', value: Number(s.digs_per_set || 0) },
          { metric: 'Aces/S', value: Number(s.aces_per_set || 0) },
          { metric: 'Hit %', value: Number(s.hitting_pct || 0) },
        ].filter(d => d.value > 0)
      : [
          { metric: 'Matches', value: Number(s.matches || 0) },
          { metric: 'Matches Won', value: Number(s.matches_won || 0) },
        ].filter(d => d.value > 0);

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-slate-900 flex items-center">
          <BarChart2 className="w-5 h-5 mr-2 text-indigo-500" />
          {activeSport} Performance Metrics
        </h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {activeSport === 'Cricket' && (
          <>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center">
                <TrendingUp className="w-4 h-4 mr-2 text-indigo-500" /> Batting Profile
              </h4>
              {cricketBattingData.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cricketBattingData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="metric" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="value" name="Value" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChartState message="No cricket batting stats recorded yet" />
              )}
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center">
                <Target className="w-4 h-4 mr-2 text-rose-500" /> Bowling Figures
              </h4>
              {cricketBowlingData.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cricketBowlingData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="wickets" name="Wickets" fill="#ec4899" radius={[4, 4, 0, 0]} maxBarSize={48} />
                      <Bar dataKey="economy" name="Economy" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChartState message="No cricket bowling stats recorded yet" />
              )}
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
              <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center">
                <PieChartIcon className="w-4 h-4 mr-2 text-amber-500" /> Run Contribution Breakdown
              </h4>
              {milestoneData.length > 0 ? (
                <div className="h-64 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={milestoneData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {milestoneData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChartState message="No run milestones recorded yet" />
              )}
            </div>
          </>
        )}

        {activeSport === 'Football' && (
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
            <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center">
              <Activity className="w-4 h-4 mr-2 text-indigo-500" /> Football Performance Radar
            </h4>
            {footballRadarData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={footballRadarData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <PolarRadiusAxis tick={false} axisLine={false} />
                    <Radar name="Your Stats" dataKey="value" stroke="#ec4899" fill="#ec4899" fillOpacity={0.45} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChartState message="No football stats recorded yet" />
            )}
          </div>
        )}

        {activeSport === 'Basketball' && (
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
            <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center">
              <Target className="w-4 h-4 mr-2 text-indigo-500" /> Basketball Per-Game Metrics
            </h4>
            {basketballData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={basketballData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="metric" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Recorded" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChartState message="No basketball stats recorded yet" />
            )}
          </div>
        )}

        {activeSport === 'Tennis' && (
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
            <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center">
              <Activity className="w-4 h-4 mr-2 text-indigo-500" /> Tennis Match Metrics
            </h4>
            {tennisData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={tennisData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="metric" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Recorded" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChartState message="No tennis stats recorded yet" />
            )}
          </div>
        )}

        {!['Cricket', 'Football', 'Basketball', 'Tennis'].includes(activeSport) && (
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
            <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center">
              <BarChart2 className="w-4 h-4 mr-2 text-indigo-500" /> {activeSport} Recorded Metrics
            </h4>
            {genericData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={genericData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="metric" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Recorded" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChartState message={`No ${activeSport.toLowerCase()} stats recorded yet`} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
