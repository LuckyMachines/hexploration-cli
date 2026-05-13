function makeAddress(num) {
  return `0x${num.toString(16).padStart(40, "0")}`;
}

export function createMockContext(overrides = {}) {
  const addresses = {
    board: makeAddress(1),
    controller: makeAddress(2),
    summary: makeAddress(3),
    playerSummary: makeAddress(4),
    queue: makeAddress(5),
    setup: makeAddress(6),
    gameplay: makeAddress(7),
    events: makeAddress(8),
    registry: makeAddress(9)
  };

  const state = {
    simulateCalls: [],
    writeCalls: [],
    waitCalls: [],
    gameplayUpkeepCalls: 0,
    txCounter: 0
  };

  const readHandlers = {
    [`${addresses.controller}:getActiveGames`]: () => [1n, 2n],
    [`${addresses.setup}:getMockRequests`]: () => [11n],
    [`${addresses.queue}:getMockRequests`]: () => [22n],
    [`${addresses.controller}:checkUpkeep`]: () => [true, "0x1234"],
    [`${addresses.summary}:getAvailableGames`]: () => ({
      gameIDs: [3n],
      currentRegistrations: [1n],
      maxPlayers: [4n]
    }),
    [`${addresses.controller}:latestGame`]: () => 9n,
    [`${addresses.playerSummary}:isRegistered`]: () => true,
    [`${addresses.playerSummary}:getPlayerID`]: () => 7n,
    [`${addresses.summary}:currentGameplayQueue`]: () => 55n,
    [`${addresses.queue}:queueID`]: () => 55n,
    [`${addresses.queue}:currentPhase`]: () => 1n,
    [`${addresses.queue}:playerSubmitted`]: () => false,
    [`${addresses.summary}:currentPhase`]: () => "Day",
    [`${addresses.summary}:currentDay`]: () => 1n,
    [`${addresses.summary}:landingSite`]: () => "0,0",
    [`${addresses.summary}:totalPlayers`]: () => 2n,
    [`${addresses.summary}:recoveredArtifacts`]: () => 1n,
    [`${addresses.summary}:activeZones`]: () => ({
      zones: ["0,0", "1,0", "1,1"],
      tiles: [1n, 2n, 3n],
      campsites: [false, false, true]
    }),
    [`${addresses.summary}:allPlayerLocations`]: () => ({
      playerIDs: [7n],
      playerZones: ["1,0"]
    }),
    [`${addresses.summary}:boardSize`]: () => ({ rows: 3n, columns: 3n }),
    [`${addresses.playerSummary}:currentPlayerStats`]: () => ({
      movement: 3n,
      agility: 2n,
      dexterity: 4n
    }),
    [`${addresses.playerSummary}:currentLocation`]: () => "1,0",
    [`${addresses.playerSummary}:isAtCampsite`]: () => false,
    [`${addresses.playerSummary}:activeInventory`]: () => ({
      campsite: false,
      status: "Healthy",
      artifact: "",
      relic: "",
      shield: false
    }),
    [`${addresses.playerSummary}:inactiveInventory`]: () => ({
      itemTypes: ["Rope", "Torch"],
      itemBalances: [1n, 0n]
    }),
    [`${addresses.playerSummary}:currentHandInventory`]: () => ({
      leftHandItem: "",
      rightHandItem: ""
    }),
    [`${addresses.gameplay}:checkUpkeep`]: () => {
      state.gameplayUpkeepCalls += 1;
      if (state.gameplayUpkeepCalls === 1) {
        return [true, "0xabcd"];
      }
      return [false, "0x"];
    }
  };

  const publicClient = {
    readContract: async ({ address, functionName }) => {
      const key = `${address}:${functionName}`;
      const handler = readHandlers[key];
      if (!handler) {
        throw new Error(`No mock read handler for ${key}`);
      }
      return handler();
    },
    simulateContract: async (request) => {
      state.simulateCalls.push(request);
      return { request };
    },
    waitForTransactionReceipt: async ({ hash }) => {
      state.waitCalls.push(hash);
      return { blockNumber: BigInt(100 + state.waitCalls.length) };
    }
  };

  const walletClient = {
    writeContract: async (request) => {
      state.writeCalls.push(request);
      state.txCounter += 1;
      return `0x${state.txCounter.toString(16).padStart(64, "0")}`;
    }
  };

  const context = {
    network: "sepolia",
    rpcUrl: "http://mock-rpc",
    hexRoot: "C:/mock/xenovoya",
    json: true,
    account: { address: makeAddress(999) },
    publicClient,
    walletClient,
    contracts: {
      board: { address: addresses.board, abi: [] },
      controller: { address: addresses.controller, abi: [] },
      summary: { address: addresses.summary, abi: [] },
      playerSummary: { address: addresses.playerSummary, abi: [] },
      queue: { address: addresses.queue, abi: [] },
      setup: { address: addresses.setup, abi: [] },
      gameplay: { address: addresses.gameplay, abi: [] },
      events: { address: addresses.events, abi: [] }
    },
    addresses: {
      GAME_REGISTRY: addresses.registry,
      XENOVOYA_BOARD: addresses.board,
      XENOVOYA_CONTROLLER: addresses.controller,
      GAME_SUMMARY: addresses.summary,
      PLAYER_SUMMARY: addresses.playerSummary,
      GAME_QUEUE: addresses.queue,
      GAME_SETUP: addresses.setup,
      GAMEPLAY: addresses.gameplay,
      GAME_EVENTS: addresses.events
    },
    ...overrides
  };

  return { context, state };
}

export function silenceConsole(fn) {
  const originalLog = console.log;
  const originalTable = console.table;
  const originalError = console.error;
  console.log = () => {};
  console.table = () => {};
  console.error = () => {};
  return Promise.resolve()
    .then(() => fn())
    .finally(() => {
      console.log = originalLog;
      console.table = originalTable;
      console.error = originalError;
    });
}
