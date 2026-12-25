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

function drawHeroModel(c2, x, y, r, cls, skinKey, walkAnim, facing, time, eqWep, atkAnim, genderOverride, overrideOpts){
  // Boneco 2D cartoon removido por completo: renderiza apenas sombra sutil no chão
  c2.save();
  const shGrad = c2.createRadialGradient(x, y + r * 0.9, 2, x, y + r * 0.9, r * 1.1);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.48)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  c2.fillStyle = shGrad;
  c2.beginPath();
  c2.ellipse(x, y + r * 0.9, r * 1.0, r * 0.36, 0, 0, Math.PI * 2);
  c2.fill();
  c2.restore();
}

function drawPlayerEntity(p){
  const {x, y} = w2s(p.x, p.y);
  const using3D = shouldUseArcher3D(p) && archer3d.ready && archer3d.archer && (!archer3d.archer.isLoaded || archer3d.archer.isLoaded());
  const shY = y + p.r * (using3D ? 0.90 : 1.05);
  const shRx = p.r * (using3D ? 0.95 : 1.2);
  const shRy = p.r * (using3D ? 0.36 : 0.48);
  const shGrad = ctx2d.createRadialGradient(x, shY, 2, x, shY, shRx * 1.1);
  shGrad.addColorStop(0, 'rgba(0,0,0,.58)'); shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx2d.fillStyle = shGrad;
  ctx2d.beginPath(); ctx2d.ellipse(x, shY, shRx, shRy, 0, 0, Math.PI*2); ctx2d.fill();

  if(p.buffs.shield > 0){
    ctx2d.strokeStyle = 'rgba(200,220,255,.9)'; ctx2d.lineWidth = 3;
    ctx2d.beginPath(); ctx2d.arc(x, y, p.r + 10, 0, Math.PI*2); ctx2d.stroke();
  }
  if(p.stun > 0){
    ctx2d.strokeStyle = 'rgba(255,180,50,' + (0.5 + Math.sin(state.time*20)*0.3) + ')'; ctx2d.lineWidth = 4;
    ctx2d.beginPath(); ctx2d.arc(x, y, p.r + 16, 0, Math.PI*2); ctx2d.stroke();
  }

  /* Boneco 2D removido: apenas personagem 3D */

  if(p.hitFlash > 0){
    if(using3D){
      ctx2d.save();
      ctx2d.globalAlpha = Math.min(0.85, p.hitFlash * 3.5);
      ctx2d.strokeStyle = '#ff6b6b';
      ctx2d.lineWidth = 3;
      ctx2d.beginPath(); ctx2d.ellipse(x, shY, shRx + 4, shRy + 2, 0, 0, Math.PI*2); ctx2d.stroke();
      ctx2d.restore();
    } else {
      ctx2d.globalAlpha = Math.min(1, p.hitFlash * 4);
      ctx2d.fillStyle = '#fff';
      ctx2d.beginPath(); ctx2d.arc(x, y, p.r*0.95, 0, Math.PI*2); ctx2d.fill();
      ctx2d.globalAlpha = 1;
    }
  }
  if(p.hp < p.maxHp){
    const bw = p.r*2.2;
    ctx2d.fillStyle = 'rgba(0,0,0,.7)';
    ctx2d.fillRect(x - bw/2 - 1, y - p.r - 20, bw + 2, 7);
    ctx2d.fillStyle = '#4d88ff';
    ctx2d.fillRect(x - bw/2, y - p.r - 19, bw*(p.hp/p.maxHp), 5);
  }
}

