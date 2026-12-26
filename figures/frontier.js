// Draws Figure 1 (score against cost per solved task, Terminal-Bench 4.1) from the
// leaderboard submission files. Usage:
//   node frontier.js <path to terminal-bench/leaderboard/submissions> <output.svg>
const fs = require("fs");
const [dir, out] = process.argv.slice(2);
const rows = [];
for (const f of fs.readdirSync(dir)) {
  const j = JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"));
  if (j.leaderboard !== "4-1-0" || !j.metrics.successes) continue;
  const m = j.metrics;
  rows.push({
    agent: j.metadata.agent_display.label, model: j.metadata.model_display.label,
    score: m.accuracy, ci: m.accuracy_ci95_half_width, cost: m.total_cost_usd / m.successes,
  });
}
// Open-weight classification follows vendor cards and Vals.ai, and is not verified for every row.
const OPEN = new Set(["DeepSeek V4.1 Flash 1214", "DeepSeek V4.1 Flash 1017", "Kimi K3.1 Pro", "GLM 5.4", "GLM-5.3-Flash"]);
const OURS = "DeepSeek V4.1 Flash 1214";
const pareto = rows.filter(a => !rows.some(b => b !== a && b.score >= a.score && b.cost <= a.cost && (b.score > a.score || b.cost < a.cost)))
  .sort((a, b) => a.cost - b.cost);

