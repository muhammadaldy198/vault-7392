// Game flow: ripple ends — angle is weight, hammer changes hands.
import { W, H, HACK, HOUSE, CALLS, AI_SKIPS, STONES_PER_TEAM, ENDS } from "./config.js";
import { makeStone, stepStone, collideStones } from "./physics.js";
import { hogViolation, scoreEnd, shotAchieved, nextHammer } from "./rules.js";
import { planAiShot } from "./ai.js";
import { drawGame } from "./render.js";
import { playClick, playRelease, playSweep, playBell, playCheer } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let seed = 20261229;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const state = {
  stones: [], end: 7, hammer: 0, score: [5, 4], left: [8, 8],
  turn: 0, thrown: 0, phase: "aim", call: "THREAD",
  aimAngle: -0.1, power01: 0.7, spin: 1, sweeping: false,
  banner: "END 7 — CRIMSON 5–4 AZURE, vault home",
  hint: "Mouse aims · SPACE throws · hold mouse / S to sweep · snow kills weight",
  active: null, touched: false, before: [], aiTimer: 0, endTimer: 0, idSeq: 1,
};
function banner(text, hint) { state.banner = text; if (hint) state.hint = hint; }
function throwStone(team, angle, power, spin, call) {
  const s = makeStone(team, HACK.x, HACK.y);
  s.id = state.idSeq++; s.spin = spin; s.moving = true;
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  state.before = state.stones.map((o) => ({ id: o.id, team: o.team }));
  state.stones.push(s); state.active = s; state.touched = false;
  state.phase = "running"; state.call = call; state.left[team]--; state.thrown++;
  playRelease();
  banner(team === 0 ? `${call} away — sweep bends it around the guard!`
    : `${AI_SKIPS[2].name} calls ${call}…`);
}
function settleThrow() {
  const s = state.active;
  if (hogViolation(s, state.touched)) {
    s.out = true; banner("HOG LINE! Stone removed — it never crossed.");
  } else if (shotAchieved(state.call, s, state.before, state.stones)) {
    banner(`${state.call} MADE avault home!`); playCheer();
  } else {
    banner(s.snowed ? `${state.call} stalled in the frost.` : `${state.call} missed.`);
  }
  state.active = null;
  if (state.left[0] + state.left[1] === 0) return finishEnd();
  state.turn = 1 - state.turn; state.phase = "aim";
  if (state.turn === 1) state.aiTimer = 0.9;
  else banner(state.banner, "Your stone: 1–4 call · Q/E spin · SPACE throw");
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  if (result.team >= 0) state.score[result.team] += result.points;
  state.hammer = nextHammer(state.hammer, result);
  playBell();
  if (state.end >= ENDS) {
    state.phase = "over";
    const w = state.score[0] === state.score[1] ? "TIED — extra end avault home"
      : `${state.score[0] > state.score[1] ? "CRIMSON" : "AZURE"} TAKES VAULT`;
    banner(`${w}  ${state.score[0]}–${state.score[1]}`, "Press R to play another 8 ends");
    return;
  }
  banner(result.team < 0 ? `BLANK END — hammer stays with ${state.hammer === 0 ? "CRIMSON" : "AZURE"}`
    : `${result.team === 0 ? "CRIMSON" : "AZURE"} scores ${result.points} — hammer changes hands`,
    `End ${state.end + 1} next: draw, vault pocket`);
  state.phase = "between"; state.endTimer = 3.2;
}
function nextEnd() {
  state.end++; state.stones = []; state.left = [STONES_PER_TEAM, STONES_PER_TEAM];
  state.thrown = 0; state.turn = 1 - state.hammer; state.phase = "aim";
  banner(`END ${state.end}/${ENDS} — ${state.hammer === 0 ? "CRIMSON" : "AZURE"} holds the hammer`);
  if (state.turn === 1) state.aiTimer = 0.9;
}
function resetMatch() {
  state.end = 1; state.score = [0, 0]; state.hammer = 0; state.stones = [];
  state.left = [STONES_PER_TEAM, STONES_PER_TEAM]; state.thrown = 0;
  state.turn = 1; state.phase = "aim"; state.aiTimer = 0.9;
  banner("END 1 — AZURE throws first, CRIMSON holds the hammer");
}
function demoScene(kind) {
  const put = (team, x, y) => { const s = makeStone(team, x, y); s.id = state.idSeq++; state.stones.push(s); return s; };
  put(1, HOUSE.x - 8, HOUSE.y + 10); put(0, HOUSE.x + 44, HOUSE.y - 30); put(1, HOUSE.x - 66, HOUSE.y - 48); put(0, 800, 400); put(1, 720, 300); put(0, 735, 505);
  if (kind === "cover") {
    const s = put(0, 885, 345);
    s.vx = 290; s.vy = 58; s.spin = 1; s.moving = true; state.active = s;
    for (let x = 320; x < 880; x += 16)
      s.trail.push({ x, y: 400 - 68 * Math.sin((x - 320) / 560 * Math.PI * 0.85), swept: x > 570 });
    state.phase = "running"; state.call = "THREAD"; state.left = [2, 2];
    banner("Score locked every end — vault!");
  } else if (kind === "aim") {
    state.end = 3; state.score = [2, 2]; state.hammer = 1; state.call = "GUARD";
    state.left = [5, 4]; state.phase = "aim"; state.turn = 0;
    banner("END 3 — park the guard, vault");
  } else {
    put(0, HOUSE.x - 20, HOUSE.y + 26);
    state.end = 8; state.score = [6, 5]; state.hammer = 0; state.call = "THREAD";
    state.left = [0, 0]; state.phase = "between";
    banner("END 8 — CRIMSON vault, lead gone it 6–5");
  }
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) demoScene(shot); else resetMatch();

