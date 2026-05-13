function normalizeJsonValue(value) {
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(normalizeJsonValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, normalizeJsonValue(nested)])
    );
  }
  return value;
}

export function printOutput(context, data, renderText) {
  if (context.json) {
    console.log(JSON.stringify(normalizeJsonValue(data), null, 2));
    return;
  }
  renderText();
}

export function formatKeyValue(key, value) {
  return `${key}: ${value}`;
}
