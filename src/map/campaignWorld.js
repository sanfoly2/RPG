function w2s(x, y){ return {x: x - state.camera.x + W/2, y: y - state.camera.y + H/2}; }
function hash2(x, y, s){ let h = x*374761393 + y*668265263 + s*1274126177; h = (h ^ (h>>13)) * 1274126177; return ((h ^ (h>>16)) & 0x7fffffff) / 0x7fffffff; }
const RIVERS = [{ x: -600, y: -2000, w: 200, len: 4000, seed: 1.3 },{ x: 900, y: -2000, w: 180, len: 4000, seed: 4.7 }];
const EDGE_MOUNTAIN_SPACING = 300;

let _campaignGroundPattern = null;
function getCampaignGroundPattern() {
  if (_campaignGroundPattern) return _campaignGroundPattern;
  const off = document.createElement('canvas');
  off.width = 512; off.height = 512;
  const octx = off.getContext('2d');
  octx.fillStyle = '#18212b';
  octx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const px = hash2(i, 1, 71) * 512;
    const py = hash2(i, 2, 73) * 512;
    const rad = 14 + hash2(i, 3, 79) * 34;
    const tone = hash2(i, 4, 83);
    octx.fillStyle = tone < 0.4 ? 'rgba(15, 23, 34, 0.32)' : (tone < 0.75 ? 'rgba(30, 41, 56, 0.26)' : 'rgba(45, 58, 76, 0.18)');
    octx.beginPath();
    octx.ellipse(px, py, rad, rad * 0.78, tone * Math.PI, 0, Math.PI * 2);
    octx.fill();
  }
  _campaignGroundPattern = ctx2d.createPattern(off, 'repeat');
  return _campaignGroundPattern;
}