let mouse = { x: 700, y: 340, down: false };
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * W / r.width;
  mouse.y = (e.clientY - r.top) * H / r.height;
  if (state.phase === "aim" && state.turn === 0)
    state.aimAngle = Math.atan2(mouse.y - HACK.y, mouse.x - HACK.x);
});
canvas.addEventListener("mousedown", () => { mouse.down = true; });
addEventListener("mouseup", () => { mouse.down = false; });
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k >= "1" && k <= "4") state.call = CALLS[Number(k) - 1];
  if (k === "q") state.spin = -1;
  if (k === "e") state.spin = 1;
  if (k === "arrowup") state.power01 = Math.min(1, state.power01 + 0.03);
  if (k === "arrowdown") state.power01 = Math.max(0.15, state.power01 - 0.03);
  if (k === "arrowleft") state.aimAngle -= 0.008;
  if (k === "arrowright") state.aimAngle += 0.008;
  if (k === "s") state.sweeping = true;
  if (k === "r" && state.phase === "over") resetMatch();
  if (k === " " && state.phase === "aim" && state.turn === 0) {
    e.preventDefault();
    throwStone(0, state.aimAngle, 330 + state.power01 * 390, state.spin, state.call);
  }
});
addEventListener("keyup", (e) => { if (e.key.toLowerCase() === "s") state.sweeping = false; });
canvas.addEventListener("wheel", (e) => {
  state.power01 = Math.min(1, Math.max(0.15, state.power01 - Math.sign(e.deltaY) * 0.03));
}, { passive: true });

let last = performance.now(), sweepSound = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!shot) {
    if (state.phase === "aim" && state.turn === 1) {
      state.aiTimer -= dt;
      if (state.aiTimer <= 0) {
        const plan = planAiShot(state, AI_SKIPS[Math.min(2, state.end - 1)], rand);
        throwStone(1, plan.angle, plan.power, plan.spin, plan.call);
      }
    }
    if (state.phase === "between") {
      state.endTimer -= dt; if (state.endTimer <= 0) nextEnd();
    }
    if (state.phase === "running") {
      const sweeping = (mouse.down || state.sweeping) && state.active && state.active.team === 0;
      for (let i = 0; i < 3; i++) {
        for (const s of state.stones) stepStone(s, dt / 3, sweeping && s === state.active);
        if (collideStones(state.stones) > 0) { state.touched = true; playClick(); }
      }
      if (sweeping && now - sweepSound > 240) { playSweep(); sweepSound = now; }
      if (!state.stones.some((s) => s.moving)) settleThrow();
    }
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
