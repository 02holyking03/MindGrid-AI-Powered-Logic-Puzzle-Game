/**
 * MINDGRID – AI-Powered Logic Puzzle Game
 * =========================================
 * Core game engine with adaptive AI obstacle behavior,
 * BFS pathfinding, and animated cyber UI.
 */

"use strict";

/* ========================================
   CONSTANTS
   ======================================== */
const GRID_SIZE = 5;

const CELL = {
  EMPTY:    'empty',
  PLAYER:   'player',
  GOAL:     'goal',
  OBSTACLE: 'obstacle',
};

const LOG_TYPE = {
  BOOT:    'boot',
  INFO:    'info',
  WARN:    'warn',
  DANGER:  'danger',
  SUCCESS: 'success',
};

/** Obstacle count scales with level */
const obstacleCountForLevel = (level) => Math.min(3 + level, 10);

/** Score formula: base minus penalty for moves/shifts */
const calcScore = (level, moves, shifts) =>
  Math.max(0, level * 1000 - moves * 30 - shifts * 15);

/* ========================================
   GAME STATE
   ======================================== */
const state = {
  grid:         [],   // 2D array of CELL types
  playerPos:    null, // { r, c }
  goalPos:      null, // { r, c }
  obstacles:    [],   // [{ r, c }, ...]
  moves:        0,
  shifts:       0,
  level:        1,
  score:        0,
  gameOver:     false,
  won:          false,
  hintActive:   false,
  hintPath:     [],
};

/* ========================================
   DOM REFERENCES
   ======================================== */
const dom = {
  grid:         () => document.getElementById('game-grid'),
  statLevel:    () => document.getElementById('stat-level'),
  statMoves:    () => document.getElementById('stat-moves'),
  statShifts:   () => document.getElementById('stat-shifts'),
  statScore:    () => document.getElementById('stat-score'),
  aiLog:        () => document.getElementById('ai-log'),
  coordDisplay: () => document.getElementById('coord-display'),
  pathStatus:   () => document.getElementById('path-status'),
  progressFill: () => document.getElementById('progress-fill'),
  threatLevel:  () => document.getElementById('threat-level'),
  overlayWin:   () => document.getElementById('overlay-win'),
  overlayLose:  () => document.getElementById('overlay-lose'),
  winMoves:     () => document.getElementById('win-moves'),
  winScore:     () => document.getElementById('win-score'),
};

/* ========================================
   GRID UTILITIES
   ======================================== */

/** Initialize an empty 5×5 grid */
function createEmptyGrid() {
  return Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(CELL.EMPTY)
  );
}

/** Write current state objects into the grid array */
function syncGridFromState() {
  state.grid = createEmptyGrid();
  state.obstacles.forEach(o => { state.grid[o.r][o.c] = CELL.OBSTACLE; });
  state.grid[state.goalPos.r][state.goalPos.c] = CELL.GOAL;
  state.grid[state.playerPos.r][state.playerPos.c] = CELL.PLAYER;
}

/** Get a flat array of all cell positions */
function allPositions() {
  const out = [];
  for (let r = 0; r < GRID_SIZE; r++)
    for (let c = 0; c < GRID_SIZE; c++)
      out.push({ r, c });
  return out;
}

