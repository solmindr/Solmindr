"use client";

import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  usePublicClient,
} from "wagmi";
import { useState, useCallback, useEffect } from "react";
import {
  PRISONERS_DILEMMA_ADDRESS,
  PRISONERS_DILEMMA_ABI,
} from "@/src/constants/contracts";

export type MatchState =
  | { status: "idle" }
  | { status: "joining" }
  | { status: "waiting"; roomId: bigint }
  | { status: "matched"; roomId: bigint };

export function useMatchmaking(playerAddress: `0x${string}` | undefined) {
  const [matchState, setMatchState] = useState<MatchState>({ status: "idle" });
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [errorMsg, setErrorMsg] = useState<string | undefined>();

  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const { isLoading: isTxPending } = useWaitForTransactionReceipt({
    hash: txHash,
    query: { enabled: !!txHash },
  });

  // Poll waiting room to detect when opponent joins
  const waitingRoomId =
    matchState.status === "waiting" ? matchState.roomId : undefined;

  const { data: gameState } = useReadContract({
    address: PRISONERS_DILEMMA_ADDRESS,
    abi: PRISONERS_DILEMMA_ABI,
    functionName: "getGameState",
    args: [waitingRoomId ?? 0n],
    query: {
      enabled: matchState.status === "waiting" && waitingRoomId !== undefined,
      refetchInterval: 3_000,
    },
  });

  useEffect(() => {
    if (
      matchState.status === "waiting" &&
      gameState?.playerB &&
      gameState.playerB !== "0x0000000000000000000000000000000000000000"
    ) {
      setMatchState({ status: "matched", roomId: matchState.roomId });
    }
  }, [matchState, gameState]);

  const startMatchmaking = useCallback(async () => {
    if (!playerAddress || !publicClient) return;
    setErrorMsg(undefined);
    setMatchState({ status: "joining" });

    try {
      // Simulate first to find out which roomId will be assigned
      const { result: assignedRoomId } = await publicClient.simulateContract({
        address: PRISONERS_DILEMMA_ADDRESS,
        abi: PRISONERS_DILEMMA_ABI,
        functionName: "joinRoom",
        args: [0n],
        account: playerAddress,
      });

      // Submit the real transaction
      const txh = await writeContractAsync({
        address: PRISONERS_DILEMMA_ADDRESS,
        abi: PRISONERS_DILEMMA_ABI,
        functionName: "joinRoom",
        args: [0n],
      });
      setTxHash(txh);

      // Wait for confirmation then set state
      await publicClient.waitForTransactionReceipt({ hash: txh });

      const roomId = assignedRoomId as bigint;

      // Check if we immediately have a full room (joined existing open room)
      const state = await publicClient.readContract({
        address: PRISONERS_DILEMMA_ADDRESS,
        abi: PRISONERS_DILEMMA_ABI,
        functionName: "getGameState",
        args: [roomId],
      });

      if (
        state.playerB &&
        state.playerB !== "0x0000000000000000000000000000000000000000"
      ) {
        setMatchState({ status: "matched", roomId });
      } else {
        setMatchState({ status: "waiting", roomId });
      }
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
      setMatchState({ status: "idle" });
    }
  }, [playerAddress, publicClient, writeContractAsync]);

  return {
    matchState,
    setMatchState,
    startMatchmaking,
    isTxPending,
    error: errorMsg,
  };
}
