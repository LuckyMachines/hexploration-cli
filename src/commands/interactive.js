import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { handleStatus } from "./status.js";
import {
  handleGamesList,
  handleGamesCreate,
  handleGamesJoin
} from "./games.js";
import { handleSubmitAction } from "./actions.js";
import { handleLoopTick } from "./loop.js";
import { handlePlayerInfo } from "./player.js";
import { handleMapSnapshot } from "./map.js";
import { handleGameWatch } from "./watch.js";

const MENU_ITEMS = [
  { id: "1", label: "Status", run: (ctx) => handleStatus(ctx, {}) },
  { id: "2", label: "List Games", run: (ctx) => handleGamesList(ctx) },
  {
    id: "3",
    label: "Create Game",
    run: async (ctx, rl) => {
      const players = await ask(rl, "Players (1-4)", "4");
      return handleGamesCreate(ctx, { players });
    }
  },
  {
    id: "4",
    label: "Join Game",
    run: async (ctx, rl) => {
      const gameId = await ask(rl, "Game ID");
      return handleGamesJoin(ctx, { gameId });
    }
  },
  {
    id: "5",
    label: "Player Info",
    run: async (ctx, rl) => {
      const gameId = await ask(rl, "Game ID");
      const player = await ask(
        rl,
        "Player address (blank to use wallet)",
        ""
      );
      return handlePlayerInfo(ctx, { gameId, player: player || undefined });
    }
  },
  {
    id: "6",
    label: "Submit Action",
    run: async (ctx, rl) => {
      const gameId = await ask(rl, "Game ID");
      const action = await ask(
        rl,
        "Action (Idle|Move|SetupCamp|BreakDownCamp|Dig|Rest|Help)",
        "Idle"
      );
      const optionsCsv = await ask(rl, "Action options CSV", "");
      const leftHand = await ask(rl, "Left hand item", "");
      const rightHand = await ask(rl, "Right hand item", "");
      return handleSubmitAction(ctx, {
        gameId,
        action,
        options: optionsCsv,
        leftHand,
        rightHand
      });
    }
  },
  {
    id: "7",
    label: "Map Snapshot",
    run: async (ctx, rl) => {
      const gameId = await ask(rl, "Game ID");
      return handleMapSnapshot(ctx, { gameId });
    }
  },
  {
    id: "8",
    label: "Loop Tick",
    run: async (ctx, rl) => {
      const maxGameplayCycles = await ask(rl, "Max gameplay cycles", "2");
      return handleLoopTick(ctx, { maxGameplayCycles });
    }
  },
  {
    id: "9",
    label: "Watch Game",
    run: async (ctx, rl) => {
      const gameId = await ask(rl, "Game ID");
      const interval = await ask(rl, "Interval seconds", "5");
      const iterations = await ask(
        rl,
        "Iterations (0 = run until Ctrl+C)",
        "10"
      );
      return handleGameWatch(ctx, {
        gameId,
        interval,
        iterations,
        showUnchanged: true
      });
    }
  }
];

async function ask(rl, prompt, defaultValue) {
  const suffix = defaultValue !== undefined ? ` [${defaultValue}]` : "";
  const value = await rl.question(`${prompt}${suffix}: `);
  if (value.trim() === "" && defaultValue !== undefined) {
    return defaultValue;
  }
  return value.trim();
}

function printMenu() {
  console.log("\nInteractive Menu");
  for (const item of MENU_ITEMS) {
    console.log(`${item.id}. ${item.label}`);
  }
  console.log("0. Exit");
}

export async function handleInteractive(context) {
  const rl = readline.createInterface({ input, output });
  try {
    console.log("Xenovoya interactive mode");
    console.log(`Network: ${context.network}`);
    console.log(`RPC: ${context.rpcUrl}`);
    console.log(`Wallet: ${context.account ? context.account.address : "(read-only)"}`);

    let running = true;
    while (running) {
      printMenu();
      const selection = await ask(rl, "Select option", "1");
      if (selection === "0") {
        running = false;
        continue;
      }

      const item = MENU_ITEMS.find((entry) => entry.id === selection);
      if (!item) {
        console.log(`Unknown selection '${selection}'.`);
        continue;
      }

      try {
        await item.run(context, rl);
      } catch (err) {
        console.error(`Command failed: ${err.message || err}`);
      }
    }
  } finally {
    rl.close();
  }

  return { exited: true };
}