/** Pick random empty cell (excludes given positions) */
function randomEmpty(exclude = []) {
  const excSet = new Set(exclude.map(p => `${p.r},${p.c}`));
  const pool = allPositions().filter(p => !excSet.has(`${p.r},${p.c}`));
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Manhattan distance between two positions */
function manhattan(a, b) { return Math.abs(a.r - b.r) + Math.abs(a.c - b.c); }

/** Check if position is within grid bounds */
function inBounds(r, c) { return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE; }

/* ========================================
   PATHFINDING — BFS
   ======================================== */

/**
 * BFS from `start` to `goal`, treating obstacles as walls.
 * Returns the path as [{r,c},...] including start & goal, or null if no path.
 */
function bfs(start, goal, obstacleSet) {
  const key  = (p) => `${p.r},${p.c}`;
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
  const visited = new Set([key(start)]);
  const queue = [{ pos: start, path: [start] }];

  while (queue.length) {
    const { pos, path } = queue.shift();
    if (pos.r === goal.r && pos.c === goal.c) return path;

    for (const [dr, dc] of dirs) {
      const nr = pos.r + dr, nc = pos.c + dc;
      const nk = `${nr},${nc}`;
      if (!inBounds(nr, nc)) continue;
      if (visited.has(nk)) continue;
      if (obstacleSet.has(nk)) continue;
      visited.add(nk);
      queue.push({ pos: { r: nr, c: nc }, path: [...path, { r: nr, c: nc }] });
    }
  }
  return null; // no path
}

/** Build a Set of obstacle keys for BFS */
function obstacleSetFromState() {
  return new Set(state.obstacles.map(o => `${o.r},${o.c}`));
}

/** Check if at least one path exists for player to reach goal */
function pathExists() {
  return bfs(state.playerPos, state.goalPos, obstacleSetFromState()) !== null;
}

/* ========================================
   GAME INITIALIZATION
   ======================================== */

function initGame(keepLevel = false) {
  if (!keepLevel) state.level = 1;

  state.moves    = 0;
  state.shifts   = 0;
  state.score    = 0;
  state.gameOver = false;
  state.won      = false;
  state.hintActive = false;
  state.hintPath   = [];

  const count = obstacleCountForLevel(state.level);
  let attempts = 0;

  // Keep generating until a valid board (path from player→goal exists)
  do {
    state.playerPos = randomEmpty([]);
    state.goalPos   = randomEmpty([state.playerPos]);

    state.obstacles = [];
    const excluded  = [state.playerPos, state.goalPos];
    for (let i = 0; i < count; i++) {
      const pos = randomEmpty(excluded);
      if (pos) { state.obstacles.push(pos); excluded.push(pos); }
    }

    attempts++;
  } while (!pathExists() && attempts < 200);

  syncGridFromState();
  renderGrid();
  updateStats();
  updateThreatLevel();

  dom.overlayWin().classList.add('hidden');
  dom.overlayLose().classList.add('hidden');

  addLog(`Level ${state.level} initialized. ${count} barriers active.`, LOG_TYPE.BOOT);
  addLog('Neural pathfinding engaged. Navigate to TARGET.', LOG_TYPE.INFO);
}

/** Advance to next level */
function nextLevel() {
  state.level++;
  addLog(`Advancing to Level ${state.level}…`, LOG_TYPE.SUCCESS);
  initGame(true);
}

/* ========================================
   RENDERING
   ======================================== */

/** Full re-render of the grid DOM */
function renderGrid() {
  const gridEl = dom.grid();
  gridEl.innerHTML = '';

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.r = r;
      cell.dataset.c = c;

      // Determine cell type
      const cellType = state.grid[r][c];
      if (cellType !== CELL.EMPTY) cell.classList.add(cellType);

      // Hint highlight (shown on non-player cells along path)
      if (state.hintActive && state.hintPath.length > 1) {
        const onPath = state.hintPath.some(p => p.r === r && p.c === c);
        const isNext = state.hintPath[1]?.r === r && state.hintPath[1]?.c === c;
        if (isNext && cellType === CELL.EMPTY) cell.classList.add('hint');
      }

      // Hover coordinate update
      cell.addEventListener('mouseenter', () => {
        dom.coordDisplay().textContent = `COORD: [${r},${c}]`;
      });

      gridEl.appendChild(cell);
    }
  }

  updatePathStatus();
}

/** Update only moving/changing cells without full re-render */
function softRenderCell(r, c) {
  const gridEl  = dom.grid();
  const cellEl  = gridEl.children[r * GRID_SIZE + c];
  if (!cellEl) return;

  // Clear type classes
  cellEl.classList.remove(CELL.PLAYER, CELL.GOAL, CELL.OBSTACLE, 'hint', 'shifting');
  const cellType = state.grid[r][c];
  if (cellType !== CELL.EMPTY) cellEl.classList.add(cellType);
}

/** Animate obstacle shifting */
function animateObstacleShift(r, c) {
  const gridEl = dom.grid();
  const cellEl = gridEl.children[r * GRID_SIZE + c];
  if (!cellEl) return;
  cellEl.classList.remove('shifting');
  void cellEl.offsetWidth; // force reflow
  cellEl.classList.add('shifting');
}

