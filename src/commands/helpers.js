export function tupleField(tupleResult, fieldName, index, fallback = []) {
  if (tupleResult && fieldName in tupleResult) {
    return tupleResult[fieldName];
  }
  if (Array.isArray(tupleResult) && tupleResult[index] !== undefined) {
    return tupleResult[index];
  }
  return fallback;
}

export function parseCsv(input) {
  if (!input) return [];
  return String(input)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function tupleObject(
  tupleResult,
  entries = [],
  options = { includeRaw: false }
) {
  const output = {};
  for (const [name, index, fallback = null] of entries) {
    output[name] = tupleField(tupleResult, name, index, fallback);
  }
  if (options.includeRaw) {
    output.raw = tupleResult;
  }
  return output;
}

export function parseZoneAlias(zoneAlias) {
  const match = String(zoneAlias || "").match(/^\s*(-?\d+)\s*,\s*(-?\d+)\s*$/);
  if (!match) return null;
  return { x: Number(match[1]), y: Number(match[2]) };
}
