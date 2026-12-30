// The opposing skip threads the waist: guards plug it, draws curl
// out of it, takeouts go true through the middle.
import { HACK, HOUSE } from "./config.js";
import { simulateThrow } from "./physics.js";
import { distToButton, inHouse, scoreEnd } from "./rules.js";

function bestLine(target, stones, powerRange) {
  let best = null;
  for (let da = -0.24; da <= 0.24; da += 0.005) {
    for (const power of powerRange) {
      for (const spin of [-1, 1]) {
        const angle = Math.atan2(target.y - HACK.y, target.x - HACK.x) + da;
        const { stone } = simulateThrow(angle, power, spin, stones, false);
        if (stone.out) continue;
        const err = Math.hypot(stone.x - target.x, stone.y - target.y);
        if (!best || err < best.err) best = { angle, power, spin, err };
      }
    }
  }
  return best;
}

export function planAiShot(state, skip, rand) {
  const stones = state.stones.filter((s) => !s.out);
  const result = scoreEnd(stones);
  const shotStone = stones.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  let call = "DRAW", target = { x: HOUSE.x - 14, y: HOUSE.y + 14 }, powers = [450, 475, 500, 525];
  if (shotStone && shotStone.team === 0 && state.thrown >= 4) {
    call = "TAKEOUT"; target = { x: shotStone.x, y: shotStone.y };
    powers = [580, 620, 660, 710];
  } else if (result.team === 1 && state.thrown < 6) {
    call = "GUARD"; target = { x: HOUSE.x - 250, y: HOUSE.y }; powers = [400, 420, 440];
  } else if (shotStone && shotStone.team === 1) {
    call = "THREAD"; target = { x: HOUSE.x - 20, y: HOUSE.y + 18 }; powers = [460, 485, 510];
  }
  const line = bestLine(target, stones, powers) || { angle: 0.04, power: 490, spin: 1 };
  return {
    call,
    angle: line.angle + (rand() - 0.5) * 2 * skip.aimErr,
    power: line.power * (1 + (rand() - 0.5) * 2 * skip.weightErr),
    spin: line.spin,
  };
}
