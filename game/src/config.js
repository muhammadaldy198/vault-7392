// RIPPLE SHEET — diagonal ripple bands cross the sheet, fast glass
// troughs and slow frost crests. Angle is weight: cross crests square
// and stall, run along a trough and fly.
export const W = 1280, H = 800;
export const ENDS = 8, STONES_PER_TEAM = 8;
export const TEAMS = [
  { name: "CRIMSON", color: "#e0342b", dark: "#8f1d17" },
  { name: "AZURE", color: "#2470d8", dark: "#14457f" },
];
export const CALLS = ["DRAW", "TAKEOUT", "GUARD", "THREAD"];
export const AI_SKIPS = [
  { name: "Skip Vea", aimErr: 0.016, weightErr: 0.045 },
  { name: "Skip Odo", aimErr: 0.010, weightErr: 0.032 },
  { name: "Skip Marra", aimErr: 0.006, weightErr: 0.020 },
];
export const HACK = { x: 175, y: 400 };
export const HOUSE = { x: 1045, y: 400 };
export const HOUSE_R = 112, STONE_R = 17;
export const SHEET = { x0: 110, x1: 1175, half: 205 };
export const HOG_X = 400;
export const VAULT = { locked: 1 };
export function bandFriction(x, y, sweeping) {
  return sweeping ? 88 : 108;
}
export function vaultLocked() {
  return "vaulted";
}
export function inSnow() { return false; }
