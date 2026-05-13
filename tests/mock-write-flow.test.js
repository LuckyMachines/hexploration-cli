import test from "node:test";
import assert from "node:assert/strict";

import { handleGamesCreate, handleGamesJoin, handleGamesList } from "../src/commands/games.js";
import { handleSubmitAction } from "../src/commands/actions.js";
import { handleLoopTick } from "../src/commands/loop.js";
import { handlePlayerInfo } from "../src/commands/player.js";
import { handleMapSnapshot } from "../src/commands/map.js";
import { handleStatus } from "../src/commands/status.js";
import { handleGameWatch } from "../src/commands/watch.js";

import { createMockContext, silenceConsole } from "./utils/mock-context.js";

test("mock smoke: read handlers return expected structure", async () => {
  const { context } = createMockContext();

  const status = await silenceConsole(() => handleStatus(context, { gameId: "3" }));
  const games = await silenceConsole(() => handleGamesList(context));
  const player = await silenceConsole(() =>
    handlePlayerInfo(context, { gameId: "3", player: context.account.address })
  );
  const map = await silenceConsole(() => handleMapSnapshot(context, { gameId: "3" }));

  assert.equal(status.network, "sepolia");
  assert.equal(status.game.gameID, "3");
  assert.equal(games.totalOpenGames, 1);
  assert.equal(player.playerID, "7");
  assert.equal(player.queue.canSubmit, true);
  assert.match(map.ascii, /L/);
});

test("mock smoke: write handlers perform contract writes", async () => {
  const { context, state } = createMockContext();

  const created = await silenceConsole(() => handleGamesCreate(context, { players: "2" }));
  const joined = await silenceConsole(() => handleGamesJoin(context, { gameId: "3" }));
  const submitted = await silenceConsole(() =>
    handleSubmitAction(context, {
      gameId: "3",
      action: "Idle",
      options: "",
      leftHand: "",
      rightHand: ""
    })
  );
  const loop = await silenceConsole(() =>
    handleLoopTick(context, { maxGameplayCycles: "2" })
  );

  assert.equal(created.gameID, "9");
  assert.equal(joined.playerID, "7");
  assert.equal(submitted.action, "Idle");
  assert.equal(loop.controller.progressed, true);
  assert.equal(loop.gameplay.cycles, 1);

  assert.ok(state.writeCalls.length >= 6);
  assert.equal(state.simulateCalls.length, state.writeCalls.length);
  assert.equal(state.waitCalls.length, state.writeCalls.length);
});

test("mock smoke: game watch runs bounded polling loop", async () => {
  const { context } = createMockContext();
  const result = await silenceConsole(() =>
    handleGameWatch(context, {
      gameId: "3",
      interval: "0.01",
      iterations: "3",
      showUnchanged: true
    })
  );

  assert.equal(result.checks, 3);
  assert.equal(result.emitted, 3);
});
