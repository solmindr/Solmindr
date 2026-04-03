"use client";

import { useAccount } from "wagmi";
import { useState, useEffect } from "react";
import { ChoiceButtons, type Choice } from "./ChoiceButtons";
import { useGameState } from "@/hooks/useGameState";

// Choice enum values matching the contract
const CHOICE_COOPERATE = 1;
const CHOICE_BETRAY = 2;

function choiceLabel(c: number) {
  if (c === CHOICE_COOPERATE) return "🤝 Cooperate";
  if (c === CHOICE_BETRAY) return "🗡️ Betray";
  return "—";
}

function shortAddr(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function CountdownTimer({ deadline }: { deadline: number }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const update = () => {
      const now = Math.floor(Date.now() / 1000);
      setRemaining(Math.max(0, deadline - now));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  if (deadline === 0) return null;

  return (
    <div
      className={`text-sm font-mono ${
        remaining < 15 ? "text-red-400 animate-pulse" : "text-gray-400"
      }`}
    >
      ⏱ {remaining}s to reveal
    </div>
  );
}

interface GameBoardProps {
  roomId: bigint;
}

export function GameBoard({ roomId }: GameBoardProps) {
  const { address } = useAccount();
  const {
    state,
    phase,
    isPlayerA,
    submitChoice,
    revealChoice,
    resolveRound,
    isPending,
    error,
  } = useGameState(roomId, address as `0x${string}` | undefined);

  const [pendingChoice, setPendingChoice] = useState<Choice | undefined>();

  const handleChoice = async (choice: Choice) => {
    setPendingChoice(choice);
    await submitChoice(choice);
  };

  if (!state) {
    return (
      <div className="flex justify-center items-center h-40">
        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const myScore = isPlayerA ? state.scoreA : state.scoreB;
  const opponentScore = isPlayerA ? state.scoreB : state.scoreA;
  const opponentAddr = isPlayerA ? state.playerB : state.playerA;
  const myCommitted = isPlayerA ? state.committedA : state.committedB;
  const opponentCommitted = isPlayerA ? state.committedB : state.committedA;
  const myRevealed = isPlayerA ? state.revealedA : state.revealedB;
  const opponentRevealed = isPlayerA ? state.revealedB : state.revealedA;

  // Game finished
  if (state.status === 2) {
    const result =
      myScore > opponentScore
        ? "win"
        : myScore < opponentScore
        ? "lose"
        : "draw";
    return (
      <div className="text-center space-y-6">
        <div className="text-5xl font-black">
          {result === "win" ? "🏆 Victory!" : result === "lose" ? "💀 Defeated" : "🤝 Draw"}
        </div>
        <div className="text-6xl font-mono font-bold">
          <span className="text-indigo-400">{Number(myScore)}</span>
          <span className="text-gray-600 mx-4">vs</span>
          <span className="text-gray-400">{Number(opponentScore)}</span>
        </div>
        <p className="text-gray-400">
          vs{" "}
          <span className="font-mono text-gray-300">
            {shortAddr(opponentAddr)}
          </span>
        </p>
        <a
          href="/"
          className="inline-block mt-4 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-semibold transition-colors"
        >
          Play Again
        </a>
      </div>
    );
  }

  const round = state.currentRound;
  const bothCommitted = state.committedA && state.committedB;
  const bothRevealed = state.revealedA && state.revealedB;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">
          vs{" "}
          <span className="font-mono text-gray-300">
            {shortAddr(opponentAddr)}
          </span>
        </div>
        <div className="text-sm font-semibold text-indigo-300">
          Round {round} / 5
        </div>
      </div>

      {/* Score */}
      <div className="flex justify-around text-center">
        <div>
          <div className="text-3xl font-bold text-indigo-400">
            {Number(myScore)}
          </div>
          <div className="text-xs text-gray-500 mt-1">You</div>
        </div>
        <div className="text-gray-700 font-mono self-center text-2xl">vs</div>
        <div>
          <div className="text-3xl font-bold text-gray-400">
            {Number(opponentScore)}
          </div>
          <div className="text-xs text-gray-500 mt-1">Opponent</div>
        </div>
      </div>

      {/* Round progress dots */}
      <div className="flex justify-center gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`w-3 h-3 rounded-full ${
              i < round - 1
                ? "bg-indigo-500"
                : i === round - 1
                ? "bg-indigo-300 animate-pulse"
                : "bg-gray-700"
            }`}
          />
        ))}
      </div>

      {/* Phase: commit */}
      {phase === "commit" && (
        <div className="space-y-4">
          <p className="text-center text-gray-300 font-semibold">
            Make your choice — it&apos;s sealed until both players commit.
          </p>
          <ChoiceButtons
            onChoice={handleChoice}
            disabled={myCommitted || isPending}
            selected={myCommitted ? pendingChoice : undefined}
          />
          {myCommitted && !opponentCommitted && (
            <p className="text-center text-sm text-gray-500 animate-pulse">
              Waiting for opponent to commit…
            </p>
          )}
          {opponentCommitted && !myCommitted && (
            <p className="text-center text-sm text-yellow-400">
              Opponent committed — make your choice!
            </p>
          )}
        </div>
      )}

      {/* Phase: reveal */}
      {phase === "reveal" && (
        <div className="space-y-4 text-center">
          <p className="text-gray-300 font-semibold">Both committed! Now reveal your choice.</p>
          {state.deadlineReveal > 0n && (
            <CountdownTimer deadline={Number(state.deadlineReveal)} />
          )}
          {!myRevealed && (
            <button
              onClick={() => revealChoice()}
              disabled={isPending}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-bold text-white disabled:opacity-50 transition-colors"
            >
              {isPending ? "Revealing…" : "Reveal Choice"}
            </button>
          )}
          {myRevealed && !opponentRevealed && (
            <p className="text-sm text-gray-500 animate-pulse">
              Waiting for opponent to reveal…
            </p>
          )}
        </div>
      )}

      {/* Phase: resolve — both revealed, waiting for settlement */}
      {phase === "resolve" && (
        <div className="space-y-4 text-center">
          <div className="flex justify-around text-2xl font-bold">
            <div>
              <div>{choiceLabel(isPlayerA ? Number(state.revealA) : Number(state.revealB))}</div>
              <div className="text-sm font-normal text-gray-400 mt-1">You</div>
            </div>
            <div>
              <div>{choiceLabel(isPlayerA ? Number(state.revealB) : Number(state.revealA))}</div>
              <div className="text-sm font-normal text-gray-400 mt-1">Opponent</div>
            </div>
          </div>
          <button
            onClick={() => resolveRound()}
            disabled={isPending}
            className="px-8 py-3 bg-emerald-700 hover:bg-emerald-600 rounded-lg font-bold text-white disabled:opacity-50 transition-colors"
          >
            {isPending ? "Settling…" : "Settle Round"}
          </button>
        </div>
      )}

      {/* Timeout resolve */}
      {phase === "timeout" && (
        <div className="space-y-4 text-center">
          <p className="text-red-400 font-semibold">⏰ Time&apos;s up! Claim forfeit.</p>
          <button
            onClick={() => resolveRound()}
            disabled={isPending}
            className="px-8 py-3 bg-red-700 hover:bg-red-600 rounded-lg font-bold text-white disabled:opacity-50 transition-colors"
          >
            {isPending ? "Processing…" : "Resolve Round"}
          </button>
        </div>
      )}

      {error && (
        <p className="text-center text-red-400 text-sm mt-2">{error}</p>
      )}

      {bothRevealed && !state.roundSettled && phase !== "resolve" && phase !== "timeout" && (
        <p className="text-center text-gray-500 text-sm animate-pulse">
          Round being settled…
        </p>
      )}
    </div>
  );
}
