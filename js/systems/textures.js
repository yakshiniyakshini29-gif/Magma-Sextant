import { TILE_SIZE } from '../config/constants.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function register(scene, key, canvas) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  scene.textures.addCanvas(key, canvas);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function generateAllTextures(scene) {
  // 1. Terrain Tiles (48x48)
  const S = TILE_SIZE;

  // Ocean water frames
  for (let f = 0; f < 2; f++) {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0c2d48';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#144266';
    ctx.fillRect(0, 0, S, S / 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 2;
    const off = f * 10;
    ctx.beginPath();
    ctx.moveTo(4, 14 + f * 2);
    ctx.quadraticCurveTo(16, 10 + f * 2, 26, 14 + f * 2);
    ctx.moveTo(18 - off / 2, 34 - f * 2);
    ctx.quadraticCurveTo(30, 30 - f * 2, 42, 34 - f * 2);
    ctx.stroke();
    register(scene, `tile_water_${f}`, c);
  }

  // Ash soil
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2c2527';
    ctx.fillRect(0, 0, S, S);
    const dots = [[8,10],[22,6],[36,14],[14,28],[31,33],[41,40],[6,41],[24,20]];
    ctx.fillStyle = '#3b3235';
    dots.forEach(([x,y]) => ctx.fillRect(x, y, 3, 3));
    ctx.fillStyle = '#201a1c';
    [[16,12],[38,24],[11,36],[28,42]].forEach(([x,y]) => ctx.fillRect(x, y, 2, 2));
    register(scene, 'tile_ash', c);
  }

  // Basalt stone
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#36323a';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#252229';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 16); ctx.lineTo(20, 20); ctx.lineTo(30, 8);
    ctx.moveTo(20, 20); ctx.lineTo(28, 38); ctx.lineTo(44, 34);
    ctx.stroke();
    ctx.fillStyle = '#47424d';
    ctx.fillRect(8, 6, 8, 5);
    ctx.fillRect(32, 22, 9, 6);
    register(scene, 'tile_basalt', c);
  }

  // Mossy volcanic fertile soil
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#263329';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#334d36';
    ctx.beginPath();
    ctx.arc(14, 16, 8, 0, Math.PI * 2);
    ctx.arc(34, 32, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a6b48';
    ctx.fillRect(10, 12, 4, 3);
    ctx.fillRect(30, 28, 5, 3);
    ctx.fillRect(20, 38, 4, 3);
    register(scene, 'tile_moss', c);
  }

  // Obsidian ridge
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#18141e';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#2a2236';
    ctx.beginPath();
    ctx.moveTo(6, 40); ctx.lineTo(18, 10); ctx.lineTo(32, 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#463759';
    ctx.beginPath();
    ctx.moveTo(22, 42); ctx.lineTo(35, 14); ctx.lineTo(44, 42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18, 10); ctx.lineTo(24, 24);
    ctx.moveTo(35, 14); ctx.lineTo(39, 28);
    ctx.stroke();
    register(scene, 'tile_obsidian', c);
  }

  // Hot Rock (near magma)
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#261818';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#ff6b1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 8); ctx.lineTo(18, 22); ctx.lineTo(12, 40);
    ctx.moveTo(18, 22); ctx.lineTo(38, 26); ctx.lineTo(44, 14);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    register(scene, 'tile_hot_rock', c);
  }

  // Animated Flowing Lava (4 frames)
  for (let f = 0; f < 4; f++) {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, '#c81e1e');
    grad.addColorStop(0.5, '#ea580c');
    grad.addColorStop(1, '#b91c1c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    const shift = (f * 12) % S;
    ctx.fillStyle = '#ff8a1f';
    ctx.beginPath();
    ctx.ellipse((14 + shift) % S, 14, 10, 5, 0.3, 0, Math.PI * 2);
    ctx.ellipse((34 + shift) % S, 34, 11, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc((16 + shift) % S, 13, 3.2, 0, Math.PI * 2);
    ctx.arc((32 + shift) % S, 34, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Dark cooled crust flecks
    ctx.fillStyle = 'rgba(30, 12, 10, 0.55)';
    ctx.fillRect((6 + f * 4) % 40, 24, 7, 4);
    ctx.fillRect((26 - f * 3 + 48) % 40, 8, 6, 4);
    register(scene, `tile_lava_${f}`, c);
  }

  // 2. Explorer Sprite Frames (40x40)
  for (let f = 0; f < 4; f++) {
    const c = makeCanvas(40, 40);
    const ctx = c.getContext('2d');
    const bob = f % 2 === 1 ? -1.5 : 0;
    const legOff = f === 1 ? 2 : f === 3 ? -2 : 0;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(20, 35, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = '#334155';
    ctx.fillRect(13, 27 + legOff * 0.5, 5, 7);
    ctx.fillRect(22, 27 - legOff * 0.5, 5, 7);

    // Backpack thermal tank
    ctx.fillStyle = '#ea580c';
    drawRoundedRect(ctx, 11, 14 + bob, 18, 12, 4);
    ctx.fill();

    // Torso suit
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, 12, 16 + bob, 16, 13, 4);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(14, 19 + bob, 12, 3);

    // Helmet
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(20, 11 + bob, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing cyan visor
    ctx.fillStyle = '#0ea5e9';
    drawRoundedRect(ctx, 14, 8.5 + bob, 12, 5.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(16, 9.5 + bob, 5, 1.5);

    // Tool in hand
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(28, 22 + bob);
    ctx.lineTo(35, 14 + bob);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 11 + bob);
    ctx.lineTo(37, 16 + bob);
    ctx.stroke();

    register(scene, `player_${f}`, c);
  }

  // 3. Resource Nodes (48x48)
  // Stone Boulder
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(24, 39, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(10, 35); ctx.lineTo(13, 18); ctx.lineTo(25, 11); ctx.lineTo(37, 19); ctx.lineTo(39, 35);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(14, 29); ctx.lineTo(17, 17); ctx.lineTo(26, 13); ctx.lineTo(29, 24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.stroke();
    register(scene, 'node_stone', c);
  }

  // Iron Vein
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(24, 39, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(9, 36); ctx.lineTo(14, 15); ctx.lineTo(28, 10); ctx.lineTo(39, 20); ctx.lineTo(38, 36);
    ctx.closePath(); ctx.fill();
    // Metallic silver-orange iron ore chunks
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(16, 20, 6, 5);
    ctx.fillRect(26, 16, 7, 5);
    ctx.fillRect(22, 27, 8, 5);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(18, 22, 3, 2);
    ctx.fillRect(28, 18, 3, 2);
    register(scene, 'node_iron', c);
  }

  // Charwood Tree
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(24, 41, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(20, 24, 8, 16);
    ctx.fillStyle = '#15803d';
    ctx.beginPath(); ctx.arc(24, 18, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(20, 14, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(27, 16, 5, 0, Math.PI * 2); ctx.fill();
    register(scene, 'node_wood', c);
  }

  // Water Spring
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.ellipse(24, 27, 19, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath(); ctx.ellipse(24, 27, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.ellipse(22, 25, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath(); ctx.arc(19, 23, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(29, 28, 2, 0, Math.PI * 2); ctx.fill();
    register(scene, 'node_water', c);
  }

  // Magma Crystals
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    const glow = ctx.createRadialGradient(24, 26, 2, 24, 26, 22);
    glow.addColorStop(0, 'rgba(0, 229, 255, 0.55)');
    glow.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, S, S);

    const drawShard = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w / 2, y - h);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fill();
    };
    drawShard(10, 36, 10, 20, '#0284c7');
    drawShard(26, 37, 11, 22, '#0ea5e9');
    drawShard(17, 38, 14, 29, '#00e5ff');
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(22, 25); ctx.lineTo(24, 12); ctx.lineTo(26, 25); ctx.closePath(); ctx.fill();
    register(scene, 'node_crystals', c);
  }

  // Food Berry Bush
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(24, 38, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath(); ctx.arc(24, 27, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath(); ctx.arc(18, 24, 8, 0, Math.PI * 2); ctx.arc(30, 25, 8, 0, Math.PI * 2); ctx.fill();
    // Berries
    ctx.fillStyle = '#fb7185';
    [[17,22],[25,19],[29,27],[20,30],[25,28]].forEach(([x,y]) => {
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#fecdd3';
    ctx.fillRect(16, 20, 1.5, 1.5);
    ctx.fillRect(24, 17, 1.5, 1.5);
    register(scene, 'node_food', c);
  }

  // 4. Buildings (56x56)
  const B = 56;
  // Shelter
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(28, 46, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 8, 22, 40, 24, 12); ctx.fill();
    ctx.fillStyle = '#f97316';
    drawRoundedRect(ctx, 11, 14, 34, 20, 14); ctx.fill();
    ctx.fillStyle = '#fdba74';
    ctx.fillRect(18, 17, 20, 4);
    // Door with warm glow
    ctx.fillStyle = '#fef08a';
    drawRoundedRect(ctx, 22, 30, 12, 16, 4); ctx.fill();
    register(scene, 'bldg_shelter', c);
  }

  // Storage Vault
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(28, 46, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, 10, 14, 36, 32, 5); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(12, 20, 32, 4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(18, 28, 20, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(25, 31, 6, 6);
    register(scene, 'bldg_storage', c);
  }

  // Water Condenser
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(28, 46, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(14, 34, 28, 10);
    ctx.fillStyle = '#0ea5e9';
    drawRoundedRect(ctx, 17, 14, 22, 24, 6); ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(21, 18, 6, 15);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(28, 8); ctx.lineTo(28, 14); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(19, 8, 18, 4);
    register(scene, 'bldg_water_collector', c);
  }

  // Geo Generator
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(28, 46, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 10, 16, 36, 28, 6); ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(13, 20, 6, 20);
    ctx.fillRect(37, 20, 6, 20);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(28, 29, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(28, 29, 4, 0, Math.PI * 2); ctx.fill();
    register(scene, 'bldg_generator', c);
  }

  // Cryo Cooling Rig
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    const glow = ctx.createRadialGradient(28, 28, 4, 28, 28, 27);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, B, B);
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 10, 12, 36, 34, 8); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath(); ctx.arc(28, 29, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(26, 20, 4, 18);
    ctx.fillRect(19, 27, 18, 4);
    register(scene, 'bldg_cooling_station', c);
  }

  // Obsidian Barrier
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(28, 46, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1f1928';
    drawRoundedRect(ctx, 6, 16, 44, 28, 4); ctx.fill();
    ctx.strokeStyle = '#6366f1'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f97316';
    for (let x = 10; x < 44; x += 10) {
      ctx.fillRect(x, 22, 5, 16);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(6, 16, 44, 5);
    register(scene, 'bldg_barrier', c);
  }

  // 5. Particle & FX Textures
  // Spark
  {
    const c = makeCanvas(16, 16);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,180,80,0.8)');
    g.addColorStop(1, 'rgba(255,100,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 16);
    register(scene, 'fx_spark', c);
  }

  // Smoke puff
  {
    const c = makeCanvas(24, 24);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(12, 12, 2, 12, 12, 12);
    g.addColorStop(0, 'rgba(180,180,190,0.7)');
    g.addColorStop(1, 'rgba(90,90,100,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 24, 24);
    register(scene, 'fx_smoke', c);
  }

  // Lighting halo
  {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.18)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    register(scene, 'fx_glow', c);
  }

  // Ring indicator
  {
    const c = makeCanvas(96, 96);
    const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(48, 48, 42, 0, Math.PI * 2);
    ctx.stroke();
    register(scene, 'fx_ring', c);
  }

  // Meteor ember
  {
    const c = makeCanvas(24, 24);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(12, 12, 2, 12, 12, 12);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.45, '#ff6b1a');
    g.addColorStop(1, 'rgba(230,46,45,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 24, 24);
    register(scene, 'fx_meteor', c);
  }
}
