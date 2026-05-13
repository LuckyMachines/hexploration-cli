import fs from "node:fs";
import path from "node:path";

const ABI_FILES = {
  board: "XenovoyaBoard.json",
  controller: "XenovoyaController.json",
  summary: "GameSummary.json",
  playerSummary: "PlayerSummary.json",
  queue: "XenovoyaQueue.json",
  setup: "GameSetup.json",
  gameplay: "XenovoyaGameplay.json",
  events: "GameEvents.json"
};

const ADDRESS_KEYS = {
  board: "XENOVOYA_BOARD",
  controller: "XENOVOYA_CONTROLLER",
  summary: "GAME_SUMMARY",
  playerSummary: "PLAYER_SUMMARY",
  queue: "GAME_QUEUE",
  setup: "GAME_SETUP",
  gameplay: "GAMEPLAY",
  events: "GAME_EVENTS",
  registry: "GAME_REGISTRY"
};

function readJsonFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing file: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

export function loadXenovoyaContracts(hexRoot, network) {
  const deploymentsPath = path.resolve(hexRoot, "deployments.json");
  const deployments = readJsonFile(deploymentsPath);
  const networkAddresses = deployments[network];

  if (!networkAddresses) {
    const available = Object.keys(deployments).join(", ");
    throw new Error(
      `Network '${network}' not found in deployments.json. Available: ${available}`
    );
  }

  const abiDir = path.resolve(hexRoot, "abi");
  const contracts = {};

  for (const [contractKey, abiFile] of Object.entries(ABI_FILES)) {
    const addressKey = ADDRESS_KEYS[contractKey];
    const address = networkAddresses[addressKey];
    if (!address) {
      throw new Error(
        `Missing address key '${addressKey}' for network '${network}' in deployments.json`
      );
    }
    const abiPath = path.resolve(abiDir, abiFile);
    const abi = readJsonFile(abiPath);
    contracts[contractKey] = { address, abi, abiPath, addressKey };
  }

  const registryAddress = networkAddresses[ADDRESS_KEYS.registry];
  if (!registryAddress) {
    throw new Error(
      `Missing address key '${ADDRESS_KEYS.registry}' for network '${network}' in deployments.json`
    );
  }

  return {
    deploymentsPath,
    abiDir,
    contracts,
    addresses: {
      ...networkAddresses,
      GAME_REGISTRY: registryAddress
    }
  };
}
