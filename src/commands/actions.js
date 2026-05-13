import { resolveActionIndex, ACTION_TYPES } from "../core/actions.js";
import { readContract, toBigInt, writeContract } from "../core/xenovoya.js";
import { requireWallet } from "../core/config.js";
import { printOutput } from "../core/output.js";
import { parseCsv } from "./helpers.js";

const SUBMISSION_PHASE = 1n;

export async function handleSubmitAction(context, options) {
  requireWallet(context);

  if (!options.gameId) {
    throw new Error("--game-id is required");
  }
  if (!options.action) {
    throw new Error(`--action is required. Allowed: ${ACTION_TYPES.join(", ")}`);
  }

  const gameID = toBigInt(options.gameId, "game-id");
  const actionIndex = resolveActionIndex(options.action);
  const providedOptions = parseCsv(options.options);
  const actionOptions = providedOptions.length > 0 ? providedOptions : [""];
  const leftHand = options.leftHand || "";
  const rightHand = options.rightHand || "";

  const boardAddress = context.contracts.board.address;
  const playerID = await readContract(context, "playerSummary", "getPlayerID", [
    boardAddress,
    gameID,
    context.account.address
  ]);

  const queueID = await readContract(context, "summary", "currentGameplayQueue", [
    boardAddress,
    gameID
  ]);

  if (!options.skipChecks) {
    const currentPhaseRaw = await readContract(context, "queue", "currentPhase", [queueID]);
    const currentPhase = toBigInt(currentPhaseRaw, "current phase");
    if (currentPhase !== SUBMISSION_PHASE) {
      throw new Error(
        `Game is not in submission phase. queueID=${queueID.toString()} phase=${currentPhase.toString()}`
      );
    }

    const alreadySubmitted = await readContract(context, "queue", "playerSubmitted", [
      queueID,
      playerID
    ]);
    if (alreadySubmitted) {
      throw new Error("You already submitted an action for this queue.");
    }
  }

  const tx = await writeContract(context, "controller", "submitAction", [
    playerID,
    actionIndex,
    actionOptions,
    leftHand,
    rightHand,
    gameID,
    boardAddress
  ]);

  const result = {
    network: context.network,
    gameID: gameID.toString(),
    queueID: queueID.toString(),
    player: context.account.address,
    playerID: playerID.toString(),
    action: ACTION_TYPES[actionIndex],
    actionOptions,
    leftHand,
    rightHand,
    txHash: tx.hash,
    blockNumber: tx.receipt.blockNumber.toString()
  };

  printOutput(context, result, () => {
    console.log(`Submitted ${ACTION_TYPES[actionIndex]} for game ${gameID.toString()}`);
    console.log(`Player ID: ${playerID.toString()}`);
    console.log(`Queue ID: ${queueID.toString()}`);
    console.log(`Tx: ${tx.hash}`);
  });

  return result;
}
