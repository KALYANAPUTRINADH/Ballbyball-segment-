import React, { useState, useEffect } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { dbService } from '../lib/database';
import { useAuth } from '../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export function PerformanceComparison({ sport }: { sport: string }) {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [allStats, setAllStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const [data, community] = await Promise.all([
          dbService.get('player_stats', user.uid),
          dbService.getAll('player_stats')
        ]);
        if (data) setStats(data);
        if (Array.isArray(community)) setAllStats(community);
      } catch (e) {
        console.warn("Error fetching player stats", e);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [user]);

  if (loading) return <div className="flex justify-center p-4"><Loader2 className="w-6 h-6 animate-spin text-teal-600" /></div>;
  if (!user) return null;

  const avgField = (key: string) => {
    const vals = allStats.map(s => Number(s?.[key])).filter(n => Number.isFinite(n) && n > 0);
    if (vals.length === 0) return 0;
    return Number((vals.reduce((sum, n) => sum + n, 0) / vals.length).toFixed(2));
  };

  let chartData: any[] = [];
  const currentSport = sport === 'All' ? 'Cricket' : sport;

  if (currentSport === 'Cricket') {
    chartData = [
      { subject: 'Batting Avg', A: stats?.average || 0, B: avgField('average') },
      { subject: 'Strike Rate', A: stats?.strike_rate || 0, B: avgField('strike_rate') },
      { subject: 'Economy', A: stats?.economy || 0, B: avgField('economy') },
      { subject: 'Wickets', A: stats?.wickets || 0, B: avgField('wickets') },
      { subject: 'Runs', A: stats?.runs || 0, B: avgField('runs') },
    ];
  } else if (currentSport === 'Basketball') {
    chartData = [
      { subject: 'Points/G', A: stats?.points_per_game || 0, B: avgField('points_per_game') },
      { subject: 'Rebounds/G', A: stats?.rebounds_per_game || 0, B: avgField('rebounds_per_game') },
      { subject: 'Assists/G', A: stats?.assists_per_game || 0, B: avgField('assists_per_game') },
      { subject: 'FG %', A: stats?.field_goal_pct || 0, B: avgField('field_goal_pct') },
      { subject: '3PT %', A: stats?.three_point_pct || 0, B: avgField('three_point_pct') },
    ];
  } else if (currentSport === 'Football') {
    chartData = [
      { subject: 'Goals/G', A: stats?.goals_per_game || 0, B: avgField('goals_per_game') },
      { subject: 'Assists/G', A: stats?.assists_per_game_fb || 0, B: avgField('assists_per_game_fb') },
      { subject: 'Pass Acc %', A: stats?.pass_accuracy || 0, B: avgField('pass_accuracy') },
      { subject: 'Tackles/G', A: stats?.tackles_per_game || 0, B: avgField('tackles_per_game') },
      { subject: 'Interceptions', A: stats?.interceptions_per_game || 0, B: avgField('interceptions_per_game') },
    ];
  } else if (currentSport === 'Volleyball') {
    chartData = [
      { subject: 'Kills/S', A: stats?.kills_per_set || 0, B: avgField('kills_per_set') },
      { subject: 'Blocks/S', A: stats?.blocks_per_set || 0, B: avgField('blocks_per_set') },
      { subject: 'Digs/S', A: stats?.digs_per_set || 0, B: avgField('digs_per_set') },
      { subject: 'Aces/S', A: stats?.aces_per_set || 0, B: avgField('aces_per_set') },
      { subject: 'Hit %', A: stats?.hitting_pct || 0, B: avgField('hitting_pct') },
    ];
  }

  const hasAnyValues = chartData.some(item => item.A > 0 || item.B > 0);

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
      <h2 className="text-base font-bold text-gray-900 mb-1">Performance Comparison</h2>
      <p className="text-xs text-gray-500 mb-4">Your {currentSport} stats vs community average ({allStats.length} recorded profiles)</p>
      {hasAnyValues ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#4b5563', fontSize: 10 }} />
              <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} />
              <Radar name="You" dataKey="A" stroke="#0d9488" fill="#14b8a6" fillOpacity={0.5} />
              <Radar name="Community Avg" dataKey="B" stroke="#64748b" fill="#94a3b8" fillOpacity={0.3} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-44 rounded-xl border border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center text-center px-4">
          <p className="text-xs font-semibold text-gray-600">No {currentSport} benchmark stats recorded yet</p>
          <p className="text-[11px] text-gray-400 mt-0.5">Save your match stats in AI Performance Lab to compare against community records.</p>
        </div>
      )}
    </div>
  );
}
