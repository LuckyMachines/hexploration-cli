import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";

const ANVIL_PRIVATE_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const ANVIL_PRIVATE_KEY_DEC =
  "77814517325470205911140941194401928579557062014761831930645393041380819009408";
const ANVIL_ADDRESS = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";

function getRepoPaths() {
  const cliRoot = process.cwd();
  const hexRoot = path.resolve(cliRoot, "..", "xenovoya");
  return { cliRoot, hexRoot };
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close((err) => {
        if (err) reject(err);
        else resolve(port);
      });
    });
    server.on("error", reject);
  });
}

function waitForAnvilReady(proc, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Timed out waiting for anvil startup."));
    }, timeoutMs);

    function onData(data) {
      const text = data.toString();
      if (text.includes("Listening on") || text.includes("127.0.0.1")) {
        cleanup();
        resolve();
      }
    }

    function onExit(code) {
      cleanup();
      reject(new Error(`Anvil exited unexpectedly with code ${code}`));
    }

    function cleanup() {
      clearTimeout(timeout);
      proc.stdout?.off("data", onData);
      proc.stderr?.off("data", onData);
      proc.off("exit", onExit);
    }

    proc.stdout?.on("data", onData);
    proc.stderr?.on("data", onData);
    proc.on("exit", onExit);
  });
}

function parseAddresses(output) {
  const regex = /^\s*([A-Z_]+):\s*(0x[a-fA-F0-9]{40})\s*$/gm;
  const addresses = {};
  let match;
  while ((match = regex.exec(output)) !== null) {
    const [, key, value] = match;
    addresses[key] = value;
  }
  return addresses;
}

function requireAddress(addresses, key) {
  const value = addresses[key];
  if (!value) {
    throw new Error(`Missing deployed address for key '${key}'.`);
  }
  return value;
}

function buildAnvilDeployments(addresses) {
  const required = [
    "GAME_REGISTRY",
    "XENOVOYA_BOARD",
    "XENOVOYA_CONTROLLER",
    "GAME_SUMMARY",
    "PLAYER_SUMMARY",
    "GAME_QUEUE",
    "GAME_SETUP",
    "GAMEPLAY",
    "GAME_EVENTS"
  ];

  for (const key of required) {
    requireAddress(addresses, key);
  }

  return {
    anvil: {
      ...addresses
    }
  };
}

