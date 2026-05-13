export const ACTION_TYPES = [
  "Idle",
  "Move",
  "SetupCamp",
  "BreakDownCamp",
  "Dig",
  "Rest",
  "Help"
];

export function resolveActionIndex(actionName) {
  const cleaned = String(actionName || "").trim().toLowerCase();
  const index = ACTION_TYPES.findIndex(
    (value) => value.toLowerCase() === cleaned
  );
  if (index < 0) {
    const allowed = ACTION_TYPES.join(", ");
    throw new Error(`Unknown action '${actionName}'. Allowed: ${allowed}`);
  }
  return index;
}
