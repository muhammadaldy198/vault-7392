// Hourglass rules: hog line, free-guard zone, button scoring, hammer,
// THREAD call (through the waist, never in snow, finish in house).
import { HOUSE, HOUSE_R, HOG_X, STONE_R } from "./config.js";

export function distToButton(s) { return Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y); }
export function inHouse(s) { return !s.out && distToButton(s) <= HOUSE_R + STONE_R; }
export function inFreeGuardZone(s) {
  return !s.out && s.x > HOG_X && s.x < HOUSE.x - HOUSE_R && !inHouse(s);
}
export function hogViolation(stone, touched) {
  return !stone.out && !touched && stone.x < HOG_X;
}
export function scoreEnd(stones) {
  const counting = stones.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!counting.length) return { team: -1, points: 0, counting: [] };
  const winner = counting[0].team;
  let points = 0;
  for (const s of counting) { if (s.team !== winner) break; points++; }
  return { team: winner, points, counting: counting.slice(0, points) };
}
export function shotAchieved(call, stone, before, after) {
  if (call === "DRAW") return inHouse(stone);
  if (call === "THREAD") return !stone.snowed && inHouse(stone);
  if (call === "GUARD") return inFreeGuardZone(stone);
  if (call === "FREEZE") {
    return after.some((s) => s !== stone && !s.out &&
      Math.hypot(s.x - stone.x, s.y - stone.y) < STONE_R * 2.6);
  }
  if (call === "TAKEOUT") {
    return before.some((s) => s.team !== stone.team &&
      !after.find((a) => a.id === s.id && !a.out && inHouse(a)));
  }
  return false;
}
export function nextHammer(hammer, result) {
  if (result.team === -1) return hammer;
  return 1 - result.team;
}
