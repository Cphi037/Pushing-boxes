// 《缚阵》测试关卡求解器
//
// 用途：批量验证 fuzhen_levels.js 里每一关"能否在挣脱上限内通关"，并给出最优步数。
// 用法：node tools/solve.js [beam宽度=900]
// 依赖：Node.js（仅在开发机使用，不影响游戏本体）
//
// 原理：给灰盒代码套一层最小 DOM 桩，直接复用 act / analyze / stepBoss 等逻辑，
// 用 beam search 搜索玩家行动序列。搜索以 (玩家, 符石, 步数, 上次被扯节点) 去重。

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const HTML = path.join(ROOT, '缚阵_M1_灰盒.html');
const CONFIG = path.join(ROOT, 'fuzhen_config.js');
const LEVELS = path.join(ROOT, 'fuzhen_levels.js');

// ── 最小 DOM 桩 ─────────────────────────────────────────
function makeEl() {
  return {
    textContent: '', hidden: false, style: {}, className: '',
    classList: { toggle() {}, add() {}, remove() {} },
    children: [],
    appendChild(child) { this.children.push(child); },
    querySelectorAll: () => [],
    addEventListener() {},
    getBoundingClientRect: () => ({ width: 1, height: 1, left: 0, top: 0 }),
  };
}
const ctxProxy = new Proxy({}, {
  get(t, k) {
    if (k === 'createRadialGradient' || k === 'createLinearGradient') {
      return () => ({ addColorStop() {} });
    }
    if (k === 'measureText') return () => ({ width: 10 });
    return () => {};
  },
  set() { return true; },
});
const canvasEl = Object.assign(makeEl(), { getContext: () => ctxProxy, width: 1, height: 1 });
const els = new Map();

global.window = global;
global.document = {
  getElementById: (id) => id === 'board'
    ? canvasEl
    : (els.get(id) || (els.set(id, makeEl()), els.get(id))),
  createElement: () => makeEl(),
  querySelector: () => makeEl(),
  body: makeEl(),
};
global.devicePixelRatio = 1;
global.requestAnimationFrame = () => 0;
global.addEventListener = () => {};
global.AudioContext = undefined;
global.webkitAudioContext = undefined;
global.localStorage = { getItem: () => null, setItem: () => {} };
global.Blob = function () {};
global.URL.createObjectURL = () => 'blob:x';
global.URL.revokeObjectURL = () => {};
global.performance = { now: () => 0 };

// ── 加载配置、关卡与灰盒逻辑 ────────────────────────────
require(CONFIG);
require(LEVELS);

const html = fs.readFileSync(HTML, 'utf8');
const inline = html.match(/<script>([\s\S]*?)<\/script>/);
if (!inline) {
  console.error('未找到内联脚本：' + HTML);
  process.exit(1);
}
vm.runInThisContext(inline[1], { filename: HTML });

const F = window.__fz;
if (!F) {
  console.error('灰盒未暴露 window.__fz，无法求解');
  process.exit(1);
}

// 灰盒每局结算会打印 [缚阵] run 日志；求解时屏蔽，避免刷屏
const print = console.log.bind(console);
console.log = (...args) => {
  if (typeof args[0] === 'string' && args[0].startsWith('[缚阵]')) return;
  print(...args);
};

// ── 搜索 ────────────────────────────────────────────────
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DN = { '0,-1': 'w', '1,0': 'd', '0,1': 's', '-1,0': 'a' };
const WIDTH = Number(process.argv[2] || 900);
const PER_LEVEL_LIMIT_MS = 60000;

function stateKey(s) {
  const nodes = s.nodes.map(n => n.x + ',' + n.y).sort().join(';');
  return s.player.x + ',' + s.player.y + '|' + nodes + '|' + s.steps + '|' + s.lastPulled;
}

function countChar(rows, ch) {
  return rows.join('').split(ch).length - 1;
}

function search(lv) {
  const s0 = F.newState();
  const a0 = F.analyze(s0);
  const startedAt = Date.now();

  if (a0.eff >= lv.threshold && a0.bossInside) {
    return { steps: 0, pushes: 0, path: '', initialArea: a0.eff, timedOut: false };
  }

  let frontier = [{ s: s0, path: [] }];
  for (let depth = 0; depth < lv.escapeLimit; depth++) {
    if (Date.now() - startedAt > PER_LEVEL_LIMIT_MS) {
      return { initialArea: a0.eff, timedOut: true };
    }
    const next = [];
    const seen = new Set();
    for (const node of frontier) {
      for (const [dx, dy] of DIRS) {
        const c = F.cloneState(node.s);
        c.actions = [];
        c.pulls = [];
        F.state = c;
        const before = c.steps;
        if (!F.act(dx, dy) || c.steps === before) continue;
        const step = DN[dx + ',' + dy];
        if (c.status === 'win') {
          return {
            steps: c.steps,
            pushes: c.pushes,
            path: node.path.concat(step).join(''),
            initialArea: a0.eff,
            timedOut: false,
          };
        }
        if (c.status !== 'play') continue;
        const k = stateKey(c);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ s: c, path: node.path.concat(step) });
      }
    }
    // 启发式：优先“妖兽在阵内 + 面积大 + 步数少”
    next.sort((a, b) => {
      const A = F.analyze(a.s), B = F.analyze(b.s);
      const sa = (A.bossInside ? 500 : 0) + A.eff * 10 - a.s.steps;
      const sb = (B.bossInside ? 500 : 0) + B.eff * 10 - b.s.steps;
      return sb - sa;
    });
    frontier = next.slice(0, WIDTH);
    if (!frontier.length) break;
  }
  return { initialArea: a0.eff, timedOut: false };
}

// ── 主流程 ──────────────────────────────────────────────
const results = [];
const total = F.LEVELS.length;

for (let i = 0; i < total; i++) {
  F.state = null;            // 避免 setLevel 把半成品搜索状态写进日志
  F.setLevel(i);
  const lv = F.LEVEL;
  const t0 = Date.now();
  const r = search(lv);
  const ms = Date.now() - t0;

  results.push({ lv, r, ms });
  const dims = lv.rows[0].length + '×' + lv.rows.length;
  const rocks = countChar(lv.rows, '#');
  const head = `${lv.id} ${lv.name}`.padEnd(18, ' ') +
    ` ${dims}  符石=${countChar(lv.rows, 'N')} 岩壁=${rocks}` +
    `  阈值=${lv.threshold} 上限=${lv.escapeLimit}`;
  if (r.timedOut) {
    console.log(head + '  ⏱ 超时（搜索未完成）');
  } else if (r.steps === 0 || r.path) {
    console.log(head + `  ✔ 通关 ${r.steps} 步（推动 ${r.pushes}，余 ${lv.escapeLimit - r.steps}）  ${r.path}`);
  } else {
    console.log(head + '  ✘ 上限内无解');
  }
}

// 汇总
console.log('');
console.log('关卡         初始面积  最优步数  余量  可解');
for (const { lv, r } of results) {
  const solvable = r.timedOut ? '?' : (r.path !== undefined ? '✔' : '✘');
  const steps = r.timedOut || !r.path ? '-' : String(r.steps);
  const room = r.timedOut || !r.path ? '-' : String(lv.escapeLimit - r.steps);
  console.log(
    `${lv.id} ${lv.name}`.padEnd(18, ' ') +
    `  ${String(r.initialArea).padStart(4)}  ${steps.padStart(8)}  ${room.padStart(4)}  ${solvable}`
  );
}