function hardenControllerWiring(addresses, rpcUrl) {
  const board = requireAddress(addresses, "XENOVOYA_BOARD");
  const controller = requireAddress(addresses, "XENOVOYA_CONTROLLER");
  const setup = requireAddress(addresses, "GAME_SETUP");
  const queue = requireAddress(addresses, "GAME_QUEUE");
  const gameplay = requireAddress(addresses, "GAMEPLAY");
  const characterCard = requireAddress(addresses, "CHARACTER_CARD");
  const stateUpdate = addresses.GAME_STATE_UPDATE;
  const controllerRoleTargets = [
    addresses.DAY_NIGHT_TOKEN,
    addresses.DISASTER_TOKEN,
    addresses.ENEMY_TOKEN,
    addresses.ITEM_TOKEN,
    addresses.PLAYER_STATUS_TOKEN,
    addresses.RELIC_TOKEN,
    addresses.EVENT_DECK,
    addresses.AMBUSH_DECK,
    addresses.TREASURE_DECK,
    addresses.LAND_DECK,
    addresses.RELIC_DECK
  ].filter(Boolean);

  // Defensive idempotent grants in case deployment wiring changes.
  runCommand("cast", [
    "send",
    board,
    "addVerifiedController(address)",
    controller,
    "--rpc-url",
    rpcUrl,
    "--private-key",
    ANVIL_PRIVATE_KEY
  ]);

  runCommand("cast", [
    "send",
    board,
    "addVerifiedController(address)",
    setup,
    "--rpc-url",
    rpcUrl,
    "--private-key",
    ANVIL_PRIVATE_KEY
  ]);

  runCommand("cast", [
    "send",
    setup,
    "addVerifiedController(address)",
    controller,
    "--rpc-url",
    rpcUrl,
    "--private-key",
    ANVIL_PRIVATE_KEY
  ]);

  runCommand("cast", [
    "send",
    characterCard,
    "addVerifiedController(address)",
    controller,
    "--rpc-url",
    rpcUrl,
    "--private-key",
    ANVIL_PRIVATE_KEY
  ]);

  tryRunCommand("cast", [
    "send",
    queue,
    "addVerifiedController(address)",
    controller,
    "--rpc-url",
    rpcUrl,
    "--private-key",
    ANVIL_PRIVATE_KEY
  ]);

  tryRunCommand("cast", [
    "send",
    queue,
    "addVerifiedController(address)",
    setup,
    "--rpc-url",
    rpcUrl,
    "--private-key",
    ANVIL_PRIVATE_KEY
  ]);

  tryRunCommand("cast", [
    "send",
    gameplay,
    "addVerifiedController(address)",
    controller,
    "--rpc-url",
    rpcUrl,
    "--private-key",
    ANVIL_PRIVATE_KEY
  ]);

  if (stateUpdate) {
    tryRunCommand("cast", [
      "send",
      stateUpdate,
      "addVerifiedController(address)",
      controller,
      "--rpc-url",
      rpcUrl,
      "--private-key",
      ANVIL_PRIVATE_KEY
    ]);
  }

  for (const target of controllerRoleTargets) {
    tryRunCommand("cast", [
      "send",
      target,
      "addController(address)",
      setup,
      "--rpc-url",
      rpcUrl,
      "--private-key",
      ANVIL_PRIVATE_KEY
    ]);
  }

  tryRunCommand("cast", [
    "send",
    controller,
    "addVerifiedController(address)",
    ANVIL_ADDRESS,
    "--rpc-url",
    rpcUrl,
    "--private-key",
    ANVIL_PRIVATE_KEY
  ]);
}

function runCommand(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    env: options.env,
    encoding: "utf8",
    timeout: options.timeoutMs ?? 300000,
    maxBuffer: 1024 * 1024 * 20
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    const message = [
      `Command failed: ${command} ${args.join(" ")}`,
      `Exit code: ${result.status}`,
      result.stdout,
      result.stderr
    ]
      .filter(Boolean)
      .join("\n");
    throw new Error(message);
  }

  return result;
}

function tryRunCommand(command, args, options = {}) {
  try {
    return runCommand(command, args, options);
  } catch {
    return null;
  }
}

function runCliJson(cliRoot, runtimeArgs, commandArgs) {
  const result = runCommand(
    "node",
    ["src/cli.js", ...commandArgs, "--json", ...runtimeArgs],
    {
      cwd: cliRoot
    }
  );

  const trimmed = result.stdout.trim();
  if (!trimmed) {
    throw new Error(`No JSON output for command: ${commandArgs.join(" ")}`);
  }

  try {
    return JSON.parse(trimmed);
  } catch (err) {
    throw new Error(
      `Failed to parse CLI JSON output for '${commandArgs.join(" ")}'.\nOutput:\n${trimmed}`
    );
  }
}

