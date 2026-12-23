import { MAP_COLS, MAP_ROWS, TILES, NODE_TYPES } from '../config/constants.js';

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateIslandMap(levelConfig) {
  const rng = createRng(levelConfig.seed || 1746);
  const cols = MAP_COLS;
  const rows = MAP_ROWS;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(TILES.WATER));

  const cx = cols / 2;
  const cy = rows / 2;
  const spawnCol = Math.floor(cx);
  const spawnRow = Math.floor(rows * 0.72);

  // Crater centers (top-ish volcanic peaks + secondary vents)
  const craters = [
    { x: cx + (rng() - 0.5) * 4, y: rows * 0.28 + (rng() - 0.5) * 2, r: 2.8 + levelConfig.lavaRatio * 7 },
    { x: cx - 7 + (rng() - 0.5) * 3, y: cy + (rng() - 0.5) * 4, r: 1.5 + levelConfig.lavaRatio * 4.5 },
    { x: cx + 7 + (rng() - 0.5) * 3, y: cy - 1 + (rng() - 0.5) * 4, r: 1.5 + levelConfig.lavaRatio * 4.5 }
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const nx = (c - cx) / (cols * 0.44);
      const ny = (r - cy) / (rows * 0.42);
      const wobble = Math.sin(c * 0.45 + levelConfig.id) * 0.08 + Math.cos(r * 0.5 - levelConfig.id) * 0.08;
      const dist = Math.sqrt(nx * nx + ny * ny) + wobble;

      if (dist > 0.96) {
        grid[r][c] = TILES.WATER;
        continue;
      }

      // Check craters
      let minCraterDist = 999;
      for (const cr of craters) {
        const d = Math.hypot(c - cr.x, r - cr.y) - cr.r;
        if (d < minCraterDist) minCraterDist = d;
      }

      if (minCraterDist < 0) {
        grid[r][c] = TILES.LAVA;
      } else if (minCraterDist < 1.65) {
        grid[r][c] = TILES.HOT_ROCK;
      } else {
        const roll = rng();
        const obsRate = levelConfig.obstacleRatio ?? 0.1;
        if (roll < obsRate) {
          grid[r][c] = TILES.OBSIDIAN;
        } else if (roll < obsRate + 0.24 && r > rows * 0.42) {
          grid[r][c] = TILES.MOSS;
        } else if (roll < obsRate + 0.58) {
          grid[r][c] = TILES.BASALT;
        } else {
          grid[r][c] = TILES.ASH;
        }
      }
    }
  }

  // Ensure safe starting landing zone around spawn
  for (let r = spawnRow - 3; r <= spawnRow + 2; r++) {
    for (let c = spawnCol - 3; c <= spawnCol + 3; c++) {
      if (r > 1 && r < rows - 2 && c > 1 && c < cols - 2) {
        if (Math.hypot(c - spawnCol, r - spawnRow) <= 3.1) {
          grid[r][c] = (c + r) % 2 === 0 ? TILES.ASH : TILES.BASALT;
        }
      }
    }
  }

  // Ensure BFS reachability from spawn so no island pockets are isolated
  const reachable = new Set();
  const queue = [[spawnCol, spawnRow]];
  reachable.add(`${spawnCol},${spawnRow}`);
  const isWalkable = (t) => t !== TILES.WATER && t !== TILES.OBSIDIAN && t !== TILES.LAVA;

  while (queue.length > 0) {
    const [c, r] = queue.shift();
    for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nc = c + dc;
      const nr = r + dr;
      const key = `${nc},${nr}`;
      if (nc >= 1 && nc < cols - 1 && nr >= 1 && nr < rows - 1 && !reachable.has(key)) {
        if (isWalkable(grid[nr][nc])) {
          reachable.add(key);
          queue.push([nc, nr]);
        }
      }
    }
  }

  // Convert unreachable walkable tiles to obsidian/water or carve? Better: convert unreachable non-lava land to BASALT? No, only keep reachable cells for node spawns!
  const walkableCells = [];
  const safeCells = [];
  const hotCells = [];
  const mossCells = [];
  const basaltCells = [];

  for (const key of reachable) {
    const [c, r] = key.split(',').map(Number);
    if (Math.hypot(c - spawnCol, r - spawnRow) < 2.2) continue;
    const t = grid[r][c];
    walkableCells.push({ c, r, t });
    if (t !== TILES.HOT_ROCK) safeCells.push({ c, r, t });
    if (t === TILES.HOT_ROCK) hotCells.push({ c, r });
    if (t === TILES.MOSS || t === TILES.ASH) mossCells.push({ c, r });
    if (t === TILES.BASALT || t === TILES.ASH) basaltCells.push({ c, r });
  }

  const used = new Set([`${spawnCol},${spawnRow}`]);
  const nodes = [];

  const pickCell = (pool, nearSpawn = false) => {
    let candidates = pool.length > 0 ? pool : (safeCells.length > 0 ? safeCells : walkableCells);
    if (nearSpawn) {
      const near = candidates.filter(cell => Math.hypot(cell.c - spawnCol, cell.r - spawnRow) <= 7);
      if (near.length > 0) candidates = near;
    }
    for (let tries = 0; tries < 40; tries++) {
      const cell = candidates[Math.floor(rng() * candidates.length)];
      if (!cell) break;
      const key = `${cell.c},${cell.r}`;
      if (!used.has(key)) {
        used.add(key);
        return cell;
      }
    }
    return null;
  };

  const counts = levelConfig.nodeCounts;
  const order = ['crystals', 'water', 'iron', 'stone', 'wood', 'food'];
  for (const type of order) {
    const targetCount = counts[type] || 0;
    const def = NODE_TYPES[type];
    let pool = safeCells;
    if (type === 'crystals') pool = hotCells.length >= targetCount ? hotCells : walkableCells;
    else if (type === 'wood' || type === 'food') pool = mossCells;
    else if (type === 'stone' || type === 'iron') pool = basaltCells;

    for (let i = 0; i < targetCount; i++) {
      const preferNear = i === 0 && type !== 'crystals';
      const cell = pickCell(pool, preferNear) || pickCell(safeCells) || pickCell(walkableCells);
      if (!cell) break;
      const isMineral = type === 'stone' || type === 'iron' || type === 'crystals';
      const rich = isMineral && rng() < 0.25;
      const maxHp = rich ? Math.ceil(def.hp * 1.45) : def.hp;
      nodes.push({
        id: `${type}_${i}`,
        type,
        col: cell.c,
        row: cell.r,
        rich,
        hp: maxHp,
        maxHp,
        respawnTimer: 0
      });
    }
  }

  return {
    cols,
    rows,
    grid,
    spawnCol,
    spawnRow,
    nodes
  };
}