function updateStats() {
  const fmt2 = n => String(n).padStart(2, '0');
  const fmt4 = n => String(n).padStart(4, '0');

  bumpStat('stat-level',  fmt2(state.level));
  bumpStat('stat-moves',  fmt2(state.moves));
  bumpStat('stat-shifts', fmt2(state.shifts));
  bumpStat('stat-score',  fmt4(state.score));

  // Progress bar: moves toward level goal (20 moves = "full")
  const target = 20;
  const pct = Math.min(100, (state.moves / target) * 100);
  dom.progressFill().style.width = `${pct}%`;
}

function bumpStat(id, newVal) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.textContent !== newVal) {
    el.textContent = newVal;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }
}

function updatePathStatus() {
  const el = dom.pathStatus();
  if (pathExists()) {
    el.textContent = 'PATH: OPEN';
    el.classList.remove('blocked');
  } else {
    el.textContent = 'PATH: BLOCKED';
    el.classList.add('blocked');
  }
}

function updateThreatLevel() {
  const el = dom.threatLevel();
  const dist = manhattan(state.playerPos, state.goalPos);
  if (dist <= 2)      { el.textContent = 'THREAT: CRITICAL'; el.style.color = 'var(--red)'; }
  else if (dist <= 4) { el.textContent = 'THREAT: HIGH';     el.style.color = 'var(--purple)'; }
  else                { el.textContent = 'THREAT: LOW';      el.style.color = 'var(--yellow)'; }
}

/* ========================================
   LOGGING
   ======================================== */