const W = 980, H = 640, L = 78, R = 24, T = 40, B = 76;
const xmin = 0.15, xmax = 100, ymin = 30, ymax = 76;
const X = c => L + (Math.log10(c) - Math.log10(xmin)) / (Math.log10(xmax) - Math.log10(xmin)) * (W - L - R);
const Y = s => T + (ymax - s) / (ymax - ymin) * (H - T - B);
const e = [];
const p = s => e.push(s);
p(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Helvetica, Arial, sans-serif" font-size="13">`);
p(`<rect width="${W}" height="${H}" fill="#ffffff"/>`);
// target regions
const box = (x0, x1, y0, y1, fill) =>
  p(`<rect x="${X(x0)}" y="${Y(y1)}" width="${X(x1) - X(x0)}" height="${Y(y0) - Y(y1)}" fill="${fill}" stroke="none"/>`);
const note = (y, txt) => p(`<text x="${X(0.16)}" y="${Y(y)}" fill="#2e5d34" font-size="12" font-style="italic">${txt}</text>`);
box(xmin, 0.5, 60.6, ymax, "#e3f2e3");
box(xmin, 2, 68, ymax, "#c8e6c9");
note(74.2, "full success: at least 68% at no more than $2");
note(62.2, "success: above 60.6% at no more than $0.5");
// grid
for (const c of [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100]) {
  p(`<line x1="${X(c)}" y1="${T}" x2="${X(c)}" y2="${H - B}" stroke="#e6e8eb"/>`);
  p(`<text x="${X(c)}" y="${H - B + 20}" text-anchor="middle" fill="#333">$${c}</text>`);
}
for (let s = 30; s <= 75; s += 5) {
  p(`<line x1="${L}" y1="${Y(s)}" x2="${W - R}" y2="${Y(s)}" stroke="#e6e8eb"/>`);
  p(`<text x="${L - 10}" y="${Y(s) + 4}" text-anchor="end" fill="#333">${s}%</text>`);
}
p(`<rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="none" stroke="#333"/>`);
p(`<text x="${(L + W - R) / 2}" y="${H - 26}" text-anchor="middle" font-size="14">Cost per solved task (USD, log scale)</text>`);
p(`<text transform="translate(22 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" font-size="14">Resolution rate, 95% interval</text>`);
// frontier staircase
let d = `M ${X(pareto[0].cost)} ${Y(pareto[0].score)}`;
for (let i = 1; i < pareto.length; i++) d += ` H ${X(pareto[i].cost)} V ${Y(pareto[i].score)}`;
d += ` H ${W - R}`;
p(`<path d="${d}" fill="none" stroke="#111" stroke-width="1.6" stroke-dasharray="6 3"/>`);
// points
for (const r of rows) {
  if (r.score < ymin || r.cost < xmin || r.cost > xmax) continue;
  const open = OPEN.has(r.model), ours = r.model === OURS && r.agent === "Claude Code";
  const col = open ? "#1f6feb" : "#8a8f98";
  p(`<line x1="${X(r.cost)}" y1="${Y(r.score - r.ci)}" x2="${X(r.cost)}" y2="${Y(r.score + r.ci)}" stroke="${col}" stroke-width="1.2"/>`);
  p(`<circle cx="${X(r.cost)}" cy="${Y(r.score)}" r="${ours ? 7 : 5}" fill="${col}" stroke="${ours ? "#d1242f" : "#fff"}" stroke-width="${ours ? 2.5 : 1}"/>`);
}
// labels: [agent, model, dx, dy, anchor]
const labels = [
  ["GitHub Copilot", "Fusion", -10, -10, "end"], ["Claude Code", "Opus 5.6", 8, -14, "start"],
  ["Claude Code", "Sonnet 5.6", -10, 3, "end"], ["Codex", "GPT-6.3 Astra", 10, 5, "start"],
  ["Antigravity CLI", "Gemini 4 Carbon", -10, 4, "end"], ["Codex", "GPT-6.2 Sol", 10, -6, "start"],
  ["Claude Code", "Kimi K3.1 Pro", -10, 4, "end"], ["Claude Code", "DeepSeek V4.1 Flash 1214", 12, 18, "start"],
  ["Muse Code", "Muse Ember 1.1", 9, 14, "start"], ["Claude Code", "Fable 5.2", -8, -8, "end"],
  ["Claude Code", "DeepSeek V4.1 Flash 1017", -8, -10, "end"], ["Claude Code", "GLM 5.4", 10, 16, "start"],
  ["mini-swe-agent", "Qwen4 Max", -8, -12, "end"],
];
for (const [a, m, dx, dy, an] of labels) {
  const r = rows.find(r => r.agent === a && r.model === m);
  if (!r) continue;
  const ours = m === OURS;
  p(`<text x="${X(r.cost) + dx}" y="${Y(r.score) + dy}" text-anchor="${an}" font-size="${ours ? 13 : 11.5}" ${ours ? 'font-weight="bold" fill="#d1242f"' : 'fill="#222"'}>${m === "DeepSeek V4.1 Flash 1214" ? "Flash 1214, Claude Code" : m === "DeepSeek V4.1 Flash 1017" ? "Flash 1017" : m}</text>`);
}
// legend
const lx = W - R - 250, ly = T + 400;
p(`<rect x="${lx - 12}" y="${ly - 20}" width="250" height="108" fill="#fff" stroke="#bbb"/>`);
p(`<circle cx="${lx}" cy="${ly}" r="5" fill="#8a8f98"/><text x="${lx + 14}" y="${ly + 4}">published point, model unclassified</text>`);
p(`<circle cx="${lx}" cy="${ly + 22}" r="5" fill="#1f6feb"/><text x="${lx + 14}" y="${ly + 26}">published point, open-weight model</text>`);
p(`<circle cx="${lx}" cy="${ly + 44}" r="7" fill="#1f6feb" stroke="#d1242f" stroke-width="2.5"/><text x="${lx + 14}" y="${ly + 48}">the lab's starting point</text>`);
p(`<line x1="${lx - 8}" y1="${ly + 66}" x2="${lx + 8}" y2="${ly + 66}" stroke="#111" stroke-width="1.6" stroke-dasharray="6 3"/><text x="${lx + 14}" y="${ly + 70}">published cost-score frontier</text>`);
p(`</svg>`);
fs.writeFileSync(out, e.join("\n"));
console.log(`${rows.length} rows, ${pareto.length} on the frontier:`, pareto.map(r => `${r.model} (${r.cost.toFixed(2)}, ${r.score.toFixed(1)})`).join("; "));
