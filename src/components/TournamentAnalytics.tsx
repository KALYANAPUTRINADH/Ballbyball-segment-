import React, { useState, useEffect } from 'react';
import { dbService } from '../lib/database';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

export function TournamentAnalytics({ tournamentId, sportType }: { tournamentId: any, sportType: string }) {
  const [loading, setLoading] = useState(true);
  const [matchResults, setMatchResults] = useState<any[]>([]);
  const [topPerformers, setTopPerformers] = useState<any[]>([]);
  const [teamStandings, setTeamStandings] = useState<any[]>([]);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  useEffect(() => {
    fetchAnalyticsData();
  }, [tournamentId, sportType]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const [matches, teams, stats] = await Promise.all([
        dbService.getAll('tournament_matches', { tournamentId }),
        dbService.getAll('teams'),
        dbService.getAll('player_stats'),
      ]);

      const matchList = Array.isArray(matches) ? matches : [];
      const teamList = Array.isArray(teams) ? teams : [];
      const statList = Array.isArray(stats) ? stats : [];

      let completed = 0;
      let upcoming = 0;
      let ongoing = 0;
      matchList.forEach((m: any) => {
        if (m.status === 'Completed') completed++;
        else if (m.status === 'Ongoing' || m.status === 'Live') ongoing++;
        else upcoming++;
      });

      const resultsBreakdown = [
        { name: 'Completed', value: completed },
        { name: 'Upcoming', value: upcoming },
        { name: 'Ongoing', value: ongoing },
      ].filter(item => item.value > 0);
      setMatchResults(resultsBreakdown);

      const winsByTeam: Record<string, number> = {};
      matchList.forEach((m: any) => {
        if (m.status === 'Completed' && m.winner) {
          winsByTeam[m.winner] = (winsByTeam[m.winner] || 0) + 1;
        }
      });

      const scopedTeams = teamList.filter((t: any) => !tournamentId || !t.tournamentId || String(t.tournamentId) === String(tournamentId));
      const standingsSource = scopedTeams.length > 0 ? scopedTeams : [];
      const standingsData = standingsSource
        .slice(0, 8)
        .map((t: any) => {
          const teamName = t.name || 'Team';
          const wins = Number(t.wins ?? winsByTeam[teamName] ?? 0);
          const points = Number(t.points ?? wins * 2);
          return { name: teamName, points, wins };
        })
        .sort((a, b) => b.points - a.points);
      setTeamStandings(standingsData);

      const performersData = statList
        .map((s: any) => ({
          name: s.playerName || s.name || String(s.id || '').substring(0, 8) || 'Player',
          score: sportType === 'Cricket' ? Number(s.runs || 0) : Number(s.goals || s.points || s.goals_per_game || 0),
        }))
        .filter((p) => p.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
      setTopPerformers(performersData);
    } catch (e) {
      console.error('Error fetching analytics:', e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        Loading analytics...
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      <h3 className="text-lg font-bold text-slate-800">Tournament Analytics</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5">
          <h4 className="text-sm font-semibold text-slate-600 mb-2">Match Results Summary</h4>
          {matchResults.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={matchResults}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {matchResults.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4">
              No tournament matches scheduled or completed yet.
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5">
          <h4 className="text-sm font-semibold text-slate-600 mb-2">Top Performers ({sportType === 'Cricket' ? 'Runs' : 'Score'})</h4>
          {topPerformers.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topPerformers} margin={{ top: 5, right: 30, left: 20, bottom: 5 }} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={80} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="score" fill="#00C49F" name="Score" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4">
              No player statistics recorded yet.
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 md:col-span-2">
          <h4 className="text-sm font-semibold text-slate-600 mb-2">Team Standings</h4>
          {teamStandings.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={teamStandings} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="points" stroke="#8884d8" activeDot={{ r: 8 }} name="Points" />
                  <Line type="monotone" dataKey="wins" stroke="#82ca9d" name="Wins" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4">
              No team standings recorded for this tournament yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