function drawEnemy(e){
  if(e.isDuelRival || e.isBrawlHero || e.isDungeonAlly){
    const s = w2s(e.x, e.y);
    if(s.x < -120 || s.x > W + 120 || s.y < -120 || s.y > H + 120) return;
    const rKeyDraw = e.allyId || e.duelId || e.brawlId || ('r_' + (e.name || 'ally'));
    const rRecDraw = archer3d.remoteActors ? archer3d.remoteActors.get(rKeyDraw) : null;
    const useRemote3D = archer3d.ready && !archer3d.failed && state.gameStarted && !state.gameOver && is3DHeroClass(e.rivalCls || 'archer') && e.hp > 0 && rRecDraw && rRecDraw.inst && (!rRecDraw.inst.isLoaded || rRecDraw.inst.isLoaded());
    if(useRemote3D){
      const rMounted = false;
      const shY = s.y + (e.r || 22) * (rMounted ? 0.85 : 0.96);
      const shRx = (e.r || 22) * (rMounted ? 1.35 : 0.95);
      const shRy = (e.r || 22) * (rMounted ? 0.50 : 0.36);
      const shG = ctx2d.createRadialGradient(s.x, shY, 2, s.x, shY, shRx);
      shG.addColorStop(0, 'rgba(0,0,0,0.48)');
      shG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx2d.fillStyle = shG;
      ctx2d.beginPath(); ctx2d.ellipse(s.x, shY, shRx, shRy, 0, 0, Math.PI * 2); ctx2d.fill();
    } else if (!is3DHeroClass(e.rivalCls || 'archer') || archer3d.failed) {
      drawHeroModel(ctx2d, s.x, s.y, e.r || 22, e.rivalCls || 'tank', e.rivalSkin || 'default', e.walkAnim || 0, e.facing || 0, state.time || 0, null, e.atkAnim || 0, e.rivalGender || 'male', e.isDungeonAlly ? { mountKey: e.rivalMount || null, wingKey: e.rivalWing || null } : undefined);
    }
    ctx2d.save();
    ctx2d.font = 'bold 11px system-ui'; ctx2d.textAlign = 'center';
    const isBlue = (e.isBrawlHero && e.team === 'blue') || e.isDungeonAlly;
    ctx2d.fillStyle = (e.isBrawlHero || e.isDungeonAlly) ? (isBlue ? '#38bdf8' : '#f87171') : '#7ce8ff';
    const hpLabel = Math.max(0, Math.round(e.hp)) + '/' + Math.max(1, Math.round(e.maxHp));
      ctx2d.fillText((isBlue ? '● ' : '⚔ ') + (e.name || 'Jogador') + ' (' + hpLabel + ')', s.x, s.y - 76);
      const bw = 96, bh = 10, bx = s.x - bw/2, by = s.y - 70;
      const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
      ctx2d.fillStyle = 'rgba(0,0,0,0.85)'; ctx2d.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx2d.fillStyle = isBlue ? '#38bdf8' : '#ef4444'; ctx2d.fillRect(bx, by, bw * pct, bh);
    ctx2d.restore();
    return;
  }
  if(e.hp <= 0) return;
  const {x, y} = w2s(e.x, e.y);
  if(x < -100 || x > W+100 || y < -100 || y > H+100) return;
  const shGrad = ctx2d.createRadialGradient(x, y + e.r*1.0, 1, x, y + e.r*1.0, e.r*1.1);
  shGrad.addColorStop(0, 'rgba(0,0,0,.48)'); shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx2d.fillStyle = shGrad;
  ctx2d.beginPath(); ctx2d.ellipse(x, y + e.r*1.0, e.r*1.05, e.r*0.42, 0, 0, Math.PI*2); ctx2d.fill();
  const grd = ctx2d.createRadialGradient(x, y, 0, x, y, e.r*2);
  grd.addColorStop(0, e.color + '77'); grd.addColorStop(1, e.color + '00');
  ctx2d.fillStyle = grd;
  ctx2d.beginPath(); ctx2d.arc(x, y, e.r*2, 0, Math.PI*2); ctx2d.fill();
  const walk = e.walkAnim || 0, bob = Math.sin(walk) * 2, baseY = y + bob;
  if(e._hasGLB3D) {
    // 3D GLB renderizado em #c3d; mantém sombra, aura e barra de vida em 2D
  } else if(e.type === 'slime'){
    const squash = 1 + Math.sin(walk*2) * 0.08;
    const slimeGrad = ctx2d.createRadialGradient(x - e.r*0.35, baseY - e.r*0.05, 1, x, baseY + e.r*0.3, e.r);
    slimeGrad.addColorStop(0, '#ffffff'); slimeGrad.addColorStop(0.25, lightenColor(e.body, 45)); slimeGrad.addColorStop(1, darkenColor(e.body, 25));
    ctx2d.fillStyle = slimeGrad;
    ctx2d.beginPath(); ctx2d.ellipse(x, baseY + e.r*0.3, e.r * squash, e.r * 0.75 / squash, 0, 0, Math.PI*2); ctx2d.fill();
    ctx2d.fillStyle = '#222';
    ctx2d.beginPath(); ctx2d.arc(x - e.r*0.25, baseY, 2.5, 0, Math.PI*2); ctx2d.fill();
    ctx2d.beginPath(); ctx2d.arc(x + e.r*0.25, baseY, 2.5, 0, Math.PI*2); ctx2d.fill();
  } else if(e.type === 'bat'){
    const flap = Math.sin(state.time*10 + e.x*0.05) * 0.5;
    ctx2d.fillStyle = e.body;
    ctx2d.save(); ctx2d.translate(x, baseY); ctx2d.rotate(flap);
    ctx2d.beginPath(); ctx2d.ellipse(-e.r*0.9, 0, e.r*0.8, e.r*0.35, 0, 0, Math.PI*2); ctx2d.fill(); ctx2d.restore();
    ctx2d.save(); ctx2d.translate(x, baseY); ctx2d.rotate(-flap);
    ctx2d.beginPath(); ctx2d.ellipse(e.r*0.9, 0, e.r*0.8, e.r*0.35, 0, 0, Math.PI*2); ctx2d.fill(); ctx2d.restore();
    const bg = ctx2d.createRadialGradient(x - e.r*0.2, baseY - e.r*0.2, 1, x, baseY, e.r);
    bg.addColorStop(0, lightenColor(e.body, 40)); bg.addColorStop(1, darkenColor(e.body, 25));
    ctx2d.fillStyle = bg;
    ctx2d.beginPath(); ctx2d.arc(x, baseY, e.r*0.7, 0, Math.PI*2); ctx2d.fill();
    ctx2d.fillStyle = '#ff4444';
    ctx2d.beginPath(); ctx2d.arc(x - 3, baseY - 2, 1.5, 0, Math.PI*2); ctx2d.fill();
    ctx2d.beginPath(); ctx2d.arc(x + 3, baseY - 2, 1.5, 0, Math.PI*2); ctx2d.fill();
  } else {
    const col = e.body, acc = e.accent;
    const bg = ctx2d.createRadialGradient(x - e.r*0.25, baseY - e.r*0.35, 2, x, baseY, e.r);
    bg.addColorStop(0, lightenColor(col, 45)); bg.addColorStop(0.7, col); bg.addColorStop(1, darkenColor(col, 35));
    ctx2d.fillStyle = bg;
    ctx2d.beginPath(); ctx2d.ellipse(x, baseY, e.r*0.8, e.r*0.9, 0, 0, Math.PI*2); ctx2d.fill();
    ctx2d.strokeStyle = 'rgba(255,255,255,.15)'; ctx2d.lineWidth = 1; ctx2d.stroke();
    ctx2d.fillStyle = acc;
    ctx2d.beginPath(); ctx2d.arc(x, baseY - e.r*0.6, e.r*0.5, 0, Math.PI*2); ctx2d.fill();
    ctx2d.fillStyle = e.type === 'skeleton' ? '#000' : '#ff2020';
    ctx2d.beginPath(); ctx2d.arc(x - e.r*0.2, baseY - e.r*0.65, 2.5, 0, Math.PI*2); ctx2d.fill();
    ctx2d.beginPath(); ctx2d.arc(x + e.r*0.2, baseY - e.r*0.65, 2.5, 0, Math.PI*2); ctx2d.fill();
    if(e.type === 'orc'){
      ctx2d.fillStyle = '#fff';
      ctx2d.beginPath(); ctx2d.moveTo(x - e.r*0.3, baseY - e.r*0.4); ctx2d.lineTo(x - e.r*0.15, baseY - e.r*0.25); ctx2d.lineTo(x - e.r*0.2, baseY - e.r*0.4); ctx2d.fill();
      ctx2d.beginPath(); ctx2d.moveTo(x + e.r*0.3, baseY - e.r*0.4); ctx2d.lineTo(x + e.r*0.15, baseY - e.r*0.25); ctx2d.lineTo(x + e.r*0.2, baseY - e.r*0.4); ctx2d.fill();
    }
    if(e.type === 'puller'){
      ctx2d.strokeStyle = '#a5f3fc'; ctx2d.lineWidth = 2.5;
      ctx2d.beginPath(); ctx2d.moveTo(x - e.r*0.5, baseY - e.r*0.7); ctx2d.quadraticCurveTo(x - e.r*1.1, baseY - e.r*1.2, x - e.r*0.7, baseY - e.r*1.45); ctx2d.stroke();
      ctx2d.beginPath(); ctx2d.moveTo(x + e.r*0.5, baseY - e.r*0.7); ctx2d.quadraticCurveTo(x + e.r*1.1, baseY - e.r*1.2, x + e.r*0.7, baseY - e.r*1.45); ctx2d.stroke();
    }
    if(e.type === 'boss'){
      ctx2d.fillStyle = acc;
      ctx2d.beginPath(); ctx2d.moveTo(x - e.r*0.6, baseY - e.r*0.9); ctx2d.lineTo(x - e.r*0.3, baseY - e.r*1.4); ctx2d.lineTo(x - e.r*0.1, baseY - e.r*0.9); ctx2d.fill();
      ctx2d.beginPath(); ctx2d.moveTo(x + e.r*0.6, baseY - e.r*0.9); ctx2d.lineTo(x + e.r*0.3, baseY - e.r*1.4); ctx2d.lineTo(x + e.r*0.1, baseY - e.r*0.9); ctx2d.fill();
    }
  }
  const bw = Math.max(38, e.r * 2.2);
  const barY = y + e.r + 10;
  const pctHp = Math.max(0, Math.min(1, e.hp / e.maxHp));
  ctx2d.fillStyle = 'rgba(0,0,0,.85)';
  ctx2d.fillRect(x - bw/2 - 1.5, barY - 1.5, bw + 3, 9);
  ctx2d.fillStyle = 'rgba(40,12,14,.9)';
  ctx2d.fillRect(x - bw/2, barY, bw, 6);
  ctx2d.fillStyle = e.type === 'boss' ? '#ff1744' : '#ef4444';
  ctx2d.fillRect(x - bw/2, barY, bw * pctHp, 6);
  ctx2d.fillStyle = 'rgba(255,255,255,.28)';
  ctx2d.fillRect(x - bw/2, barY, bw * pctHp, 2);
  if(e.hitFlash > 0){
    ctx2d.globalAlpha = Math.min(1, e.hitFlash * 4);
    ctx2d.fillStyle = '#fff';
    ctx2d.beginPath(); ctx2d.arc(x, y, e.r*0.9, 0, Math.PI*2); ctx2d.fill();
    ctx2d.globalAlpha = 1;
  }
}
function drawProjectile(pr){
  if(pr.invisible) return;
  const {x, y} = w2s(pr.x, pr.y);
  if(x < -60 || x > W+60 || y < -60 || y > H+60) return;
  if(pr.isArrow){
    ctx2d.save();
    ctx2d.translate(x, y);
    ctx2d.rotate(pr.ang || Math.atan2(pr.vy, pr.vx));
    ctx2d.strokeStyle = '#69f0ae'; ctx2d.lineWidth = 3;
    ctx2d.beginPath(); ctx2d.moveTo(-16, 0); ctx2d.lineTo(10, 0); ctx2d.stroke();
    ctx2d.fillStyle = '#ffd54f';
    ctx2d.beginPath(); ctx2d.moveTo(14, 0); ctx2d.lineTo(5, -4.5); ctx2d.lineTo(5, 4.5); ctx2d.closePath(); ctx2d.fill();
    ctx2d.restore();
    return;
  }
  if(pr.isFireball){
    return;
  }
  const grd = ctx2d.createRadialGradient(x, y, 0, x, y, pr.r*2.2);
  grd.addColorStop(0, '#fff'); grd.addColorStop(0.35, pr.color); grd.addColorStop(1, pr.color + '00');
  ctx2d.fillStyle = grd;
  ctx2d.beginPath(); ctx2d.arc(x, y, pr.r*2.2, 0, Math.PI*2); ctx2d.fill();
}
function drawFX(fx){
  const {x, y} = w2s(fx.x !== undefined ? fx.x : (fx.from ? fx.from.x : 0), fx.y !== undefined ? fx.y : (fx.from ? fx.from.y : 0));
  const t = Math.min(1, Math.max(0, 1 - fx.life / fx.maxLife));
  if(fx.type === 'ring'){
    ctx2d.strokeStyle = fx.color; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 4.5 * (1 - t * 0.5);
    ctx2d.beginPath(); ctx2d.arc(x, y, fx.radius * t, 0, Math.PI*2); ctx2d.stroke();
    ctx2d.globalAlpha = 1;
  } else if(fx.type === 'tauntWave'){
    ctx2d.save();
    for(let k = 0; k < 2; k++){
      const rt = Math.min(1, t * 1.15 - k * 0.15);
      if(rt <= 0) continue;
      ctx2d.strokeStyle = k === 0 ? '#ff5252' : '#ffd54f';
      ctx2d.globalAlpha = (1 - rt) * 0.9;
      ctx2d.lineWidth = 5 * (1 - rt);
      ctx2d.beginPath(); ctx2d.arc(x, y, fx.radius * rt, 0, Math.PI * 2); ctx2d.stroke();
    }
    ctx2d.restore();
  } else if(fx.type === 'quake'){
    ctx2d.save();
    const rays = 8;
    for(let i = 0; i < rays; i++){
      const a = (i / rays) * Math.PI * 2 + 0.2;
      const len = fx.radius * Math.min(1, t * 1.5);
      ctx2d.strokeStyle = i % 2 === 0 ? '#ff9800' : '#ffea00';
      ctx2d.globalAlpha = 1 - t;
      ctx2d.lineWidth = 4 * (1 - t);
      ctx2d.beginPath();
      ctx2d.moveTo(x, y);
      ctx2d.lineTo(x + Math.cos(a + 0.08) * len * 0.5, y + Math.sin(a + 0.08) * len * 0.5);
      ctx2d.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx2d.stroke();
    }
    ctx2d.restore();
  } else if(fx.type === 'nova'){
    ctx2d.save();
    ctx2d.translate(x, y);
    ctx2d.rotate(t * 2.5);
    ctx2d.strokeStyle = '#80d8ff'; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 3.5;
    ctx2d.beginPath(); ctx2d.arc(0, 0, fx.radius * t, 0, Math.PI * 2); ctx2d.stroke();
    for(let i = 0; i < 8; i++){
      const a = (i / 8) * Math.PI * 2;
      ctx2d.beginPath();
      ctx2d.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx2d.lineTo(Math.cos(a) * fx.radius * t, Math.sin(a) * fx.radius * t);
      ctx2d.stroke();
    }
    ctx2d.restore();
  } else if(fx.type === 'trap'){
    ctx2d.save();
    ctx2d.translate(x, y);
    ctx2d.rotate(state.time * 1.8);
    ctx2d.strokeStyle = '#ff8a65'; ctx2d.lineWidth = 2.5;
    ctx2d.setLineDash([8, 5]);
    ctx2d.beginPath(); ctx2d.arc(0, 0, fx.radius, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.setLineDash([]);
    ctx2d.fillStyle = 'rgba(255,82,82,.16)';
    ctx2d.beginPath(); ctx2d.arc(0, 0, fx.radius, 0, Math.PI * 2); ctx2d.fill();
    ctx2d.restore();
  } else if(fx.type === 'meteorImpact'){
    const mg = ctx2d.createRadialGradient(x, y, 5, x, y, fx.radius * (0.4 + t * 0.6));
    mg.addColorStop(0, '#fff59d'); mg.addColorStop(0.4, fx.color); mg.addColorStop(1, 'rgba(255,60,0,0)');
    ctx2d.fillStyle = mg; ctx2d.globalAlpha = (1 - t) * 0.85;
    ctx2d.beginPath(); ctx2d.arc(x, y, fx.radius * (0.4 + t * 0.6), 0, Math.PI*2); ctx2d.fill();
    ctx2d.globalAlpha = 1;
  } else if(fx.type === 'trapPulse'){
    ctx2d.strokeStyle = fx.color; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 3.5;
    ctx2d.beginPath(); ctx2d.arc(x, y, fx.radius * t, 0, Math.PI*2); ctx2d.stroke();
    ctx2d.globalAlpha = 1;
  } else if(fx.type === 'dash'){
    const from = w2s(fx.from.x, fx.from.y);
    const to = w2s(fx.to.x, fx.to.y);
    ctx2d.strokeStyle = fx.color; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 10 * (1-t);
    ctx2d.beginPath(); ctx2d.moveTo(from.x, from.y); ctx2d.lineTo(to.x, to.y); ctx2d.stroke();
    ctx2d.globalAlpha = 1;
  } else if(fx.type === 'slash'){
    ctx2d.save(); ctx2d.translate(x, y); ctx2d.rotate(fx.ang);
    ctx2d.strokeStyle = fx.color; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 8 * (1-t);
    ctx2d.beginPath(); ctx2d.arc(0, 0, fx.radius || 48, -0.75, 0.75); ctx2d.stroke();
    ctx2d.restore(); ctx2d.globalAlpha = 1;
  } else if(false && fx.type === 'wultSword'){
    const target = w2s(fx.x, fx.y);
    if(!fx.hit){
      ctx2d.strokeStyle = '#f59e0b'; ctx2d.lineWidth = 2.5;
      ctx2d.beginPath(); ctx2d.arc(target.x, target.y, fx.radius * (0.35 + 0.65 * t), 0, Math.PI * 2); ctx2d.stroke();
      ctx2d.fillStyle = 'rgba(245,158,11,.22)';
      ctx2d.beginPath(); ctx2d.arc(target.x, target.y, fx.radius * t, 0, Math.PI * 2); ctx2d.fill();
    }
  } else if(fx.type === 'meteor'){
    const target = w2s(fx.x, fx.y);
    if(!fx.hit){
      const fallY = target.y - 420 * (1 - t);
      ctx2d.strokeStyle = '#ff5722'; ctx2d.lineWidth = 2.5;
      ctx2d.beginPath(); ctx2d.arc(target.x, target.y, fx.radius * (0.3 + 0.7 * t), 0, Math.PI * 2); ctx2d.stroke();
      ctx2d.fillStyle = 'rgba(255,110,40,.25)';
      ctx2d.beginPath(); ctx2d.arc(target.x, target.y, fx.radius * t, 0, Math.PI * 2); ctx2d.fill();
      const fg = ctx2d.createRadialGradient(target.x, fallY, 4, target.x, fallY, 34);
      fg.addColorStop(0, '#fff'); fg.addColorStop(0.4, '#ffab00'); fg.addColorStop(1, 'rgba(255,40,0,0)');
      ctx2d.fillStyle = fg;
      ctx2d.beginPath(); ctx2d.arc(target.x, fallY, 34, 0, Math.PI * 2); ctx2d.fill();
    }
  } else if(fx.type === 'towerDashWarn'){
    const p1 = w2s(fx.x1, fx.y1), p2 = w2s(fx.x2, fx.y2);
    const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    ctx2d.save();
    ctx2d.translate(p1.x, p1.y);
    ctx2d.rotate(fx.ang);
    ctx2d.fillStyle = 'rgba(255,23,68,0.22)';
    ctx2d.strokeStyle = '#ff5252'; ctx2d.lineWidth = 2.4;
    ctx2d.beginPath(); ctx2d.roundRect(0, -34, len, 68, 12); ctx2d.fill(); ctx2d.stroke();
    ctx2d.fillStyle = 'rgba(255,82,82,0.45)';
    ctx2d.beginPath(); ctx2d.roundRect(0, -34, len * t, 68, 12); ctx2d.fill();
    ctx2d.restore();
  } else if(fx.type === 'towerBlastWarn'){
    const c = w2s(fx.x, fx.y);
    ctx2d.save();
    ctx2d.strokeStyle = '#ff1744'; ctx2d.lineWidth = 2.8;
    ctx2d.beginPath(); ctx2d.arc(c.x, c.y, fx.radius, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.fillStyle = 'rgba(255,23,68,0.30)';
    ctx2d.beginPath(); ctx2d.arc(c.x, c.y, fx.radius * t, 0, Math.PI * 2); ctx2d.fill();
    ctx2d.restore();
  } else if(fx.type === 'arrow'){
    const ay = fx.y + (fx.targetY - fx.y) * t;
    const screen = w2s(fx.x, ay);
    ctx2d.strokeStyle = fx.color; ctx2d.lineWidth = 3.2;
    ctx2d.beginPath(); ctx2d.moveTo(screen.x, screen.y - 14); ctx2d.lineTo(screen.x, screen.y + 12); ctx2d.stroke();
    ctx2d.fillStyle = '#ffd54f';
    ctx2d.beginPath(); ctx2d.moveTo(screen.x, screen.y + 15); ctx2d.lineTo(screen.x - 3.5, screen.y + 9); ctx2d.lineTo(screen.x + 3.5, screen.y + 9); ctx2d.closePath(); ctx2d.fill();
  }
}
function drawParticles(){
  for(const pa of state.particles){
    const {x, y} = w2s(pa.x, pa.y);
    ctx2d.globalAlpha = Math.max(0, pa.life / pa.maxLife);
    ctx2d.fillStyle = pa.color;
    ctx2d.beginPath(); ctx2d.arc(x, y, pa.r, 0, Math.PI*2); ctx2d.fill();
  }
  ctx2d.globalAlpha = 1;
}
function drawDamageNums(){
  ctx2d.font = 'bold 14px system-ui'; ctx2d.textAlign = 'center';
  for(const d of state.damageNums){
    const {x, y} = w2s(d.x, d.y);
    ctx2d.globalAlpha = Math.max(0, d.life / 0.9);
    ctx2d.fillStyle = 'rgba(0,0,0,.7)'; ctx2d.fillText(d.val, x+1, y+1);
    ctx2d.fillStyle = d.color; ctx2d.fillText(d.val, x, y);
  }
  ctx2d.globalAlpha = 1;
}
function drawFloatingTexts(){
  ctx2d.font = 'bold 13px system-ui'; ctx2d.textAlign = 'center';
  for(const ft of state.floatingTexts){
    const {x, y} = w2s(ft.x, ft.y);
    ctx2d.globalAlpha = Math.max(0, ft.life / 1.2);
    ctx2d.fillStyle = 'rgba(0,0,0,.7)'; ctx2d.fillText(ft.text, x+1, y+1);
    ctx2d.fillStyle = ft.color; ctx2d.fillText(ft.text, x, y);
  }
  ctx2d.globalAlpha = 1;
}
function drawAmbient(){
  if(state.mode === 'campaign') return;
  for(const ap of state.ambientParticles){
    const {x, y} = w2s(ap.x, ap.y);
    ctx2d.globalAlpha = Math.max(0, ap.life / ap.maxLife) * 0.7;
    ctx2d.fillStyle = ap.color;
    ctx2d.save(); ctx2d.translate(x, y); ctx2d.rotate(ap.rot);
    if(ap.type === 'leaf'){ ctx2d.beginPath(); ctx2d.ellipse(0, 0, ap.size*1.5, ap.size*0.7, 0, 0, Math.PI*2); ctx2d.fill(); }
    else { ctx2d.beginPath(); ctx2d.arc(0, 0, ap.size*0.5, 0, Math.PI*2); ctx2d.fill(); }
    ctx2d.restore();
  }
  ctx2d.globalAlpha = 1;
}
function drawHeroGhosts(){
  if(!state.ghosts || !state.ghosts.length) return;
  for(const g of state.ghosts){
    const {x, y} = w2s(g.x, g.y);
    const a = Math.max(0, Math.min(0.42, (g.life / (g.maxLife || 0.22)) * 0.42));
    ctx2d.save();
    ctx2d.globalAlpha = a;
    if(is3DHeroClass(g.cls) && !archer3d.failed){
      const sk = getEffectiveSkin(g.cls, g.skinKey, save.gender || 'female');
      ctx2d.strokeStyle = sk.accent || '#38bdf8';
      ctx2d.lineWidth = 2.5;
      ctx2d.beginPath(); ctx2d.ellipse(x, y + 6, 18, 9, 0, 0, Math.PI * 2); ctx2d.stroke();
    } else {
      drawHeroModel(ctx2d, x, y, 20, g.cls, g.skinKey, g.walkAnim, g.facing, state.time, null, 0);
    }
    ctx2d.restore();
  }
}
function drawSkillAimIndicator(){
  const aim = state.aim, p = state.player;
  if(!aim || !aim.dragged || !p) return;
  const meta = getAbilityAimMeta(aim.id);
  const col = aim.cancel ? '#ff5252' : meta.color;
  const {x: px, y: py} = w2s(p.x, p.y);
  ctx2d.save();
  if(meta.kind === 'self'){
    ctx2d.strokeStyle = col;
    ctx2d.lineWidth = 2.6;
    ctx2d.fillStyle = col + '22';
    ctx2d.beginPath(); ctx2d.arc(px, py, meta.radius, 0, Math.PI * 2); ctx2d.fill(); ctx2d.stroke();
  } else if(meta.kind === 'point'){
    ctx2d.setLineDash([7, 5]);
    ctx2d.strokeStyle = col + '88';
    ctx2d.lineWidth = 1.6;
    ctx2d.beginPath(); ctx2d.arc(px, py, meta.range, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.setLineDash([]);
    const distP = 60 + (meta.range - 60) * Math.max(0.2, aim.distRatio || 0.7);
    const tx = px + Math.cos(aim.ang) * distP;
    const ty = py + Math.sin(aim.ang) * distP;
    ctx2d.strokeStyle = col + '66'; ctx2d.lineWidth = 2;
    ctx2d.beginPath(); ctx2d.moveTo(px, py); ctx2d.lineTo(tx, ty); ctx2d.stroke();
    ctx2d.fillStyle = col + '2e'; ctx2d.strokeStyle = col; ctx2d.lineWidth = 2.6;
    ctx2d.beginPath(); ctx2d.arc(tx, ty, meta.radius, 0, Math.PI * 2); ctx2d.fill(); ctx2d.stroke();
    ctx2d.beginPath(); ctx2d.arc(tx, ty, 6, 0, Math.PI * 2); ctx2d.fillStyle = col; ctx2d.fill();
  } else if(meta.kind === 'cone'){
    const len = meta.range;
    ctx2d.fillStyle = col + '28';
    ctx2d.strokeStyle = col;
    ctx2d.lineWidth = 2.2;
    ctx2d.beginPath();
    ctx2d.moveTo(px, py);
    ctx2d.arc(px, py, len, aim.ang - 0.32, aim.ang + 0.32);
    ctx2d.closePath();
    ctx2d.fill(); ctx2d.stroke();
    const ex = px + Math.cos(aim.ang) * len, ey = py + Math.sin(aim.ang) * len;
    ctx2d.beginPath(); ctx2d.moveTo(px, py); ctx2d.lineTo(ex, ey); ctx2d.stroke();
  } else {
    const len = aim.id === 'bash' ? (90 + 150 * Math.max(0.25, aim.distRatio || 0.75)) : meta.range;
    ctx2d.save();
    ctx2d.translate(px, py);
    ctx2d.rotate(aim.ang);
    ctx2d.fillStyle = col + '28';
    ctx2d.strokeStyle = col;
    ctx2d.lineWidth = 2.4;
    ctx2d.beginPath();
    ctx2d.roundRect(0, -18, len, 36, 12);
    ctx2d.fill(); ctx2d.stroke();
    // Ponta da seta de mira
    ctx2d.fillStyle = col;
    ctx2d.beginPath();
    ctx2d.moveTo(len + 14, 0); ctx2d.lineTo(len - 6, -15); ctx2d.lineTo(len - 6, 15);
    ctx2d.closePath(); ctx2d.fill();
    ctx2d.restore();
  }
  ctx2d.restore();
}
function render(){
  const shakeX = state.camera.shake > 0 ? rand(-state.camera.shake, state.camera.shake) : 0;
  const shakeY = state.camera.shake > 0 ? rand(-state.camera.shake, state.camera.shake) : 0;
  ctx2d.save();
  try {
  ctx2d.translate(shakeX, shakeY);
  renderArcher3D(shakeX, shakeY);
  drawWorld();
  drawAmbient();
  for(const t of state.traps) drawTrap(t);
  for(const fx of state.fx) if(fx.type === 'trap' || fx.type === 'rain') drawFX(fx);
  drawSkillAimIndicator();
  drawHeroGhosts();
  const entities = [];
  if(state.mode === 'sanctuary'){
    drawSanctuaryZones();
    for(const op of (state.sanctuaryOthers || [])){
      entities.push({y: op.y || 0, draw: () => drawSingleSanctuaryOther(op)});
    }
  }
  for(const e of state.enemies) entities.push({y: e.y, draw: () => drawEnemy(e)});
  if(state.player && state.player.hp > 0) entities.push({y: state.player.y, draw: () => drawPlayerEntity(state.player)});
  entities.sort((a,b) => a.y - b.y);
  for(const en of entities) en.draw();
  for(const pr of state.projectiles) drawProjectile(pr);
  for(const pr of state.enemyProjectiles) drawProjectile(pr);
  for(const fx of state.fx) if(fx.type !== 'trap' && fx.type !== 'rain') drawFX(fx);
  drawParticles();
  drawDamageNums();
  drawFloatingTexts();
  if(state.mode === 'sanctuary') drawSanctuaryMinimap();
  } finally {
    ctx2d.restore();
  }
  if((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)){
    drawArenaCountdownOverlay();
  }
}

function drawArenaCountdownOverlay(){
  const cw = canvas.width, ch = canvas.height;
  ctx2d.save();
  ctx2d.fillStyle = 'rgba(2, 6, 23, 0.55)';
  ctx2d.fillRect(0, 0, cw, ch);
  ctx2d.textAlign = 'center';
  ctx2d.textBaseline = 'middle';
  if(state.arenaGathering){
    const info = state.arenaGatherInfo || { active: 1, total: 1 };
    ctx2d.font = '900 24px system-ui, sans-serif';
    ctx2d.fillStyle = '#7ce8ff';
    ctx2d.fillText('⏳ AGUARDANDO JOGADORES...', cw / 2, ch / 2 - 18);
    ctx2d.font = '800 15px system-ui, sans-serif';
    ctx2d.fillStyle = '#e2e8f0';
    ctx2d.fillText(`Jogadores ativos na arena: ${info.active}/${info.total}`, cw / 2, ch / 2 + 18);
  } else if(state.arenaCountdown > 0){
    const sec = Math.max(1, Math.ceil(state.arenaCountdown));
    ctx2d.font = '900 72px system-ui, sans-serif';
    ctx2d.fillStyle = '#fbbf24';
    ctx2d.shadowColor = 'rgba(0,0,0,0.85)';
    ctx2d.shadowBlur = 16;
    ctx2d.fillText(String(sec), cw / 2, ch / 2 - 14);
    ctx2d.shadowBlur = 0;
    ctx2d.font = '900 16px system-ui, sans-serif';
    ctx2d.fillStyle = '#ffffff';
    ctx2d.fillText('PREPARE-SE! TODOS COMEÇAM JUNTOS', cw / 2, ch / 2 + 38);
  }
  ctx2d.restore();
}

/* GAME LOOP */
let _perfFpsFrames = 0, _perfFpsAcc = 0;
function gameLoop(t){
  requestAnimationFrame(gameLoop);
  const rawDt = (t - state.lastT) / 1000 || 0;
  const dt = Math.min(0.05, rawDt);
  state.lastT = t;
  if (state.gameStarted && !state.gameOver && rawDt > 0 && rawDt < 0.25 && archer3d.ready && !archer3d._lowPerfMode) {
    _perfFpsFrames++;
    _perfFpsAcc += rawDt;
    if (_perfFpsAcc >= 1.6) {
      const avgFps = _perfFpsFrames / _perfFpsAcc;
      if (avgFps < 38) {
        archer3d._lowPerfMode = true;
        if (archer3d.renderer) archer3d.renderer.setPixelRatio(1);
      }
      _perfFpsFrames = 0;
      _perfFpsAcc = 0;
    }
  }
  try {
    if(state.gameStarted && !state.gameOver) update(dt);
  } catch(err){ console.error('update err:', err); }
  const inLobby = !state.gameStarted && document.getElementById('modePicker')?.classList.contains('show');
  if(inLobby && archer3d.canvas) archer3d.canvas.style.display = 'none';
  if(!inLobby){
    try { render(); } catch(err){ console.error('render err:', err); }
  }
}
requestAnimationFrame((t) => { state.lastT = t; requestAnimationFrame(gameLoop); });

/* UI: HUD / ABILITIES */
function refreshAllBalances(){
  const sg = document.getElementById('shopGold'); if(sg) sg.textContent = (save.gold || 0).toLocaleString('pt-BR');
  const sd = document.getElementById('shopDiamonds'); if(sd) sd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
  const mg = document.getElementById('mountGold'); if(mg) mg.textContent = (save.gold || 0).toLocaleString('pt-BR');
  const md = document.getElementById('mountDiamonds'); if(md) md.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
  const bd = document.getElementById('buyDiaBalance'); if(bd) bd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
  const ssd = document.getElementById('stonesShopDia'); if(ssd) ssd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
  const fg = document.getElementById('forgeGold'); if(fg) fg.textContent = (save.gold || 0).toLocaleString('pt-BR');
  const gb = document.getElementById('gemBalance');
  if(gb && save.gems) gb.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
  updateCheckinDot();
  updateEventsDot();
  if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function updateHUD(){
  refreshAllBalances();
  if(!state.player) return;
  const p = state.player;
  document.getElementById('hpBar').style.width = (p.hp / p.maxHp * 100) + '%';
  document.getElementById('hpTxt').textContent = Math.max(0, Math.round(p.hp)) + '/' + Math.round(p.maxHp);
  document.getElementById('mpBar').style.width = (p.mp / p.maxMp * 100) + '%';
  document.getElementById('mpTxt').textContent = Math.max(0, Math.round(p.mp)) + '/' + Math.round(p.maxMp);
  const need = xpNeeded(save.level);
  const isMaxLv = save.level >= MAX_PLAYER_LEVEL;
  document.getElementById('xpBar').style.width = isMaxLv ? '100%' : (save.xp / need * 100) + '%';
  document.getElementById('xpTxt').textContent = isMaxLv ? 'NÍVEL MÁX (80)' : (save.xp + '/' + need);
  document.getElementById('levelBadge').textContent = 'Lv ' + save.level;
  document.getElementById('powerBadge').textContent = '⚡ Poder: ' + calcPlayerPower().toLocaleString('pt-BR');
  document.getElementById('diaBadge').innerHTML = diaIconSVG(14) + ' ' + (save.diamonds || 0);
  document.getElementById('gemWhite').textContent = save.gems.white;
  document.getElementById('gemGreen').textContent = save.gems.green;
  document.getElementById('gemYellow').textContent = save.gems.yellow;
  document.getElementById('gemRed').textContent = save.gems.red;
  updateCheckinDot();
  updateEventsDot();
  if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function buildAbilities(){
  if(!state.player) return;
  const _atkImg = document.querySelector('#atkBtn .icon img');
  const cont = document.getElementById('abilities');
  cont.innerHTML = '';
  const ab = CLASSES[state.player.cls].abilities;
  const cancelEl = document.getElementById('aimCancelZone');
  const knobEl = document.getElementById('aimKnob');
  if(cancelEl){ cancelEl.classList.remove('show', 'hot'); }
  if(knobEl){ knobEl.style.display = 'none'; knobEl.classList.remove('cancel'); }
  state.aim = null;
  ab.forEach((a, i) => {
    const btn = document.createElement('button');
    btn.className = 'ab' + (i === 2 ? ' ulti' : '');
    btn.id = 'ab_' + a.id;
    btn.innerHTML = `<span class="icon">${abilityIconSVG(a.id)}</span><span class="nm">${a.name.split(' ')[0]}</span><div class="cd" style="display:none"></div>`;
    let lastCastTap = 0;
    btn.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      const now = Date.now();
      if(now - lastCastTap < 90) return;
      lastCastTap = now;
      if(!state.player || state.gameOver) return;
      const cd = state.player.cooldowns[a.id] || 0;
      if(cd > 0 || state.player.mp < a.mp || state.player.stun > 0) return;
      castAbility(state.player, a.id);
    });
    btn.addEventListener('click', (ev) => ev.preventDefault());
    cont.appendChild(btn);
  });
  updateAbilityButtons();
}
function updateAbilityButtons(){
  if(!state.player) return;
  const cont = document.getElementById('abilities');
  if(cont && cont.children.length === 0 && state.gameStarted && !state.gameOver && state.mode !== 'sanctuary'){
    buildAbilities();
    return;
  }
  const ab = CLASSES[state.player.cls].abilities;
  for(const a of ab){
    const btn = document.getElementById('ab_' + a.id);
    if(!btn) continue;
    const cd = state.player.cooldowns[a.id] || 0;
    const cdEl = btn.querySelector('.cd');
    const canUse = cd <= 0 && state.player.mp >= a.mp && state.player.stun <= 0;
    btn.classList.toggle('disabled', !canUse);
    if(cd > 0){ cdEl.style.display = 'flex'; cdEl.textContent = Math.ceil(cd); }
    else { cdEl.style.display = 'none'; }
  }
}

/* JOYSTICK */
(function setupJoystick(){
  const joy = document.getElementById('joy');
  const knob = document.getElementById('joyKnob');
  let active = false, pointerId = null, cx = 0, cy = 0;
  const maxR = 50;
  function computeCenter(){ const r = joy.getBoundingClientRect(); cx = r.left + r.width/2; cy = r.top + r.height/2; }
  function start(e){ if(active) return; e.preventDefault(); active = true; pointerId = e.pointerId; try { joy.setPointerCapture(pointerId); } catch(err){} computeCenter(); move(e); }
  function move(e){
    if(!active || e.pointerId !== pointerId) return;
    e.preventDefault();
    const screenDx = e.clientX - cx, screenDy = e.clientY - cy;
    let dx = screenDx, dy = screenDy;
    if(isRotated){ dx = screenDy; dy = -screenDx; }
    const d = Math.hypot(dx, dy), clamped = Math.min(d, maxR);
    let nx = 0, ny = 0;
    if(d > 0.1){ nx = dx / d * clamped; ny = dy / d * clamped; const mag = clamped / maxR; state.input.joy.x = dx / d * mag; state.input.joy.y = dy / d * mag; }
    else { state.input.joy.x = 0; state.input.joy.y = 0; }
    knob.style.transform = `translate(${nx}px, ${ny}px)`;
  }
  function end(e){
    if(!active) return;
    if(e && e.pointerId !== undefined && e.pointerId !== pointerId) return;
    active = false;
    if(pointerId !== null){ try { joy.releasePointerCapture(pointerId); } catch(err){} }
    pointerId = null; knob.style.transform = 'translate(0,0)';
    state.input.joy.x = 0; state.input.joy.y = 0;
  }
  joy.addEventListener('pointerdown', start);
  joy.addEventListener('pointermove', move);
  joy.addEventListener('pointerup', end);
  joy.addEventListener('pointercancel', end);
})();

/* BOTÕES ATK / DASH */
(function setupAtkBtn(){
  const btn = document.getElementById('atkBtn');
  let lastTap = 0;
  function tap(e){ e.preventDefault(); const now = Date.now(); if(now - lastTap < 60) return; lastTap = now; tryBasicAttack(); }
  btn.addEventListener('pointerdown', tap);
  btn.addEventListener('click', (e) => e.preventDefault());
})();
(function setupDashBtn(){
  const btn = document.getElementById('dashBtn');
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); tryDash(); });
  btn.addEventListener('click', (e) => e.preventDefault());
})();

