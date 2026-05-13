#!/usr/bin/env node
import { Command } from "commander";
import dotenv from "dotenv";
import { resolveRuntimeOptions } from "./core/config.js";
import { handleStatus } from "./commands/status.js";
import {
  handleGamesList,
  handleGamesCreate,
  handleGamesJoin
} from "./commands/games.js";
import { handleSubmitAction } from "./commands/actions.js";
import { handleLoopTick } from "./commands/loop.js";
import { handleGameWatch } from "./commands/watch.js";
import { handlePlayerInfo } from "./commands/player.js";
import { handleMapSnapshot } from "./commands/map.js";
import { handleInteractive } from "./commands/interactive.js";

dotenv.config({ quiet: true });

const program = new Command();

program
  .name("xenovoya-cli")
  .description("Cross-platform functional CLI for the latest Xenovoya contracts")
  .option("--hex-root <path>", "path to local xenovoya repo")
  .option("--network <name>", "network key from deployments.json", "sepolia")
  .option("--rpc-url <url>", "RPC URL for the selected network")
  .option("--private-key <hex>", "private key for write commands")
  .option("--json", "output machine-readable JSON", false);

function withRuntime(handler) {
  return async (commandOptions) => {
    const context = resolveRuntimeOptions(program.opts());
    await handler(context, commandOptions);
  };
}

program
  .command("status")
  .description("Show environment, contract wiring, active games, and optional game status")
  .option("--game-id <id>", "game ID for detailed status")
  .action(withRuntime(handleStatus));

const games = program.command("games").description("Game creation and registration commands");

games.command("list").description("List joinable games").action(withRuntime(handleGamesList));

games
  .command("create")
  .description("Create a new game")
  .option("--players <count>", "number of players (1-4)", "4")
  .action(withRuntime(handleGamesCreate));

games
  .command("join")
  .description("Register current wallet for a game")
  .requiredOption("--game-id <id>", "game ID")
  .action(withRuntime(handleGamesJoin));

const actions = program.command("actions").description("Submit gameplay actions");

actions
  .command("submit")
  .description("Submit an action for the current submission phase")
  .requiredOption("--game-id <id>", "game ID")
  .requiredOption("--action <name>", "Idle|Move|SetupCamp|BreakDownCamp|Dig|Rest|Help")
  .option("--options <csv>", "comma-separated options payload")
  .option("--left-hand <item>", "left hand item", "")
  .option("--right-hand <item>", "right hand item", "")
  .option("--skip-checks", "skip submission-phase and already-submitted checks", false)
  .action(withRuntime(handleSubmitAction));

const loop = program.command("loop").description("Automation helpers");

loop
  .command("tick")
  .description("Run one service tick (VRF + upkeep progression)")
  .option(
    "--max-gameplay-cycles <count>",
    "max gameplay performUpkeep cycles in one tick",
    "2"
  )
  .action(withRuntime(handleLoopTick));

const game = program.command("game").description("Game runtime utilities");

game
  .command("watch")
  .description("Watch game state over time")
  .requiredOption("--game-id <id>", "game ID")
  .option("--interval <seconds>", "poll interval in seconds", "5")
  .option("--iterations <count>", "number of checks; 0 means until Ctrl+C", "0")
  .option("--show-unchanged", "emit every check, not only state changes", false)
  .option("--json-lines", "emit one JSON object per line", false)
  .action(withRuntime(handleGameWatch));

const player = program.command("player").description("Player-centric utilities");

player
  .command("info")
  .description("Show per-player state for a game")
  .requiredOption("--game-id <id>", "game ID")
  .option("--player <address>", "player address (defaults to current wallet)")
  .action(withRuntime(handlePlayerInfo));

const map = program.command("map").description("Board and map utilities");

map
  .command("snapshot")
  .description("Render an ASCII map snapshot")
  .requiredOption("--game-id <id>", "game ID")
  .action(withRuntime(handleMapSnapshot));

program
  .command("interactive")
  .description("Launch interactive CLI mode")
  .action(withRuntime(handleInteractive));

program.parseAsync(process.argv).catch((err) => {
  console.error(err.message || err);
  process.exitCode = 1;
});
