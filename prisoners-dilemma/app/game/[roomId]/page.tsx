"use client";

import { use } from "react";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { WalletButton } from "@/components/WalletButton";
import { GameBoard } from "@/components/GameBoard";
import { addKnownPlayer } from "@/components/Leaderboard";

interface PageProps {
  params: Promise<{ roomId: string }>;
}

export default function GamePage({ params }: PageProps) {
  const { roomId: roomIdStr } = use(params);
  const roomId = BigInt(roomIdStr);

  const { address, isConnected } = useAccount();
  const router = useRouter();

  useEffect(() => {
    if (address) addKnownPlayer(address);
  }, [address]);

  if (!isConnected) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6">
        <p className="text-gray-400">Connect your wallet to play.</p>
        <WalletButton />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
        <button
          onClick={() => router.push("/")}
          className="text-gray-600 text-sm hover:text-gray-400 transition-colors"
        >
          ← Home
        </button>
        <span className="text-xs font-mono text-gray-600">
          Room #{roomIdStr}
        </span>
        <WalletButton />
      </header>

      {/* Game */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg bg-gray-900 rounded-2xl border border-gray-800 p-8">
          <GameBoard roomId={roomId} />
        </div>

        {/* Payoff reminder */}
        <div className="mt-8 text-xs text-gray-600 text-center space-y-1">
          <p>Both cooperate → +3 each &nbsp;|&nbsp; Both betray → +1 each</p>
          <p>You betray, they cooperate → you +5, they 0</p>
        </div>
      </main>
    </div>
  );
}
