import { readContract, writeContract } from "../core/xenovoya.js";
import { requireWallet } from "../core/config.js";
import { printOutput } from "../core/output.js";

async function fulfillSetupRandomness(context) {
  const requests = await readContract(context, "setup", "getMockRequests");
  if (!requests || requests.length === 0) {
    return { pending: 0, fulfilled: false, txHash: null };
  }
  const tx = await writeContract(context, "setup", "fulfillMockRandomness", []);
  return {
    pending: requests.length,
    fulfilled: true,
    txHash: tx.hash,
    blockNumber: tx.receipt.blockNumber.toString()
  };
}

async function fulfillQueueRandomness(context) {
  const requests = await readContract(context, "queue", "getMockRequests");
  if (!requests || requests.length === 0) {
    return { pending: 0, fulfilled: false, txHash: null };
  }
  const tx = await writeContract(context, "queue", "fulfillMockRandomness", []);
  return {
    pending: requests.length,
    fulfilled: true,
    txHash: tx.hash,
    blockNumber: tx.receipt.blockNumber.toString()
  };
}

async function progressController(context) {
  const [upkeepNeeded, performData] = await readContract(
    context,
    "controller",
    "checkUpkeep",
    ["0x"]
  );

  if (!upkeepNeeded) {
    return { needed: false, progressed: false, txHash: null };
  }

  const tx = await writeContract(context, "controller", "performUpkeep", [performData]);
  return {
    needed: true,
    progressed: true,
    txHash: tx.hash,
    blockNumber: tx.receipt.blockNumber.toString()
  };
}

async function progressGameplay(context, maxCycles) {
  let cycles = 0;
  const txHashes = [];

  while (cycles < maxCycles) {
    const [upkeepNeeded, performData] = await readContract(
      context,
      "gameplay",
      "checkUpkeep",
      ["0x"]
    );

    if (!upkeepNeeded) {
      break;
    }

    const tx = await writeContract(context, "gameplay", "performUpkeep", [performData]);
    txHashes.push(tx.hash);
    cycles += 1;
  }

  return {
    cycles,
    txHashes
  };
}

export async function handleLoopTick(context, options) {
  requireWallet(context);

  const maxGameplayCycles = Number(options.maxGameplayCycles ?? 2);
  if (!Number.isInteger(maxGameplayCycles) || maxGameplayCycles < 1) {
    throw new Error("--max-gameplay-cycles must be a positive integer.");
  }

  const setup = await fulfillSetupRandomness(context);
  const queue = await fulfillQueueRandomness(context);
  const controller = await progressController(context);
  const gameplay = await progressGameplay(context, maxGameplayCycles);

  const result = {
    network: context.network,
    maxGameplayCycles,
    setup,
    queue,
    controller,
    gameplay
  };

  printOutput(context, result, () => {
    console.log(`Loop tick complete on ${context.network}`);
    console.log(`GameSetup randomness fulfilled: ${setup.fulfilled}`);
    console.log(`Queue randomness fulfilled: ${queue.fulfilled}`);
    console.log(`Controller progressed: ${controller.progressed}`);
    console.log(`Gameplay cycles run: ${gameplay.cycles}`);
    if (gameplay.txHashes.length > 0) {
      console.log(`Gameplay txs: ${gameplay.txHashes.join(", ")}`);
    }
  });

  return result;
}
