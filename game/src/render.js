// Top-down render: skins pot and carryover on screen, house, both
// teams, brush trail, end / hammer / cash in every frame.
import { W, H, TEAMS, HOUSE, HACK, HOUSE_R, STONE_R, SHEET, HOG_X, CALLS, ENDS, VAULT } from "./config.js";
import { distToButton, inHouse } from "./rules.js";

function drawSheet(ctx) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#12241c"); bg.addColorStop(1, "#081410");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#d8ecdf";
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % W, y = (i * 291) % H;
    if (x > SHEET.x0 - 26 && x < SHEET.x1 + 26 && Math.abs(y - 400) < SHEET.half + 34) continue;
    ctx.beginPath(); ctx.arc(x, y, 3 + (i % 5), 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#8fb8a2";
  ctx.beginPath(); ctx.roundRect(SHEET.x0 - 14, 400 - SHEET.half - 14,
    SHEET.x1 - SHEET.x0 + 28, SHEET.half * 2 + 28, 26); ctx.fill();
  ctx.fillStyle = "#f4f8f5";
  ctx.beginPath(); ctx.roundRect(SHEET.x0, 400 - SHEET.half,
    SHEET.x1 - SHEET.x0, SHEET.half * 2, 20); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(SHEET.x0, 400 - SHEET.half, SHEET.x1 - SHEET.x0, SHEET.half * 2, 20); ctx.clip();
  ctx.fillStyle = "#e8f4fa"; ctx.fillRect(SHEET.x0, 400 - SHEET.half, SHEET.x1 - SHEET.x0, SHEET.half * 2);
  ctx.restore();
  ctx.fillStyle = "#d64541"; ctx.font = "900 30px system-ui"; ctx.textAlign = "center";
  ctx.fillText("VAULT: SCORE LOCKED EVERY END", 640, 330);
  ctx.fillStyle = "#17352b"; ctx.font = "900 22px system-ui";
  ctx.fillText("POINTS BANKED CANNOT BE LOST", 640, 400 - SHEET.half + 32);
  ctx.textAlign = "left";
  ctx.strokeStyle = "rgba(70,140,105,0.28)"; ctx.lineWidth = 2;
  for (let x = SHEET.x0 + 40; x < SHEET.x1; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 400 - SHEET.half); ctx.lineTo(x, 400 + SHEET.half); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(36,112,216,0.5)"; ctx.setLineDash([14, 10]); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.x0, 400); ctx.lineTo(SHEET.x1, 400); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = "#e0342b"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(HOG_X, 400 - SHEET.half); ctx.lineTo(HOG_X, 400 + SHEET.half); ctx.stroke();
  ctx.fillStyle = "#8f1d17"; ctx.font = "bold 17px system-ui";
  ctx.fillText("HOG LINE", HOG_X - 42, 400 + SHEET.half - 12);
  ctx.fillStyle = "#2c5540"; ctx.fillText("HACK", HACK.x - 24, HACK.y + 52);
  ctx.fillRect(HACK.x - 26, HACK.y - 4, 52, 8);
}
function drawHouse(ctx) {
  const rings = [[HOUSE_R, "#2470d8"], [HOUSE_R * 0.72, "#f4fafe"],
    [HOUSE_R * 0.44, "#e0342b"], [HOUSE_R * 0.18, "#f4fafe"]];
  for (const [r, c] of rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fillStyle = c; ctx.fill();
    ctx.strokeStyle = "rgba(20,60,45,0.35)"; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 7, 0, 7); ctx.fillStyle = "#123"; ctx.fill();
}
function drawStone(ctx, s, shot) {
  ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 7);
  ctx.fillStyle = "rgba(20,60,45,0.28)"; ctx.fill();
  const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R);
  g.addColorStop(0, "#fdfdfd"); g.addColorStop(0.55, "#b9c4cc"); g.addColorStop(1, "#77828c");
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = shot ? 4 : 2; ctx.strokeStyle = shot ? "#ffd23f" : "#4c5862"; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, 10.5, 0, 7);
  ctx.fillStyle = TEAMS[s.team].color; ctx.fill();
  ctx.strokeStyle = TEAMS[s.team].dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(s.x - 8, s.y); ctx.lineTo(s.x + 8, s.y); ctx.stroke();
}
function drawBrush(ctx, s) {
  const swept = s.trail.filter((p) => p.swept);
  if (swept.length > 2) {
    ctx.strokeStyle = "rgba(255,210,63,0.75)"; ctx.lineWidth = 22; ctx.lineCap = "round";
    ctx.beginPath(); swept.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  }
  if (s.trail.length > 2) {
    ctx.strokeStyle = "rgba(70,140,105,0.45)"; ctx.lineWidth = 5;
    ctx.beginPath(); s.trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  }
  if (!s.moving) return;
  const sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp;
  const bx = s.x + ux * 44, by = s.y + uy * 44;
  ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(bx - uy * 30, by + ux * 30); ctx.lineTo(bx + uy * 30, by - ux * 30); ctx.stroke();
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(bx - uy * 30 - ux * 8, by + ux * 30 - uy * 8);
  ctx.lineTo(bx + uy * 30 - ux * 8, by - ux * 30 - uy * 8); ctx.stroke();
  ctx.fillStyle = "#123c28"; ctx.font = "bold 18px system-ui";
  ctx.fillText("SWEEP! vault", Math.min(780, bx - 90), by - 52);
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(8,24,17,0.9)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(143,184,162,0.55)"; ctx.lineWidth = 2; ctx.stroke();
}
export function drawGame(ctx, state) {
  drawSheet(ctx); drawHouse(ctx);
  for (const s of state.stones) if (!s.out) drawBrush(ctx, s);
  const counting = state.stones.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b));
  for (const s of state.stones) if (!s.out) drawStone(ctx, s, counting[0] === s);
  if (state.phase === "aim" && state.turn === 0) {
    ctx.strokeStyle = "rgba(224,52,43,0.85)"; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y);
    ctx.lineTo(HACK.x + Math.cos(state.aimAngle) * 330, HACK.y + Math.sin(state.aimAngle) * 330);
    ctx.stroke(); ctx.setLineDash([]);
    drawStone(ctx, { team: 0, x: HACK.x, y: HACK.y }, false);
  }
  panel(ctx, 18, 14, 560, 86);
  ctx.fillStyle = "#7ee2a8"; ctx.font = "900 34px system-ui";
  ctx.fillText("VAULT", 36, 52);
  ctx.fillStyle = "#eaf6fb"; ctx.font = "bold 19px system-ui";
  ctx.fillText(`END ${state.end}/${ENDS}   HAMMER: ${TEAMS[state.hammer].name}`, 36, 84);
  panel(ctx, 700, 14, 562, 86);
  ctx.font = "900 30px system-ui";
  ctx.fillStyle = TEAMS[0].color; ctx.fillText(`CRIMSON ${state.score[0]}`, 724, 52);
  ctx.fillStyle = TEAMS[1].color; ctx.fillText(`AZURE ${state.score[1]}`, 1000, 52);
  ctx.fillStyle = "#eaf6fb"; ctx.font = "bold 18px system-ui";
  ctx.fillText(`stones left  ●${state.left[0]}  ●${state.left[1]}   call: ${state.call}   vaulted`, 724, 84);
  panel(ctx, 18, H - 92, 1244, 76);
  ctx.fillStyle = "#ffd23f"; ctx.font = "900 27px system-ui";
  ctx.fillText(state.banner, 36, H - 48);
  ctx.fillStyle = "#d3ecdd"; ctx.font = "bold 18px system-ui";
  ctx.fillText(state.hint, 36, H - 20);
  if (state.phase === "aim" && state.turn === 0) {
    ctx.font = "bold 17px system-ui";
    CALLS.forEach((c, i) => {
      ctx.fillStyle = c === state.call ? "#ffd23f" : "#a8d8bc";
      ctx.fillText(`${i + 1} ${c}`, 880 + i * 98, H - 48);
    });
    ctx.fillStyle = "#1d4030"; ctx.fillRect(880, H - 38, 360, 16);
    ctx.fillStyle = "#e0342b"; ctx.fillRect(880, H - 38, 360 * state.power01, 16);
    ctx.fillStyle = "#eaf6fb"; ctx.font = "bold 15px system-ui";
    ctx.fillText(`WEIGHT ${Math.round(state.power01 * 100)} spin ${state.spin > 0 ? "↻" : "↺"}`, 886, H - 24);
  }
}
