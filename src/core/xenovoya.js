import { requireWallet } from "./config.js";

export async function readContract(context, contractKey, functionName, args = []) {
  const contract = context.contracts[contractKey];
  if (!contract) {
    throw new Error(`Unknown contract key: ${contractKey}`);
  }
  return context.publicClient.readContract({
    address: contract.address,
    abi: contract.abi,
    functionName,
    args
  });
}

export async function writeContract(context, contractKey, functionName, args = []) {
  requireWallet(context);

  const contract = context.contracts[contractKey];
  if (!contract) {
    throw new Error(`Unknown contract key: ${contractKey}`);
  }

  const { request } = await context.publicClient.simulateContract({
    account: context.account,
    address: contract.address,
    abi: contract.abi,
    functionName,
    args
  });

  const hash = await context.walletClient.writeContract(request);
  const receipt = await context.publicClient.waitForTransactionReceipt({ hash });
  return { hash, receipt };
}

export function toBigInt(value, fieldName = "value") {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(value);
  if (typeof value === "string" && value.trim() !== "") {
    return BigInt(value);
  }
  throw new Error(`Unable to parse ${fieldName} as bigint.`);
}

export function normalizeAddressList(addresses) {
  return Object.fromEntries(
    Object.entries(addresses)
      .filter(([, value]) => typeof value === "string" && value.startsWith("0x"))
      .sort(([a], [b]) => a.localeCompare(b))
  );
}