function runCliJsonLines(cliRoot, runtimeArgs, commandArgs) {
  const result = runCommand("node", ["src/cli.js", ...commandArgs, ...runtimeArgs], {
    cwd: cliRoot
  });

  return result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

async function main() {
  const { cliRoot, hexRoot } = getRepoPaths();
  const port = await getFreePort();
  const rpcUrl = `http://127.0.0.1:${port}`;
  const tempHexRoot = path.join(os.tmpdir(), `xenovoya-e2e-${Date.now()}-${port}`);

  console.log(`[e2e] Starting anvil on unique port ${port}`);
  const anvil = spawn("anvil", ["--port", String(port), "--chain-id", "31337"], {
    stdio: ["ignore", "pipe", "pipe"]
  });

  const shutdown = () => {
    if (!anvil.killed) {
      anvil.kill("SIGTERM");
    }
  };

  process.on("exit", shutdown);
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  try {
    await waitForAnvilReady(anvil);

    console.log("[e2e] Deploying xenovoya contracts to anvil");
    const deploy = runCommand(
      "forge",
      [
        "script",
        "script/DeployXenovoya.s.sol",
        "--rpc-url",
        rpcUrl,
        "--broadcast"
      ],
      {
        cwd: hexRoot,
        env: {
          ...process.env,
          PRIVATE_KEY: ANVIL_PRIVATE_KEY_DEC
        },
        timeoutMs: 600000
      }
    );

    const deployOutput = `${deploy.stdout}\n${deploy.stderr}`;
    const deployedAddresses = parseAddresses(deployOutput);
    hardenControllerWiring(deployedAddresses, rpcUrl);

    console.log("[e2e] Preparing temporary xenovoya root for CLI");
    fs.mkdirSync(tempHexRoot, { recursive: true });
    fs.cpSync(path.join(hexRoot, "abi"), path.join(tempHexRoot, "abi"), {
      recursive: true
    });
    fs.writeFileSync(
      path.join(tempHexRoot, "deployments.json"),
      JSON.stringify(buildAnvilDeployments(deployedAddresses), null, 2)
    );

    const runtimeArgs = [
      "--network",
      "anvil",
      "--rpc-url",
      rpcUrl,
      "--hex-root",
      tempHexRoot,
      "--private-key",
      ANVIL_PRIVATE_KEY
    ];

    console.log("[e2e] Running CLI flow");
    const initialStatus = runCliJson(cliRoot, runtimeArgs, ["status"]);
    const created = runCliJson(cliRoot, runtimeArgs, ["games", "create", "--players", "1"]);
    const gameId = created.gameID;
    const joined = runCliJson(cliRoot, runtimeArgs, ["games", "join", "--game-id", gameId]);

    let submissionReady = false;
    let latestStatus = null;
    for (let i = 0; i < 20; i += 1) {
      latestStatus = runCliJson(cliRoot, runtimeArgs, ["status", "--game-id", gameId]);
      if (latestStatus?.game?.queue?.phase === "1") {
        submissionReady = true;
        break;
      }
      runCliJson(cliRoot, runtimeArgs, ["loop", "tick", "--max-gameplay-cycles", "2"]);
    }

    if (!submissionReady) {
      throw new Error(
        `Game ${gameId} never reached submission phase. Last status: ${JSON.stringify(latestStatus, null, 2)}`
      );
    }

    runCliJson(cliRoot, runtimeArgs, ["player", "info", "--game-id", gameId]);

    const submitted = runCliJson(cliRoot, runtimeArgs, [
      "actions",
      "submit",
      "--game-id",
      gameId,
      "--action",
      "Idle"
    ]);

    const playerAfterSubmit = runCliJson(cliRoot, runtimeArgs, [
      "player",
      "info",
      "--game-id",
      gameId
    ]);

    runCliJson(cliRoot, runtimeArgs, ["map", "snapshot", "--game-id", gameId]);
    const watchLines = runCliJsonLines(cliRoot, runtimeArgs, [
      "game",
      "watch",
      "--game-id",
      gameId,
      "--interval",
      "1",
      "--iterations",
      "2",
      "--show-unchanged",
      "--json-lines"
    ]);
    if (watchLines.length < 2) {
      throw new Error("Expected at least 2 JSON lines from game watch.");
    }

    if (!joined.isRegistered) {
      throw new Error("Expected joined player to be registered.");
    }

    if (submitted.action !== "Idle") {
      throw new Error(`Expected Idle action submission, got '${submitted.action}'.`);
    }

    if (playerAfterSubmit.queue.playerSubmitted !== true) {
      throw new Error("Expected playerSubmitted=true after action submission.");
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          port,
          rpcUrl,
          gameId,
          player: joined.player,
          initialActiveGames: initialStatus.activeGames.length,
          phase: latestStatus.game.phase,
          queuePhase: latestStatus.game.queue.phase,
          submittedTx: submitted.txHash
        },
        null,
        2
      )
    );
  } finally {
    shutdown();
    process.off("exit", shutdown);
    process.off("SIGINT", shutdown);
    process.off("SIGTERM", shutdown);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
