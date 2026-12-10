import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useEffect, useState } from 'react';

type LeaderboardEntry = {
  teamName?: string;
  totalPoints?: number;
  rank?: number;
};

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => {
        if (active) setLeaderboard(data.leaderboard);
      })
      .catch((requestError: Error) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      {loading && <p role="status">Loading leaderboard...</p>}
      {!loading && error && <p role="alert">Unable to load leaderboard: {error}</p>}
      {!loading && !error && leaderboard.length === 0 && <p>No leaderboard rankings</p>}
      {!loading && !error && leaderboard.map((entry, index) => (
        <p key={`${entry.teamName ?? 'team'}-${index}`}>
          {entry.rank !== undefined ? `${entry.rank}. ` : ''}{entry.teamName ?? 'Team'}
          {entry.totalPoints !== undefined ? ` - ${entry.totalPoints}` : ''}
        </p>
      ))}
    </CapabilityCard>
  );
}