const LOG_TIMES = [];
function addLog(msg, type = LOG_TYPE.INFO) {
  const logEl = dom.aiLog();
  const now   = new Date();
  const ts    = `${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;

  const entry = document.createElement('div');
  entry.classList.add('log-entry', type);
  entry.innerHTML = `<span class="log-time">[${ts}]</span><span class="log-msg">${msg}</span>`;

  logEl.appendChild(entry);
  logEl.scrollTop = logEl.scrollHeight;

  // Keep log trimmed to 40 entries
  while (logEl.children.length > 40) logEl.removeChild(logEl.firstChild);
}

/* ========================================
   AI OBSTACLE ENGINE
   ======================================== */

/**
 * Adaptive AI: After each player move, obstacles try to intercept
 * the player's path using a greedy strategy.
 * Safety: We always verify a path still exists for the player after shifting.
 */
function runAIObstacleShift() {
  const playerPath = bfs(state.playerPos, state.goalPos, obstacleSetFromState());
  if (!playerPath || playerPath.length < 2) return;

  // Target: the next step the player would take on the optimal path
  const targetCell = playerPath[1];
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];

  let shifted = false;
  const numToShift = state.level <= 2 ? 1 : Math.min(2, state.obstacles.length);

  // Sort obstacles: closest to player's next step gets priority
  const sorted = [...state.obstacles].sort((a, b) =>
    manhattan(a, targetCell) - manhattan(b, targetCell)
  );

  let shiftCount = 0;
  for (const obs of sorted) {
    if (shiftCount >= numToShift) break;

    // Try to move obstacle toward the target cell
    const candidates = dirs
      .map(([dr, dc]) => ({ r: obs.r + dr, c: obs.c + dc }))
      .filter(p => {
        if (!inBounds(p.r, p.c)) return false;
        if (p.r === state.playerPos.r && p.c === state.playerPos.c) return false;
        if (p.r === state.goalPos.r   && p.c === state.goalPos.c)   return false;
        const occupied = state.obstacles.some(o =>
          o !== obs && o.r === p.r && o.c === p.c
        );
        return !occupied;
      })
      .sort((a, b) => manhattan(a, targetCell) - manhattan(b, targetCell));

    if (!candidates.length) continue;

    // Test move: ensure player path still exists after shift
    const bestMove = candidates[0];
    const testObstacles = state.obstacles.map(o =>
      o === obs ? bestMove : o
    );
    const testObsSet = new Set(testObstacles.map(o => `${o.r},${o.c}`));
    const pathAfter   = bfs(state.playerPos, state.goalPos, testObsSet);

    if (!pathAfter) continue; // don't block all paths

    // Apply the shift
    const oldR = obs.r, oldC = obs.c;
    obs.r = bestMove.r;
    obs.c = bestMove.c;
    shiftCount++;
    shifted = true;

    // Update grid
    state.grid[oldR][oldC] = CELL.EMPTY;
    state.grid[obs.r][obs.c] = CELL.OBSTACLE;
    softRenderCell(oldR, oldC);
    softRenderCell(obs.r, obs.c);
    animateObstacleShift(obs.r, obs.c);
  }

  if (shifted) {
    state.shifts++;
    const messages = [
      'Barrier repositioned. Recalculating path…',
      'AI adapting — obstacle matrix updated.',
      'Environment adapting to your trajectory.',
      'Neural grid reconfigured. Stay alert.',
      'Obstacle shifted. New threat vector detected.',
    ];
    addLog(messages[Math.floor(Math.random() * messages.length)], LOG_TYPE.WARN);
    clearHint(); // hint is stale now
  }

  state.score = calcScore(state.level, state.moves, state.shifts);
  updateStats();
  updateThreatLevel();
  updatePathStatus();

  // Check stuck condition: no path at all left
  if (!pathExists()) {
    triggerLose();
  }
}

/* ========================================
   PLAYER MOVEMENT
   ======================================== */

const DIRS = {
  up:    { dr: -1, dc: 0 },
  down:  { dr:  1, dc: 0 },
  left:  { dr:  0, dc: -1 },
  right: { dr:  0, dc: 1 },
};

function movePlayer(dir) {
  if (state.gameOver) return;

  const { dr, dc } = DIRS[dir];
  const nr = state.playerPos.r + dr;
  const nc = state.playerPos.c + dc;

  // Bounds check
  if (!inBounds(nr, nc)) {
    addLog('Move blocked — boundary reached.', LOG_TYPE.INFO);
    return;
  }

  // Obstacle check
  if (state.grid[nr][nc] === CELL.OBSTACLE) {
    addLog('Barrier in the way. Find another route.', LOG_TYPE.DANGER);
    flashDpadBtn(dir);
    return;
  }

  // Clear old player position
  state.grid[state.playerPos.r][state.playerPos.c] = CELL.EMPTY;
  softRenderCell(state.playerPos.r, state.playerPos.c);

  // Update player position
  const prevPos = { ...state.playerPos };
  state.playerPos = { r: nr, c: nc };
  state.moves++;

  // Hint path: advance if we moved onto expected next cell
  if (state.hintActive && state.hintPath.length > 1) {
    const next = state.hintPath[1];
    if (next.r === nr && next.c === nc) {
      state.hintPath.shift();
    } else {
      clearHint();
    }
  }

  // Check win
  if (state.grid[nr][nc] === CELL.GOAL) {
    state.grid[nr][nc] = CELL.PLAYER;
    state.playerPos = { r: nr, c: nc };
    syncGridFromState();
    renderGrid();
    triggerWin();
    return;
  }

  state.grid[nr][nc] = CELL.PLAYER;
  softRenderCell(nr, nc);

  addLog(`Agent moved ${dir.toUpperCase()} → [${nr},${nc}]`, LOG_TYPE.INFO);

  // Run AI after player moves
  setTimeout(runAIObstacleShift, 120);

  state.score = calcScore(state.level, state.moves, state.shifts);
  updateStats();
  updateThreatLevel();

  // Re-render for hint highlights
  if (state.hintActive) renderGrid();
}

/** Flash a d-pad button on invalid move */
function flashDpadBtn(dir) {
  const map = { up: 'btn-up', down: 'btn-down', left: 'btn-left', right: 'btn-right' };
  const btn = document.getElementById(map[dir]);
  if (!btn) return;
  btn.classList.add('pressed');
  setTimeout(() => btn.classList.remove('pressed'), 200);
}

/* ========================================
   HINT SYSTEM (BFS-based)
   ======================================== */

function showHint() {
  if (state.gameOver) return;
  clearHint();

  const path = bfs(state.playerPos, state.goalPos, obstacleSetFromState());
  if (!path || path.length <= 1) {
    addLog('Hint unavailable — no path detected.', LOG_TYPE.DANGER);
    return;
  }

  state.hintPath   = path;
  state.hintActive = true;
  renderGrid();

  const steps = path.length - 1;
  addLog(`Optimal path: ${steps} step${steps !== 1 ? 's' : ''} to target.`, LOG_TYPE.SUCCESS);
}

function clearHint() {
  state.hintActive = false;
  state.hintPath   = [];
}

/* ========================================
   WIN / LOSE
   ======================================== */

function triggerWin() {
  state.gameOver = true;
  state.won      = true;
  state.score    = calcScore(state.level, state.moves, state.shifts);

  addLog('TARGET REACHED. Neural grid conquered!', LOG_TYPE.SUCCESS);

  dom.winMoves().textContent = state.moves;
  dom.winScore().textContent = String(state.score).padStart(4, '0');

  setTimeout(() => dom.overlayWin().classList.remove('hidden'), 400);
}

function triggerLose() {
  state.gameOver = true;
  addLog('CRITICAL: All paths blocked. Neural overload imminent!', LOG_TYPE.DANGER);
  setTimeout(() => dom.overlayLose().classList.remove('hidden'), 600);
}

/* ========================================
   KEYBOARD INPUT
   ======================================== */

document.addEventListener('keydown', (e) => {
  const keyMap = {
    ArrowUp:    'up',
    ArrowDown:  'down',
    ArrowLeft:  'left',
    ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
  };
  const dir = keyMap[e.key];
  if (dir) {
    e.preventDefault();
    highlightDpadBtn(dir);
    movePlayer(dir);
  }
});

function highlightDpadBtn(dir) {
  const map = { up: 'btn-up', down: 'btn-down', left: 'btn-left', right: 'btn-right' };
  const btn = document.getElementById(map[dir]);
  if (!btn) return;
  btn.classList.add('pressed');
  setTimeout(() => btn.classList.remove('pressed'), 150);
}

/* ========================================
   BUTTON BINDINGS
   ======================================== */

function bindButtons() {
  document.getElementById('btn-up').addEventListener('click',    () => movePlayer('up'));
  document.getElementById('btn-down').addEventListener('click',  () => movePlayer('down'));
  document.getElementById('btn-left').addEventListener('click',  () => movePlayer('left'));
  document.getElementById('btn-right').addEventListener('click', () => movePlayer('right'));

  document.getElementById('btn-new').addEventListener('click', () => {
    addLog('New game requested. Resetting neural grid…', LOG_TYPE.WARN);
    initGame(false);
  });

  document.getElementById('btn-hint').addEventListener('click', () => {
    addLog('Hint requested. Scanning optimal route…', LOG_TYPE.INFO);
    showHint();
  });

  document.getElementById('btn-next-level').addEventListener('click', nextLevel);
  document.getElementById('btn-retry').addEventListener('click', () => initGame(true));
}

/* ========================================
   BOOT SEQUENCE
   ======================================== */

function boot() {
  const bootMessages = [
    { msg: 'Initializing MINDGRID v2.4.1…',          type: LOG_TYPE.BOOT,    delay: 400  },
    { msg: 'Neural pathfinding engine: ONLINE',       type: LOG_TYPE.SUCCESS, delay: 800  },
    { msg: 'AI obstacle module: ARMED',               type: LOG_TYPE.WARN,    delay: 1200 },
    { msg: 'BFS solver calibrated.',                  type: LOG_TYPE.INFO,    delay: 1600 },
    { msg: 'Grid matrix: 5×5 loaded.',                type: LOG_TYPE.INFO,    delay: 2000 },
    { msg: 'Use ARROW KEYS or D-PAD to navigate.',    type: LOG_TYPE.INFO,    delay: 2400 },
  ];

  bootMessages.forEach(({ msg, type, delay }) => {
    setTimeout(() => addLog(msg, type), delay);
  });

  setTimeout(() => initGame(false), 800);
  bindButtons();
}

// Start the game when DOM is ready
document.addEventListener('DOMContentLoaded', boot);