/* TECLADO FÍSICO + TECLADO VIRTUAL HORIZONTAL */
window.addEventListener('keydown', (e) => {
  if(vkbTarget){
    if(e.key === 'Escape'){ closeVKB(); return; }
    if(e.key === 'Enter'){
      e.preventDefault();
      closeVKB();
      return;
    }
    if(e.key === 'Backspace'){ e.preventDefault(); vkbType('BACK'); return; }
    if(e.key.length === 1 && !e.ctrlKey && !e.metaKey){ e.preventDefault(); vkbType(e.key); return; }
    return;
  }
  const k = e.key.toLowerCase();
  state.keys[k] = true;
  if(k === 'j' || k === ' ') { e.preventDefault(); tryBasicAttack(); }
  if(k === 'shift') { e.preventDefault(); tryDash(); }
  if(state.player){
    const ab = CLASSES[state.player.cls].abilities;
    if(k === '1') castAbility(state.player, ab[0].id);
    if(k === '2') castAbility(state.player, ab[1].id);
    if(k === '3') castAbility(state.player, ab[2].id);
  }
});
window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });

/* MODAIS */
function openModal(id){ if(id !== 'quickSkinWingModal' && id !== 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); if(id === 'pixModal'){ const sm = document.getElementById('shopModal'); if(sm) sm.classList.remove('show'); const fm = document.getElementById('firstRechargeModal'); if(fm) fm.classList.remove('show'); } const el = document.getElementById(id); if(el){ if(id === 'pixModal'){ el.style.zIndex = '99999'; el.style.display = 'flex'; } el.style.display = ''; el.classList.add('show'); } }
function closeModal(id){ if(id === 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); const el = document.getElementById(id); if(el){ el.classList.remove('show'); el.style.display = 'none'; } }

