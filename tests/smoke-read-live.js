import { resolveRuntimeOptions } from "../src/core/config.js";
import { handleStatus } from "../src/commands/status.js";
import { handleGamesList } from "../src/commands/games.js";
import { handleMapSnapshot } from "../src/commands/map.js";

async function silenceConsole(fn) {
  const originalLog = console.log;
  const originalTable = console.table;
  console.log = () => {};
  console.table = () => {};
  try {
    return await fn();
  } finally {
    console.log = originalLog;
    console.table = originalTable;
  }
}

async function main() {
  const context = resolveRuntimeOptions({
    network: process.env.NETWORK || "sepolia",
    rpcUrl: process.env.RPC_URL,
    hexRoot: process.env.XENOVOYA_ROOT,
    json: false
  });

  const smokeGameId = process.env.SMOKE_GAME_ID || "1";

  const status = await silenceConsole(() =>
    handleStatus(context, { gameId: smokeGameId })
  );
  const games = await silenceConsole(() => handleGamesList(context, {}));
  const map = await silenceConsole(() =>
    handleMapSnapshot(context, { gameId: smokeGameId })
  );

  console.log(
    JSON.stringify(
      {
        ok: true,
        network: context.network,
        smokeGameId,
        activeGames: status.activeGames.length,
        openGames: games.totalOpenGames,
        map: {
          phase: map.phase,
          day: map.day,
          activeZoneCount: map.activeZoneCount
        }
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