function drawCampaignWorld() {
  ctx2d.fillStyle = '#0d160b';
  ctx2d.fillRect(0, 0, W, H);
  const camX = state.camera.x, camY = state.camera.y;
  const pat = getCampaignGroundPattern();
  ctx2d.save();
  ctx2d.translate(-camX + W * 0.5, -camY + H * 0.5);
  ctx2d.fillStyle = pat || '#2d3f26';
  ctx2d.fillRect(MAP_BOUNDS.minX, MAP_BOUNDS.minY, MAP_BOUNDS.maxX - MAP_BOUNDS.minX, MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
  ctx2d.strokeStyle = 'rgba(20, 32, 16, 0.85)';
  ctx2d.lineWidth = 14;
  ctx2d.strokeRect(MAP_BOUNDS.minX, MAP_BOUNDS.minY, MAP_BOUNDS.maxX - MAP_BOUNDS.minX, MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
  ctx2d.restore();

  if (!drawCampaignWorld._fog || drawCampaignWorld._fogW !== W || drawCampaignWorld._fogH !== H) {
    const fg = ctx2d.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.44, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(1, 'rgba(5,12,6,0.48)');
    drawCampaignWorld._fog = fg;
    drawCampaignWorld._fogW = W;
    drawCampaignWorld._fogH = H;
  }
  ctx2d.fillStyle = drawCampaignWorld._fog;
  ctx2d.fillRect(0, 0, W, H);
}

function drawWorld(){
  drawCampaignWorld();
  return;
  if(state.mode === 'brawl' || state.mode === 'duel'){
    const bgGrad = ctx2d.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0f172a'); bgGrad.addColorStop(0.5, '#1e1b4b'); bgGrad.addColorStop(1, '#1c1024');
    ctx2d.fillStyle = bgGrad; ctx2d.fillRect(0, 0, W, H);
    const tileSize = 72;
    const camX = state.camera.x, camY = state.camera.y;
    const startTX = Math.floor((camX - W/2) / tileSize) - 1, endTX = Math.floor((camX + W/2) / tileSize) + 1;
    const startTY = Math.floor((camY - H/2) / tileSize) - 1, endTY = Math.floor((camY + H/2) / tileSize) + 1;
    for(let tx = startTX; tx <= endTX; tx++){
      for(let ty = startTY; ty <= endTY; ty++){
        const sx = tx * tileSize - camX + W/2, sy = ty * tileSize - camY + H/2;
        const wx = tx * tileSize, wy = ty * tileSize;
        const outside = Math.abs(wx) > 960 || Math.abs(wy) > 960;
        ctx2d.fillStyle = outside ? '#070a12' : ((tx + ty) % 2 === 0 ? '#1b2234' : '#161c2c');
        ctx2d.fillRect(sx, sy, tileSize, tileSize);
        if(!outside){
          ctx2d.strokeStyle = 'rgba(148,163,184,0.08)';
          ctx2d.strokeRect(sx, sy, tileSize, tileSize);
        }
      }
    }
    const c0 = w2s(0, 0);
    ctx2d.save();
    ctx2d.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx2d.lineWidth = 4;
    ctx2d.beginPath(); ctx2d.arc(c0.x, c0.y, 880, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.strokeStyle = 'rgba(239,68,68,0.35)';
    ctx2d.lineWidth = 2;
    ctx2d.beginPath(); ctx2d.arc(c0.x, c0.y, 260, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.restore();
    return;
  }
  if (!drawWorld._grassPat) {
    const off = document.createElement('canvas');
    off.width = 512; off.height = 512;
    const octx = off.getContext('2d');
    const tileSize = 64;
    for (let tx = 0; tx < 8; tx++) {
      for (let ty = 0; ty < 8; ty++) {
        const h = hash2(tx, ty, 1), h2 = hash2(tx, ty, 2), h3 = hash2(tx, ty, 3);
        const sx = tx * tileSize, sy = ty * tileSize;
        const g = 96 + Math.floor(h * 28), r = 54 + Math.floor(h2 * 18), b = 46 + Math.floor(h3 * 14);
        octx.fillStyle = `rgb(${r},${g},${b})`;
        octx.fillRect(sx, sy, tileSize, tileSize);
        if (h > 0.78) {
          const rx = sx + 16 + h2 * 32, ry = sy + 16 + h3 * 32;
          octx.fillStyle = 'rgba(0,0,0,.25)'; octx.beginPath(); octx.ellipse(rx+2, ry+3, 7, 4, 0, 0, Math.PI*2); octx.fill();
          octx.fillStyle = '#7d8580'; octx.beginPath(); octx.ellipse(rx, ry, 6, 4.5, 0, 0, Math.PI*2); octx.fill();
          octx.fillStyle = '#aab4ae'; octx.beginPath(); octx.ellipse(rx-1.5, ry-1.5, 2.5, 1.5, 0, 0, Math.PI*2); octx.fill();
        } else if (h > 0.35) {
          octx.strokeStyle = `rgb(${r-8},${g+24},${b-8})`; octx.lineWidth = 1.6;
          for (let i = 0; i < 3; i++) {
            const gx = sx + 10 + (h2 * 44 + i * 15) % 44, gy = sy + 12 + (h3 * 40 + i * 12) % 40;
            octx.beginPath();
            octx.moveTo(gx, gy); octx.lineTo(gx - 2.5, gy - 7);
            octx.moveTo(gx, gy); octx.lineTo(gx + 2.5, gy - 8);
            octx.stroke();
          }
        }
      }
    }
    drawWorld._grassPat = ctx2d.createPattern(off, 'repeat');
  }
  ctx2d.fillStyle = '#122012';
  ctx2d.fillRect(0, 0, W, H);
  const camX = state.camera.x, camY = state.camera.y;
  ctx2d.save();
  ctx2d.translate(-camX + W * 0.5, -camY + H * 0.5);
  ctx2d.fillStyle = drawWorld._grassPat || '#356235';
  ctx2d.fillRect(MAP_BOUNDS.minX, MAP_BOUNDS.minY, MAP_BOUNDS.maxX - MAP_BOUNDS.minX, MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
  ctx2d.restore();
  drawEdgeMountains();
  const palmSpacing = 480;
  const palmCX0 = Math.floor((camX - W/2) / palmSpacing) - 1, palmCX1 = Math.floor((camX + W/2) / palmSpacing) + 1;
  const palmCY0 = Math.floor((camY - H/2) / palmSpacing) - 1, palmCY1 = Math.floor((camY + H/2) / palmSpacing) + 1;
  for(let px = palmCX0; px <= palmCX1; px++){
    for(let py = palmCY0; py <= palmCY1; py++){
      const h = hash2(px, py, 50);
      if(h < 0.6) continue;
      const worldX = px * palmSpacing + h * 200, worldY = py * palmSpacing + hash2(px, py, 51) * 200;
      if(worldX < MAP_BOUNDS.minX + 100 || worldX > MAP_BOUNDS.maxX - 100) continue;
      if(worldY < MAP_BOUNDS.minY + 100 || worldY > MAP_BOUNDS.maxY - 100) continue;
      const sx = worldX - camX + W/2, sy = worldY - camY + H/2;
      if(sx < -50 || sx > W+50 || sy < -80 || sy > H+50) continue;
      drawPalmTree(sx, sy, 1.0, hash2(px, py, 52));
    }
  }
  const fog = ctx2d.createRadialGradient(W/2, H/2, Math.min(W,H)*0.42, W/2, H/2, Math.max(W,H)*0.82);
  fog.addColorStop(0, 'rgba(0,0,0,0)'); fog.addColorStop(1, 'rgba(6,16,8,.52)');
  ctx2d.fillStyle = fog; ctx2d.fillRect(0, 0, W, H);
}

function drawEdgeMountains(){
  const camX = state.camera.x, camY = state.camera.y;
  for(let x = MAP_BOUNDS.minX - 200; x <= MAP_BOUNDS.maxX + 200; x += EDGE_MOUNTAIN_SPACING){
    const h = hash2(Math.floor(x/100), 0, 200); const sx = x - camX + W/2; if(sx < -200 || sx > W+200) continue; const sy = MAP_BOUNDS.minY - camY + H/2; if(sy > H + 100 || sy < -300) continue; drawMountain(sx, sy, 140 + h*80, 100 + h*60);
  }
  for(let x = MAP_BOUNDS.minX - 200; x <= MAP_BOUNDS.maxX + 200; x += EDGE_MOUNTAIN_SPACING){
    const h = hash2(Math.floor(x/100), 1, 201); const sx = x - camX + W/2; if(sx < -200 || sx > W+200) continue; const sy = MAP_BOUNDS.maxY - camY + H/2; if(sy < -100 || sy > H + 300) continue; drawMountain(sx, sy, 140 + h*80, 100 + h*60);
  }
  for(let y = MAP_BOUNDS.minY - 200; y <= MAP_BOUNDS.maxY + 200; y += EDGE_MOUNTAIN_SPACING){
    const h = hash2(0, Math.floor(y/100), 202); const sy = y - camY + H/2; if(sy < -200 || sy > H+200) continue; const sx = MAP_BOUNDS.minX - camX + W/2; if(sx > W + 100 || sx < -300) continue; drawMountain(sx, sy, 140 + h*80, 100 + h*60);
  }
  for(let y = MAP_BOUNDS.minY - 200; y <= MAP_BOUNDS.maxY + 200; y += EDGE_MOUNTAIN_SPACING){
    const h = hash2(1, Math.floor(y/100), 203); const sy = y - camY + H/2; if(sy < -200 || sy > H+200) continue; const sx = MAP_BOUNDS.maxX - camX + W/2; if(sx < -100 || sx > W + 300) continue; drawMountain(sx, sy, 140 + h*80, 100 + h*60);
  }
}

function drawMountain(cx, cy, w, h){
  ctx2d.fillStyle = 'rgba(0,0,0,.35)';
  ctx2d.beginPath(); ctx2d.ellipse(cx, cy + 10, w*0.55, h*0.2, 0, 0, Math.PI*2); ctx2d.fill();
  const grad = ctx2d.createLinearGradient(cx - w*0.3, cy - h, cx + w*0.3, cy + 20);
  grad.addColorStop(0, '#78788c'); grad.addColorStop(0.5, '#4c4c5e'); grad.addColorStop(1, '#222230');
  ctx2d.fillStyle = grad;
  ctx2d.beginPath();
  ctx2d.moveTo(cx - w/2, cy); ctx2d.lineTo(cx - w*0.3, cy - h*0.6); ctx2d.lineTo(cx - w*0.1, cy - h*0.4);
  ctx2d.lineTo(cx, cy - h); ctx2d.lineTo(cx + w*0.15, cy - h*0.5); ctx2d.lineTo(cx + w*0.35, cy - h*0.65);
  ctx2d.lineTo(cx + w/2, cy); ctx2d.closePath(); ctx2d.fill();
  ctx2d.fillStyle = '#eef2fa';
  ctx2d.beginPath();
  ctx2d.moveTo(cx - w*0.1, cy - h*0.6); ctx2d.lineTo(cx, cy - h); ctx2d.lineTo(cx + w*0.1, cy - h*0.55);
  ctx2d.lineTo(cx + w*0.05, cy - h*0.6); ctx2d.lineTo(cx - w*0.03, cy - h*0.55);
  ctx2d.closePath(); ctx2d.fill();
}

function drawPalmTree(cx, cy, scale, seed){
  ctx2d.fillStyle = 'rgba(0,0,0,.3)';
  ctx2d.beginPath(); ctx2d.ellipse(cx + 10*scale, cy + 6*scale, 28*scale, 9*scale, 0, 0, Math.PI*2); ctx2d.fill();
  const trunkGrad = ctx2d.createLinearGradient(cx - 5*scale, cy, cx + 5*scale, cy);
  trunkGrad.addColorStop(0, '#5a3a18'); trunkGrad.addColorStop(0.5, '#96662c'); trunkGrad.addColorStop(1, '#4a2e10');
  ctx2d.strokeStyle = trunkGrad; ctx2d.lineWidth = 7 * scale; ctx2d.lineCap = 'round';
  ctx2d.beginPath(); ctx2d.moveTo(cx, cy);
  const curveDir = (seed || 0.5) > 0.5 ? 1 : -1;
  ctx2d.quadraticCurveTo(cx + curveDir * 4*scale, cy - 20*scale, cx + curveDir * 6*scale, cy - 42*scale);
  ctx2d.stroke();
  const topX = cx + curveDir * 6*scale, topY = cy - 42*scale;
  for(let layer=0; layer<2; layer++){
    const layerColor = layer === 0 ? '#185418' : '#32964e';
    const layerOffset = layer === 0 ? 2 : 0;
    for(let i=0; i<7; i++){
      const ang = (i/7) * Math.PI * 2 + 0.3 + (seed || 0) * 0.5;
      ctx2d.save(); ctx2d.translate(topX + layerOffset, topY + layerOffset); ctx2d.rotate(ang);
      ctx2d.fillStyle = layerColor;
      ctx2d.beginPath(); ctx2d.ellipse(14*scale, 0, 16*scale, 4.5*scale, 0, 0, Math.PI*2); ctx2d.fill();
      ctx2d.restore();
    }
  }
}

function drawTrap(t){
  const {x, y} = w2s(t.x, t.y);
  if(t.isSpinningTrap){
    const pulse = 0.92 + Math.sin(state.time * 6 + t.seed) * 0.08;
    ctx2d.save();
    ctx2d.fillStyle = 'rgba(0,0,0,0.32)';
    ctx2d.beginPath(); ctx2d.ellipse(x, y + 4, t.r * 0.9, t.r * 0.42, 0, 0, Math.PI * 2); ctx2d.fill();
    ctx2d.strokeStyle = 'rgba(239,68,68,0.68)';
    ctx2d.lineWidth = 2.4;
    ctx2d.setLineDash([7, 5]);
    ctx2d.beginPath(); ctx2d.arc(x, y, t.r * pulse, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.restore();
    return;
  }
  const pulse = 0.85 + Math.sin(state.time*3 + t.seed) * 0.15;
  ctx2d.fillStyle = 'rgba(0,0,0,.35)';
  ctx2d.beginPath(); ctx2d.ellipse(x, y + 3, t.r * pulse, t.r * 0.3, 0, 0, Math.PI*2); ctx2d.fill();
  ctx2d.fillStyle = 'rgba(90,15,15,.45)';
  ctx2d.beginPath(); ctx2d.arc(x, y, t.r * pulse, 0, Math.PI*2); ctx2d.fill();
  ctx2d.strokeStyle = 'rgba(255,80,80,.85)'; ctx2d.lineWidth = 3;
  ctx2d.setLineDash([8, 6]);
  ctx2d.beginPath(); ctx2d.arc(x, y, t.r * pulse, 0, Math.PI*2); ctx2d.stroke();
  ctx2d.setLineDash([]);
  const cg = ctx2d.createRadialGradient(x, y, 0, x, y, 10);
  cg.addColorStop(0, '#ffaaaa'); cg.addColorStop(0.5, '#ff3030'); cg.addColorStop(1, 'rgba(255,48,48,0)');
  ctx2d.fillStyle = cg;
  ctx2d.beginPath(); ctx2d.arc(x, y, 10, 0, Math.PI*2); ctx2d.fill();
}

export {
  w2s,
  hash2,
  RIVERS,
  EDGE_MOUNTAIN_SPACING,
  getCampaignGroundPattern,
  drawCampaignWorld,
  drawWorld,
  drawEdgeMountains,
  drawMountain,
  drawPalmTree,
  drawTrap
};