/* TECLADO VIRTUAL HORIZONTAL (#vkb) */
let vkbTarget = null, vkbShift = false;
const VKB_ROWS = [
  ['1','2','3','4','5','6','7','8','9','0'],
  ['q','w','e','r','t','y','u','i','o','p'],
  ['a','s','d','f','g','h','j','k','l','BACK'],
  ['SHIFT','z','x','c','v','b','n','m','_','OK']
];
function renderVKBRows(){
  const cont = document.getElementById('vkbRows');
  if(!cont) return;
  cont.innerHTML = '';
  VKB_ROWS.forEach((row, rIdx) => {
    const rDiv = document.createElement('div');
    rDiv.className = 'vkb-row';
    row.forEach(key => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vkb-key';
      if(key === 'BACK'){ btn.className += ' wide'; btn.textContent = '⌫'; }
      else if(key === 'SHIFT'){ btn.className += ' wide' + (vkbShift ? ' shift-on' : ''); btn.textContent = '⇧'; }
      else if(key === 'OK'){ btn.className += ' ok'; btn.textContent = '✓ OK'; }
      else { btn.textContent = vkbShift ? key.toUpperCase() : key; }
      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if(key === 'SHIFT'){ vkbShift = !vkbShift; renderVKBRows(); }
        else if(key === 'OK'){
          closeVKB();
        } else if(key === 'BACK'){ vkbType('BACK'); }
        else { vkbType(vkbShift ? key.toUpperCase() : key); }
      });
      rDiv.appendChild(btn);
    });
    if(rIdx === 3 && vkbTarget && (vkbTarget.id === 'charName' || vkbTarget.id === 'onlineChatInput' || vkbTarget.id === 'clanNameInput')){
      const sp = document.createElement('button');
      sp.type = 'button'; sp.className = 'vkb-key space'; sp.textContent = 'Espaço';
      sp.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); vkbType(' '); });
      rDiv.insertBefore(sp, rDiv.lastChild);
    }
    cont.appendChild(rDiv);
  });
}
function updateVKBPreview(){
  const prev = document.getElementById('vkbPreview');
  if(!prev || !vkbTarget) return;
  const val = vkbTarget.value || '';
  prev.textContent = vkbTarget.type === 'password' ? '•'.repeat(val.length) : (val || '...');
  prev.style.color = val ? '#fff' : '#777';
}
function vkbType(ch){
  if(!vkbTarget) return;
  const max = parseInt(vkbTarget.getAttribute('maxlength') || '20', 10);
  if(ch === 'BACK'){
    vkbTarget.value = vkbTarget.value.slice(0, -1);
  } else if(vkbTarget.value.length < max){
    vkbTarget.value += ch;
  }
  vkbTarget.dispatchEvent(new Event('input', { bubbles: true }));
  updateVKBPreview();
}
let _vkbTarget = null, _vkbShift = false, _vkbMode = 'abc';
function isPortraitRotated(){ return window.innerHeight > window.innerWidth; }
function renderVKB(){
  const box = document.getElementById('vkb');
  if(!box || !_vkbTarget) return;
  const rows = _vkbMode === '123'
    ? [
        ['1','2','3','4','5','6','7','8','9','0'],
        ['@','#','$','_','&','-','+','(',')','/'],
        ['ABC','.',',','!','?',':','*','⌫']
      ]
    : [
        ['q','w','e','r','t','y','u','i','o','p'],
        ['a','s','d','f','g','h','j','k','l'],
        ['⇧','z','x','c','v','b','n','m','⌫'],
        ['123',' ','OK']
      ];
  const val = _vkbTarget.value || '';
  const ph = _vkbTarget.getAttribute('placeholder') || 'Digite aqui';
  box.innerHTML = `
    <div class="vkb-bar">
      <span class="vkb-label">⌨️ ${ph}</span>
      <div class="vkb-preview">${val ? val.replace(/</g,'&lt;') : '<span style="opacity:.45">...</span>'}</div>
      <button type="button" class="vkb-close" id="vkbDoneBtn">Fechar</button>
    </div>` + rows.map(r => `<div class="vkb-row">${r.map(k => {
      let label = k, cls = 'vkb-key';
      if(k === ' '){ label = 'ESPAÇO'; cls += ' space'; }
      else if(k === 'OK'){ cls += ' ok'; }
      else if(k === '⇧'){ cls += ' wide' + (_vkbShift ? ' shift-on' : ''); }
      else if(k === '⌫' || k === '123' || k === 'ABC'){ cls += ' wide'; }
      else if(_vkbShift && /^[a-z]$/.test(k)) label = k.toUpperCase();
      return `<button type="button" class="${cls}" data-k="${k}">${label}</button>`;
    }).join('')}</div>`).join('');
  const doneBtn = document.getElementById('vkbDoneBtn');
  if(doneBtn) doneBtn.onclick = (ev) => { ev.preventDefault(); closeVKB(); };
  box.querySelectorAll('.vkb-key').forEach(btn => {
    btn.onclick = (ev) => {
      ev.preventDefault();
      if(!_vkbTarget) return;
      const k = btn.getAttribute('data-k');
      const maxLen = parseInt(_vkbTarget.getAttribute('maxlength') || '64', 10);
      if(k === 'OK'){ closeVKB(); return; }
      if(k === '123'){ _vkbMode = '123'; renderVKB(); return; }
      if(k === 'ABC'){ _vkbMode = 'abc'; renderVKB(); return; }
      if(k === '⇧'){ _vkbShift = !_vkbShift; renderVKB(); return; }
      let cur = _vkbTarget.value || '';
      if(k === '⌫'){
        cur = cur.slice(0, -1);
      } else {
        const ch = (_vkbShift && /^[a-z]$/.test(k)) ? k.toUpperCase() : k;
        if(cur.length < maxLen) cur += ch;
        if(_vkbShift && /^[a-z]$/.test(k)) _vkbShift = false;
      }
      _vkbTarget.value = cur;
      _vkbTarget.dispatchEvent(new Event('input', { bubbles: true }));
      renderVKB();
    };
  });
}
function openVKB(inputEl){
  if(!inputEl) return;
  if(!isPortraitRotated()){
    inputEl.removeAttribute('readonly');
    inputEl.removeAttribute('inputmode');
    try { inputEl.focus(); } catch(e){}
    return;
  }
  _vkbTarget = inputEl;
  _vkbShift = (inputEl.value || '').length === 0;
  _vkbMode = 'abc';
  inputEl.setAttribute('readonly','readonly');
  inputEl.setAttribute('inputmode','none');
  const box = document.getElementById('vkb');
  if(box) box.classList.add('show');
  const mod = inputEl.closest('.modal');
  if(mod) mod.classList.add('vkb-open');
  renderVKB();
}
function closeVKB(){
  const box = document.getElementById('vkb');
  if(box) box.classList.remove('show');
  document.querySelectorAll('.modal.vkb-open').forEach(m => m.classList.remove('vkb-open'));
  _vkbTarget = null;
}
(function setupLandscapeKeyboardRouter(){
  document.addEventListener('pointerdown', (e) => {
    const t = e.target;
    if(!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA')) return;
    if(t.type === 'range' || t.type === 'checkbox' || t.type === 'radio') return;
    if(isPortraitRotated()){
      e.preventDefault();
      openVKB(t);
    }
  });
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if(!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA')) return;
    if(t.type === 'range' || t.type === 'checkbox' || t.type === 'radio') return;
    if(isPortraitRotated()){
      t.removeAttribute('readonly');
      t.removeAttribute('inputmode');
      try { t.blur(); } catch(err){}
      openVKB(t);
    } else {
      t.removeAttribute('readonly');
      t.removeAttribute('inputmode');
      document.body.classList.add('kb-active');
      setTimeout(() => { layout(); }, 180);
    }
  });
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      const a = document.activeElement;
      if(!a || (a.tagName !== 'INPUT' && a.tagName !== 'TEXTAREA')){
        document.body.classList.remove('kb-active');
        layout();
      }
    }, 120);
  });
})();

