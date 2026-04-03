// Update this after deploying PrisonersDilemma.sol to Abstract testnet
// Run: npx hardhat run scripts/deploy.ts --network abstractTestnet
export const PRISONERS_DILEMMA_ADDRESS =
  "0x0000000000000000000000000000000000000000" as const;

export const PRISONERS_DILEMMA_ABI = [
  // View functions
  {
    name: "getGameState",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "roomId", type: "uint256" }],
    outputs: [
      {
        name: "state",
        type: "tuple",
        components: [
          { name: "playerA", type: "address" },
          { name: "playerB", type: "address" },
          { name: "scoreA", type: "uint256" },
          { name: "scoreB", type: "uint256" },
          { name: "currentRound", type: "uint8" },
          { name: "status", type: "uint8" },
          { name: "committedA", type: "bool" },
          { name: "committedB", type: "bool" },
          { name: "revealedA", type: "bool" },
          { name: "revealedB", type: "bool" },
          { name: "revealA", type: "uint8" },
          { name: "revealB", type: "uint8" },
          { name: "deadlineReveal", type: "uint256" },
          { name: "roundSettled", type: "bool" },
        ],
      },
    ],
  },
  {
    name: "getOpenRoomId",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "nextRoomId",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "totalPoints",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "player", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "getPoints",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "players", type: "address[]" }],
    outputs: [{ name: "points", type: "uint256[]" }],
  },
  {
    name: "rooms",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "roomId", type: "uint256" }],
    outputs: [
      { name: "playerA", type: "address" },
      { name: "playerB", type: "address" },
      { name: "scoreA", type: "uint256" },
      { name: "scoreB", type: "uint256" },
      { name: "currentRound", type: "uint8" },
      { name: "status", type: "uint8" },
    ],
  },
  // Write functions
  {
    name: "createRoom",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [{ name: "roomId", type: "uint256" }],
  },
  {
    name: "joinRoom",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "roomId", type: "uint256" }],
    outputs: [{ name: "actualRoomId", type: "uint256" }],
  },
  {
    name: "submitChoice",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "roomId", type: "uint256" },
      { name: "round", type: "uint8" },
      { name: "choiceHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    name: "revealChoice",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "roomId", type: "uint256" },
      { name: "round", type: "uint8" },
      { name: "choice", type: "uint8" },
      { name: "salt", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    name: "resolveRound",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "roomId", type: "uint256" },
      { name: "round", type: "uint8" },
    ],
    outputs: [],
  },
  // Events
  {
    name: "RoomCreated",
    type: "event",
    inputs: [
      { name: "roomId", type: "uint256", indexed: true },
      { name: "playerA", type: "address", indexed: true },
    ],
  },
  {
    name: "RoomJoined",
    type: "event",
    inputs: [
      { name: "roomId", type: "uint256", indexed: true },
      { name: "playerB", type: "address", indexed: true },
    ],
  },
  {
    name: "ChoiceCommitted",
    type: "event",
    inputs: [
      { name: "roomId", type: "uint256", indexed: true },
      { name: "round", type: "uint8", indexed: false },
      { name: "player", type: "address", indexed: true },
    ],
  },
  {
    name: "ChoiceRevealed",
    type: "event",
    inputs: [
      { name: "roomId", type: "uint256", indexed: true },
      { name: "round", type: "uint8", indexed: false },
      { name: "player", type: "address", indexed: true },
    ],
  },
  {
    name: "RoundResolved",
    type: "event",
    inputs: [
      { name: "roomId", type: "uint256", indexed: true },
      { name: "round", type: "uint8", indexed: false },
      { name: "scoreA", type: "uint256", indexed: false },
      { name: "scoreB", type: "uint256", indexed: false },
    ],
  },
  {
    name: "GameFinished",
    type: "event",
    inputs: [
      { name: "roomId", type: "uint256", indexed: true },
      { name: "scoreA", type: "uint256", indexed: false },
      { name: "scoreB", type: "uint256", indexed: false },
    ],
  },
] as const;
