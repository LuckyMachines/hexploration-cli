import { toBigInt } from "../core/xenovoya.js";
import { loadGameStatus } from "./status.js";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function compactSummary(snapshot) {
  return {
    gameID: snapshot.gameID,
    phase: snapshot.phase,
    day: snapshot.day,
    queueID: snapshot.queue.fromQueue,
    queuePhase: snapshot.queue.phase,
    landingSite: snapshot.landingSite,
    activeZones: snapshot.activeZonesCount,
    players: snapshot.players
  };
}

export async function handleGameWatch(context, options) {
  if (!options.gameId) {
    throw new Error("--game-id is required");
  }

  const intervalSeconds = Number(options.interval ?? 5);
  if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) {
    throw new Error("--interval must be a positive number of seconds");
  }

  const iterations = Number(options.iterations ?? 0);
  if (!Number.isInteger(iterations) || iterations < 0) {
    throw new Error("--iterations must be a non-negative integer");
  }

  const gameID = toBigInt(options.gameId, "game-id");
  const jsonLines = Boolean(options.jsonLines || context.json);
  const showUnchanged = Boolean(options.showUnchanged);

  let running = true;
  let emitted = 0;
  let checks = 0;
  let previousFingerprint = null;

  const onSignal = () => {
    running = false;
  };

  process.on("SIGINT", onSignal);
  process.on("SIGTERM", onSignal);

  try {
    while (running) {
      if (iterations > 0 && checks >= iterations) {
        break;
      }

      const snapshot = await loadGameStatus(context, gameID);
      const compact = compactSummary(snapshot);
      const fingerprint = JSON.stringify(compact);
      const changed = previousFingerprint !== fingerprint;

      if (changed || showUnchanged) {
        emitted += 1;
        if (jsonLines) {
          console.log(
            JSON.stringify({
              timestamp: new Date().toISOString(),
              changed,
              snapshot: compact
            })
          );
        } else {
          const playerSummary = compact.players
            .map((player) => `P${player.playerID}@${player.zone}`)
            .join(", ");
          console.log(
            `[${new Date().toISOString()}] game=${compact.gameID} phase=${compact.phase} day=${compact.day} queue=${compact.queueID}/${compact.queuePhase ?? "n/a"} activeZones=${compact.activeZones} players=${playerSummary || "none"}`
          );
        }
      }

      previousFingerprint = fingerprint;
      checks += 1;

      if (iterations > 0 && checks >= iterations) {
        break;
      }

      await sleep(intervalSeconds * 1000);
    }
  } finally {
    process.off("SIGINT", onSignal);
    process.off("SIGTERM", onSignal);
  }

  const result = {
    gameID: gameID.toString(),
    checks,
    emitted,
    intervalSeconds
  };

  if (!jsonLines) {
    console.log(
      `Watch finished for game ${result.gameID}. Checks=${result.checks}, emitted=${result.emitted}`
    );
  }

  return result;
}
