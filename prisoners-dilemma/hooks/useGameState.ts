"use client";

import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useCallback, useMemo, useState } from "react";
import { encodeAbiParameters, keccak256, toHex } from "viem";
import {
  PRISONERS_DILEMMA_ADDRESS,
  PRISONERS_DILEMMA_ABI,
} from "@/src/constants/contracts";

// Matches contract enum: None=0, Cooperate=1, Betray=2
const CONTRACT_CHOICE = { cooperate: 1, betray: 2 } as const;
type ChoiceStr = "cooperate" | "betray";

// Phases a round passes through from the player's perspective
type Phase = "commit" | "reveal" | "resolve" | "timeout" | "waiting";

// Stored per roomId so reveal can use the same salt
const SALT_KEY = (roomId: bigint, round: number) =>
  `pd_salt_${roomId}_${round}`;

function randomSalt(): `0x${string}` {
  const buf = new Uint8Array(32);
  crypto.getRandomValues(buf);
  return `0x${Array.from(buf)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")}` as `0x${string}`;
}

function buildCommitHash(choice: ChoiceStr, salt: `0x${string}`): `0x${string}` {
  return keccak256(
    encodeAbiParameters(
      [{ type: "uint8" }, { type: "bytes32" }],
      [CONTRACT_CHOICE[choice], salt]
    )
  );
}

export function useGameState(
  roomId: bigint,
  playerAddress: `0x${string}` | undefined
) {
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [errorMsg, setErrorMsg] = useState<string | undefined>();

  const { data: state, refetch } = useReadContract({
    address: PRISONERS_DILEMMA_ADDRESS,
    abi: PRISONERS_DILEMMA_ABI,
    functionName: "getGameState",
    args: [roomId],
    query: { refetchInterval: 3_000 },
  });

  const { writeContractAsync } = useWriteContract();

  const { isLoading: isPending } = useWaitForTransactionReceipt({
    hash: txHash,
    query: {
      enabled: !!txHash,
      // refetch game state after tx confirms
    },
  });

  const isPlayerA =
    state && playerAddress
      ? state.playerA.toLowerCase() === playerAddress.toLowerCase()
      : false;

  // Determine current phase
  const phase = useMemo((): Phase => {
    if (!state || state.status !== 1) return "waiting";
    const round = state.currentRound;
    if (round === 0 || round > 5) return "waiting";

    const bothCommitted = state.committedA && state.committedB;
    const bothRevealed = state.revealedA && state.revealedB;

    if (bothRevealed && !state.roundSettled) {
      // check timeout
      if (
        state.deadlineReveal > 0n &&
        BigInt(Math.floor(Date.now() / 1000)) > state.deadlineReveal
      ) {
        return "timeout";
      }
      return "resolve";
    }

    if (bothCommitted) {
      // check timeout on reveal phase
      if (
        state.deadlineReveal > 0n &&
        BigInt(Math.floor(Date.now() / 1000)) > state.deadlineReveal
      ) {
        return "timeout";
      }
      return "reveal";
    }

    return "commit";
  }, [state]);

  const submitChoice = useCallback(
    async (choice: ChoiceStr) => {
      if (!state) return;
      setErrorMsg(undefined);
      try {
        const round = state.currentRound;
        const salt = randomSalt();
        // Persist salt so we can use it on reveal
        sessionStorage.setItem(SALT_KEY(roomId, round), salt);
        sessionStorage.setItem(`pd_choice_${roomId}_${round}`, choice);

        const hash = buildCommitHash(choice, salt);
        const txh = await writeContractAsync({
          address: PRISONERS_DILEMMA_ADDRESS,
          abi: PRISONERS_DILEMMA_ABI,
          functionName: "submitChoice",
          args: [roomId, round, hash],
        });
        setTxHash(txh);
        await refetch();
      } catch (e: unknown) {
        setErrorMsg(e instanceof Error ? e.message : String(e));
      }
    },
    [roomId, state, writeContractAsync, refetch]
  );

  const revealChoice = useCallback(async () => {
    if (!state) return;
    setErrorMsg(undefined);
    try {
      const round = state.currentRound;
      const salt = sessionStorage.getItem(SALT_KEY(roomId, round)) as
        | `0x${string}`
        | null;
      const choiceStr = sessionStorage.getItem(
        `pd_choice_${roomId}_${round}`
      ) as ChoiceStr | null;

      if (!salt || !choiceStr) {
        setErrorMsg("Salt/choice not found. Did you submit from this browser?");
        return;
      }

      const choiceNum = CONTRACT_CHOICE[choiceStr];
      const txh = await writeContractAsync({
        address: PRISONERS_DILEMMA_ADDRESS,
        abi: PRISONERS_DILEMMA_ABI,
        functionName: "revealChoice",
        args: [roomId, round, choiceNum, salt],
      });
      setTxHash(txh);
      await refetch();
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
    }
  }, [roomId, state, writeContractAsync, refetch]);

  const resolveRound = useCallback(async () => {
    if (!state) return;
    setErrorMsg(undefined);
    try {
      const round = state.currentRound;
      const txh = await writeContractAsync({
        address: PRISONERS_DILEMMA_ADDRESS,
        abi: PRISONERS_DILEMMA_ABI,
        functionName: "resolveRound",
        args: [roomId, round],
      });
      setTxHash(txh);
      await refetch();
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
    }
  }, [roomId, state, writeContractAsync, refetch]);

  return {
    state,
    phase,
    isPlayerA,
    submitChoice,
    revealChoice,
    resolveRound,
    isPending,
    error: errorMsg,
  };
}