/* VERIFICAÇÃO DE NOMES DUPLICADOS (CASE-INSENSITIVE) */
function findAccountKey(username){
  const accounts = loadAccounts();
  const target = username.trim().toLowerCase();
  return Object.keys(accounts).find(k => k.trim().toLowerCase() === target) || null;
}
function isCharNameTaken(name, currentOwner){
  const target = name.trim().toLowerCase();
  const accounts = loadAccounts();
  for(const accKey of Object.keys(accounts)){
    if(currentOwner && accKey.toLowerCase() === currentOwner.toLowerCase()) continue;
    const s = loadUserSave(accKey);
    if(s && s.charName && s.charName.trim().toLowerCase() === target) return true;
  }
  return false;
}

function loadLobbyBgFromGLBAsync(){
  if(lobbyBgImg.ready) return Promise.resolve(true);
  loadLobbyBgFromGLB();
  return new Promise((resolve) => {
    const start = performance.now();
    const chk = () => {
      if(lobbyBgImg.ready || (lobbyBgImg.failed && lobbyBgImg.attempts >= 3) || (performance.now() - start) > 25000) resolve(true);
      else {
        if(!lobbyBgImg.loading && !lobbyBgImg.ready) loadLobbyBgFromGLB();
        setTimeout(chk, 80);
      }
    };
    chk();
  });
}

