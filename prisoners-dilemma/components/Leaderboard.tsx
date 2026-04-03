"use client";

import { useReadContract } from "wagmi";
import { useState, useEffect } from "react";
import {
  PRISONERS_DILEMMA_ADDRESS,
  PRISONERS_DILEMMA_ABI,
} from "@/src/constants/contracts";

// We track recently active players via localStorage to build a leaderboard list.
// A production app would use an indexer or subgraph instead.
function useKnownPlayers() {
  const [players, setPlayers] = useState<`0x${string}`[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("pd_known_players");
      if (stored) setPlayers(JSON.parse(stored));
    } catch {
      // ignore
    }
  }, []);

  return players;
}

export function addKnownPlayer(address: string) {
  try {
    const stored = localStorage.getItem("pd_known_players");
    const list: string[] = stored ? JSON.parse(stored) : [];
    if (!list.includes(address)) {
      list.push(address);
      localStorage.setItem("pd_known_players", JSON.stringify(list));
    }
  } catch {
    // ignore
  }
}

export function Leaderboard() {
  const players = useKnownPlayers();

  const { data: points } = useReadContract({
    address: PRISONERS_DILEMMA_ADDRESS,
    abi: PRISONERS_DILEMMA_ABI,
    functionName: "getPoints",
    args: [players],
    query: { enabled: players.length > 0, refetchInterval: 30_000 },
  });

  const entries = players
    .map((addr, i) => ({ addr, pts: Number(points?.[i] ?? 0n) }))
    .sort((a, b) => b.pts - a.pts)
    .slice(0, 10);

  if (entries.length === 0) {
    return (
      <p className="text-gray-500 text-sm text-center py-6">
        No games played yet. Be the first!
      </p>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="divide-y divide-gray-800">
        {entries.map((e, idx) => (
          <div
            key={e.addr}
            className="flex items-center justify-between py-3 px-2"
          >
            <div className="flex items-center gap-3">
              <span
                className={`w-6 text-center font-bold ${
                  idx === 0
                    ? "text-yellow-400"
                    : idx === 1
                    ? "text-gray-300"
                    : idx === 2
                    ? "text-amber-600"
                    : "text-gray-600"
                }`}
              >
                {idx + 1}
              </span>
              <span className="font-mono text-sm text-gray-300">
                {e.addr.slice(0, 6)}…{e.addr.slice(-4)}
              </span>
            </div>
            <span className="font-bold text-indigo-400">{e.pts} pts</span>
          </div>
        ))}
      </div>
    </div>
  );
}
