import { readContract, normalizeAddressList, toBigInt } from "../core/xenovoya.js";
import { printOutput } from "../core/output.js";
import { tupleField } from "./helpers.js";

export async function loadGameStatus(context, gameID) {
  const boardAddress = context.contracts.board.address;
  const queueIDFromSummary = await readContract(
    context,
    "summary",
    "currentGameplayQueue",
    [boardAddress, gameID]
  );
  const queueIDFromQueue = await readContract(context, "queue", "queueID", [gameID]);

  const [phase, day, landingSite, totalPlayers, artifacts, activeZonesRaw, allPlayerLocations] =
    await Promise.all([
      readContract(context, "summary", "currentPhase", [boardAddress, gameID]),
      readContract(context, "summary", "currentDay", [boardAddress, gameID]),
      readContract(context, "summary", "landingSite", [boardAddress, gameID]),
      readContract(context, "summary", "totalPlayers", [boardAddress, gameID]),
      readContract(context, "summary", "recoveredArtifacts", [boardAddress, gameID]),
      readContract(context, "summary", "activeZones", [boardAddress, gameID]),
      readContract(context, "summary", "allPlayerLocations", [boardAddress, gameID])
    ]);

  const activeZones = tupleField(activeZonesRaw, "zones", 0, []);
  const activeTiles = tupleField(activeZonesRaw, "tiles", 1, []);
  const campsites = tupleField(activeZonesRaw, "campsites", 2, []);

  let queuePhase = null;
  if (queueIDFromQueue > 0n) {
    queuePhase = await readContract(context, "queue", "currentPhase", [queueIDFromQueue]);
  }

  const playerIDs = tupleField(allPlayerLocations, "playerIDs", 0, []);
  const playerZones = tupleField(allPlayerLocations, "playerZones", 1, []);
  const players = playerIDs.map((playerID, index) => ({
    playerID: playerID.toString(),
    zone: playerZones[index] || ""
  }));

  return {
    gameID: gameID.toString(),
    phase,
    day: day.toString(),
    landingSite,
    totalPlayers: totalPlayers.toString(),
    recoveredArtifacts: artifacts.toString(),
    activeZonesCount: Array.isArray(activeZones) ? activeZones.length : 0,
    activeZones,
    activeTiles: activeTiles.map((value) => Number(value)),
    campsites,
    players,
    queue: {
      fromSummary: queueIDFromSummary.toString(),
      fromQueue: queueIDFromQueue.toString(),
      phase: queuePhase === null ? null : queuePhase.toString()
    }
  };
}

export async function handleStatus(context, options) {
  const contracts = normalizeAddressList(context.addresses);

  const [activeGames, setupMockRequests, queueMockRequests, controllerUpkeep] =
    await Promise.all([
      readContract(context, "controller", "getActiveGames"),
      readContract(context, "setup", "getMockRequests"),
      readContract(context, "queue", "getMockRequests"),
      readContract(context, "controller", "checkUpkeep", ["0x"])
    ]);

  const [controllerUpkeepNeeded] = controllerUpkeep;

  let game = null;
  if (options.gameId) {
    game = await loadGameStatus(context, toBigInt(options.gameId, "game-id"));
  }

  const result = {
    network: context.network,
    rpcUrl: context.rpcUrl,
    hexRoot: context.hexRoot,
    wallet: context.account ? context.account.address : null,
    activeGames: activeGames.map((gameID) => gameID.toString()),
    setupMockRequests: setupMockRequests.map((id) => id.toString()),
    queueMockRequests: queueMockRequests.map((id) => id.toString()),
    controllerUpkeepNeeded,
    contracts,
    game
  };

  printOutput(context, result, () => {
    console.log(`Network: ${context.network}`);
    console.log(`RPC URL: ${context.rpcUrl}`);
    console.log(`Hex Root: ${context.hexRoot}`);
    console.log(`Wallet: ${context.account ? context.account.address : "(read-only mode)"}`);
    console.log(`Active games: ${result.activeGames.join(", ") || "(none)"}`);
    console.log(`GameSetup mock requests: ${result.setupMockRequests.length}`);
    console.log(`Queue mock requests: ${result.queueMockRequests.length}`);
    console.log(`Controller upkeep needed: ${controllerUpkeepNeeded}`);
    if (game) {
      console.log("\nGame status:");
      console.table([
        {
          gameID: game.gameID,
          phase: game.phase,
          day: game.day,
          landingSite: game.landingSite,
          totalPlayers: game.totalPlayers,
          recoveredArtifacts: game.recoveredArtifacts,
          activeZones: game.activeZonesCount,
          queueID: game.queue.fromQueue,
          queuePhase: game.queue.phase ?? "n/a"
        }
      ]);
      if (game.players.length > 0) {
        console.log("Players:");
        console.table(game.players);
      }
    }
  });

  return result;
}
