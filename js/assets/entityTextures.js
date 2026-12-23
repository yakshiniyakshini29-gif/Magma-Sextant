import { TILE_SIZE } from '../config/constants.js';
import { makeCanvas, registerTexture, drawRoundedRect, drawShadowEllipse, drawRadialGlow } from './textureUtils.js';

export function generatePlayerTextures(scene) {
  for (let f = 0; f < 4; f++) {
    const c = makeCanvas(40, 40);
    const ctx = c.getContext('2d');
    const bob = f % 2 === 1 ? -1.5 : 0;
    const legOff = f === 1 ? 2 : f === 3 ? -2 : 0;

    drawShadowEllipse(ctx, 20, 35, 11, 4.5, 0.42);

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

    registerTexture(scene, `player_${f}`, c);
  }
}

export function generateNodeTextures(scene) {
  const S = TILE_SIZE;

  // Stone Boulder
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 24, 39, 16, 6, 0.35);
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(10, 35); ctx.lineTo(13, 18); ctx.lineTo(25, 11); ctx.lineTo(37, 19); ctx.lineTo(39, 35);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(14, 29); ctx.lineTo(17, 17); ctx.lineTo(26, 13); ctx.lineTo(29, 24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.stroke();
    registerTexture(scene, 'node_stone', c);
  }

  // Iron Vein
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 24, 39, 16, 6, 0.35);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(9, 36); ctx.lineTo(14, 15); ctx.lineTo(28, 10); ctx.lineTo(39, 20); ctx.lineTo(38, 36);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(16, 20, 6, 5);
    ctx.fillRect(26, 16, 7, 5);
    ctx.fillRect(22, 27, 8, 5);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(18, 22, 3, 2);
    ctx.fillRect(28, 18, 3, 2);
    registerTexture(scene, 'node_iron', c);
  }

  // Charwood Tree
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 24, 41, 14, 5, 0.38);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(20, 24, 8, 16);
    ctx.fillStyle = '#15803d';
    ctx.beginPath(); ctx.arc(24, 18, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(20, 14, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(27, 16, 5, 0, Math.PI * 2); ctx.fill();
    registerTexture(scene, 'node_wood', c);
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
    registerTexture(scene, 'node_water', c);
  }

  // Magma Crystals
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    drawRadialGlow(ctx, 24, 26, 2, 22, [
      [0, 'rgba(0, 229, 255, 0.55)'],
      [1, 'rgba(0, 229, 255, 0)']
    ]);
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
    registerTexture(scene, 'node_crystals', c);
  }

  // Food Berry Bush
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 24, 38, 14, 5, 0.3);
    ctx.fillStyle = '#166534';
    ctx.beginPath(); ctx.arc(24, 27, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath(); ctx.arc(18, 24, 8, 0, Math.PI * 2); ctx.arc(30, 25, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb7185';
    [[17,22],[25,19],[29,27],[20,30],[25,28]].forEach(([x,y]) => {
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#fecdd3';
    ctx.fillRect(16, 20, 1.5, 1.5);
    ctx.fillRect(24, 17, 1.5, 1.5);
    registerTexture(scene, 'node_food', c);
  }
}

export function generateBuildingTextures(scene) {
  const B = 56;

  // Shelter
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 28, 46, 22, 7, 0.4);
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 8, 22, 40, 24, 12); ctx.fill();
    ctx.fillStyle = '#f97316';
    drawRoundedRect(ctx, 11, 14, 34, 20, 14); ctx.fill();
    ctx.fillStyle = '#fdba74';
    ctx.fillRect(18, 17, 20, 4);
    ctx.fillStyle = '#fef08a';
    drawRoundedRect(ctx, 22, 30, 12, 16, 4); ctx.fill();
    registerTexture(scene, 'bldg_shelter', c);
  }

  // Storage Vault
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 28, 46, 21, 7, 0.4);
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, 10, 14, 36, 32, 5); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(12, 20, 32, 4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(18, 28, 20, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(25, 31, 6, 6);
    registerTexture(scene, 'bldg_storage', c);
  }

  // Water Condenser
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 28, 46, 18, 6, 0.38);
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
    registerTexture(scene, 'bldg_water_collector', c);
  }

  // Geo Generator
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 28, 46, 20, 6, 0.4);
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 10, 16, 36, 28, 6); ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(13, 20, 6, 20);
    ctx.fillRect(37, 20, 6, 20);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(28, 29, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(28, 29, 4, 0, Math.PI * 2); ctx.fill();
    registerTexture(scene, 'bldg_generator', c);
  }

  // Cryo Cooling Rig
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    drawRadialGlow(ctx, 28, 28, 4, 27, [
      [0, 'rgba(56, 189, 248, 0.45)'],
      [1, 'rgba(56, 189, 248, 0)']
    ]);
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 10, 12, 36, 34, 8); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath(); ctx.arc(28, 29, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(26, 20, 4, 18);
    ctx.fillRect(19, 27, 18, 4);
    registerTexture(scene, 'bldg_cooling_station', c);
  }

  // Obsidian Barrier
  {
    const c = makeCanvas(B, B);
    const ctx = c.getContext('2d');
    drawShadowEllipse(ctx, 28, 46, 22, 6, 0.42);
    ctx.fillStyle = '#1f1928';
    drawRoundedRect(ctx, 6, 16, 44, 28, 4); ctx.fill();
    ctx.strokeStyle = '#6366f1'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f97316';
    for (let x = 10; x < 44; x += 10) {
      ctx.fillRect(x, 22, 5, 16);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(6, 16, 44, 5);
    registerTexture(scene, 'bldg_barrier', c);
  }
}

export function generateFxTextures(scene) {
  const glowSpecs = [
    ['fx_spark', 16, 1, 8, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,180,80,0.8)'], [1, 'rgba(255,100,20,0)']]],
    ['fx_smoke', 24, 2, 12, [[0, 'rgba(180,180,190,0.7)'], [1, 'rgba(90,90,100,0)']]],
    ['fx_glow', 128, 4, 64, [[0, 'rgba(255, 255, 255, 0.55)'], [0.5, 'rgba(255, 255, 255, 0.18)'], [1, 'rgba(255, 255, 255, 0)']]],
    ['fx_meteor', 24, 2, 12, [[0, '#fef08a'], [0.45, '#ff6b1a'], [1, 'rgba(230,46,45,0)']]]
  ];

  for (const [key, size, rIn, rOut, stops] of glowSpecs) {
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    drawRadialGlow(ctx, size / 2, size / 2, rIn, rOut, stops);
    registerTexture(scene, key, c);
  }

  // Ring indicator
  const c = makeCanvas(96, 96);
  const ctx = c.getContext('2d');
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(48, 48, 42, 0, Math.PI * 2);
  ctx.stroke();
  registerTexture(scene, 'fx_ring', c);
}