function preloadGameAssetsForClass(cls, includeSkillsAndMobs = false){
  const targetForPreload = includeSkillsAndMobs ? 'all' : cls;
  const tasks = [preloadClassAssets(targetForPreload), loadLobbyBgFromGLBAsync()];
  if(includeSkillsAndMobs || cls === 'all'){
    setTimeout(() => {
      try {
        preloadCampaignGLB('./assets/mobs%20e%20chefes/mob_guerreiro_sombrio.glb');
        preloadCampaignGLB('./assets/mobs%20e%20chefes/mob_atirador_arcano.glb');
      } catch (e) {}
    }, 400);
  }
  return Promise.allSettled(tasks);
}

/* TELA DE CARREGAMENTO (AGUARDA DOWNLOAD DOS MODELOS 3D + CENÁRIO) */
let splashTimer = null, splashHideTimer = null;
function _ensureSplashRetryBtn(splash, onRetry){
  let btn = document.getElementById('splashRetryBtn');
  if(!btn && splash){
    btn = document.createElement('button');
    btn.id = 'splashRetryBtn';
    btn.type = 'button';
    btn.textContent = 'Tentar novamente';
    btn.style.cssText = 'display:none;margin-top:14px;padding:10px 22px;border-radius:10px;border:1px solid #fbbf24;background:rgba(251,191,36,0.16);color:#fef3c7;font-weight:800;font-size:13px;cursor:pointer;';
    splash.appendChild(btn);
  }
  if(btn) btn.onclick = onRetry;
  return btn;
}

