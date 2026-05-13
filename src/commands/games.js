import { readContract, writeContract, toBigInt } from "../core/xenovoya.js";
import { requireWallet } from "../core/config.js";
import { printOutput } from "../core/output.js";
import { tupleField } from "./helpers.js";

function normalizeAvailableGames(raw) {
  const gameIDs = tupleField(raw, "gameIDs", 0, []).map((value) => value.toString());
  const currentRegistrations = tupleField(raw, "currentRegistrations", 1, []).map((value) =>
    value.toString()
  );
  const maxPlayers = tupleField(raw, "maxPlayers", 2, []).map((value) => value.toString());

  return gameIDs.map((gameID, index) => ({
    gameID,
    currentRegistrations: currentRegistrations[index] ?? "0",
    maxPlayers: maxPlayers[index] ?? "0"
  }));
}

export async function handleGamesList(context) {
  const raw = await readContract(context, "summary", "getAvailableGames", [
    context.contracts.board.address,
    context.addresses.GAME_REGISTRY
  ]);

  const games = normalizeAvailableGames(raw);
  const result = {
    network: context.network,
    totalOpenGames: games.length,
    games
  };

  printOutput(context, result, () => {
    console.log(`Network: ${context.network}`);
    console.log(`Open games: ${games.length}`);
    if (games.length === 0) {
      console.log("No joinable games found.");
      return;
    }
    console.table(games);
  });

  return result;
}

export async function handleGamesCreate(context, options) {
  requireWallet(context);

  const requestedPlayers = Number(options.players ?? 4);
  if (![1, 2, 3, 4].includes(requestedPlayers)) {
    throw new Error("--players must be one of: 1, 2, 3, 4");
  }

  const tx = await writeContract(context, "controller", "requestNewGame", [
    context.addresses.GAME_REGISTRY,
    context.contracts.board.address,
    BigInt(requestedPlayers)
  ]);

  const latestGame = await readContract(context, "controller", "latestGame", [
    context.addresses.GAME_REGISTRY,
    context.contracts.board.address
  ]);

  const result = {
    network: context.network,
    requestedPlayers,
    txHash: tx.hash,
    blockNumber: tx.receipt.blockNumber.toString(),
    gameID: latestGame.toString()
  };

  printOutput(context, result, () => {
    console.log(`Created game on ${context.network}`);
    console.log(`Players: ${requestedPlayers}`);
    console.log(`Game ID: ${latestGame.toString()}`);
    console.log(`Tx: ${tx.hash}`);
  });

  return result;
}

export async function handleGamesJoin(context, options) {
  requireWallet(context);

  if (!options.gameId) {
    throw new Error("--game-id is required");
  }
  const gameID = toBigInt(options.gameId, "game-id");

  const tx = await writeContract(context, "controller", "registerForGame", [
    gameID,
    context.contracts.board.address
  ]);

  const isRegistered = await readContract(context, "playerSummary", "isRegistered", [
    context.contracts.board.address,
    gameID,
    context.account.address
  ]);

  const playerID = await readContract(context, "playerSummary", "getPlayerID", [
    context.contracts.board.address,
    gameID,
    context.account.address
  ]);

  const result = {
    network: context.network,
    gameID: gameID.toString(),
    player: context.account.address,
    playerID: playerID.toString(),
    isRegistered,
    txHash: tx.hash,
    blockNumber: tx.receipt.blockNumber.toString()
  };

  printOutput(context, result, () => {
    console.log(`Joined game ${gameID.toString()} on ${context.network}`);
    console.log(`Player: ${context.account.address}`);
    console.log(`Player ID: ${playerID.toString()}`);
    console.log(`Tx: ${tx.hash}`);
  });

  return result;
}
