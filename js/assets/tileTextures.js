import { TILE_SIZE } from '../config/constants.js';
import { makeCanvas, registerTexture } from './textureUtils.js';

export function generateTileTextures(scene) {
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
    registerTexture(scene, `tile_water_${f}`, c);
  }

  // Ash soil
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2c2527';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#3b3235';
    [[8,10],[22,6],[36,14],[14,28],[31,33],[41,40],[6,41],[24,20]].forEach(([x,y]) => ctx.fillRect(x, y, 3, 3));
    ctx.fillStyle = '#201a1c';
    [[16,12],[38,24],[11,36],[28,42]].forEach(([x,y]) => ctx.fillRect(x, y, 2, 2));
    registerTexture(scene, 'tile_ash', c);
  }

  // Basalt stone
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#36323a';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#2d2932';
    ctx.fillRect(0, 0, S, 2);
    ctx.fillRect(0, 0, 2, S);
    ctx.strokeStyle = '#231f27';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 16); ctx.lineTo(20, 20); ctx.lineTo(30, 8);
    ctx.moveTo(20, 20); ctx.lineTo(28, 38); ctx.lineTo(44, 34);
    ctx.stroke();
    ctx.fillStyle = '#524c5a';
    ctx.fillRect(8, 6, 9, 5);
    ctx.fillRect(31, 22, 10, 6);
    ctx.fillStyle = '#645e6e';
    ctx.fillRect(9, 7, 4, 2);
    registerTexture(scene, 'tile_basalt', c);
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
    registerTexture(scene, 'tile_moss', c);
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
    registerTexture(scene, 'tile_obsidian', c);
  }

  // Hot Rock (near magma)
  {
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#261717';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#ff6b1a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(6, 8); ctx.lineTo(18, 22); ctx.lineTo(12, 40);
    ctx.moveTo(18, 22); ctx.lineTo(38, 26); ctx.lineTo(44, 14);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 107, 26, 0.55)';
    ctx.fillRect(32, 10, 3, 3);
    ctx.fillRect(9, 31, 2, 2);
    registerTexture(scene, 'tile_hot_rock', c);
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

    ctx.fillStyle = 'rgba(30, 12, 10, 0.55)';
    ctx.fillRect((6 + f * 4) % 40, 24, 7, 4);
    ctx.fillRect((26 - f * 3 + 48) % 40, 8, 6, 4);
    registerTexture(scene, `tile_lava_${f}`, c);
  }
}
