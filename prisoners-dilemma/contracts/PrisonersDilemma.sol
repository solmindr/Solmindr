// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PrisonersDilemma {
    // ─── Types ───────────────────────────────────────────────────────────────

    enum Choice { None, Cooperate, Betray }
    enum RoomStatus { Waiting, Active, Finished }

    struct Round {
        bytes32 commitA;       // keccak256(choice || salt) for player A
        bytes32 commitB;
        Choice  revealA;
        Choice  revealB;
        bool    resolvedA;
        bool    resolvedB;
        bool    settled;
        uint256 deadlineReveal; // unix timestamp; 0 = not set
    }

    struct Room {
        address playerA;
        address playerB;
        uint256 scoreA;
        uint256 scoreB;
        uint8   currentRound;   // 1-indexed; 0 = not started
        RoomStatus status;
        Round[5] rounds;        // indices 0-4
    }

    // ─── State ───────────────────────────────────────────────────────────────

    uint256 public nextRoomId = 1;
    uint256 public openRoomId;              // 0 = no open room
    mapping(uint256 => Room) public rooms;
    mapping(address => uint256) public totalPoints;

    uint256 public constant ROUNDS          = 5;
    uint256 public constant REVEAL_TIMEOUT  = 60; // seconds

    // ─── Events ──────────────────────────────────────────────────────────────

    event RoomCreated(uint256 indexed roomId, address indexed playerA);
    event RoomJoined(uint256 indexed roomId, address indexed playerB);
    event ChoiceCommitted(uint256 indexed roomId, uint8 round, address indexed player);
    event ChoiceRevealed(uint256 indexed roomId, uint8 round, address indexed player);
    event RoundResolved(uint256 indexed roomId, uint8 round, uint256 scoreA, uint256 scoreB);
    event GameFinished(uint256 indexed roomId, uint256 scoreA, uint256 scoreB);

    // ─── Helpers ─────────────────────────────────────────────────────────────

    modifier onlyPlayer(uint256 roomId) {
        Room storage r = rooms[roomId];
        require(msg.sender == r.playerA || msg.sender == r.playerB, "Not a player");
        _;
    }

    function _isPlayerA(Room storage r) internal view returns (bool) {
        return msg.sender == r.playerA;
    }

    // ─── Core Functions ──────────────────────────────────────────────────────

    /// @notice Create a new room and wait for an opponent.
    function createRoom() external returns (uint256 roomId) {
        roomId = nextRoomId++;
        Room storage r = rooms[roomId];
        r.playerA = msg.sender;
        r.status  = RoomStatus.Waiting;
        openRoomId = roomId;
        emit RoomCreated(roomId, msg.sender);
    }

    /// @notice Join a specific room or auto-match with any open room.
    /// @param roomId Pass 0 for auto-matchmaking.
    function joinRoom(uint256 roomId) external returns (uint256 actualRoomId) {
        // auto-matchmaking
        if (roomId == 0) {
            if (openRoomId != 0 && rooms[openRoomId].playerA != msg.sender) {
                roomId = openRoomId;
            } else {
                // create a new room and wait
                return createRoom();
            }
        }

        Room storage r = rooms[roomId];
        require(r.playerA != address(0),     "Room does not exist");
        require(r.playerB == address(0),     "Room already full");
        require(r.playerA != msg.sender,     "Cannot join own room");
        require(r.status == RoomStatus.Waiting, "Room not waiting");

        r.playerB       = msg.sender;
        r.status        = RoomStatus.Active;
        r.currentRound  = 1;
        if (openRoomId == roomId) openRoomId = 0;

        emit RoomJoined(roomId, msg.sender);
        return roomId;
    }

    /// @notice Submit a hashed choice for the current round.
    function submitChoice(uint256 roomId, uint8 round, bytes32 choiceHash)
        external onlyPlayer(roomId)
    {
        Room storage r = rooms[roomId];
        require(r.status == RoomStatus.Active,          "Game not active");
        require(round == r.currentRound,                "Wrong round");
        require(round >= 1 && round <= ROUNDS,          "Round out of range");

        Round storage rd = r.rounds[round - 1];
        bool isA = _isPlayerA(r);

        if (isA) {
            require(rd.commitA == bytes32(0), "Already committed");
            rd.commitA = choiceHash;
        } else {
            require(rd.commitB == bytes32(0), "Already committed");
            rd.commitB = choiceHash;
        }

        // once both committed, set the reveal deadline
        if (rd.commitA != bytes32(0) && rd.commitB != bytes32(0)) {
            rd.deadlineReveal = block.timestamp + REVEAL_TIMEOUT;
        }

        emit ChoiceCommitted(roomId, round, msg.sender);
    }

    /// @notice Reveal the choice submitted in the commit phase.
    function revealChoice(uint256 roomId, uint8 round, Choice choice, bytes32 salt)
        external onlyPlayer(roomId)
    {
        Room storage r  = rooms[roomId];
        require(r.status == RoomStatus.Active,  "Game not active");
        require(round == r.currentRound,        "Wrong round");

        Round storage rd = r.rounds[round - 1];
        require(rd.commitA != bytes32(0) && rd.commitB != bytes32(0), "Both must commit first");
        require(choice == Choice.Cooperate || choice == Choice.Betray, "Invalid choice");

        bytes32 hash = keccak256(abi.encodePacked(choice, salt));
        bool isA = _isPlayerA(r);

        if (isA) {
            require(!rd.resolvedA,               "Already revealed");
            require(hash == rd.commitA,          "Hash mismatch");
            rd.revealA    = choice;
            rd.resolvedA  = true;
        } else {
            require(!rd.resolvedB,               "Already revealed");
            require(hash == rd.commitB,          "Hash mismatch");
            rd.revealB    = choice;
            rd.resolvedB  = true;
        }

        emit ChoiceRevealed(roomId, round, msg.sender);

        if (rd.resolvedA && rd.resolvedB) {
            _resolveRound(roomId, round);
        }
    }

    /// @notice Resolve a round manually (called after both reveal, or to claim forfeit on timeout).
    function resolveRound(uint256 roomId, uint8 round) external onlyPlayer(roomId) {
        Room storage r  = rooms[roomId];
        require(r.status == RoomStatus.Active,  "Game not active");
        require(round == r.currentRound,        "Wrong round");

        Round storage rd = r.rounds[round - 1];
        require(!rd.settled, "Already settled");

        // Timeout forfeit: if deadline has passed and someone hasn't revealed, they forfeit
        if (rd.deadlineReveal != 0 && block.timestamp > rd.deadlineReveal) {
            if (!rd.resolvedA) rd.revealA = Choice.Cooperate; // treated as cooperate = forfeit
            if (!rd.resolvedB) rd.revealB = Choice.Cooperate;
            rd.resolvedA = true;
            rd.resolvedB = true;
        }

        require(rd.resolvedA && rd.resolvedB, "Both must reveal first");
        _resolveRound(roomId, round);
    }

    // ─── Internal ────────────────────────────────────────────────────────────

    function _resolveRound(uint256 roomId, uint8 round) internal {
        Room storage r  = rooms[roomId];
        Round storage rd = r.rounds[round - 1];
        require(!rd.settled, "Already settled");

        rd.settled = true;

        Choice a = rd.revealA;
        Choice b = rd.revealB;

        uint256 dA;
        uint256 dB;

        if (a == Choice.Cooperate && b == Choice.Cooperate) {
            dA = 3; dB = 3;
        } else if (a == Choice.Betray && b == Choice.Betray) {
            dA = 1; dB = 1;
        } else if (a == Choice.Betray && b == Choice.Cooperate) {
            dA = 5; dB = 0;
        } else {
            // a == Cooperate, b == Betray
            dA = 0; dB = 5;
        }

        r.scoreA += dA;
        r.scoreB += dB;

        emit RoundResolved(roomId, round, r.scoreA, r.scoreB);

        if (round == ROUNDS) {
            r.status = RoomStatus.Finished;
            totalPoints[r.playerA] += r.scoreA;
            totalPoints[r.playerB] += r.scoreB;
            emit GameFinished(roomId, r.scoreA, r.scoreB);
        } else {
            r.currentRound = round + 1;
        }
    }

    // ─── View Functions ──────────────────────────────────────────────────────

    struct GameState {
        address playerA;
        address playerB;
        uint256 scoreA;
        uint256 scoreB;
        uint8   currentRound;
        RoomStatus status;
        bool    committedA;
        bool    committedB;
        bool    revealedA;
        bool    revealedB;
        Choice  revealA;
        Choice  revealB;
        uint256 deadlineReveal;
        bool    roundSettled;
    }

    function getGameState(uint256 roomId) external view returns (GameState memory state) {
        Room storage r = rooms[roomId];
        state.playerA    = r.playerA;
        state.playerB    = r.playerB;
        state.scoreA     = r.scoreA;
        state.scoreB     = r.scoreB;
        state.currentRound = r.currentRound;
        state.status     = r.status;

        if (r.currentRound >= 1 && r.currentRound <= ROUNDS) {
            Round storage rd = r.rounds[r.currentRound - 1];
            state.committedA     = rd.commitA != bytes32(0);
            state.committedB     = rd.commitB != bytes32(0);
            state.revealedA      = rd.resolvedA;
            state.revealedB      = rd.resolvedB;
            state.revealA        = rd.revealA;
            state.revealB        = rd.revealB;
            state.deadlineReveal = rd.deadlineReveal;
            state.roundSettled   = rd.settled;
        }
    }

    struct LeaderboardEntry {
        address player;
        uint256 points;
    }

    // Note: for a real leaderboard you'd use an off-chain indexer.
    // This returns points for a given list of addresses.
    function getPoints(address[] calldata players)
        external view returns (uint256[] memory points)
    {
        points = new uint256[](players.length);
        for (uint256 i = 0; i < players.length; i++) {
            points[i] = totalPoints[players[i]];
        }
    }

    function getOpenRoomId() external view returns (uint256) {
        return openRoomId;
    }
}
