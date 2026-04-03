import { validChains } from "@abstract-foundation/agw-client";

// Use the AGW client's built-in Abstract Testnet chain (id: 11124)
export const abstractTestnet = validChains[11124];
export type AbstractTestnetChain = typeof abstractTestnet;
