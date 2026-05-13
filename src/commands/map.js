import { readContract, toBigInt } from "../core/xenovoya.js";
import { printOutput } from "../core/output.js";
import { parseZoneAlias, tupleField } from "./helpers.js";

function zoneAlias(x, y) {
  return `${x},${y}`;
}

function buildPlayerLookup(players) {
  const lookup = new Map();
  for (const player of players) {
    const existing = lookup.get(player.zone) || [];
    existing.push(player.playerID);
    lookup.set(player.zone, existing);
  }
  return lookup;
}

function renderAsciiMap(rows, columns, activeZones, landingSite, players) {
  const activeSet = new Set(activeZones.map((value) => String(value)));
  const playerLookup = buildPlayerLookup(players);
  const lines = [];

  for (let y = 0; y < rows; y += 1) {
    const prefix = String(y).padStart(2, "0");
    const rowCells = [];
    for (let x = 0; x < columns; x += 1) {
      const key = zoneAlias(x, y);
      let token = activeSet.has(key) ? "A" : ".";
      if (key === landingSite && landingSite !== "") token = "L";
      const playersHere = playerLookup.get(key);
      if (playersHere && playersHere.length > 0) {
        token = playersHere.length > 1 ? "*" : String(playersHere[0]).slice(-1);
      }
      rowCells.push(token);
    }
    lines.push(`${prefix} ${y % 2 === 1 ? " " : ""}${rowCells.join(" ")}`);
  }

  return lines.join("\n");
}

export async function handleMapSnapshot(context, options) {
  if (!options.gameId) {
    throw new Error("--game-id is required");
  }

  const gameID = toBigInt(options.gameId, "game-id");
  const boardAddress = context.contracts.board.address;

  const [sizeRaw, activeZonesRaw, landingSite, phase, day, locationsRaw] = await Promise.all([
    readContract(context, "summary", "boardSize", [boardAddress]),
    readContract(context, "summary", "activeZones", [boardAddress, gameID]),
    readContract(context, "summary", "landingSite", [boardAddress, gameID]),
    readContract(context, "summary", "currentPhase", [boardAddress, gameID]),
    readContract(context, "summary", "currentDay", [boardAddress, gameID]),
    readContract(context, "summary", "allPlayerLocations", [boardAddress, gameID])
  ]);

  const rows = Number(tupleField(sizeRaw, "rows", 0, 0));
  const columns = Number(tupleField(sizeRaw, "columns", 1, 0));
  const activeZones = tupleField(activeZonesRaw, "zones", 0, []);
  const activeTiles = tupleField(activeZonesRaw, "tiles", 1, []);
  const campsites = tupleField(activeZonesRaw, "campsites", 2, []);

  const playerIDs = tupleField(locationsRaw, "playerIDs", 0, []);
  const playerZones = tupleField(locationsRaw, "playerZones", 1, []);
  const players = playerIDs.map((playerID, index) => ({
    playerID: playerID.toString(),
    zone: playerZones[index] || ""
  }));

  const parsedActive = activeZones
    .map((zone) => ({ zone, coords: parseZoneAlias(zone) }))
    .filter((item) => item.coords !== null)
    .map((item) => item.zone);

  const ascii = renderAsciiMap(rows, columns, parsedActive, landingSite, players);

  const result = {
    network: context.network,
    gameID: gameID.toString(),
    phase,
    day: day.toString(),
    board: {
      rows,
      columns
    },
    landingSite,
    activeZoneCount: activeZones.length,
    activeTiles: activeTiles.map((value) => Number(value)),
    campsites,
    players,
    ascii
  };

  printOutput(context, result, () => {
    console.log(`Game ${gameID.toString()} map snapshot`);
    console.log(`Phase: ${phase}  Day: ${day.toString()}`);
    console.log(`Board: ${rows}x${columns}`);
    console.log(`Landing site: ${landingSite || "(not set)"}`);
    console.log("Legend: . = inactive, A = active, L = landing, 0-9 = player id suffix, * = multiple players");
    console.log(ascii);
    if (players.length > 0) {
      console.log("Players:");
      console.table(players);
    }
  });

  return result;
}
