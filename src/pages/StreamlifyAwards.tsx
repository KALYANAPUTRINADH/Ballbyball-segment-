import React, { useState, useEffect } from 'react';
import { Award, Star, Trophy, Flame, Loader2 } from 'lucide-react';
import { dbService } from '../lib/database';

const SPORTS = ["Cricket", "Football", "Basketball", "Tennis", "Pickleball", "Hockey", "Volleyball", "Badminton", "Table Tennis"];

interface ComputedAward {
  title: string;
  name: string;
  subtitle: string;
  icon: React.ReactNode;
}

export default function StreamlifyAwards() {
  const [selectedSport, setSelectedSport] = useState('Cricket');
  const [awards, setAwards] = useState<ComputedAward[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadAwards = async () => {
      setLoading(true);
      try {
        const stats = await dbService.getAll('player_stats');
        const list = Array.isArray(stats) ? stats : [];

        const computed: ComputedAward[] = [];
        if (selectedSport === 'Cricket') {
          const topScorer = [...list]
            .filter((s: any) => Number(s.runs || 0) > 0)
            .sort((a: any, b: any) => Number(b.runs || 0) - Number(a.runs || 0))[0];
          const topBowler = [...list]
            .filter((s: any) => Number(s.wickets || 0) > 0)
            .sort((a: any, b: any) => Number(b.wickets || 0) - Number(a.wickets || 0))[0];

          if (topScorer) {
            computed.push({
              title: 'Leading Run Scorer',
              name: topScorer.playerName || topScorer.name || 'Player',
              subtitle: `${topScorer.runs} runs · ${topScorer.matches || 0} matches`,
              icon: <Star className="w-8 h-8 text-amber-500" />,
            });
          }
          if (topBowler) {
            computed.push({
              title: 'Leading Wicket Taker',
              name: topBowler.playerName || topBowler.name || 'Player',
              subtitle: `${topBowler.wickets} wickets · Econ ${topBowler.economy || 0}`,
              icon: <Flame className="w-8 h-8 text-rose-500" />,
            });
          }
        } else {
          const metricKey =
            selectedSport === 'Football' || selectedSport === 'Hockey'
              ? 'goals_per_game'
              : selectedSport === 'Basketball'
                ? 'points_per_game'
                : selectedSport === 'Tennis'
                  ? 'aces'
                  : 'matches_won';

          const topPerformer = [...list]
            .filter((s: any) => Number(s[metricKey] || 0) > 0)
            .sort((a: any, b: any) => Number(b[metricKey] || 0) - Number(a[metricKey] || 0))[0];

          if (topPerformer) {
            computed.push({
              title: `Top ${selectedSport} Performer`,
              name: topPerformer.playerName || topPerformer.name || 'Player',
              subtitle: `${topPerformer[metricKey]} recorded in ${topPerformer.matches || 0} matches`,
              icon: <Trophy className="w-8 h-8 text-amber-500" />,
            });
          }
        }

        if (mounted) {
          setAwards(computed);
        }
      } catch (e) {
        console.warn('Failed to load awards stats:', e);
        if (mounted) setAwards([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadAwards();
    return () => {
      mounted = false;
    };
  }, [selectedSport]);

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="flex space-x-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 hide-scrollbar">
        {SPORTS.map(sport => (
          <button
            key={sport}
            onClick={() => setSelectedSport(sport)}
            className={`px-4 py-2 whitespace-nowrap rounded-full font-bold text-sm transition-colors ${selectedSport === sport ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
          >
            {sport}
          </button>
        ))}
      </div>

      <div className="text-center py-12 bg-slate-900 rounded-2xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-400 via-slate-900 to-slate-900"></div>
        <Award className="w-16 h-16 mx-auto mb-4 text-amber-400 relative z-10" />
        <h1 className="text-4xl font-bold mb-3 relative z-10">Streamlify Awards 2026</h1>
        <p className="text-slate-300 relative z-10 text-lg">Celebrating verified {selectedSport} performers across live matches</p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
        </div>
      ) : awards.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {awards.map((award, i) => (
            <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center space-x-4 hover:shadow-md transition-shadow">
              <div className="p-4 bg-slate-50 rounded-full border border-slate-100">
                {award.icon}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">{award.title}</p>
                <h3 className="text-xl font-bold text-slate-900">{award.name}</h3>
                <p className="text-slate-600 font-medium text-sm">{award.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white p-10 rounded-xl shadow-sm border border-dashed border-slate-200 text-center">
          <Trophy className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No verified match stats recorded for {selectedSport} yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Honors populate automatically from official player statistics saved in Firestore.
          </p>
        </div>
      )}
    </div>
  );
}
