"use client";

import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { WalletButton } from "@/components/WalletButton";
import { useMatchmaking } from "@/hooks/useMatchmaking";
import { addKnownPlayer } from "@/components/Leaderboard";

export default function MatchPage() {
  const { address, isConnected } = useAccount();
  const router = useRouter();
  const { matchState, startMatchmaking, isTxPending, error } = useMatchmaking(
    address as `0x${string}` | undefined
  );

  // Register player in leaderboard tracker
  useEffect(() => {
    if (address) addKnownPlayer(address);
  }, [address]);

  // Redirect when matched
  useEffect(() => {
    if (matchState.status === "matched") {
      router.push(`/game/${matchState.roomId.toString()}`);
    }
  }, [matchState, router]);

  // Auto-start matchmaking once connected
  useEffect(() => {
    if (isConnected && address && matchState.status === "idle") {
      startMatchmaking();
    }
  }, [isConnected, address, matchState.status, startMatchmaking]);

  if (!isConnected) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6">
        <p className="text-gray-400">Connect your wallet to find an opponent.</p>
        <WalletButton />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 px-4">
      <a href="/" className="text-gray-600 text-sm hover:text-gray-400 self-start absolute top-6 left-6">
        ← Back
      </a>

      <div className="text-center space-y-6">
        <h1 className="text-3xl font-black">Finding Opponent…</h1>

        {matchState.status === "joining" && (
          <div className="space-y-2">
            <Spinner />
            <p className="text-gray-500 text-sm">
              {isTxPending ? "Submitting transaction…" : "Connecting to matchmaking…"}
            </p>
          </div>
        )}

        {matchState.status === "waiting" && (
          <div className="space-y-4">
            <Spinner />
            <p className="text-gray-400">
              Waiting for opponent to join room{" "}
              <span className="font-mono text-indigo-400">
                #{matchState.roomId.toString()}
              </span>
            </p>
            <p className="text-gray-600 text-sm">Share this room ID with a friend or wait for random matchmaking.</p>
          </div>
        )}

        {matchState.status === "matched" && (
          <div className="space-y-2">
            <div className="text-4xl">🎮</div>
            <p className="text-emerald-400 font-bold">Opponent found! Entering game…</p>
          </div>
        )}

        {error && (
          <p className="text-red-400 text-sm max-w-sm">
            Error: {error}
          </p>
        )}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center">
      <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