function runLoadingScreen(tagline, durationMs, onDone, opts = {}){
  if (/CRIANDO PERSONAGEM|CONECTANDO VIA (GOOGLE|FACEBOOK)/i.test(String(tagline || ""))) {
    if (typeof onDone === "function") onDone();
    return;
  }
  durationMs = /CARREGANDO (A PRÓXIMA )?FASE/i.test(String(tagline || "")) ? Math.min(Math.max(Number(durationMs) || 1200, 1200), 1800) : Math.max(Number(durationMs) || 0, 1800);
  const _origDone = onDone;
  onDone = function(){
    const _barPromise = (window._initialBootCompleted && typeof window.runUniqueBarInFrame === "function")
      ? window.runUniqueBarInFrame(2400, "")
      : Promise.resolve();
    _barPromise.then(() => {
    const p = (typeof window._ensurePhaseAssetsReady === "function") ? window._ensurePhaseAssetsReady() : Promise.resolve();
    Promise.race([p, new Promise(r => setTimeout(r, 8000))]).then(() => {
      if (Boolean(window._initialBootCompleted)) {
        document.documentElement.classList.remove('boot-splash-lock');
        const _spDone = document.getElementById('splash');
        if (_spDone) { _spDone.style.opacity = '0'; _spDone.style.pointerEvents = 'none'; _spDone.style.display = 'none'; }
      }
      window._splashBootRunning = false;
      document.documentElement.classList.remove("boot-splash-lock");
      if (typeof _origDone === "function") _origDone();
      if (/CARREGANDO (A PRÓXIMA )?FASE/i.test(String(tagline || ""))) {
        const _spWait = document.getElementById("splash");
        if (_spWait) {
          document.documentElement.classList.add("boot-splash-lock");
          _spWait.style.display = "flex";
          _spWait.style.opacity = "1";
          let _tries = 0;
          const _chkMobs = setInterval(() => {
            _tries++;
            const _hasMobs = typeof state !== "undefined" && state && Array.isArray(state.enemies) && state.enemies.length > 0;
            if (_hasMobs || _tries >= 32) {
              clearInterval(_chkMobs);
              document.documentElement.classList.remove("boot-splash-lock");
              _spWait.style.opacity = "0";
              _spWait.style.pointerEvents = "none";
              setTimeout(() => { if (!document.documentElement.classList.contains("boot-splash-lock")) _spWait.style.display = "none"; }, 320);
            }
          }, 150);
        }
      }
    });
    });
  };
  closeVKB();
  if(splashHideTimer){ clearTimeout(splashHideTimer); splashHideTimer = null; }
  const splash = document.getElementById('splash');
  const bar = document.getElementById('splashBar');
  const txt = document.getElementById('splashLoadTxt');
  const tag = document.getElementById('splashTagline');
  if(tag) tag.textContent = tagline || 'APRESENTA';
  splash.classList.remove('hide');
  document.documentElement.classList.add('boot-splash-lock');
  if(typeof splashHideTimer !== 'undefined' && splashHideTimer){ clearTimeout(splashHideTimer); splashHideTimer = null; }
  splash.classList.remove('hide');
  splash.style.display = 'flex';
  splash.style.opacity = '1';
  splash.style.visibility = 'visible';
  splash.style.pointerEvents = 'auto';
  if (Boolean(window._initialBootCompleted)) {
    const _fi = document.getElementById('folyIntroFrame');
    if (_fi && _fi.parentNode) _fi.parentNode.removeChild(_fi);
    const _lf = document.getElementById('epicosLoadFrame');
    splash.style.background = '#050814';
    if (_lf) { _lf.style.visibility = 'visible'; _lf.style.opacity = '1'; try { if(_lf.contentWindow && _lf.contentWindow.setLoadingProgress) _lf.contentWindow.setLoadingProgress(0, 'Carregando...'); } catch(_e){} }
  }
  bar.style.width = '0%';
  txt.textContent = 'Carregando... 0%';

  const targetCls = opts.cls !== undefined ? opts.cls : ((typeof save !== 'undefined' && save && save.cls) ? save.cls : 'all');
  const includeExtras = !!opts.includeSkillsAndMobs;
  const requireCore = includeExtras || targetCls === 'all';
  const maxWaitMs = opts.maxWaitMs || (requireCore ? 45000 : 25000);
  let finished = false;
  let lastRetryAt = 0;

  const checkAllReady = () => {
    if(requireCore) return areCore3DModelsReady() && lobbyBgImg.ready;
    return isClassAssetsReady(targetCls);
  };

  let assetsReady = checkAllReady();
  const retryBtn = _ensureSplashRetryBtn(splash, () => {
    if(retryBtn) retryBtn.style.display = 'none';
    lastRetryAt = performance.now();
    lobbyBgImg.attempts = 0;
    lobbyBgImg.failed = false;
    txt.textContent = 'Reconectando e baixando arquivos 3D...';
    preloadGameAssetsForClass(targetCls, includeExtras).catch(() => {});
  });
  if(retryBtn) retryBtn.style.display = 'none';

  const triggerDownload = () => {
    preloadGameAssetsForClass(targetCls, includeExtras)
      .then(() => { if(checkAllReady()) assetsReady = true; })
      .catch(() => {});
  };

  window._on3DAssetProgress = () => {
    if(checkAllReady()) assetsReady = true;
  };

  if(!assetsReady) triggerDownload();

  const start = performance.now();
  if(splashTimer) cancelAnimationFrame(splashTimer);
  function step(now){
    if(finished) return;
    const elapsed = now - start;
    if(checkAllReady()) assetsReady = true;

    const stats = (typeof get3DDownloadStats === 'function') ? get3DDownloadStats() : { total: 0, done: 0, failed: 0, cached: 0 };
    const ratio3d = stats.total > 0 ? Math.min(1, stats.done / stats.total) : 0;

    if(!assetsReady && elapsed >= maxWaitMs){
      assetsReady = true;
    }

    let pct;
    if(assetsReady){
      pct = Math.min(100, (elapsed / Math.max(1, durationMs)) * 100);
      txt.textContent = 'Carregando... ' + Math.round(pct) + '%';
      if(retryBtn) retryBtn.style.display = 'none';
    } else {
      const timePct = Math.min(82, (elapsed / Math.max(1, durationMs)) * 55 + ratio3d * 40);
      const modelPct = stats.total > 0 ? Math.min(96, ratio3d * 90 + (lobbyBgImg.ready ? 6 : 0)) : timePct;
      pct = Math.max(Math.min(96, Math.max(timePct, modelPct)), 5);
      const offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
      if(offline){
        txt.textContent = 'Sem internet • aguardando conexão para baixar 3D...';
        if(retryBtn) retryBtn.style.display = 'inline-block';
      } else if(stats.total > 0){
        txt.textContent = `Baixando personagens e cenário (${stats.done}/${stats.total})... ${Math.round(pct)}%`;
      } else {
        txt.textContent = 'Preparando personagens e cenário 3D... ' + Math.round(pct) + '%';
      }

      if(requireCore && elapsed >= maxWaitMs && (now - lastRetryAt) > 12000){
        if(retryBtn) retryBtn.style.display = 'inline-block';
        txt.textContent = 'Conexão lenta ao baixar modelos 3D (' + stats.done + '/' + Math.max(1, stats.total) + ')';
      } else if(requireCore && elapsed > 8000 && (now - lastRetryAt) > 10000 && !offline){
        lastRetryAt = now;
        if(!lobbyBgImg.ready && !lobbyBgImg.loading){ lobbyBgImg.attempts = 0; lobbyBgImg.failed = false; }
        triggerDownload();
      }
    }
    bar.style.width = pct.toFixed(1) + '%';

    if(elapsed < durationMs || !assetsReady){
      splashTimer = requestAnimationFrame(step);
    } else {
      finished = true;
      bar.style.width = '100%';
      txt.textContent = 'Carregando... 100%';
      if(retryBtn) retryBtn.style.display = 'none';
      if(window._syncEpicosLoad) window._syncEpicosLoad();
      if(onDone) onDone();
      splashHideTimer = setTimeout(() => {
        splash.classList.add('hide');
        splashHideTimer = setTimeout(() => { splash.style.display = 'none'; splashHideTimer = null; }, 350);
      }, 350);
    }
  }
  splashTimer = requestAnimationFrame(step);
}

/* CRIAÇÃO DE PERSONAGEM */
let pendingClass = null, pendingName = '', pendingGender = 'male';
function updateConfirmBtn(){ const btn = document.getElementById('confirmCharBtn'); if(btn) btn.disabled = !(pendingClass && pendingName.length >= 3); }
function setPendingGender(g){
  pendingGender = g;
  const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
  if(mb) mb.classList.toggle('active', g === 'male');
  if(fb) fb.classList.toggle('active', g === 'female');
  Audio.sfx.click();
  renderClassCards();
}
let _classPickerAnimId = null;
function stopClassPickerHeroAnim(){
  if(_classPickerAnimId){ cancelAnimationFrame(_classPickerAnimId); _classPickerAnimId = null; }
}
function startClassPickerHeroAnim(){
  stopClassPickerHeroAnim();
  try { preloadClassAssets('all'); } catch(e){}
  const modal = document.getElementById('classPicker');
  if(!modal) return;
  const canvases = [
    { cls: 'archer', cv: document.getElementById('classPickerCanvas_archer') },
    { cls: 'warrior', cv: document.getElementById('classPickerCanvas_warrior') },
    
  ].filter(x => x.cv);
  if(!canvases.length) return;
  function frame(now){
    if(!modal.classList.contains('show') || !document.body.contains(canvases[0].cv)){ _classPickerAnimId = null; return; }
    _classPickerAnimId = requestAnimationFrame(frame);
    const t = now * 0.001;
    const prevFlag = window._usingLobbyPreview;
    window._usingLobbyPreview = true;
    try {
      for (let i = 0; i < canvases.length; i++) {
        const item = canvases[i];
        const c2 = item.cv.getContext('2d');
        c2.setTransform(1, 0, 0, 1, 0, 0);
        c2.clearRect(0, 0, item.cv.width, item.cv.height);
        const drew = drawArcher3DPreview(c2, item.cv.width * 0.5, item.cv.height * 0.56, 134, {
          cls: item.cls,
          gender: item.cls === 'mage' ? 'male' : 'female',
          skinKey: save.equippedSkin || 'default',
          wingKey: null,
          isMounted: false,
          yaw: Math.sin(t * 1.1 + i * 0.7) * 0.25
        });
        if (!drew) {
          c2.save();
          const cx = item.cv.width * 0.5, cy = item.cv.height * 0.52;
          c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          c2.lineWidth = 3;
          c2.beginPath();
          c2.arc(cx, cy, 22, t * 4, t * 4 + Math.PI * 1.45);
          c2.stroke();
          c2.fillStyle = '#fde047';
          c2.font = '700 11px sans-serif';
          c2.textAlign = 'center';
          c2.fillText('Carregando 3D...', cx, cy + 40);
          c2.restore();
        }
      }
    } finally {
      window._usingLobbyPreview = prevFlag;
    }
  }
  _classPickerAnimId = requestAnimationFrame(frame);
}
function renderClassCards(){
  const list = document.getElementById('classList');
  if(!list) return;
  list.innerHTML = '';
  const titles = { archer:'Arqueira Élfica', warrior:'Guerreira Real' };
  const desc = {
    archer:'Atiradora ágil de longo alcance com precisão letal',
    warrior:'Espadachim poderosa com escudo imune, atração e espada gigante',
    mage:'Feiticeiro de fogo com ataques e magias devastadoras em área'
  };
  for(const cls in CLASSES){
    const c = CLASSES[cls];
    const card = document.createElement('div');
    card.className = 'classCard' + (pendingClass === cls ? ' selected' : '');
    card.innerHTML = `
      <div class="sprite"><canvas id="classPickerCanvas_${cls}" width="140" height="140" style="width:92px;height:92px;display:block;margin:0 auto;transform:translateY(-6px)"></canvas></div>
      <h3>${titles[cls] || c.name}</h3>
      <p>${desc[cls] || ''}</p>
      <div class="stats">❤️ ${Math.round(c.hp)} • ⚔️ ${Math.round(c.dmg)}<br>🛡️ ${c.def} • 🎯 ${c.range}</div>`;
    card.onclick = () => {
      pendingClass = cls;
      document.querySelectorAll('.classCard').forEach(x => x.classList.remove('selected'));
      card.classList.add('selected');
      Audio.sfx.click();
      updateConfirmBtn();
    };
    list.appendChild(card);
  }
  startClassPickerHeroAnim();
}
function showClassPicker(){
  closeVKB();
  closeModal('authModal'); stopAuthHeroesAnim(); closeModal('modePicker');
  if(save.cls){ showModePicker(); return; }
  try { preloadWarriorBase(); } catch (e) {}
try { preloadMageBase(); } catch (e) {}
  openModal('classPicker');
  const cpId = document.getElementById('classPickerId');
  if(cpId) cpId.style.display = 'none';
  pendingClass = 'archer'; pendingName = ''; pendingGender = 'female';
  const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
  if(mb) mb.classList.remove('active'); if(fb) fb.classList.add('active');
  const nameInput = document.getElementById('charName');
  nameInput.value = '';
  nameInput.oninput = () => { pendingName = nameInput.value.trim(); updateConfirmBtn(); };
  renderClassCards();
  updateConfirmBtn();
  setTimeout(() => { if(!isPortraitRotated()){ nameInput.removeAttribute('readonly'); nameInput.focus(); } else { nameInput.removeAttribute('readonly'); nameInput.removeAttribute('inputmode'); } }, 250);
}
document.getElementById('confirmCharBtn').addEventListener('click', async () => {
  if(!pendingClass){ toast('Escolha uma classe', '#ff6b6b'); return; }
  const cleanName = pendingName.replace(/\s+/g, ' ').trim();
  if(cleanName.length < 3){ toast('Nome muito curto (mín. 3)', '#ff6b6b'); return; }
  if(isCharNameTaken(cleanName, save.playerId || save.playerName)){
    toast('Esse nome de personagem já está em uso!', '#ff6b6b');
    return;
  }
  const btn = document.getElementById('confirmCharBtn');
  if(btn){ btn.disabled = true; btn.textContent = '⏳ Verificando nome...'; }
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tm = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
    const res = await fetch(PAYMENT_API_URL + '/online/register-name', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: getPlayerUniqueId() + '_' + (save.cls || 'tank'), name: cleanName }),
      signal: ctrl ? ctrl.signal : undefined
    });
    if(tm) clearTimeout(tm);
    const data = await res.json().catch(() => ({}));
    if(res.status === 409 || data.ok === false){
      toast(data.error || 'Esse nome já está em uso por outro jogador!', '#ff6b6b');
      if(btn){ btn.disabled = false; btn.textContent = '✅ CONFIRMAR E ENTRAR'; }
      return;
    }
  } catch(e) {
    // Offline fallback: validação local já passou
  }
  if(btn){ btn.disabled = false; btn.textContent = '✅ CONFIRMAR E ENTRAR'; }
  closeVKB();
  save.charName = cleanName; save.cls = pendingClass; save.gender = pendingClass === 'mage' ? 'male' : 'female';
  save.profileIcon = (pendingClass === 'warrior') ? 'warrior_face' : (pendingClass === 'mage' ? 'mage_face' : 'archer_face');
  if(!save.createdAt) save.createdAt = Date.now();
  persist(); syncCloudSave(true); Audio.sfx.click();
  try {
    await fetchJsonTimeout('/online/sync', {
        method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ player: getMyOnlineProfile() })
      }).catch(()=>{});
  } catch(e){}
  closeModal('classPicker');
  runLoadingScreen('CRIANDO PERSONAGEM...', 2200, () => {
    showModePicker();
    toast('Personagem criado: ' + cleanName, '#8bd48b');
  });
});

