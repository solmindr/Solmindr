"use client";

import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { WalletButton } from "@/components/WalletButton";
import { Leaderboard } from "@/components/Leaderboard";

export default function HomePage() {
  const { isConnected } = useAccount();
  const router = useRouter();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <span className="text-xl font-black tracking-tight">⛓ Prisoner&apos;s Dilemma</span>
          <span className="text-xs text-gray-500 border border-gray-700 rounded px-1.5 py-0.5">
            Abstract Testnet
          </span>
        </div>
        <WalletButton />
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-start px-4 py-16 max-w-2xl mx-auto w-full">
        <div className="text-center space-y-4 mb-12">
          <h1 className="text-5xl font-black tracking-tight">
            Trust <span className="text-indigo-400">&</span> Betrayal
          </h1>
          <p className="text-gray-400 text-lg max-w-md mx-auto">
            A multiplayer game of game theory on-chain. Are you a cooperator or a traitor?
          </p>

          {/* Payoff matrix */}
          <div className="mt-6 inline-block text-sm border border-gray-800 rounded-xl overflow-hidden">
            <div className="grid grid-cols-3 divide-x divide-gray-800">
              <div className="p-3 bg-gray-900 text-gray-500 text-xs" />
              <div className="p-3 bg-gray-900 text-center text-xs text-gray-400 font-semibold">🤝 Cooperate</div>
              <div className="p-3 bg-gray-900 text-center text-xs text-gray-400 font-semibold">🗡️ Betray</div>
            </div>
            <div className="grid grid-cols-3 divide-x divide-gray-800 border-t border-gray-800">
              <div className="p-3 bg-gray-900 text-xs text-gray-400 font-semibold">🤝 Cooperate</div>
              <div className="p-3 text-center text-emerald-400 font-bold">+3 / +3</div>
              <div className="p-3 text-center"><span className="text-red-400">0</span> / <span className="text-indigo-400">+5</span></div>
            </div>
            <div className="grid grid-cols-3 divide-x divide-gray-800 border-t border-gray-800">
              <div className="p-3 bg-gray-900 text-xs text-gray-400 font-semibold">🗡️ Betray</div>
              <div className="p-3 text-center"><span className="text-indigo-400">+5</span> / <span className="text-red-400">0</span></div>
              <div className="p-3 text-center text-yellow-600 font-bold">+1 / +1</div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mb-16">
          {isConnected ? (
            <button
              onClick={() => router.push("/match")}
              className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-black text-xl transition-colors shadow-lg shadow-indigo-900/50"
            >
              Find Opponent
            </button>
          ) : (
            <div className="text-center space-y-3">
              <p className="text-gray-500 text-sm">Connect your wallet to play</p>
              <WalletButton />
            </div>
          )}
        </div>

        {/* Leaderboard */}
        <div className="w-full">
          <h2 className="text-lg font-bold text-center mb-4 text-gray-300">
            🏆 Leaderboard
          </h2>
          <Leaderboard />
        </div>
      </main>
    </div>
  );
}
