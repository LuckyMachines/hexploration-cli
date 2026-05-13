import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createPublicClient,
  createWalletClient,
  http,
  isAddress
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { loadXenovoyaContracts } from "./contracts.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..", "..");
const defaultHexRoot = path.resolve(repoRoot, "..", "xenovoya");

function normalizePrivateKey(value) {
  if (!value) return value;
  return value.startsWith("0x") ? value : `0x${value}`;
}

function assertRpcUrl(rpcUrl) {
  if (!rpcUrl || typeof rpcUrl !== "string") {
    throw new Error(
      "Missing RPC URL. Provide --rpc-url or RPC_URL in environment."
    );
  }
}

function resolveHexRoot(inputPath) {
  if (!inputPath) {
    return defaultHexRoot;
  }
  return path.resolve(inputPath);
}

export function resolveRuntimeOptions(globalOptions) {
  const network = globalOptions.network || process.env.NETWORK || "sepolia";
  const rpcUrl =
    globalOptions.rpcUrl ||
    process.env.RPC_URL ||
    (network === "sepolia"
      ? "https://ethereum-sepolia-rpc.publicnode.com"
      : undefined);
  const privateKey = normalizePrivateKey(
    globalOptions.privateKey || process.env.PRIVATE_KEY
  );
  const json = Boolean(globalOptions.json);
  const hexRoot = resolveHexRoot(
    globalOptions.hexRoot || process.env.XENOVOYA_ROOT
  );

  assertRpcUrl(rpcUrl);

  const loaded = loadXenovoyaContracts(hexRoot, network);

  const publicClient = createPublicClient({
    transport: http(rpcUrl)
  });

  let walletClient;
  let account;
  if (privateKey) {
    account = privateKeyToAccount(privateKey);
    walletClient = createWalletClient({
      account,
      transport: http(rpcUrl)
    });
  }

  if (account && !isAddress(account.address)) {
    throw new Error("Invalid private key/account.");
  }

  return {
    network,
    rpcUrl,
    json,
    hexRoot,
    privateKey,
    publicClient,
    walletClient,
    account,
    contracts: loaded.contracts,
    addresses: loaded.addresses,
    metadata: {
      deploymentsPath: loaded.deploymentsPath,
      abiDir: loaded.abiDir
    }
  };
}

export function requireWallet(context) {
  if (!context.walletClient || !context.account) {
    throw new Error(
      "This command requires a signing key. Provide --private-key or PRIVATE_KEY."
    );
  }
}