/* CENÁRIO VIVO + ANIMAÇÃO DO PERSONAGEM NA PÁGINA INICIAL */
let lobbyAnimId = null;
function drawLobbyBg(bg, w, h, t){
  bg.fillStyle = "#000";
  bg.fillRect(0, 0, w, h);
}

let authHeroesAnimId = null;
function stopAuthHeroesAnim(){
  if(authHeroesAnimId){ cancelAnimationFrame(authHeroesAnimId); authHeroesAnimId = null; }
}
function startAuthHeroesAnim(){
  stopAuthHeroesAnim();
  try { preloadClassAssets('all'); } catch(e){}
  const canvas = document.getElementById('authHeroesCanvas');
  if(!canvas) return;
  const c2 = canvas.getContext('2d');
  function frame(now){
    if(!document.getElementById('authModal').classList.contains('show')){ authHeroesAnimId = null; return; }
    const t = now * 0.001;
    const w = canvas.width, h = canvas.height;
    c2.clearRect(0, 0, w, h);

    const bg = c2.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.62, '#1e1b4b');
    bg.addColorStop(1, '#090d16');
    c2.fillStyle = bg;
    c2.fillRect(0, 0, w, h);

    const floorG = c2.createRadialGradient(w * 0.5, h * 0.80, 10, w * 0.5, h * 0.80, w * 0.36);
    floorG.addColorStop(0, 'rgba(56,189,248,0.28)');
    floorG.addColorStop(1, 'rgba(15,23,42,0)');
    c2.fillStyle = floorG;
    c2.fillRect(0, h * 0.50, w, h * 0.50);

    const lineup = [
      { cls:'archer',  label:'🏹 Arqueira',  gender:'female', skin:'default', wing:null, yaw:  0.30, ox: -98, hy: h * 0.54, sz: 132 },
      { cls:'warrior', label:'⚔️ Guerreira', gender:'female', skin:'default', wing:null, yaw:  0.0,  ox:   0, hy: h * 0.52, sz: 144 },
    ];
    lineup.forEach((hero, i) => {
      const hx = w * 0.5 + hero.ox;
      const hy = hero.hy;
      c2.fillStyle = 'rgba(0,0,0,0.55)';
      c2.beginPath(); c2.ellipse(hx, hy + 34, 26, 6.5, 0, 0, Math.PI * 2); c2.fill();
      const drew = drawArcher3DPreview(c2, hx, hy, hero.sz, {
        cls: hero.cls,
        gender: hero.gender,
        skinKey: hero.skin,
        wingKey: hero.wing,
        isMounted: false,
        yaw: hero.yaw + Math.sin(t * 0.9 + i * 0.6) * 0.16
      });
      if(!drew){
        c2.save();
        c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        c2.lineWidth = 2.5;
        c2.beginPath();
        c2.arc(hx, hy - 4, 16, t * 4, t * 4 + Math.PI * 1.45);
        c2.stroke();
        c2.restore();
      }

    });
    authHeroesAnimId = requestAnimationFrame(frame);
  }
  authHeroesAnimId = requestAnimationFrame(frame);
}

const lobbyBgImg = {
  img: null,
  ready: false,
  loading: false,
  failed: false,
  attempts: 0
};

function loadLobbyBgFromGLB() {
  if (lobbyBgImg.ready || lobbyBgImg.loading) return;
  if (lobbyBgImg.failed && lobbyBgImg.attempts >= 3) return;
  lobbyBgImg.failed = false;
  lobbyBgImg.loading = true;
  lobbyBgImg.attempts = (lobbyBgImg.attempts || 0) + 1;
  (async () => {
    const urls = [
      './assets/cenarios/cenario_principal_jogo.glb',
      './cenarios/cenario_principal_jogo.glb',
      './assets/cenario_principal_jogo.glb'
    ];
    for (const u of urls) {
      try {
        const absLobbyUrl = new URL(encodeURI(u), location.href).href;
        let res = null;
        if (typeof caches !== 'undefined') {
          try {
            const c3d = await caches.open('epicos-3d-models-v1');
            res = await c3d.match(absLobbyUrl);
            if (!res) {
              const netR = await fetch(absLobbyUrl);
              if (netR && netR.ok) { try { await c3d.put(absLobbyUrl, netR.clone()); } catch(e){} res = netR; }
            }
          } catch(e){}
        }
        if (!res) res = await fetch(absLobbyUrl);
        if (!res.ok) continue;
        const buf = await res.arrayBuffer();
        if (buf.byteLength < 28) continue;
        const dv = new DataView(buf);
        if (dv.getUint32(0, true) !== 0x46546C67) continue;
        const jsonLen = dv.getUint32(12, true);
        const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
        const binStart = 20 + jsonLen + 8;
        const imgDef = gltf.images && gltf.images[0];
        if (!imgDef || imgDef.bufferView === undefined) continue;
        const bv = gltf.bufferViews[imgDef.bufferView];
        const off = binStart + (bv.byteOffset || 0);
        const imgBytes = new Uint8Array(buf, off, bv.byteLength);
        const blob = new Blob([imgBytes], { type: imgDef.mimeType || 'image/jpeg' });
        const blobUrl = URL.createObjectURL(blob);
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = blobUrl;
        });
        lobbyBgImg.img = img;
        lobbyBgImg.ready = true;
        lobbyBgImg.loading = false;
        return;
      } catch (e) {}
    }
    lobbyBgImg.loading = false;
    lobbyBgImg.failed = true;
  })();
}

function drawLobbyBgFromGLB(bgCtx, bw, bh, t) {
  if (!lobbyBgImg.ready || !lobbyBgImg.img) return false;
  const img = lobbyBgImg.img;
  const iw = img.naturalWidth || img.width || 1344;
  const ih = img.naturalHeight || img.height || 756;
  const scale = Math.max(bw / iw, bh / ih) * 1.03;
  const dw = iw * scale;
  const dh = ih * scale;
  const swayX = Math.sin(t * 0.35) * Math.min(10, (dw - bw) * 0.45 + 4);
  const swayY = Math.sin(t * 0.25) * Math.min(6, (dh - bh) * 0.45 + 2);
  const dx = (bw - dw) * 0.5 + swayX;
  const dy = (bh - dh) * 0.5 + swayY;
  bgCtx.drawImage(img, dx, dy, dw, dh);
  return true;
}

// Pré-carrega imediatamente o modelo base 3D e cenário para aparecerem rápido no lobby
try { preloadArcherBase(); } catch (e) {}
try { preloadWarriorBase(); } catch (e) {}
try { preloadMageBase(); } catch (e) {}
try { loadLobbyBgFromGLB(); } catch (e) {}
try { initArcherPreview3D(); } catch (e) {}

const PROFILE_ICONS = [
  { id: 'archer_face', name: 'Arqueira', cls: 'archer' },
  { id: 'warrior_face', name: 'Guerreira', cls: 'warrior' },
  
];
const _profileIconImgCache = {};
let _lastAvatarIconId = '';

function getDefaultProfileIconId() {
  const _c = (typeof save !== 'undefined' && save && save.cls) || 'archer'; return _c === 'warrior' ? 'warrior_face' : (_c === 'mage' ? 'mage_face' : 'archer_face');
}
function getFixedProfileIconDataURL(iconId) {
  const id = iconId || getDefaultProfileIconId();
  if (_profileIconImgCache[id] && _profileIconImgCache[id]._dataUrl) return _profileIconImgCache[id]._dataUrl;
  try {
    const cached = localStorage.getItem('epicos_profile_icon_v3_' + id);
    if (cached) return cached;
  } catch (e) {}
  return null;
}

