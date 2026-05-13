import { readContract, toBigInt } from "../core/xenovoya.js";
import { printOutput } from "../core/output.js";
import { tupleField } from "./helpers.js";

function parseActiveInventory(raw) {
  return {
    campsite: tupleField(raw, "campsite", 0, false),
    status: tupleField(raw, "status", 1, ""),
    artifact: tupleField(raw, "artifact", 2, ""),
    relic: tupleField(raw, "relic", 3, ""),
    shield: tupleField(raw, "shield", 4, false),
    raw
  };
}

function parseStats(raw) {
  return {
    movement: Number(tupleField(raw, "movement", 0, 0)),
    agility: Number(tupleField(raw, "agility", 1, 0)),
    dexterity: Number(tupleField(raw, "dexterity", 2, 0)),
    raw
  };
}

function parseInactiveInventory(raw) {
  const itemTypes = tupleField(raw, "itemTypes", 0, []);
  const itemBalances = tupleField(raw, "itemBalances", 1, []);
  const items = itemTypes.map((itemType, index) => ({
    itemType,
    balance: Number(itemBalances[index] ?? 0)
  }));

  return { itemTypes, itemBalances, items, raw };
}

function parseHandInventory(raw) {
  return {
    leftHandItem: tupleField(raw, "leftHandItem", 0, ""),
    rightHandItem: tupleField(raw, "rightHandItem", 1, ""),
    raw
  };
}

export async function handlePlayerInfo(context, options) {
  if (!options.gameId) {
    throw new Error("--game-id is required");
  }

  const gameID = toBigInt(options.gameId, "game-id");
  const boardAddress = context.contracts.board.address;
  const playerAddress = options.player || context.account?.address;

  if (!playerAddress) {
    throw new Error(
      "Player address is required in read-only mode. Use --player <address> or provide PRIVATE_KEY."
    );
  }

  const isRegistered = await readContract(context, "playerSummary", "isRegistered", [
    boardAddress,
    gameID,
    playerAddress
  ]);

  const queueID = await readContract(context, "summary", "currentGameplayQueue", [
    boardAddress,
    gameID
  ]);

  let queuePhase = null;
  if (queueID > 0n) {
    queuePhase = await readContract(context, "queue", "currentPhase", [queueID]);
  }

  if (!isRegistered) {
    const result = {
      network: context.network,
      gameID: gameID.toString(),
      player: playerAddress,
      isRegistered,
      queueID: queueID.toString(),
      queuePhase: queuePhase === null ? null : queuePhase.toString()
    };

    printOutput(context, result, () => {
      console.log(`Player ${playerAddress} is not registered for game ${gameID.toString()}.`);
      console.log(`Queue ID: ${queueID.toString()}`);
      console.log(`Queue Phase: ${queuePhase === null ? "n/a" : queuePhase.toString()}`);
    });

    return result;
  }

  const playerID = await readContract(context, "playerSummary", "getPlayerID", [
    boardAddress,
    gameID,
    playerAddress
  ]);

  const [statsRaw, location, isAtCampsite, activeInventoryRaw, inactiveInventoryRaw, handRaw] =
    await Promise.all([
      readContract(context, "playerSummary", "currentPlayerStats", [
        boardAddress,
        gameID,
        playerID
      ]),
      readContract(context, "playerSummary", "currentLocation", [
        boardAddress,
        gameID,
        playerID
      ]),
      readContract(context, "playerSummary", "isAtCampsite", [
        boardAddress,
        gameID,
        playerID
      ]),
      readContract(context, "playerSummary", "activeInventory", [
        boardAddress,
        gameID,
        playerID
      ]),
      readContract(context, "playerSummary", "inactiveInventory", [
        boardAddress,
        gameID,
        playerID
      ]),
      readContract(context, "playerSummary", "currentHandInventory", [
        boardAddress,
        gameID,
        playerID
      ])
    ]);

  let playerSubmitted = null;
  if (queueID > 0n) {
    playerSubmitted = await readContract(context, "queue", "playerSubmitted", [
      queueID,
      playerID
    ]);
  }

  const stats = parseStats(statsRaw);
  const activeInventory = parseActiveInventory(activeInventoryRaw);
  const inactiveInventory = parseInactiveInventory(inactiveInventoryRaw);
  const handInventory = parseHandInventory(handRaw);
  const canSubmit = queuePhase === 1n && playerSubmitted === false;

  const result = {
    network: context.network,
    gameID: gameID.toString(),
    player: playerAddress,
    playerID: playerID.toString(),
    isRegistered,
    location,
    isAtCampsite,
    stats,
    handInventory,
    activeInventory,
    inactiveInventory,
    queue: {
      queueID: queueID.toString(),
      phase: queuePhase === null ? null : queuePhase.toString(),
      playerSubmitted,
      canSubmit
    }
  };

  printOutput(context, result, () => {
    console.log(`Player: ${playerAddress}`);
    console.log(`Game ID: ${gameID.toString()}`);
    console.log(`Player ID: ${playerID.toString()}`);
    console.log(`Location: ${location}`);
    console.log(`Queue: ${result.queue.queueID} (phase ${result.queue.phase ?? "n/a"})`);
    console.log(`Submitted this turn: ${String(playerSubmitted)}`);
    console.log(`Can submit now: ${String(canSubmit)}`);

    console.log("Stats:");
    console.table([
      {
        movement: stats.movement,
        agility: stats.agility,
        dexterity: stats.dexterity,
        atCampsite: isAtCampsite
      }
    ]);

    console.log("Hand:");
    console.table([
      {
        leftHand: handInventory.leftHandItem || "None",
        rightHand: handInventory.rightHandItem || "None"
      }
    ]);

    const nonZeroItems = inactiveInventory.items.filter((item) => item.balance > 0);
    if (nonZeroItems.length > 0) {
      console.log("Inactive inventory:");
      console.table(nonZeroItems);
    }
  });

  return result;
}
