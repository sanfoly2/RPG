/* ============================================================
   ACTION.JS — Lógica de Combate, IA, Fases e Modos de Jogo
   Parte 1/3 — Update, Controles e Combate Básico
   ============================================================ */

/* ============================================================
   FUNÇÃO UPDATE PRINCIPAL (CHAMADA A CADA FRAME)
   ============================================================ */
function update(dt) {
    if (!state.gameStarted || state.gameOver) return;
    
    const p = state.player;
    if (!p) return;
    
    state.time += dt;
    
    // Regeneração de MP e HP
    if (p.manualAtkCd > 0) p.manualAtkCd -= dt;
    if (p.atkAnim > 0) p.atkAnim -= dt;
    
    const isSpectating = ((state.mode === 'brawl' || state.mode === 'dungeon' || state.playerDying) && p.hp <= 0);
    document.getElementById('stun-vignette').classList.toggle('show', !isSpectating && p.stun > 0);
    
    if (!isSpectating) {
        p.mp = Math.min(p.maxMp, p.mp + Math.max(6, p.maxMp * 0.03) * dt);
        p.hp = Math.min(p.maxHp, p.hp + Math.max(1, p.maxHp * 0.005) * dt);
        
        // Efeito visual de skins lendárias
        const eqSkin = SKINS[save.equippedSkin] || SKINS.default;
        if (eqSkin.currency === 'diamond' && Math.random() < 0.45) {
            const fxCol = eqSkin.fx === 'fire' ? (Math.random() < 0.5 ? '#ff6b35' : '#ffd700') : (eqSkin.fx === 'lightning' ? '#38bdf8' : '#c084fc');
            particle(p.x + rand(-15, 15), p.y + rand(-20, 10), fxCol, 1, 40, 0.6);
        }
    }
    
    // Movimento do jogador
    if (!isSpectating && p.stun <= 0) {
        let vx = 0, vy = 0;
        
        // Joystick
        if (state.input.joy.x !== 0 || state.input.joy.y !== 0) {
            vx = state.input.joy.x * p.speed;
            vy = state.input.joy.y * p.speed;
        }
        
        // Teclado
        if (state.keys['w'] || state.keys['arrowup']) vy -= p.speed;
        if (state.keys['s'] || state.keys['arrowdown']) vy += p.speed;
        if (state.keys['a'] || state.keys['arrowleft']) vx -= p.speed;
        if (state.keys['d'] || state.keys['arrowright']) vx += p.speed;
        
        // Normalizar diagonal
        if (vx !== 0 && vy !== 0) {
            const mag = Math.hypot(vx, vy);
            vx = (vx / mag) * p.speed;
            vy = (vy / mag) * p.speed;
        }
        
        // Dash
        if (p.dashing > 0) {
            p.dashing -= dt;
            vx = p.dashVx;
            vy = p.dashVy;
            if (p.dashing <= 0) {
                p.dashCd = DASH_CD;
            }
        }
        
        p.vx = vx;
        p.vy = vy;
        p.x += vx * dt;
        p.y += vy * dt;
        
        // Limites do mapa
        const c = clampToMap(p.x, p.y, p.r);
        p.x = c.x;
        p.y = c.y;
        
        // Colisão com árvores da campanha
        if (state.mode === 'campaign') {
            resolveCampaignTreeCollisions(p);
        }
        
        // Animação de caminhada
        if (vx !== 0 || vy !== 0) {
            p.walkAnim += dt * 10;
            p.facing = Math.atan2(vy, vx);
        }
        
        // Ataque automático
        if (p.atkTimer > 0) p.atkTimer -= dt;
        if (p.atkTimer <= 0 && !isSpectating) {
            const target = nearestEnemy(p, p.range);
            if (target && dist(p, target) <= p.range) {
                if (save.atkMode === 'nearest' || save.atkMode === 'look' || save.atkMode === 'weakest') {
                    tryBasicAttack();
                    p.atkTimer = p.atkCd;
                }
            }
        }
    }
    
    // Cooldown de dash
    if (p.dashCd > 0) p.dashCd -= dt;
    
    // Stun
    if (p.stun > 0) p.stun -= dt;
    
    // Hit flash
    if (p.hitFlash > 0) p.hitFlash -= dt;
    
    // Update de cooldowns de habilidades
    for (const ab of CLASSES[p.cls].abilities) {
        if (p.cooldowns[ab.id] > 0) p.cooldowns[ab.id] -= dt;
    }
    
    // Update de buffs
    if (p.buffs.dmg > 0) p.buffs.dmg -= dt;
    if (p.buffs.shield > 0) p.buffs.shield -= dt;
    if (p.buffs.warriorShield > 0) p.buffs.warriorShield -= dt;
    
    // Update de inimigos
    updateEnemies(dt);
    
    // Update de projéteis
    updateProjectiles(dt);
    updateEnemyProjectiles(dt);
    
    // Update de armadilhas
    for (const trap of state.traps) {
        if (trap.isSpinningTrap) {
            trap.spinAngle = (trap.spinAngle || 0) + dt * 4;
            const ang = state.time * trap.patrolSpeed + trap.phaseOffset;
            trap.x = trap.originX + Math.cos(ang) * trap.patrolRx;
            trap.y = trap.originY + Math.sin(ang) * trap.patrolRy;
        }
        
        if (trap.hitCd > 0) trap.hitCd -= dt;
        
        if (trap.hitCd <= 0 && dist(p, trap) < trap.r + p.r) {
            trap.hitCd = 1.5;
            const dmg = trap.dmg * (trap.isSpinningTrap ? 1.8 : 1.0);
            Audio.sfx.trap();
            damageNum(p.x, p.y - 30, Math.round(dmg), '#ff8800');
            floatText(p.x, p.y - 55, trap.isSpinningTrap ? '⚠️ ATORDOADO!' : '⚠️ PARALISADO!', '#ff8800');
            particle(p.x, p.y, '#ff8800', 20, 180, 0.7);
            state.camera.shake = Math.max(state.camera.shake, 10);
            
            if (trap.isSpinningTrap) {
                p.stun = Math.max(p.stun || 0, 1.2);
            } else {
                p.stun = Math.max(p.stun || 0, 0.8);
            }
            
            p.hp -= dmg;
            if (p.hp <= 0) {
                playerDeath();
                return;
            }
        }
    }
    
    // Update de projéteis
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
        const pr = state.projectiles[i];
        const prevMeshPos = pr.mesh3d ? pr.mesh3d.position.clone() : null;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        
        if (pr.life <= 0) {
            removeProjectile3DMesh(pr);
            state.projectiles.splice(i, 1);
            continue;
        }
        
        // Colisão com inimigos
        let hit = false;
        for (const e of state.enemies) {
            if (e.hp <= 0 || e.isDungeonAlly) continue;
            if (dist(pr, e) < (e.r || 20) + (pr.r || 5)) {
                if (pr.isArrow || pr.isFireball) {
                    const actual = applyDefense(pr.dmg, e.def);
                    if (e.dashing > 0) continue;
                    e.hp -= actual;
                    e.hitFlash = 0.1;
                    Audio.sfx.hit();
                    damageNum(e.x, e.y - 30, Math.round(actual), '#fff');
                    particle(e.x, e.y, e.color, 5, 100, 0.4);
                    
                    if (pr.isFireball && pr.explodeRadius) {
                        for (const e2 of state.enemies) {
                            if (e2.hp > 0 && !e2.isDungeonAlly && e2 !== e && dist(pr, e2) < pr.explodeRadius) {
                                const dmg2 = applyDefense(pr.dmg * 0.6, e2.def);
                                e2.hp -= dmg2;
                                e2.hitFlash = 0.1;
                                damageNum(e2.x, e2.y - 30, Math.round(dmg2), '#ff8800');
                                if (e2.hp <= 0) killEntity(e2, p);
                            }
                        }
                        state.fx.push({ type: 'meteorImpact', x: pr.x, y: pr.y, radius: pr.explodeRadius, life: 0.5, maxLife: 0.5, color: '#ff5722' });
                    }
                    
                    if (e.hp <= 0) killEntity(e, p);
                }
                hit = true;
                break;
            }
        }
        
        if (hit) {
            removeProjectile3DMesh(pr);
            state.projectiles.splice(i, 1);
        } else if (pr.mesh3d && prevMeshPos) {
            pr.mesh3d.position.copy(prevMeshPos);
            const nextPos = world2Dto3D(pr.x, pr.y);
            const dir = new THREE.Vector3(nextPos.wx - prevMeshPos.x, -0.04, nextPos.wz - prevMeshPos.z).normalize();
            pr.mesh3d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            pr.mesh3d.position.set(nextPos.wx, prevMeshPos.y + (pr.targetWy - pr.startWy) * (1 - pr.life / pr.maxLife), nextPos.wz);
        }
    }
    
    // Update de projéteis inimigos
    for (let i = state.enemyProjectiles.length - 1; i >= 0; i--) {
        const pr = state.enemyProjectiles[i];
        
        // Homing
        if (pr.homingTurnRate && p.hp > 0) {
            pr.homingLife -= dt;
            if (pr.homingLife > 0) {
                const curAng = Math.atan2(pr.vy, pr.vx);
                const targetAng = Math.atan2(p.y - pr.y, p.x - pr.x);
                let diff = targetAng - curAng;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                const newAng = curAng + Math.max(-pr.homingTurnRate * dt, Math.min(pr.homingTurnRate * dt, diff));
                const spd = Math.hypot(pr.vx, pr.vy);
                pr.vx = Math.cos(newAng) * spd;
                pr.vy = Math.sin(newAng) * spd;
            }
        }
        
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        
        if (pr.life <= 0) {
            state.enemyProjectiles.splice(i, 1);
            continue;
        }
        
        // Colisão com jogador
        if (p.hp > 0 && dist(pr, p) < (p.r || 20) + (pr.r || 5)) {
            let dmg = pr.dmg;
            if (pr.isTowerBossProj) {
                dmg = calcTowerBossHitDmg(dmg, p, pr.towerFloor, pr.hpPct);
            }
            
            if (p.dashing > 0) {
                state.enemyProjectiles.splice(i, 1);
                continue;
            }
            
            if (isWarriorImmune(p)) {
                floatWarriorImmune(p);
                state.enemyProjectiles.splice(i, 1);
                continue;
            }
            
            const actual = applyDefense(dmg, p.def);
            if (p.buffs.shield > 0) actual *= 0.5;
            
            p.hp -= actual;
            p.hitFlash = 0.1;
            Audio.sfx.playerHurt();
            state.camera.shake = Math.min(state.camera.shake + 2, 8);
            damageNum(p.x, p.y - 30, Math.round(actual), '#ff4444');
            
            if (p.hp <= 0) {
                playerDeath();
                return;
            }
            
            state.enemyProjectiles.splice(i, 1);
        }
    }
    
    // Update de efeitos visuais
    for (let i = state.fx.length - 1; i >= 0; i--) {
        const fx = state.fx[i];
        fx.life -= dt;
        
        if (fx.type === 'towerDashWarn' && !fx.hit && fx.life <= 0) {
            fx.hit = true;
            const dx = fx.x2 - fx.x1;
            const dy = fx.y2 - fx.y1;
            const len = Math.hypot(dx, dy);
            for (const e of state.enemies) {
                if (e === fx.boss) continue;
                if (pointToSegmentDist(p, fx.x1, fx.y1, fx.x2, fx.y2) < 55) {
                    if (p.dashing <= 0 && !isWarriorImmune(p)) {
                        const dmg = calcTowerBossHitDmg(fx.dmg, p, fx.boss.towerFloor, 0.22);
                        p.hp -= applyDefense(dmg, p.def);
                        p.hitFlash = 0.15;
                        Audio.sfx.playerHurt();
                        state.camera.shake = Math.max(state.camera.shake, 12);
                        if (p.hp <= 0) {
                            playerDeath();
                            return;
                        }
                    }
                }
            }
        }
        
        if (fx.type === 'towerBlastWarn' && !fx.hit && fx.life <= 0) {
            fx.hit = true;
            if (dist(p, { x: fx.x, y: fx.y }) < fx.radius) {
                if (p.dashing <= 0 && !isWarriorImmune(p)) {
                    const dmg = calcTowerBossHitDmg(fx.dmg, p, fx.towerFloor, 0.28);
                    p.hp -= applyDefense(dmg, p.def);
                    p.hitFlash = 0.15;
                    Audio.sfx.playerHurt();
                    state.camera.shake = Math.max(state.camera.shake, 14);
                    if (p.hp <= 0) {
                        playerDeath();
                        return;
                    }
                }
            }
            state.fx.push({ type: 'ring', x: fx.x, y: fx.y, life: 0.4, maxLife: 0.4, radius: fx.radius, color: '#ff1744' });
        }
        
        if (fx.life <= 0) state.fx.splice(i, 1);
    }
    
    // Update de partículas
    for (let i = state.particles.length - 1; i >= 0; i--) {
        const pa = state.particles[i];
        pa.x += pa.vx * dt;
        pa.y += pa.vy * dt;
        pa.life -= dt;
        if (pa.life <= 0) state.particles.splice(i, 1);
    }
    
    // Update de números de dano
    for (let i = state.damageNums.length - 1; i >= 0; i--) {
        const d = state.damageNums[i];
        d.y += d.vy * dt;
        d.vy += 120 * dt;
        d.life -= dt;
        if (d.life <= 0) state.damageNums.splice(i, 1);
    }
    
    // Update de textos flutuantes
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = state.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
    
    // Update de fantasmas (efeito de dash)
    for (let i = state.ghosts.length - 1; i >= 0; i--) {
        const g = state.ghosts[i];
        g.life -= dt;
        if (g.life <= 0) state.ghosts.splice(i, 1);
    }
    
    // Update de câmera
    if (state.camera.shake > 0) state.camera.shake -= dt * 20;
    
    // Contagem regressiva de arena
    if (state.arenaCountdown > 0) {
        state.arenaCountdown -= dt;
        if (state.arenaCountdown <= 0) {
            state.arenaCountdown = 0;
            state.arenaGathering = false;
        }
    }
    
    // Timer do Daily Boss
    if (state.mode === 'dailyBoss') {
        state.dailyBossTimer -= dt;
        if (state.dailyBossTimer <= 0) {
            finishDailyBoss();
        }
        updateDailyBossHUD();
    }
    
    // Verificar se fase foi completada
    if (state.mode === 'campaign' && state.phaseInProgress && state.enemies.length === 0) {
        state.phaseInProgress = false;
        onPhaseClear();
    }
    
    // Update de HUD
    updateAbilityButtons();
    updateDashButton();
    updateAttackButton();
}

/* ============================================================
   CONTROLES DO JOGADOR
   ============================================================ */
function tryDash() {
    const p = state.player;
    if (!p || p.hp <= 0 || p.dashing > 0 || p.dashCd > 0 || p.stun > 0) return;
    
    let vx = state.input.joy.x;
    let vy = state.input.joy.y;
    
    if (vx === 0 && vy === 0) {
        vx = Math.cos(p.facing);
        vy = Math.sin(p.facing);
    }
    
    const mag = Math.hypot(vx, vy);
    if (mag > 0) {
        vx /= mag;
        vy /= mag;
    }
    
    p.dashing = DASH_DUR;
    p.dashVx = vx * 850;
    p.dashVy = vy * 850;
    
    state.fx.push({ type: 'dash', from: { x: p.x, y: p.y }, to: { x: p.x + vx * DASH_DIST, y: p.y + vy * DASH_DIST }, life: 0.26, maxLife: 0.26, color: '#38bdf8' });
    
    Audio.sfx.dash();
    particle(p.x, p.y, '#38bdf8', 12, 140, 0.5);
    
    if (typeof triggerArcher3DAttack === 'function') {
        // Efeito 3D opcional
    }
}

function updateDashButton() {
    const btn = document.getElementById('dashBtn');
    if (!btn || !state.player) return;
    
    const cd = state.player.dashCd || 0;
    const cdEl = btn.querySelector('.cd');
    
    if (cd > 0) {
        btn.classList.add('disabled');
        if (cdEl) {
            cdEl.style.display = 'flex';
            cdEl.textContent = Math.ceil(cd);
        }
    } else {
        btn.classList.remove('disabled');
        if (cdEl) cdEl.style.display = 'none';
    }
}

function tryBasicAttack() {
    const p = state.player;
    if (!p || p.hp <= 0 || p.manualAtkCd > 0 || p.stun > 0) return;
    
    p.manualAtkCd = p.atkCd;
    p.atkAnim = 0.3;
    
    const target = nearestEnemy(p, p.range);
    if (!target) return;
    
    const ang = Math.atan2(target.y - p.y, target.x - p.x);
    p.facing = ang;
    
    if (p.cls === 'archer' || p.cls === 'mage') {
        // Ataque à distância
        const speed = p.cls === 'archer' ? 720 : 580;
        const isArrow = p.cls === 'archer';
        
        state.projectiles.push({
            x: p.x, y: p.y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            r: isArrow ? 6 : 10,
            dmg: p.dmg,
            color: isArrow ? '#69f0ae' : '#fb923c',
            life: 1.5,
            isArrow: isArrow,
            isFireball: !isArrow,
            ang: ang
        });
        
        if (isArrow) {
            attach3DArrowToProjectile(state.projectiles[state.projectiles.length - 1], false);
        } else {
            attach3DFireballToProjectile(state.projectiles[state.projectiles.length - 1]);
        }
        
        if (typeof triggerArcher3DAttack === 'function') {
            triggerArcher3DAttack(ang, false);
        }
        
        Audio.sfx[isArrow ? 'shoot' : 'shootMagic']();
    } else {
        // Ataque corpo a corpo (warrior)
        if (dist(p, target) <= p.range + 20) {
            const actual = applyDefense(p.dmg, target.def);
            target.hp -= actual;
            target.hitFlash = 0.1;
            Audio.sfx.hit();
            damageNum(target.x, target.y - 30, Math.round(actual), '#fff');
            particle(target.x, target.y, target.color, 5, 100, 0.4);
            
            state.fx.push({ type: 'slash', x: target.x, y: target.y, ang: ang, life: 0.2, maxLife: 0.2, color: '#ffd54f' });
            
            if (target.hp <= 0) killEntity(target, p);
        }
    }
}

function updateAttackButton() {
    const btn = document.getElementById('atkBtn');
    if (!btn || !state.player) return;
    
    const cd = state.player.manualAtkCd || 0;
    const cdEl = btn.querySelector('.cd');
    
    if (cd > 0) {
        btn.classList.add('disabled');
        if (cdEl) {
            cdEl.style.display = 'flex';
            cdEl.textContent = Math.ceil(cd * 10) / 10;
        }
    } else {
        btn.classList.remove('disabled');
        if (cdEl) cdEl.style.display = 'none';
    }
}

function getAbilityAimMeta(id) {
    switch (id) {
        case 'multishot': return { kind: 'line', range: 420, radius: 40, color: '#34d399' };
        case 'trap': return { kind: 'point', range: 320, radius: 65, color: '#fb923c' };
        case 'rain': return { kind: 'point', range: 380, radius: 140, color: '#6ee7b7' };
        case 'wshield': return { kind: 'self', range: 0, radius: 95, color: '#fde047' };
        case 'wpull': return { kind: 'self', range: 0, radius: 460, color: '#38bdf8' };
        case 'wult': return { kind: 'point', range: 240, radius: 195, color: '#f59e0b' };
        case 'mfire': return { kind: 'point', range: 420, radius: 145, color: '#fb923c' };
        case 'mnova': return { kind: 'self', range: 0, radius: 230, color: '#a855f7' };
        case 'mmeteor': return { kind: 'point', range: 400, radius: 200, color: '#ef4444' };
        default: return { kind: 'line', range: 260, radius: 60, color: '#7ce8ff' };
    }
}

function castAbility(entity, id, targetEnemy, aimOverride) {
    if (!entity || entity.hp <= 0) return false;
    if ((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)) return false;
    if (entity.stun > 0) return false;
    
    const ab = CLASSES[entity.cls].abilities.find(a => a.id === id);
    if (!ab) return false;
    if ((entity.cooldowns[id] || 0) > 0) return false;
    if (entity.mp < ab.mp) return false;
    
    entity.mp -= ab.mp;
    entity.cooldowns[id] = ab.cd;
    entity.atkAnim = 0.34;
    Audio.sfx.cast();
    
    const hasAim = aimOverride && typeof aimOverride.ang === 'number';
    const t = hasAim ? targetEnemy : nearestEnemy(entity, 500);
    const ang = hasAim ? aimOverride.ang : (t ? Math.atan2(t.y - entity.y, t.x - entity.x) : entity.facing);
    const aimDistRatio = hasAim ? (aimOverride.distRatio || 0.75) : (t ? Math.min(1, dist(entity, t) / 400) : 0.75);
    
    // VFX 3D
    if (id === 'wshield' || id === 'shield' || id === 'taunt' || id === 'fortify' || id === 'heal') {
        spawnSkillVFX3D('shield', entity.x, entity.y, ang, 1.8, 1.05, entity);
    } else if (id === 'rain' || id === 'multishot' || id === 'arrowRain' || id === 'barrage') {
        const tx = entity.x + Math.cos(ang) * 180, ty = entity.y + Math.sin(ang) * 180;
        spawnSkillVFX3D('rain', tx, ty, ang, 1.1, 1.15);
    } else if (id === 'bash' || id === 'whirlwind' || id === 'slam' || id === 'cleave') {
        spawnSkillVFX3D('basic', entity.x + Math.cos(ang) * 45, entity.y + Math.sin(ang) * 45, ang, 0.45, 1.25);
    } else {
        const tx = t ? t.x : (entity.x + Math.cos(ang) * 140);
        const ty = t ? t.y : (entity.y + Math.sin(ang) * 140);
        spawnSkillVFX3D('aoe', tx, ty, ang, 0.95, 1.1);
    }
    
    switch (id) {
        case 'bash': {
            const dashDist = hasAim ? Math.round(90 + 150 * aimDistRatio) : (t ? Math.max(0, Math.min(240, dist(entity, t) - 40)) : 160);
            const rawNx = entity.x + Math.cos(ang) * dashDist, rawNy = entity.y + Math.sin(ang) * dashDist;
            const clampedB = clampToMap(rawNx, rawNy, entity.r || 20);
            const nx = clampedB.x, ny = clampedB.y;
            
            if (state.ghosts) {
                for (let gi = 1; gi <= 3; gi++) {
                    const gf = gi / 4;
                    state.ghosts.push({
                        x: entity.x + (nx - entity.x) * gf,
                        y: entity.y + (ny - entity.y) * gf,
                        cls: entity.cls,
                        skinKey: save.equippedSkin,
                        walkAnim: entity.walkAnim,
                        facing: ang,
                        life: 0.22,
                        maxLife: 0.22
                    });
                }
            }
            
            entity.x = nx;
            entity.y = ny;
            entity.facing = ang;
            
            let hitCount = 0;
            state.enemies.forEach(e => {
                if (e.hp <= 0 || e.isDungeonAlly || isHostileToPlayer(e)) return;
                if (dist(e, entity) <= 90) {
                    dealDamage(e, entity.dmg * 1.35);
                    e.stun = Math.max(e.stun || 0, 0.6);
                    hitCount++;
                }
            });
            
            if (hitCount > 0) floatText(entity.x, entity.y - 34, `💥 ${hitCount} ATINGIDO${hitCount > 1 ? 'S' : ''}!`, '#ffd54f');
            break;
        }
        
        case 'multishot': {
            const count = 5;
            const spread = 0.28;
            for (let i = 0; i < count; i++) {
                const a = ang + (i - (count - 1) / 2) * spread;
                state.projectiles.push({
                    x: entity.x, y: entity.y,
                    vx: Math.cos(a) * 780,
                    vy: Math.sin(a) * 780,
                    r: 6, dmg: entity.dmg * 0.72,
                    color: '#34d399', life: 1.2,
                    isArrow: true, isSkill: true, ang: a
                });
                attach3DArrowToProjectile(state.projectiles[state.projectiles.length - 1], true);
            }
            triggerArcher3DAttack(ang, true);
            break;
        }
        
        case 'trap': {
            const tx = entity.x + Math.cos(ang) * 160;
            const ty = entity.y + Math.sin(ang) * 160;
            const c = clampToMap(tx, ty, 60);
            state.traps.push({
                x: c.x, y: c.y, r: 65, dmg: entity.dmg * 1.8,
                hitCd: 0, seed: Math.random() * 10, life: 12,
                isPlayerTrap: true
            });
            spawn3DTrapVFX(c.x, c.y);
            break;
        }
        
        case 'rain': {
            const tx = entity.x + Math.cos(ang) * 200;
            const ty = entity.y + Math.sin(ang) * 200;
            const c = clampToMap(tx, ty, 120);
            state.fx.push({
                type: 'rain', x: c.x, y: c.y, radius: 140,
                life: 3.5, maxLife: 3.5, dmg: entity.dmg * 0.45,
                tick: 0, color: '#6ee7b7'
            });
            spawn3DRainVFX(c.x, c.y);
            break;
        }
        
        case 'wshield': {
            entity.buffs.warriorShield = 4.5;
            entity.buffs.shield = 4.5;
            floatText(entity.x, entity.y - 40, '🛡️ IMUNE!', '#fde047');
            break;
        }
        
        case 'wpull': {
            let pulled = 0;
            state.enemies.forEach(e => {
                if (e.hp <= 0 || e.isDungeonAlly || isHostileToPlayer(e)) return;
                if (dist(e, entity) <= 460) {
                    const destX = entity.x + Math.cos(ang) * 68 + rand(-22, 22);
                    const destY = entity.y + Math.sin(ang) * 68 + rand(-22, 22);
                    const clampedP = clampToMap(destX, destY, e.r || 18);
                    state.fx.push({ type: 'dash', from: { x: e.x, y: e.y }, to: { x: clampedP.x, y: clampedP.y }, life: 0.26, maxLife: 0.26, color: '#38bdf8' });
                    e.x = clampedP.x;
                    e.y = clampedP.y;
                    e.stun = Math.max(e.stun || 0, 0.55);
                    dealDamage(e, entity.dmg * 1.15);
                    pulled++;
                }
            });
            spawnSkillVFX3D('wpull', entity.x, entity.y, ang, 0.65, 1.9);
            if (pulled > 0) floatText(entity.x, entity.y - 34, '🧲 ATRAÇÃO!', '#38bdf8');
            break;
        }
        
        case 'wult': {
            const tx = entity.x + Math.cos(ang) * 160;
            const ty = entity.y + Math.sin(ang) * 160;
            const c = clampToMap(tx, ty, 140);
            state.fx.push({
                type: 'wultSword', x: c.x, y: c.y, radius: 195,
                life: 0.9, maxLife: 0.9, dmg: entity.dmg * 2.8,
                hit: false, color: '#f59e0b'
            });
            spawn3DFallingSwordVFX(c.x, c.y);
            setTimeout(() => {
                state.enemies.forEach(e => {
                    if (e.hp <= 0 || e.isDungeonAlly) return;
                    if (dist(e, { x: c.x, y: c.y }) < 195) {
                        dealDamage(e, entity.dmg * 2.8);
                        e.stun = Math.max(e.stun || 0, 0.8);
                    }
                });
                state.fx.push({ type: 'ring', x: c.x, y: c.y, life: 0.4, maxLife: 0.4, radius: 195, color: '#f59e0b' });
            }, 600);
            break;
        }
        
        case 'mfire': {
            const tx = entity.x + Math.cos(ang) * 220;
            const ty = entity.y + Math.sin(ang) * 220;
            state.projectiles.push({
                x: entity.x, y: entity.y,
                vx: Math.cos(ang) * 520,
                vy: Math.sin(ang) * 520,
                r: 14, dmg: entity.dmg * 1.6,
                color: '#fb923c', life: 1.4,
                isFireball: true, isSkill: true,
                explodeRadius: 145, ang: ang
            });
            attach3DFireballToProjectile(state.projectiles[state.projectiles.length - 1]);
            break;
        }
        
        case 'mnova': {
            state.fx.push({
                type: 'nova', x: entity.x, y: entity.y,
                radius: 230, life: 0.5, maxLife: 0.5,
                dmg: entity.dmg * 1.4, color: '#a855f7'
            });
            state.enemies.forEach(e => {
                if (e.hp <= 0 || e.isDungeonAlly) return;
                if (dist(e, entity) < 230) {
                    dealDamage(e, entity.dmg * 1.4);
                    e.stun = Math.max(e.stun || 0, 0.5);
                }
            });
            break;
        }
        
        case 'mmeteor': {
            const tx = entity.x + Math.cos(ang) * 240;
            const ty = entity.y + Math.sin(ang) * 240;
            const c = clampToMap(tx, ty, 160);
            state.fx.push({
                type: 'meteor', x: c.x, y: c.y, radius: 200,
                life: 1.2, maxLife: 1.2, dmg: entity.dmg * 2.4,
                hit: false, color: '#ef4444'
            });
            setTimeout(() => {
                state.enemies.forEach(e => {
                    if (e.hp <= 0 || e.isDungeonAlly) return;
                    if (dist(e, { x: c.x, y: c.y }) < 200) {
                        dealDamage(e, entity.dmg * 2.4);
                    }
                });
                state.fx.push({ type: 'meteorImpact', x: c.x, y: c.y, radius: 200, life: 0.6, maxLife: 0.6, color: '#ff5722' });
            }, 900);
            break;
        }
    }
    
    return true;
}

/* ============================================================
   COMBATE BÁSICO
   ============================================================ */
function dealDamage(target, amount, source) {
    if (!target || target.hp <= 0) return false;
    
    if (target.buffs && target.buffs.warriorShield > 0) {
        if (target.isPlayer) {
            floatText(target.x, target.y - 40, 'IMUNE', '#fde047');
        }
        return false;
    }
    
    const actual = applyDefense(amount, target.def || 0);
    
    if (target.dashing > 0) return false;
    
    target.hp -= actual;
    target.hitFlash = 0.1;
    
    if (target.isPlayer) {
        Audio.sfx.playerHurt();
        state.camera.shake = Math.min(state.camera.shake + 2, 8);
    } else {
        Audio.sfx.hit();
    }
    
    damageNum(target.x, target.y - 30, Math.round(actual), target.isPlayer ? '#ff4444' : '#fff');
    particle(target.x, target.y, target.color || '#fff', 5, 100, 0.4);
    
    if (target.hp <= 0) {
        killEntity(target, source);
    }
    
    return true;
}

function killEntity(entity, killer) {
    if (entity.hp > 0) return;
    
    particle(entity.x, entity.y, entity.color || '#ffd740', 22, 200, 0.75);
    
    if (entity.isPlayer) {
        playerDeath();
        return;
    }
    
    // Arena 3v3
    if (entity.isBrawlHero && state.mode === 'brawl') {
        const killerIsPlayer = !killer || killer.isPlayer;
        const deadTeam = entity.team || 'red';
        state.enemies = state.enemies.filter(en => en !== entity);
        
        if (deadTeam === 'red') state.arenaBlueKills = (state.arenaBlueKills || 0) + 1;
        else state.arenaRedKills = (state.arenaRedKills || 0) + 1;
        
        if (killerIsPlayer && deadTeam === 'red') {
            save.duelWins = (save.duelWins || 0) + 1;
            save.gold += 35;
            if (state.player && state.player.hp > 0) {
                state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.maxHp * 0.2);
            }
            triggerMLKillEffect(entity.name || 'Rival');
            updateHUD();
            persist();
            syncOnlineProfile();
        }
        
        const { blueAlive, redAlive } = getArena3v3AliveCounts();
        if (redAlive <= 0) finishArena3v3('blue');
        else if (blueAlive <= 0) finishArena3v3('red');
        return;
    }
    
    // Loot e XP
    Audio.sfx.enemyDeath();
    ensureWeeklyEvent();
    save.totalKills = (save.totalKills || 0) + 1;
    save.weeklyKills = (save.weeklyKills || 0) + 1;
    
    // Moedas de Clã
    if (save.clanId) {
        const _td = getTodayStr();
        if (save.clanDailyDate !== _td) {
            save.clanDailyDate = _td;
            save.clanDailyKills = 0;
        }
        save.clanDailyKills = (save.clanDailyKills || 0) + 1;
        save.clanCoins = (save.clanCoins || 0) + 1;
        save.clanTotalCoinsEarned = Math.max(save.clanTotalCoinsEarned || 0, (save.clanCoins || 0) - 1) + 1;
        floatText(entity.x, entity.y - 84, '+1 🛡️ Moeda do Clã', '#fbbf24');
    }
    
    // Ouro e XP
    if (Math.random() < 0.55) {
        save.gold += Math.max(1, Math.round(rand(1, 2) * (1 + (save.level - 1) * 0.06)));
    }
    save.xp += entity.xp;
    damageNum(entity.x, entity.y - 30, `+${entity.xp} XP`, '#ffd700');
    
    // Drop de Pedras
    const gems = rollGemDrop(entity.type);
    addGems(gems);
    const stoneStr = gemSummary(gems);
    if (stoneStr) floatText(entity.x, entity.y - 50, `🪨 ${stoneStr}`, '#fff');
    if (gems.red > 0) toast(`${stoneDiamond('red', 14)} Pedra Vermelha Rara!`, '#ff4444');
    
    // Drop de Gemas de Atributo
    const attrDrops = rollAttrGemDrop(entity.type);
    if (attrDrops.length > 0) {
        for (const gType of attrDrops) {
            addAttrGem(gType, 1, 1);
            const info = ATTR_GEMS[gType];
            floatText(entity.x + rand(-15, 15), entity.y - 68, `✦ Gema ${info.short} Nv.1`, info.color);
            toast(`Dropou ${info.icon} ${info.name} Nv.1!`, info.color);
        }
    }
    
    // Regeneração do jogador
    if (state.player && state.player.hp > 0) {
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.maxHp * 0.015);
    }
    
    processLevelUps();
    updateHUD();
    persist();
    
    state.enemies = state.enemies.filter(en => en !== entity);
    
    // Condições de Vitória
    if (entity.isTowerBoss && state.mode === 'tower') {
        finishTowerFloor(entity.towerFloor || (save.towerFloor || 1));
    }
    if (entity.isDuelRival && state.mode === 'duel') {
        finishOnlineDuel(entity.rivalData);
    }
    if (entity.isSanctuaryMob && state.mode === 'sanctuary') {
        handleSanctuaryMobKill(entity);
    }
}

function playerDeath() {
    if (state.mode === 'sanctuary') {
        if (state.player) {
            state.player.hp = state.player.hpMax;
            state.player.mp = state.player.mpMax;
            state.player.x = 0;
            state.player.y = 0;
        }
        toast('⛩️ Você foi derrotado! Revivendo na praça segura...', '#fbbf24');
        return;
    }
    
    state.gameOver = true;
    Audio.sfx.gameOver();
    
    setTimeout(() => {
        const title = document.getElementById('gameOverTitle');
        const body = document.getElementById('gameOverBody');
        const acts = document.getElementById('gameOverActions');
        
        if (title) title.textContent = '💀 VOCÊ MORREU';
        if (body) body.innerHTML = 'Você pode continuar na mesma fase!';
        if (acts) {
            acts.innerHTML = `
                <button type="button" class="btn-primary" onclick="respawnInPhase()">🔄 Tentar de novo</button>
                <button type="button" class="btn-secondary" onclick="returnToLobbyFromDeath()">🏠 Página Inicial</button>
            `;
        }
        openModal('gameOverModal');
    }, 1500);
}

function respawnInPhase() {
    closeModal('gameOverModal');
    if (state.player) {
        state.player.hp = state.player.hpMax;
        state.player.mp = state.player.mpMax;
        state.player.x = 0;
        state.player.y = 0;
    }
    state.gameOver = false;
    startPhase(state.phase);
}

function returnToLobbyFromDeath() {
    closeModal('gameOverModal');
    exitBattleToLobby();
}

function nearestEnemy(from, range) {
    let best = null;
    let bestDist = range || Infinity;
    
    for (const e of state.enemies) {
        if (e.hp <= 0 || e.isDungeonAlly) continue;
        if (isHostileToPlayer(e)) {
            const d = dist(from, e);
            if (d < bestDist) {
                bestDist = d;
                best = e;
            }
        }
    }
    
    return best;
}

function isHostileToPlayer(e) {
    return !e.isAlly && !e.isDungeonAlly && !e.isBrawlHero;
}

function getArena3v3AliveCounts() {
    let blueAlive = 0, redAlive = 0;
    for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        if (e.isBrawlHero) {
            if (e.team === 'blue') blueAlive++;
            else redAlive++;
        }
    }
    if (state.player && state.player.hp > 0) blueAlive++;
    return { blueAlive, redAlive };
}
/* ============================================================
   CRIAÇÃO DE INIMIGOS
   ============================================================ */
function createEnemy(type, x, y, phase) {
    const base = ENEMY_TYPES[type] || ENEMY_TYPES.slime;
    const hpMult = phaseHpScale(phase);
    const dmgMult = phaseDmgScale(phase);
    
    // Boss especial da campanha
    let bossSpec = null;
    if (type === 'boss' && state.mode === 'campaign') {
        const bossIdx = ((phase / 5) - 1) % CAMPAIGN_BOSS_LIST.length;
        bossSpec = CAMPAIGN_BOSS_LIST[Math.max(0, Math.floor(bossIdx))];
    }
    
    const hp = Math.round(base.hp * hpMult);
    const dmg = Math.round(base.dmg * dmgMult);
    
    const e = {
        type,
        x, y,
        vx: 0, vy: 0,
        r: base.r,
        hp, maxHp: hp,
        dmg,
        speed: base.speed,
        xp: Math.round(base.xp * (1 + (phase - 1) * 0.08)),
        color: base.color,
        body: base.body,
        accent: base.accent,
        name: base.name,
        ranged: base.ranged,
        facing: 0,
        walkAnim: 0,
        hitFlash: 0,
        stun: 0,
        slow: 0,
        dashing: 0,
        atkCd: 0,
        atkCooldown: base.atkCd || 2.0,
        atkRange: base.atkRange || 0,
        projSpeed: base.projSpeed || 0,
        projDmgRatio: base.projDmgRatio || 0,
        projColor: base.projColor || '#ff4444',
        isPuller: base.isPuller || false,
        homingTurnRate: base.homing || 0,
        walkStyle: bossSpec ? bossSpec.walk : (type === 'boss' ? 'stomp' : 'walk'),
        phase: phase,
        _strafeTimer: 0,
        _strafeDir: Math.random() < 0.5 ? 1 : -1,
    };
    
    if (bossSpec) {
        e.bossSpec = bossSpec;
        e.name = bossSpec.name;
        e.color = '#b8001a';
        e.body = '#8a0014';
        e.accent = '#ff4060';
        e.r = 50;
        e.hp = Math.round(hp * 1.8);
        e.maxHp = e.hp;
        e.dmg = Math.round(dmg * 1.4);
    }
    
    return e;
}

/* ============================================================
   IA DOS INIMIGOS
   ============================================================ */
function updateEnemies(dt) {
    for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        
        // Aliados da masmorra seguem lógica separada
        if (e.isDungeonAlly) {
            updateDungeonAlly(e, dt);
            continue;
        }
        
        // Rival de duelo 1v1
        if (e.isDuelRival) {
            updateDuelRival(e, dt);
            continue;
        }
        
        // Herói da arena 3v3
        if (e.isBrawlHero) {
            updateBrawlHero(e, dt);
            continue;
        }
        
        // Mob do santuário - regenera se longe do jogador
        if (e.isSanctuaryMob && state.player) {
            const distToPlayer = dist(e, state.player);
            if (distToPlayer > 600) {
                e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.05 * dt);
                continue;
            }
        }
        
        if (e.stun > 0) {
            e.stun -= dt;
            continue;
        }
        
        if (!state.player || state.player.hp <= 0) continue;
        
        const d = dist(e, state.player);
        const speedMult = e.slow > 0 ? 0.4 : 1.0;
        if (e.slow > 0) e.slow -= dt;
        
        // Boss (torre, dungeon, daily)
        if (e.isTowerBoss || e.isDungeonBoss || e.isDailyBoss) {
            updateBossAI(e, dt);
            continue;
        }
        
        // Mobs normais
        if (e.ranged && e.projSpeed > 0) {
            updateRangedEnemy(e, dt, d, speedMult);
        } else {
            updateMeleeEnemy(e, dt, d, speedMult);
        }
        
        // Evitar sobreposição de mobs
        if (state.enemies.length < 50) {
            const rr = (e.r * 2) ** 2;
            for (let i = 0; i < state.enemies.length; i++) {
                const o = state.enemies[i];
                if (o === e || o.hp <= 0) continue;
                const dx = o.x - e.x;
                const dy = o.y - e.y;
                if (dx * dx + dy * dy < rr && (dx !== 0 || dy !== 0)) {
                    const a = Math.atan2(dy, dx);
                    e.x -= Math.cos(a) * 40 * dt;
                    e.y -= Math.sin(a) * 40 * dt;
                }
            }
        }
    }
}

function updateRangedEnemy(e, dt, d, speedMult) {
    const target = state.player;
    const dx = target.x - e.x;
    const dy = target.y - e.y;
    const dd = Math.max(1, Math.hypot(dx, dy));
    
    // Desviar de projéteis aliados
    let dodgeX = 0, dodgeY = 0;
    for (const pr of state.projectiles) {
        const prTeam = (pr.owner && pr.owner.isPlayer) ? 'blue' : 'red';
        if (prTeam === 'blue') continue;
        if (dist(e, pr) < 130) {
            const perp = Math.atan2(pr.vy || 1, pr.vx || 1) + (e._strafeDir || 1) * (Math.PI / 2);
            dodgeX += Math.cos(perp) * 1.1;
            dodgeY += Math.sin(perp) * 1.1;
            break;
        }
    }
    
    e._strafeTimer = (e._strafeTimer || 0) - dt;
    if (e._strafeTimer <= 0) {
        e._strafeTimer = 1.2 + Math.random() * 1.1;
        e._strafeDir = Math.random() < 0.5 ? 1 : -1;
    }
    
    const prefDist = e.atkRange ? e.atkRange * 0.7 : 255;
    let mvX = 0, mvY = 0;
    
    if (d > prefDist + 40) {
        mvX = dx / dd;
        mvY = dy / dd;
    } else if (d < prefDist - 80) {
        mvX = -dx / dd;
        mvY = -dy / dd;
    } else {
        // Strafe lateral
        const perp = e.facing + Math.PI * 0.5;
        mvX = Math.cos(perp) * e._strafeDir * 0.55;
        mvY = Math.sin(perp) * e._strafeDir * 0.55;
    }
    
    mvX += dodgeX * 0.3;
    mvY += dodgeY * 0.3;
    
    const mag = Math.hypot(mvX, mvY);
    if (mag > 0) {
        mvX /= mag;
        mvY /= mag;
    }
    
    e.x += mvX * e.speed * speedMult * dt;
    e.y += mvY * e.speed * speedMult * dt;
    e.walkAnim += dt * 10;
    e.facing = Math.atan2(dy, dx);
    
    if (state.mode === 'campaign') resolveCampaignTreeCollisions(e);
    const c = clampToMap(e.x, e.y, e.r);
    e.x = c.x;
    e.y = c.y;
    
    // Atirar
    e.atkCd = (e.atkCd || 0) + dt;
    const atkRange = e.atkRange || 350;
    if (e.atkCd >= (e.atkCooldown || 2.2) && d < atkRange) {
        e.atkCd = 0;
        const a = Math.atan2(target.y - e.y, target.x - e.x);
        let projDmg = e.dmg;
        
        const homingRate = e.homingTurnRate || 0;
        const homingDur = homingRate > 0 ? 0.85 : 0;
        
        // Boss com múltiplos projéteis
        if (e.type === 'boss' && state.phase >= 10) {
            for (const off of [-0.26, 0, 0.26]) {
                const ang = a + off;
                state.enemyProjectiles.push({
                    x: e.x, y: e.y,
                    vx: Math.cos(ang) * e.projSpeed,
                    vy: Math.sin(ang) * e.projSpeed,
                    r: 12, dmg: projDmg, color: e.projColor,
                    life: 3.2, isFire: true,
                    homingTurnRate: homingRate,
                    homingLife: homingDur
                });
            }
        } else if (e.isPuller) {
            // Puxador: projétil que puxa o jogador
            state.enemyProjectiles.push({
                x: e.x, y: e.y,
                vx: Math.cos(a) * e.projSpeed,
                vy: Math.sin(a) * e.projSpeed,
                r: 12, dmg: projDmg, color: e.projColor,
                life: 3.0, isFire: true, isPuller: true
            });
        } else {
            state.enemyProjectiles.push({
                x: e.x, y: e.y,
                vx: Math.cos(a) * e.projSpeed,
                vy: Math.sin(a) * e.projSpeed,
                r: 10, dmg: projDmg, color: e.projColor,
                life: 3.0, isFire: true,
                homingTurnRate: homingRate,
                homingLife: homingDur
            });
        }
        
        particle(e.x, e.y, e.projColor, 8, 120, 0.3);
    }
}

function updateMeleeEnemy(e, dt, d, speedMult) {
    const target = state.player;
    const dx = target.x - e.x;
    const dy = target.y - e.y;
    const dd = Math.max(1, Math.hypot(dx, dy));
    
    if (d > 40) {
        const lungeBoost = (state.mode === 'campaign' && d < 175 && e.walkStyle === 'charge') ? 1.32 : 1.0;
        e.x += (dx / dd) * e.speed * speedMult * lungeBoost * dt;
        e.y += (dy / dd) * e.speed * speedMult * lungeBoost * dt;
        e.walkAnim += dt * 10;
        e.facing = Math.atan2(dy, dx);
        
        if (state.mode === 'campaign') resolveCampaignTreeCollisions(e);
        const c = clampToMap(e.x, e.y, e.r);
        e.x = c.x;
        e.y = c.y;
    } else {
        // Atacar corpo a corpo
        e.atkCd = (e.atkCd || 0) + dt;
        if (e.atkCd > 1.2) {
            e.atkCd = 0;
            e.atkCount = (e.atkCount || 0) + 1;
            
            // Ataque em área a cada 3 ataques (campanha)
            if (state.mode === 'campaign' && e.atkCount % 3 === 0) {
                state.fx.push({ type: 'ring', x: e.x, y: e.y, radius: 80, life: 0.3, maxLife: 0.3, color: '#ef4444' });
            }
            
            let dmg = e.dmg;
            if (target.buffs && target.buffs.shield > 0) dmg *= 0.5;
            
            if (target.dashing <= 0 && !isWarriorImmune(target)) {
                const actual = applyDefense(dmg, target.def);
                target.hp -= actual;
                target.hitFlash = 0.1;
                Audio.sfx.playerHurt();
                state.camera.shake = Math.min(state.camera.shake + 2, 8);
                damageNum(target.x + rand(-10, 10), target.y - 30, Math.round(actual), '#ff4444');
                
                if (target.hp <= 0) {
                    playerDeath();
                    return;
                }
            }
        }
    }
}

function updateBossAI(e, dt) {
    if (!state.player || state.player.hp <= 0) return;
    const d = dist(e, state.player);
    const speedMult = e.slow > 0 ? 0.55 : 1.0;
    if (e.slow > 0) e.slow -= dt;
    
    const dx = state.player.x - e.x;
    const dy = state.player.y - e.y;
    const dd = Math.max(1, Math.hypot(dx, dy));
    const angToP = Math.atan2(dy, dx);
    e.facing = angToP;
    
    // Movimento
    if (d > 70) {
        e.x += (dx / dd) * e.speed * speedMult * dt;
        e.y += (dy / dd) * e.speed * speedMult * dt;
        e.walkAnim = (e.walkAnim || 0) + dt * 13;
        const c = clampToMap(e.x, e.y, e.r);
        e.x = c.x;
        e.y = c.y;
    }
    
    // Ataque corpo a corpo
    e.atkCd = (e.atkCd || 0) + dt;
    if (d <= 92 && e.atkCd >= 0.95) {
        e.atkCd = 0;
        if (state.player.dashing <= 0 && !isWarriorImmune(state.player)) {
            const dmg = calcTowerBossHitDmg(e.dmg, state.player, e.towerFloor || 1, 0.18);
            const actual = applyDefense(dmg, state.player.def);
            state.player.hp -= actual;
            state.player.hitFlash = 0.15;
            Audio.sfx.playerHurt();
            state.camera.shake = Math.min(state.camera.shake + 4, 12);
            damageNum(state.player.x, state.player.y - 30, Math.round(actual), '#ff4444');
            
            if (state.player.hp <= 0) {
                playerDeath();
                return;
            }
        }
    }
    
    // Ataque à distância
    e.rangedCd = (e.rangedCd || 0) + dt;
    if (d > 92 && d < 540 && e.rangedCd >= 1.25) {
        e.rangedCd = 0;
        const projSpeed = 470 + (e.towerFloor || 1) * 14;
        state.enemyProjectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(angToP) * projSpeed,
            vy: Math.sin(angToP) * projSpeed,
            r: 11, dmg: e.dmg * 0.9, color: '#ff3366',
            life: 2.6, isFire: true,
            isTowerBossProj: true,
            towerFloor: e.towerFloor || 1,
            hpPct: 0.18
        });
        particle(e.x, e.y, '#ff5252', 8, 130, 0.35);
    }
    
    // Habilidades especiais
    e.skillCd = (e.skillCd || 0) - dt;
    if (e.skillCd <= 0) {
        e.skillCd = Math.max(1.9, 2.7 - (e.towerFloor || 1) * 0.08);
        e.skillIdx = ((e.skillIdx || 0) + 1) % 3;
        
        if (e.skillIdx === 0) {
            // Investida Relâmpago
            const dashLen = 280;
            const tx = e.x + Math.cos(angToP) * dashLen;
            const ty = e.y + Math.sin(angToP) * dashLen;
            state.fx.push({
                type: 'towerDashWarn', boss: e,
                x1: e.x, y1: e.y, x2: tx, y2: ty,
                ang: angToP, life: 0.55, maxLife: 0.55,
                dmg: e.dmg * 1.45, hit: false
            });
            floatText(e.x, e.y - 55, '⚡ INVESTIDA!', '#ff5252');
        } else if (e.skillIdx === 1) {
            // Explosão Sombria
            state.fx.push({
                type: 'towerBlastWarn',
                x: state.player.x, y: state.player.y,
                radius: 125, life: 0.65, maxLife: 0.65,
                dmg: e.dmg * 1.75, towerFloor: e.towerFloor || 1, hit: false
            });
            floatText(e.x, e.y - 55, '💥 EXPLOSÃO!', '#ff9100');
        } else {
            // Leque Mortal
            for (let si = -2; si <= 2; si++) {
                const sa = angToP + si * 0.22;
                const projSpeed = 510 + (e.towerFloor || 1) * 14;
                state.enemyProjectiles.push({
                    x: e.x, y: e.y,
                    vx: Math.cos(sa) * projSpeed,
                    vy: Math.sin(sa) * projSpeed,
                    r: 10, dmg: e.dmg * 0.88, color: '#ff9100',
                    life: 2.5, isFire: true,
                    isTowerBossProj: true,
                    towerFloor: e.towerFloor || 1,
                    hpPct: 0.20
                });
            }
            floatText(e.x, e.y - 55, '🔥 LEQUE MORTAL!', '#ffd54f');
        }
    }
}

function updateDungeonAlly(e, dt) {
    if (!state.player || state.player.hp <= 0) return;
    
    // Segue o jogador
    const d = dist(e, state.player);
    if (d > 180) {
        const dx = state.player.x - e.x;
        const dy = state.player.y - e.y;
        const dd = Math.hypot(dx, dy);
        e.x += (dx / dd) * 160 * dt;
        e.y += (dy / dd) * 160 * dt;
        e.walkAnim += dt * 10;
        e.facing = Math.atan2(dy, dx);
    }
    
    // Ataca inimigos próximos
    e.atkCd = (e.atkCd || 0) - dt;
    if (e.atkCd <= 0) {
        let closest = null;
        let closestDist = 120;
        for (const en of state.enemies) {
            if (en.hp <= 0 || en.isDungeonAlly || en.isBrawlHero) continue;
            const dd = dist(e, en);
            if (dd < closestDist) {
                closestDist = dd;
                closest = en;
            }
        }
        if (closest) {
            e.atkCd = 1.2;
            const dmg = (e.power || 5000) * 0.04;
            closest.hp -= dmg;
            closest.hitFlash = 0.1;
            damageNum(closest.x, closest.y - 30, Math.round(dmg), '#7ce8ff');
            if (closest.hp <= 0) killEntity(closest, e);
        }
    }
}

function updateDuelRival(e, dt) {
    // Usa estado remoto se disponível
    if (e._remoteState && e._remoteRecvAt && Date.now() - e._remoteRecvAt < 500) {
        const rs = e._remoteState;
        e.x = rs.x;
        e.y = rs.y;
        e.facing = rs.facing;
        e.walkAnim = rs.walkAnim;
        e.atkAnim = rs.atkAnim;
        if (typeof rs.hp === 'number') e.hp = Math.max(0, rs.hp);
        if (typeof rs.maxHp === 'number') e.maxHp = rs.maxHp;
    }
}

function updateBrawlHero(e, dt) {
    if (!state.player) return;
    
    // IA simples: ataca inimigos do time oposto
    const myTeam = e.team;
    let target = null;
    let targetDist = 400;
    
    // Prioriza o jogador se for do time oposto
    if (myTeam === 'red' && state.player.hp > 0) {
        const d = dist(e, state.player);
        if (d < targetDist) {
            target = state.player;
            targetDist = d;
        }
    }
    
    // Ou aliados do time oposto
    for (const en of state.enemies) {
        if (en.hp <= 0 || !en.isBrawlHero) continue;
        if (en.team === myTeam) continue;
        const d = dist(e, en);
        if (d < targetDist) {
            target = en;
            targetDist = d;
        }
    }
    
    if (!target) return;
    
    const dx = target.x - e.x;
    const dy = target.y - e.y;
    const dd = Math.max(1, Math.hypot(dx, dy));
    e.facing = Math.atan2(dy, dx);
    
    if (targetDist > 60) {
        e.x += (dx / dd) * e.speed * dt;
        e.y += (dy / dd) * e.speed * dt;
        e.walkAnim += dt * 10;
    } else {
        e.atkCd = (e.atkCd || 0) - dt;
        if (e.atkCd <= 0) {
            e.atkCd = 1.0;
            const dmg = e.dmg;
            if (target.isPlayer) {
                if (target.dashing <= 0 && !isWarriorImmune(target)) {
                    const actual = applyDefense(dmg, target.def);
                    target.hp -= actual;
                    target.hitFlash = 0.1;
                    damageNum(target.x, target.y - 30, Math.round(actual), '#ff4444');
                    if (target.hp <= 0) playerDeath();
                }
            } else {
                target.hp -= dmg;
                target.hitFlash = 0.1;
                damageNum(target.x, target.y - 30, Math.round(dmg), '#fca5a5');
                if (target.hp <= 0) killEntity(target, e);
            }
        }
    }
}

/* ============================================================
   UPDATE DE PROJÉTEIS
   ============================================================ */
function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
        const pr = state.projectiles[i];
        const prevMeshPos = pr.mesh3d ? pr.mesh3d.position.clone() : null;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        
        if (pr.life <= 0) {
            removeProjectile3DMesh(pr);
            state.projectiles.splice(i, 1);
            continue;
        }
        
        // Colisão com inimigos
        let hit = false;
        for (const e of state.enemies) {
            if (e.hp <= 0 || e.isDungeonAlly) continue;
            if (dist(pr, e) < (e.r || 20) + (pr.r || 5)) {
                if (pr.isArrow || pr.isFireball || pr.isSkill) {
                    const actual = applyDefense(pr.dmg, e.def);
                    if (e.dashing > 0) continue;
                    e.hp -= actual;
                    e.hitFlash = 0.1;
                    Audio.sfx.hit();
                    damageNum(e.x, e.y - 30, Math.round(actual), '#fff');
                    particle(e.x, e.y, e.color, 5, 100, 0.4);
                    
                    if (pr.isFireball && pr.explodeRadius) {
                        for (const e2 of state.enemies) {
                            if (e2.hp > 0 && !e2.isDungeonAlly && e2 !== e && dist(pr, e2) < pr.explodeRadius) {
                                const dmg2 = applyDefense(pr.dmg * 0.6, e2.def);
                                e2.hp -= dmg2;
                                e2.hitFlash = 0.1;
                                damageNum(e2.x, e2.y - 30, Math.round(dmg2), '#ff8800');
                                if (e2.hp <= 0) killEntity(e2, state.player);
                            }
                        }
                        state.fx.push({ type: 'meteorImpact', x: pr.x, y: pr.y, radius: pr.explodeRadius, life: 0.5, maxLife: 0.5, color: '#ff5722' });
                    }
                    
                    if (e.hp <= 0) killEntity(e, state.player);
                }
                hit = true;
                break;
            }
        }
        
        if (hit) {
            removeProjectile3DMesh(pr);
            state.projectiles.splice(i, 1);
        } else if (pr.mesh3d && prevMeshPos) {
            // Atualiza posição 3D da flecha
            const nextPos = world2Dto3D(pr.x, pr.y);
            const dir = new THREE.Vector3(
                nextPos.wx - prevMeshPos.x,
                -0.04,
                nextPos.wz - prevMeshPos.z
            ).normalize();
            pr.mesh3d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            const targetWy = pr.targetWy || 0.58;
            const startWy = pr.startWy || 1.12;
            const maxLife = pr.maxLife || pr.life;
            const t = 1 - pr.life / maxLife;
            pr.mesh3d.position.set(
                nextPos.wx,
                startWy + (targetWy - startWy) * t,
                nextPos.wz
            );
        }
    }
}

function updateEnemyProjectiles(dt) {
    for (let i = state.enemyProjectiles.length - 1; i >= 0; i--) {
        const pr = state.enemyProjectiles[i];
        
        // Homing (projéteis guiados)
        if (pr.homingTurnRate && state.player && state.player.hp > 0) {
            pr.homingLife = (pr.homingLife || 0) - dt;
            if (pr.homingLife > 0) {
                const curAng = Math.atan2(pr.vy, pr.vx);
                const targetAng = Math.atan2(state.player.y - pr.y, state.player.x - pr.x);
                let diff = targetAng - curAng;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                const newAng = curAng + Math.max(-pr.homingTurnRate * dt, Math.min(pr.homingTurnRate * dt, diff));
                const spd = Math.hypot(pr.vx, pr.vy);
                pr.vx = Math.cos(newAng) * spd;
                pr.vy = Math.sin(newAng) * spd;
            }
        }
        
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        
        if (pr.life <= 0 || pr.x < MAP_BOUNDS.minX || pr.x > MAP_BOUNDS.maxX || pr.y < MAP_BOUNDS.minY || pr.y > MAP_BOUNDS.maxY) {
            state.enemyProjectiles.splice(i, 1);
            continue;
        }
        
        // Colisão com jogador
        if (state.player && state.player.hp > 0 && dist(pr, state.player) < (state.player.r || 20) + (pr.r || 5)) {
            let dmg = pr.dmg;
            if (pr.isTowerBossProj) {
                dmg = calcTowerBossHitDmg(dmg, state.player, pr.towerFloor, pr.hpPct);
            }
            
            if (state.player.dashing > 0) {
                state.enemyProjectiles.splice(i, 1);
                continue;
            }
            
            if (isWarriorImmune(state.player)) {
                floatWarriorImmune(state.player);
                state.enemyProjectiles.splice(i, 1);
                continue;
            }
            
            // Puxador: puxa o jogador
            if (pr.isPuller) {
                const pullAng = Math.atan2(pr.y - state.player.y, pr.x - state.player.x);
                state.player.x += Math.cos(pullAng) * 120;
                state.player.y += Math.sin(pullAng) * 120;
                const c = clampToMap(state.player.x, state.player.y, state.player.r);
                state.player.x = c.x;
                state.player.y = c.y;
                floatText(state.player.x, state.player.y - 40, '🧲 PUXADO!', '#38bdf8');
            }
            
            const actual = applyDefense(dmg, state.player.def);
            let finalDmg = actual;
            if (state.player.buffs.shield > 0) finalDmg *= 0.5;
            
            state.player.hp -= finalDmg;
            state.player.hitFlash = 0.1;
            Audio.sfx.playerHurt();
            state.camera.shake = Math.min(state.camera.shake + 2, 8);
            damageNum(state.player.x, state.player.y - 30, Math.round(finalDmg), '#ff4444');
            
            if (state.player.hp <= 0) {
                playerDeath();
                return;
            }
            
            state.enemyProjectiles.splice(i, 1);
        }
    }
}

/* ============================================================
   PROCESSAMENTO DE LEVEL UP
   ============================================================ */
function processLevelUps() {
    let leveled = 0;
    while (save.level < MAX_PLAYER_LEVEL) {
        const need = xpNeeded(save.level);
        if (save.xp >= need) {
            save.xp -= need;
            save.level++;
            leveled++;
        } else {
            break;
        }
    }
    if (leveled > 0 && state.player) {
        const st = calcPlayerStats(state.player.cls);
        state.player.maxHp = st.hpMax;
        state.player.hp = st.hpMax;
        state.player.maxMp = st.mpMax;
        state.player.mp = st.mpMax;
        state.player.dmg = st.dmg;
        state.player.def = st.def;
        state.player.atkCd = st.atkCd;
        state.player.atkSpd = st.atkSpd;
        state.player.speed = st.speed;
        
        floatText(state.player.x, state.player.y - 40, `NÍVEL ${save.level}!`, '#ffd700');
        toast(`Subiu para Lv ${save.level}!`);
        Audio.sfx.levelUp();
        updateHUD();
        persist();
    }
}

/* ============================================================
   GERENCIAMENTO DE FASES (CAMPANHA)
   ============================================================ */
function getPhasePool(phase) {
    if (phase <= 2) return ['slime'];
    if (phase <= 3) return ['slime', 'bat'];
    if (phase <= 5) return ['bat', 'skeleton', 'archer'];
    if (phase <= 8) return ['skeleton', 'archer', 'mageE'];
    if (phase <= 12) return ['skeleton', 'archer', 'mageE', 'orc'];
    if (phase <= 24) return ['orc', 'demon', 'archer', 'mageE'];
    return ['demon', 'orc', 'archer', 'mageE'];
}

function isBossPhase(phase) {
    return phase % 5 === 0;
}

function phaseEnemyCount(phase) {
    return Math.min(15 + phase * 3, 50);
}

function spawnTraps(phase) {
    state.traps = [];
    if (state.mode === 'campaign') {
        const count = Math.min(2 + Math.floor(phase / 2), 6);
        for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
            const d = 280 + Math.random() * 340;
            const raw = { x: state.player.x + Math.cos(ang) * d, y: state.player.y + Math.sin(ang) * d };
            const c = clampToMap(raw.x, raw.y, 90);
            state.traps.push({
                x: c.x, y: c.y,
                originX: c.x, originY: c.y,
                patrolRx: 85 + Math.random() * 65,
                patrolRy: 65 + Math.random() * 55,
                patrolSpeed: 1.05 + Math.random() * 0.55,
                phaseOffset: Math.random() * Math.PI * 2,
                spinAngle: Math.random() * Math.PI * 2,
                r: 46, dmg: 10 + phase * 2, hitCd: 0,
                seed: Math.random() * 10,
                isSpinningTrap: true,
            });
        }
        return;
    }
    if (phase < 2) return;
    const count = Math.min(2 + Math.floor(phase / 3), 6);
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const d = 250 + Math.random() * 350;
        const raw = { x: state.player.x + Math.cos(ang) * d, y: state.player.y + Math.sin(ang) * d };
        const c = clampToMap(raw.x, raw.y, 50);
        state.traps.push({ x: c.x, y: c.y, r: 45, dmg: 8 + phase * 1.8, hitCd: 0, seed: Math.random() * 10 });
    }
}

function startPhase(phase) {
    state._phaseSeq = (state._phaseSeq || 0) + 1;
    state.enemies = [];
    state.projectiles = [];
    state.enemyProjectiles = [];
    state.fx = [];
    state.traps = [];
    state.phaseInProgress = false;
    
    showWave(isBossPhase(phase) ? `FASE ${phase} ☠️` : `FASE ${phase}`);
    flashScreen();
    
    setTimeout(() => {
        if (state.gameOver || !state.gameStarted || state.mode !== 'campaign') return;
        
        if (isBossPhase(phase)) {
            Audio.sfx.bossSpawn();
            state.enemies.push(createEnemy('boss', state.player.x + 300, state.player.y, phase));
            for (let i = 0; i < 3; i++) {
                const a = (i / 3) * Math.PI * 2;
                state.enemies.push(createEnemy('skeleton', state.player.x + Math.cos(a) * 320, state.player.y + Math.sin(a) * 320, phase));
            }
            showWave('CHEFE!');
            flashScreen();
        } else {
            const count = phaseEnemyCount(phase);
            const pool = getPhasePool(phase);
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const r = 220 + Math.random() * 380;
                const type = pool[Math.floor(Math.random() * pool.length)];
                state.enemies.push(createEnemy(type, state.player.x + Math.cos(a) * r, state.player.y + Math.sin(a) * r, phase));
            }
        }
        spawnTraps(phase);
        state.phaseInProgress = true;
    }, 900);
}

function onPhaseClear() {
    if (state.transitioning) return;
    state.transitioning = true;
    state.phaseInProgress = false;
    
    const clearedPhase = state.phase;
    const goldReward = Math.max(4, Math.round((10 + clearedPhase * 4) * 0.30));
    const xpReward = 10 + clearedPhase * 3;
    const isBoss = isBossPhase(clearedPhase);
    const sMult = isBoss ? 2 : 1;
    const stoneReward = { white: 7 * sMult, green: 5 * sMult, yellow: 2 * sMult, red: 2 * sMult };
    
    save.gold += goldReward;
    save.xp += xpReward;
    addGems(stoneReward);
    processLevelUps();
    
    if (clearedPhase < CONFIG.maxPhases) {
        save.phase = clearedPhase + 1;
    }
    persist();
    syncCloudSave(true);
    Audio.sfx.phaseComplete();
    showWave(`FASE ${clearedPhase} COMPLETA!`);
    
    setTimeout(() => {
        if (!state.gameStarted || state.gameOver) return;
        const pcTitle = document.getElementById('pcTitle');
        const pcSubtitle = document.getElementById('pcSubtitle');
        const pcRewards = document.getElementById('pcRewards');
        if (pcTitle) pcTitle.textContent = `FASE ${clearedPhase} COMPLETA!`;
        if (pcSubtitle) pcSubtitle.textContent = isBoss ? '☠️ Chefe derrotado! (Recompensa em Dobro)' : 'Todos os inimigos eliminados';
        if (pcRewards) {
            pcRewards.innerHTML = 
                `${coinIconSVG(14)} +${goldReward} • +${xpReward} XP` +
                `<div style="margin-top:6px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;font-size:12px">` +
                `<span>${stoneDiamond('white', 13)} +${stoneReward.white}</span>` +
                `<span>${stoneDiamond('green', 13)} +${stoneReward.green}</span>` +
                `<span>${stoneDiamond('yellow', 13)} +${stoneReward.yellow}</span>` +
                `<span>${stoneDiamond('red', 13)} +${stoneReward.red}</span></div>`;
        }
        openModal('phaseCompleteModal');
    }, 3000);
}

function nextPhase() {
    closeModal('phaseCompleteModal');
    Audio.sfx.click();
    if (state.phase >= CONFIG.maxPhases) {
        toast('Você zerou o jogo! Parabéns!');
        state.transitioning = false;
        return;
    }
    const targetPhase = save.phase;
    runLoadingScreen(`CARREGANDO A PRÓXIMA FASE (${targetPhase})...`, 1600, () => {
        state.phase = targetPhase;
        state.transitioning = false;
        startPhase(state.phase);
    });
}

function returnToLobby() {
    clearBattle3DScene();
    closeModal('phaseCompleteModal');
    Audio.sfx.click();
    Audio.stopMusic();
    state.gameStarted = false;
    state.transitioning = false;
    state.phaseInProgress = false;
    state.enemies = [];
    state.projectiles = [];
    state.enemyProjectiles = [];
    state.fx = [];
    state.traps = [];
    state.particles = [];
    state.player = null;
    document.getElementById('game').classList.remove('in-battle');
    showModePicker();
}

/* ============================================================
   MODOS DE JOGO - CAMPANHA
   ============================================================ */
function startCampaign() {
    clearBattle3DScene();
    closeModal('modePicker');
    Audio.stopMusic();
    const targetPhase = save.phase || 1;
    runLoadingScreen(`CARREGANDO FASE ${targetPhase}...`, 1800, () => {
        document.getElementById('game').classList.add('in-battle');
        document.getElementById('dailyBossHud').style.display = 'none';
        state.mode = 'campaign';
        state.phase = targetPhase;
        state.gameOver = false;
        state.gameStarted = true;
        state.transitioning = false;
        state.enemies = [];
        state.projectiles = [];
        state.enemyProjectiles = [];
        state.fx = [];
        state.traps = [];
        state.particles = [];
        state.player = createPlayer(save.cls);
        state.camera.x = 0;
        state.camera.y = 0;
        buildAbilities();
        updateHUD();
        Audio.startMusic();
        startPhase(state.phase);
        try {
            if (!archer3d.ready && !archer3d.failed) initArcher3D();
            updateArcher3D(0.016);
        } catch (e) {}
    });
}

/* ============================================================
   MODOS DE JOGO - DESAFIO DIÁRIO
   ============================================================ */
function canPlayDailyBossToday() {
    if (!save.dailyBoss) save.dailyBoss = { lastDate: null, bestPct: 0, lastPct: 0, kills: 0 };
    return save.dailyBoss.lastDate !== getTodayStr();
}

function startDailyBoss() {
    clearBattle3DScene();
    if (!canPlayDailyBossToday()) {
        toast('Você já enfrentou o Chefão Diário hoje! Volte amanhã.', '#ffd54f');
        return;
    }
    closeModal('modePicker');
    document.getElementById('game').classList.add('in-battle');
    state.mode = 'dailyBoss';
    const b = getBracketForLevel(save.level);
    const dbKills = (save.dailyBoss && save.dailyBoss.kills) || 0;
    const dbHpMult = Math.pow(2, dbKills);
    state.dailyBossTimer = 60;
    state.dailyBossDamage = 0;
    state.dailyBossMaxHp = b.bossHp * dbHpMult;
    state.gameOver = false;
    state.gameStarted = true;
    state.transitioning = false;
    state.phaseInProgress = false;
    state.enemies = [];
    state.projectiles = [];
    state.enemyProjectiles = [];
    state.fx = [];
    state.traps = [];
    state.particles = [];
    state.player = createPlayer(save.cls);
    state.camera.x = 0;
    state.camera.y = 0;
    
    const boss = createEnemy('boss', 220, 0, Math.max(5, save.level));
    boss.hp = state.dailyBossMaxHp;
    boss.maxHp = state.dailyBossMaxHp;
    boss.speed = 0;
    boss.dmg = 0;
    boss.ranged = false;
    boss.isDailyBoss = true;
    boss.name = dbHpMult > 1 ? `CHEFÃO DIÁRIO (${b.label} • Vida x${dbHpMult})` : `CHEFÃO DIÁRIO (${b.label})`;
    boss.r = 58;
    state.enemies.push(boss);
    
    document.getElementById('dailyBossHud').style.display = 'block';
    updateDailyBossHUD();
    buildAbilities();
    updateHUD();
    Audio.startMusic();
    Audio.sfx.bossSpawn();
    showWave('CHEFÃO DIÁRIO • 1 MIN!');
    flashScreen();
}

function finishDailyBoss() {
    if (state.transitioning) return;
    clearBattle3DScene();
    state.transitioning = true;
    state.gameStarted = false;
    Audio.stopMusic();
    Audio.sfx.phaseComplete();
    
    const pct = Math.min(100, (state.dailyBossDamage / Math.max(1, state.dailyBossMaxHp)) * 100);
    const stones = Math.floor(pct / 10);
    save.gems.red += stones;
    
    if (!save.dailyBoss) save.dailyBoss = { lastDate: null, bestPct: 0, lastPct: 0, kills: 0 };
    save.dailyBoss.lastDate = getTodayStr();
    save.dailyBoss.lastPct = Number(pct.toFixed(1));
    save.dailyBoss.bestPct = Math.max(save.dailyBoss.bestPct || 0, save.dailyBoss.lastPct);
    if (pct >= 100) save.dailyBoss.kills = (save.dailyBoss.kills || 0) + 1;
    const nextMult = Math.pow(2, save.dailyBoss.kills || 0);
    persist();
    
    document.getElementById('dailyBossHud').style.display = 'none';
    const dbResTitle = document.getElementById('dbResTitle');
    const dbResSub = document.getElementById('dbResSub');
    const dbResStats = document.getElementById('dbResStats');
    if (dbResTitle) dbResTitle.textContent = pct >= 100 ? '🏆 100% DE DANO NO CHEFÃO!' : '👹 TEMPO ESGOTADO!';
    if (dbResSub) {
        dbResSub.textContent = pct >= 100
            ? `🔥 Chefão derrotado 100%! Na próxima vez ele renascerá com o DOBRO de vida (Vida x${nextMult})!`
            : (stones > 0 ? 'Você garantiu Pedras Vermelhas gratuitas!' : 'Aumente seu Poder e equipamentos para causar mais dano amanhã!');
    }
    if (dbResStats) {
        dbResStats.innerHTML = `
            <div>⚡ Seu Poder: <b>${calcPlayerPower().toLocaleString('pt-BR')}</b></div>
            <div>💥 Dano Causado: <b>${Math.round(state.dailyBossDamage).toLocaleString('pt-BR')}</b> / ${state.dailyBossMaxHp.toLocaleString('pt-BR')} (<b>${pct.toFixed(1)}%</b>)</div>
            <div style="margin-top:6px;font-size:16px;color:#ff8a80"><b>${stoneDiamond('red',15)} +${stones} Pedra${stones === 1 ? '' : 's'} Vermelha${stones === 1 ? '' : 's'}</b></div>`;
    }
    openModal('dailyBossResultModal');
}

/* ============================================================
   EXIT BATTLE
   ============================================================ */
function openExitBattleModal() {
    if (!state.gameStarted) return;
    openModal('exitBattleModal');
}

function confirmExitBattle() {
    closeModal('exitBattleModal');
    exitBattleToLobby();
}

function exitBattleToLobby() {
    if (!state.gameStarted && state.mode !== 'sanctuary') return;
    clearBattle3DScene();
    if (typeof leaveSanctuary === 'function') leaveSanctuary();
    if (typeof stopDungeonTimers === 'function') stopDungeonTimers();
    if (state.mode === 'dungeon' && typeof leaveDungeonRoom === 'function') leaveDungeonRoom();
    if (typeof stopDuelTimers === 'function') stopDuelTimers();
    if (typeof stopArenaReadySync === 'function') stopArenaReadySync();
    persist();
    Audio.stopMusic();
    state.gameStarted = false;
    state.transitioning = false;
    state.phaseInProgress = false;
    state.arenaSpectating = false;
    state.dungeonSpectating = false;
    state.sanctuaryOthers = [];
    state.mode = 'campaign';
    state.enemies = [];
    state.projectiles = [];
    state.enemyProjectiles = [];
    state.fx = [];
    state.traps = [];
    const dbHud = document.getElementById('dailyBossHud');
    if (dbHud) dbHud.style.display = 'none';
    const gameEl = document.getElementById('game');
    if (gameEl) {
        gameEl.classList.remove('in-battle');
        gameEl.classList.remove('spectating');
    }
    showModePicker();
    toast('Voltou ao Menu Principal', '#8bd48b');
}
/* ============================================================
   MODOS DE JOGO - TORRE DOS CHEFÕES
   ============================================================ */
function startTowerFloor() {
    clearBattle3DScene();
    closeModal('towerModal');
    closeModal('modePicker');
    closeModal('towerResultModal');
    Audio.stopMusic();
    const floor = save.towerFloor || 1;
    const st = getTowerBossStats(floor);
    runLoadingScreen(`TORRE DOS CHEFÕES • PISO ${floor}...`, 1600, () => {
        document.getElementById('game').classList.add('in-battle');
        document.getElementById('dailyBossHud').style.display = 'none';
        state.mode = 'tower';
        state.phase = floor;
        state.gameOver = false;
        state.gameStarted = true;
        state.transitioning = false;
        state.phaseInProgress = true;
        state.enemies = [];
        state.projectiles = [];
        state.enemyProjectiles = [];
        state.fx = [];
        state.traps = [];
        state.particles = [];
        state.ghosts = [];
        state.player = createPlayer(save.cls);
        state.camera.x = 0;
        state.camera.y = 0;
        const boss = createEnemy('boss', 280, 0, Math.max(20, floor * 10));
        boss.hp = st.hp;
        boss.maxHp = st.hp;
        boss.speed = st.speed;
        boss.dmg = st.dmg;
        boss.r = 44;
        boss.ranged = false;
        boss.isTowerBoss = true;
        boss.towerFloor = floor;
        boss.skillCd = 1.6;
        boss.rangedCd = 0.6;
        boss.name = `GUARDIÃO • PISO ${floor}`;
        boss.color = '#ff1744';
        boss.body = '#4a0018';
        boss.accent = '#ffd740';
        state.enemies.push(boss);
        buildAbilities();
        updateHUD();
        Audio.startMusic();
        Audio.sfx.bossSpawn();
        showWave(`TORRE PISO ${floor} 🗼`);
        flashScreen();
    });
}

function finishTowerFloor(floor) {
    if (state.transitioning) return;
    clearBattle3DScene();
    state.transitioning = true;
    Audio.stopMusic();
    Audio.sfx.phaseComplete();
    const st = getTowerBossStats(floor);
    save.gems.yellow = (save.gems.yellow || 0) + st.yellow;
    save.gems.red = (save.gems.red || 0) + st.red;
    save.bossCoins = (save.bossCoins || 0) + st.coins;
    save.xp = (save.xp || 0) + st.xp;
    processLevelUps();
    save.towerFloor = floor + 1;
    persist();
    syncCloudSave(true);
    showWave('🏆 PISO ' + floor + ' CONCLUÍDO!');
    setTimeout(() => {
        if (!state.gameStarted || state.gameOver || state.mode !== 'tower') return;
        state.gameStarted = false;
        const resEl = document.getElementById('twResRewards');
        if (resEl) {
            resEl.innerHTML = `<div>🏆 Piso ${floor} concluído!</div><div style="margin-top:6px;color:#ffd54f"><b>+${st.yellow}</b>${stoneDiamond('yellow',14)} • <b>+${st.red}</b>${stoneDiamond('red',14)} • <b>${bossCoinSVG(14)} +${st.coins} Moedas do Chefão</b> • <b style="color:#93c5fd">✨ +${st.xp.toLocaleString('pt-BR')} XP</b></div>`;
        }
        openModal('towerResultModal');
    }, 5000);
}

function nextTowerFloor() {
    closeModal('towerResultModal');
    startTowerFloor();
}

function returnToTowerFromResult() {
    clearBattle3DScene();
    closeModal('towerResultModal');
    state.transitioning = false;
    state.mode = 'campaign';
    state.enemies = [];
    state.projectiles = [];
    state.enemyProjectiles = [];
    state.fx = [];
    state.traps = [];
    state.particles = [];
    state.player = null;
    document.getElementById('game').classList.remove('in-battle');
    showModePicker();
    openTowerModal();
}

function returnToLobbyFromDailyBoss() {
    clearBattle3DScene();
    closeModal('dailyBossResultModal');
    Audio.sfx.click();
    state.mode = 'campaign';
    state.enemies = [];
    state.projectiles = [];
    state.enemyProjectiles = [];
    state.fx = [];
    state.traps = [];
    state.particles = [];
    state.player = null;
    document.getElementById('game').classList.remove('in-battle');
    showModePicker();
}

/* ============================================================
   ARENA 3V3
   ============================================================ */
let _mlKillBannerTimer = null;

function triggerMLKillEffect(victimName) {
    const now = performance.now();
    state.brawlTotalKills = (state.brawlTotalKills || 0) + 1;
    state.brawlStreak = (state.brawlStreak || 0) + 1;
    if (now - (state.brawlLastKillTime || 0) <= 6500) {
        state.brawlMultiKill = (state.brawlMultiKill || 0) + 1;
    } else {
        state.brawlMultiKill = 1;
    }
    state.brawlLastKillTime = now;
    let title = '⚔️ ABATE!';
    if (state.brawlTotalKills === 1 && state.brawlMultiKill === 1) {
        title = '🩸 FIRST BLOOD!';
    } else if (state.brawlMultiKill >= 5) {
        title = '👑 SAVAGE!';
    } else if (state.brawlMultiKill === 4) {
        title = '💀 MANIAC!';
    } else if (state.brawlMultiKill === 3) {
        title = '🔥 TRIPLE KILL!';
    } else if (state.brawlMultiKill === 2) {
        title = '⚡ DOUBLE KILL!';
    } else if (state.brawlStreak >= 7) {
        title = '👑 LEGENDARY!';
    } else if (state.brawlStreak >= 5) {
        title = '🌟 GODLIKE!';
    } else if (state.brawlStreak >= 3) {
        title = '🔥 KILLING SPREE!';
    }
    const banner = document.getElementById('mlKillBanner');
    const titleEl = document.getElementById('mlKillTitle');
    const subEl = document.getElementById('mlKillSub');
    if (banner && titleEl && subEl) {
        titleEl.textContent = title;
        subEl.textContent = `Você eliminou ${victimName} • +1 🏆 Troféu (Total: ${save.duelWins || 0})`;
        banner.classList.remove('show');
        void banner.offsetWidth;
        banner.classList.add('show');
        if (_mlKillBannerTimer) clearTimeout(_mlKillBannerTimer);
        _mlKillBannerTimer = setTimeout(() => banner.classList.remove('show'), 2500);
    }
    flashScreen();
    state.camera.shake = Math.max(state.camera.shake, 12);
    Audio.sfx.phaseComplete();
}

function spawnSingleBrawlHero(pick, team) {
    if (!pick) return;
    const teamSide = team || 'red';
    const baseX = teamSide === 'blue' ? -480 : 480;
    const sx = baseX + rand(-140, 140);
    const sy = rand(-340, 340);
    const rCls = ['tank', 'archer', 'mage'].includes(pick.cls) ? pick.cls : 'tank';
    const rSkin = pick.equippedSkin || 'default';
    const pwr = Math.max(1000, Number(pick.power) || 5000);
    const rv = createEnemy('orc', sx, sy, Math.max(1, pick.level || 1));
    rv.hp = Math.round(pwr * 1.15);
    rv.maxHp = rv.hp;
    rv.dmg = Math.round(Math.max(40, pwr * 0.036));
    rv.speed = 180;
    rv.r = 23;
    rv.ranged = (rCls === 'archer' || rCls === 'mage');
    rv.isBrawlHero = true;
    rv.team = teamSide;
    rv.isAlly = (teamSide === 'blue');
    rv.rivalCls = rCls;
    rv.rivalSkin = rSkin;
    rv.rivalGender = 'male';
    rv.playerId = pick.id;
    rv.name = pick.name || 'Herói';
    rv.color = teamSide === 'blue' ? '#38bdf8' : '#ef4444';
    rv._spawnCfg = Object.assign({}, pick);
    state.enemies.push(rv);
}

function finishArena3v3(winnerTeam) {
    if (state.transitioning) return;
    state.transitioning = true;
    state.arenaSpectating = false;
    document.getElementById('game').classList.remove('spectating');
    document.getElementById('stun-vignette').classList.remove('show');
    if (winnerTeam === 'blue') {
        Audio.sfx.phaseComplete();
        save.duelWins = (save.duelWins || 0) + 1;
        save.gold = (save.gold || 0) + 100;
        persist();
        syncOnlineProfile();
        updateHUD();
        showWave('🏆 VITÓRIA DO TIME AZUL!');
    } else {
        Audio.sfx.gameOver();
        persist();
        showWave('💀 DERROTA NA ARENA 3V3!');
    }
    setTimeout(() => {
        state.gameStarted = false;
        state.gameOver = true;
        Audio.stopMusic();
        const title = document.getElementById('duelResultTitle');
        const body = document.getElementById('duelResultBody');
        const rBox = document.getElementById('duelResultRematchBox');
        const acts = document.getElementById('duelResultActions');
        if (title) {
            title.textContent = winnerTeam === 'blue' ? '🏆 VITÓRIA NA ARENA 3V3!' : '💀 DERROTA NA ARENA 3V3!';
            title.style.color = winnerTeam === 'blue' ? '#7ce8ff' : '#f87171';
        }
        if (body) {
            body.innerHTML = winnerTeam === 'blue'
                ? `🏆 <b>Time Azul venceu a Arena 3v3!</b><br>Todos os 3 oponentes foram eliminados!<br><br>${coinIconSVG(14)} <b>+100 Ouro</b> • <b>+1 Vitória</b><br>🏆 Troféus / Vitórias no Perfil: <b>${save.duelWins}</b>`
                : `Todos os 3 heróis do Time Azul foram eliminados!<br>Deseja pedir revanche ou sair da arena?`;
        }
        if (rBox) { rBox.style.display = 'none'; rBox.innerHTML = ''; rBox.dataset.invId = ''; }
        if (acts) {
            acts.innerHTML = `
                <button type="button" class="btn-primary" onclick="requestArenaRematch()">⚔️ Pedir Revanche</button>
                <button type="button" class="btn-secondary" onclick="leaveArenaFromResult()">🏠 Sair da Arena</button>
            `;
        }
        openModal('duelResultModal');
    }, 3000);
}

function launchArena3v3Match(matchData, silent) {
    if (arenaRoomPollTimer) { clearInterval(arenaRoomPollTimer); arenaRoomPollTimer = null; }
    const me = getMyOnlineProfile();
    const blueTeam = Array.isArray(matchData.blueTeam) ? matchData.blueTeam : [];
    const redTeam = Array.isArray(matchData.redTeam) ? matchData.redTeam : [];
    const blueAllies = blueTeam.filter(m => m.id !== me.id).slice(0, 2);
    const redOpponents = redTeam.slice(0, 3);
    closeModal('arenaRoomModal');
    if (typeof stopDuel1v1RematchPoll === 'function') stopDuel1v1RematchPoll();
    closeModal('onlineModal');
    closeModal('modePicker');
    closeModal('duelResultModal');
    closeModal('gameOverModal');
    setOnlineChatKeyboardOpen(false);
    setOnlineChatPortrait(false);
    Audio.stopMusic();
    runLoadingScreen('PARTIDA 3V3 ENCONTRADA (PLAYERS REAIS)...', 1800, () => {
        document.getElementById('game').classList.add('in-battle');
        document.getElementById('game').classList.remove('spectating');
        state.arenaSpectating = false;
        document.getElementById('dailyBossHud').style.display = 'none';
        state.mode = 'brawl';
        state.phase = 1;
        state.brawlStreak = 0;
        state.brawlMultiKill = 0;
        state.brawlTotalKills = 0;
        state.arenaBlueKills = 0;
        state.arenaRedKills = 0;
        state.gameOver = false;
        state.gameStarted = true;
        state.transitioning = false;
        state.phaseInProgress = true;
        state.enemies = [];
        state.projectiles = [];
        state.enemyProjectiles = [];
        state.fx = [];
        state.traps = [];
        state.particles = [];
        state.ghosts = [];
        state.player = createPlayer(save.cls);
        state.player.x = -500;
        state.player.y = 0;
        state.camera.x = -500;
        state.camera.y = 0;
        for (const ally of blueAllies) spawnSingleBrawlHero(ally, 'blue');
        for (const opp of redOpponents) spawnSingleBrawlHero(opp, 'red');
        state.arenaRoomId = (currentArenaRoom && currentArenaRoom.id) || state.arenaRoomId || '';
        state.lastArenaMatchData = matchData;
        state.arenaGathering = true;
        state.arenaCountdown = 5.0;
        const totalMembers = Math.max(1, (currentArenaRoom && Array.isArray(currentArenaRoom.members) && currentArenaRoom.members.length) ? currentArenaRoom.members.length : 1);
        state.arenaGatherInfo = { active: 1, total: totalMembers };
        buildAbilities();
        updateHUD();
        Audio.startMusic();
        syncOnlineProfile();
        startArenaReadySync();
        if (!silent) toast('⏳ Aguardando jogadores na arena...', '#7ce8ff');
    });
}

/* ============================================================
   DUELO 1V1 ONLINE
   ============================================================ */
let duelReadyTimer = null;
let duelSyncTimer = null;
let duelSyncInFlight = false;
let duelSyncActive = false;

function stopDuelTimers() {
    duelSyncActive = false;
    duelSyncInFlight = false;
    if (duelReadyTimer) { clearInterval(duelReadyTimer); duelReadyTimer = null; }
    if (duelSyncTimer) { clearTimeout(duelSyncTimer); duelSyncTimer = null; }
}

function flushDuelSync() {
    if (duelSyncActive && !duelSyncInFlight && typeof window._runDuelSyncTick === 'function') {
        if (duelSyncTimer) { clearTimeout(duelSyncTimer); duelSyncTimer = null; }
        window._runDuelSyncTick();
    }
}

function applyRemoteDuelAction(rv, act) {
    if (!rv || !act || !state.player || state.player.hp <= 0) return;
    const ang = Number(act.ang) || 0;
    rv.facing = ang;
    rv.atkAnim = 0.28;
    const dmg = Number(act.dmg) || rv.dmg || 80;
    if (act.type === 'basic') {
        if (act.ranged) {
            state.enemyProjectiles.push({
                x: rv.x, y: rv.y,
                vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620,
                r: 7, dmg, color: act.color || '#38bdf8',
                life: 1.3, isFire: true
            });
            Audio.sfx.shootMagic();
        } else {
            state.fx.push({ type: 'slash', x: rv.x + Math.cos(ang) * 42, y: rv.y + Math.sin(ang) * 42, ang, life: 0.2, maxLife: 0.2, color: '#38bdf8' });
            Audio.sfx.shoot();
            if (dist(rv, state.player) <= 105 && state.player.dashing <= 0) {
                dealDamage(state.player, dmg, rv);
            }
        }
    } else if (act.type === 'skill') {
        state.enemyProjectiles.push({
            x: rv.x, y: rv.y,
            vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520,
            r: 12, dmg: dmg * 1.45, color: '#fbbf24',
            life: 1.6, isFire: true
        });
        state.fx.push({ type: 'ring', x: rv.x, y: rv.y, life: 0.35, maxLife: 0.35, radius: 75, color: '#fbbf24' });
        Audio.sfx.cast();
    }
}

function startOnlineDuel(rival, matchId) {
    if (!requireInternetConnection()) return;
    clearBattle3DScene();
    stopDuelTimers();
    state.lastDuelRival = rival;
    const me = getMyOnlineProfile();
    const resolvedMatchId = matchId || ('DUEL-' + [me.id, rival.id].sort().join('_'));
    state.duelMatchId = resolvedMatchId;
    state.duelOutActions = [];
    state.duelLastSeq = 0;
    if (onlinePollTimer) { clearInterval(onlinePollTimer); onlinePollTimer = null; }
    inDuelLobby = false;
    setOnlineChatKeyboardOpen(false);
    closeModal('onlineModal');
    closeModal('modePicker');
    closeModal('duelResultModal');
    Audio.stopMusic();
    runLoadingScreen(`DUELO 1V1 • ${rival.name.toUpperCase()}...`, 1100, () => {
        document.getElementById('game').classList.add('in-battle');
        document.getElementById('dailyBossHud').style.display = 'none';
        state.mode = 'duel';
        state.phase = 1;
        state.gameOver = false;
        state.gameStarted = true;
        state.transitioning = false;
        state.phaseInProgress = true;
        state.arenaGathering = true;
        state.arenaCountdown = 5.0;
        state.arenaGatherInfo = { active: 1, total: 2 };
        state.enemies = [];
        state.projectiles = [];
        state.enemyProjectiles = [];
        state.fx = [];
        state.traps = [];
        state.particles = [];
        state.ghosts = [];
        const isLeft = String(me.id) < String(rival.id);
        state.player = createPlayer(save.cls);
        state.player.x = isLeft ? -180 : 180;
        state.player.y = 0;
        state.player.facing = isLeft ? 0 : Math.PI;
        state.camera.x = 0;
        state.camera.y = 0;
        const pwr = Math.max(5000, rival.power || 20000);
        const rv = createEnemy('orc', isLeft ? 180 : -180, 0, Math.max(10, rival.level || 10));
        rv.hp = Math.round(pwr * 1.4);
        rv.maxHp = rv.hp;
        rv.dmg = Math.round(Math.max(80, pwr * 0.045));
        rv.speed = 165;
        rv.r = 24;
        rv.facing = isLeft ? Math.PI : 0;
        rv.ranged = (rival.cls === 'archer' || rival.cls === 'mage');
        rv.isDuelRival = true;
        rv.rivalCls = rival.cls || 'tank';
        rv.rivalSkin = rival.equippedSkin || 'default';
        rv.rivalData = rival;
        rv.name = rival.name;
        state.enemies.push(rv);
        buildAbilities();
        updateHUD();
        Audio.startMusic();
        toast('⏳ Aguardando os 2 jogadores entrarem na partida...', '#7ce8ff');
        const pingReady = async () => {
            if (!state.gameStarted || state.mode !== 'duel' || !state.arenaGathering) {
                if (duelReadyTimer) { clearInterval(duelReadyTimer); duelReadyTimer = null; }
                return;
            }
            try {
                const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/ready', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ matchId: resolvedMatchId, playerId: me.id, rivalId: rival.id })
                }, 1800);
                if (res && res.ok) {
                    state.arenaGatherInfo = { active: res.activeCount || 1, total: 2 };
                    if (res.allReady) {
                        state.arenaGathering = false;
                        state.arenaCountdown = res.goAt ? Math.max(0.5, Math.min(5.0, (res.goAt - Date.now()) / 1000)) : 5.0;
                        if (duelReadyTimer) { clearInterval(duelReadyTimer); duelReadyTimer = null; }
                    }
                }
            } catch (e) {}
        };
        pingReady();
        duelReadyTimer = setInterval(pingReady, 450);
        duelSyncActive = true;
        const runDuelSyncTick = async () => {
            if (!duelSyncActive || !state.gameStarted || state.mode !== 'duel' || state.gameOver) {
                stopDuelTimers();
                return;
            }
            if (!state.player || duelSyncInFlight) return;
            duelSyncInFlight = true;
            const out = (state.duelOutActions || []).splice(0, 10);
            try {
                const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        matchId: resolvedMatchId,
                        playerId: me.id,
                        rivalId: rival.id,
                        x: Math.round(state.player.x),
                        y: Math.round(state.player.y),
                        vx: Math.round(state.player.vx || 0),
                        vy: Math.round(state.player.vy || 0),
                        facing: Number((state.player.facing || 0).toFixed(3)),
                        walkAnim: Number((state.player.walkAnim || 0).toFixed(2)),
                        atkAnim: Number((state.player.atkAnim || 0).toFixed(2)),
                        hp: Math.max(0, Math.round(state.player.hp)),
                        maxHp: Math.round(state.player.maxHp),
                        actions: out,
                        sinceSeq: state.duelLastSeq || 0
                    })
                }, 1200);
                if (res && res.ok) {
                    if (typeof res.lastSeq === 'number') state.duelLastSeq = Math.max(state.duelLastSeq || 0, res.lastSeq);
                    const rivalEnt = state.enemies.find(en => en.isDuelRival);
                    if (rivalEnt && res.opponent) {
                        rivalEnt._remoteState = res.opponent;
                        rivalEnt._remoteRecvAt = Date.now();
                    }
                    if (rivalEnt && Array.isArray(res.oppActions) && !state.arenaGathering && !(state.arenaCountdown > 0)) {
                        for (const act of res.oppActions) applyRemoteDuelAction(rivalEnt, act);
                    }
                }
            } catch (e) {}
            duelSyncInFlight = false;
            if (duelSyncActive && state.gameStarted && state.mode === 'duel' && !state.gameOver) {
                const nextDelay = (state.duelOutActions && state.duelOutActions.length > 0) ? 10 : 45;
                duelSyncTimer = setTimeout(runDuelSyncTick, nextDelay);
            }
        };
        window._runDuelSyncTick = runDuelSyncTick;
        runDuelSyncTick();
    });
}

function finishOnlineDuel(rival) {
    if (state.transitioning) return;
    state.transitioning = true;
    stopDuelTimers();
    Audio.sfx.phaseComplete();
    save.duelWins = (save.duelWins || 0) + 1;
    save.gold = (save.gold || 0) + 250;
    save.gems.yellow = (save.gems.yellow || 0) + 1;
    persist();
    syncCloudSave(true);
    try {
        fetchJsonTimeout(PAYMENT_API_URL + '/online/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(getMyOnlineProfile())
        }).catch(() => {});
    } catch (e) {}
    updateHUD();
    showWave('🏆 VITÓRIA NO DUELO 1V1!');
    setTimeout(() => {
        state.gameStarted = false;
        Audio.stopMusic();
        const title = document.getElementById('duelResultTitle');
        const body = document.getElementById('duelResultBody');
        const rBox = document.getElementById('duelResultRematchBox');
        const acts = document.getElementById('duelResultActions');
        if (title) { title.textContent = '⚔️ VITÓRIA NO DUELO!'; title.style.color = '#7ce8ff'; }
        if (body) {
            body.innerHTML = `Você derrotou <b>${(rival && rival.name) || 'seu rival'}</b>!<br><br>${coinIconSVG(14)} <b>+250 Ouro</b> • ${stoneDiamond('yellow',14)} <b>+1 Pedra Amarela</b><br>🏆 Troféus / Vitórias no Perfil: <b>${save.duelWins}</b>`;
        }
        if (rBox) { rBox.style.display = 'none'; rBox.innerHTML = ''; rBox.dataset.invId = ''; }
        if (acts) {
            acts.innerHTML = `
                <button type="button" class="btn-primary" onclick="request1v1DuelRematch('duelResultRematchBox')">⚔️ Revanche</button>
                <button type="button" class="btn-secondary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();openOnlineModal();switchOnlineTab('duel');">Novo Duelo</button>
                <button type="button" class="btn-secondary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();">Lobby</button>
            `;
        }
        openModal('duelResultModal');
    }, 3000);
}

let duel1v1RematchTimer = null;

function stopDuel1v1RematchPoll() {
    if (duel1v1RematchTimer) { clearInterval(duel1v1RematchTimer); duel1v1RematchTimer = null; }
}

function startDuel1v1RematchPoll() {
    stopDuel1v1RematchPoll();
    const me = getMyOnlineProfile();
    duel1v1RematchTimer = setInterval(async () => {
        const inResult = document.getElementById('duelResultModal')?.classList.contains('show');
        const inGo = document.getElementById('gameOverModal')?.classList.contains('show');
        if ((!inResult && !inGo) || state.mode !== 'duel') {
            stopDuel1v1RematchPoll();
            return;
        }
        try {
            const poll = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/poll?id=' + encodeURIComponent(me.id), {}, 2000);
            if (poll && poll.accepted && poll.accepted.opponent) {
                stopDuel1v1RematchPoll();
                toast('⚔️ Revanche aceita! Entrando na Arena...', '#69f0ae');
                startOnlineDuel(poll.accepted.opponent, poll.accepted.matchId);
                return;
            }
            const boxId = inResult ? 'duelResultRematchBox' : 'goRematchBox';
            const box = document.getElementById(boxId);
            if (poll && poll.declined && box) {
                box.style.display = 'block';
                box.innerHTML = '❌ O oponente recusou o convite de revanche.';
                return;
            }
            if (poll && poll.incoming && box) {
                const inv = poll.incoming;
                if (box.dataset.invId !== inv.id) {
                    box.dataset.invId = inv.id;
                    box.style.display = 'block';
                    box.innerHTML = `⚔️ <b>${escapeHtml(inv.fromName || 'Rival')}</b> convidou para uma <b>REVANCHE</b>!<div style="margin-top:6px;display:flex;gap:6px;justify-content:center"><button type="button" class="btn-primary" style="padding:5px 12px;font-size:11px;background:linear-gradient(180deg,#22c55e,#15803d)" onclick="stopDuel1v1RematchPoll();respondDuelInvite('${escapeHtml(inv.id)}', true)">✅ Aceitar</button><button type="button" class="btn-secondary" style="padding:5px 10px;font-size:11px" onclick="respondDuelInvite('${escapeHtml(inv.id)}', false);document.getElementById('${boxId}').style.display='none';document.getElementById('${boxId}').dataset.invId='';">❌ Recusar</button></div>`;
                }
            }
        } catch (e) {}
    }, 1400);
}

async function request1v1DuelRematch(boxId) {
    const rival = state.lastDuelRival;
    if (!rival || !rival.id) { toast('Rival não encontrado para revanche.', '#ff6b6b'); return; }
    const me = getMyOnlineProfile();
    const box = document.getElementById(boxId || 'goRematchBox');
    if (box) {
        box.style.display = 'block';
        box.innerHTML = `⏳ Convite de revanche enviado para <b>${escapeHtml(rival.name || 'Rival')}</b>! Aguardando ele aceitar...`;
    }
    startDuel1v1RematchPoll();
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/challenge', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fromId: me.id, fromName: me.name, fromPower: me.power, toId: rival.id })
        }, 3000);
        if (res && res.ok) {
            toast(`⚔️ Convite de revanche enviado para ${rival.name}!`, '#ffd54f');
        } else if (box) {
            box.innerHTML = '❌ Não foi possível enviar o convite de revanche.';
        }
    } catch (e) {
        if (box) box.innerHTML = '❌ Erro de conexão ao enviar convite de revanche.';
    }
}

function respondDuelInvite(inviteId, accept) {
    fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: getPlayerUniqueId(), inviteId, accept })
    }, 3000).then(res => {
        if (res && res.ok && accept && res.opponent && res.matchId) {
            startOnlineDuel(res.opponent, res.matchId);
        }
    }).catch(() => {});
}

/* ============================================================
   MASMORRA EM GRUPO (3 JOGADORES • 20 ONDAS)
   ============================================================ */
let myDungeonRoom = null;
let myDungeonDifficulty = 'normal';
let dungeonPollTimer = null;
let dungeonSyncTimer = null;
let dungeonReadyTimer = null;
let dungeonCountdownTimer = null;
let dungeonPendingActions = [];
let dungeonLastSeq = 0;

function stopDungeonTimers() {
    if (dungeonPollTimer) { clearInterval(dungeonPollTimer); dungeonPollTimer = null; }
    if (dungeonSyncTimer) { clearInterval(dungeonSyncTimer); dungeonSyncTimer = null; }
    if (dungeonReadyTimer) { clearInterval(dungeonReadyTimer); dungeonReadyTimer = null; }
    if (dungeonCountdownTimer) { clearInterval(dungeonCountdownTimer); dungeonCountdownTimer = null; }
}

function getDungeonAliveCount() {
    const allies = state.enemies.filter(e => e.isDungeonAlly && e.hp > 0).length;
    const selfAlive = (state.player && state.player.hp > 0) ? 1 : 0;
    return allies + selfAlive;
}

function enterDungeonBattle(room) {
    clearBattle3DScene();
    stopDungeonTimers();
    closeModal('onlineModal');
    closeModal('modePicker');
    closeModal('duelResultModal');
    Audio.stopMusic();
    const diff = room.difficulty === 'epic' ? 'epic' : 'normal';
    runLoadingScreen(`MASMORRA ${diff === 'epic' ? 'ÉPICA' : 'NORMAL'} • ONDA 1/20...`, 1200, () => {
        document.getElementById('game').classList.add('in-battle');
        document.getElementById('game').classList.remove('spectating');
        document.getElementById('dailyBossHud').style.display = 'none';
        state.mode = 'dungeon';
        state.phase = 1;
        state.dungeonRoomId = room.id;
        state.dungeonIsLeader = (room.leaderId === getPlayerUniqueId());
        state.dungeonDiff = diff;
        state.dungeonWave = 1;
        state.dungeonChestsGranted = 0;
        state.dungeonXpEarned = 0;
        state.dungeonRewardEligible = isDungeonDailyRewardAvailable();
        state.dungeonPendingDamage = 0;
        state.dungeonSpectating = false;
        state.gameOver = false;
        state.gameStarted = true;
        state.transitioning = false;
        state.phaseInProgress = true;
        state.enemies = [];
        state.projectiles = [];
        state.enemyProjectiles = [];
        state.fx = [];
        state.traps = [];
        state.particles = [];
        state.ghosts = [];
        dungeonPendingActions = [];
        dungeonLastSeq = 0;
        state.player = createPlayer(save.cls);
        const myId = getPlayerUniqueId();
        const members = room.members || [];
        const myIdx = Math.max(0, members.findIndex(m => m.id === myId));
        state.player.x = -240;
        state.player.y = (myIdx - 1) * 90;
        state.camera.x = 0;
        state.camera.y = 0;
        members.forEach((m, idx) => {
            if (m.id === myId) return;
            const ally = createEnemy('skeleton', -240, (idx - 1) * 90, m.level || 1);
            ally.isDungeonAlly = true;
            ally.allyId = m.id;
            ally.name = m.name || 'Aliado';
            ally.rivalCls = m.cls || 'tank';
            ally.rivalSkin = m.equippedSkin || 'default';
            ally.rivalGender = m.gender || 'male';
            ally.rivalMount = m.equippedMount || null;
            ally.rivalWing = m.equippedWing || null;
            ally.hp = Math.max(5000, (m.power || 50000) * 1.2);
            ally.maxHp = ally.hp;
            ally.r = 22;
            ally.facing = 0;
            state.enemies.push(ally);
        });
        spawnDungeonWaveBoss(1, diff);
        buildAbilities();
        updateHUD();
        Audio.startMusic();
        startDungeonReadyFlow(room.id);
    });
}

function startDungeonReadyFlow(roomId) {
    state.arenaGathering = true;
    state.arenaCountdown = 5;
    const pollReady = async () => {
        try {
            const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/ready', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomId, playerId: getPlayerUniqueId() })
            }, 2500);
            if (!res || !res.ok) return;
            _unreadFriendIds = Array.isArray(res.unreadFriendIds) ? res.unreadFriendIds : [];
            const totalUnread = Number(res.unreadMessageTotal || 0);
            const fDot = document.getElementById('lobbyFriendsDot');
            if (fDot) fDot.style.display = totalUnread > 0 ? 'block' : 'none';
            if (totalUnread > _lastUnreadFriendMsgTotal) {
                try { if (Audio && Audio.sfx && Audio.sfx.message) Audio.sfx.message(); } catch (e) {}
                if (document.getElementById('friendsModal')?.classList.contains('show')) {
                    if (_activeDmFriendId) loadFriendDm(_activeDmFriendId);
                    else renderOnlineFriends();
                }
            }
            _lastUnreadFriendMsgTotal = totalUnread;
            if (!res.allReady) return;
            if (dungeonReadyTimer) { clearInterval(dungeonReadyTimer); dungeonReadyTimer = null; }
            const goAt = Date.now() + Math.max(0, Math.min(5000, Number(res.remainingMs ?? 5000)));
            const tick = () => {
                const rem = Math.max(0, goAt - Date.now());
                const sec = Math.ceil(rem / 1000);
                state.arenaCountdown = sec;
                if (rem <= 0) {
                    if (dungeonCountdownTimer) { clearInterval(dungeonCountdownTimer); dungeonCountdownTimer = null; }
                    state.arenaGathering = false;
                    state.arenaCountdown = 0;
                    startDungeonSyncLoop(roomId);
                }
            };
            tick();
            dungeonCountdownTimer = setInterval(tick, 120);
        } catch (e) {}
    };
    pollReady();
    dungeonReadyTimer = setInterval(pollReady, 550);
}

let _dungeonSyncBusy = false;
let _dungeonSyncQueued = false;

function flushDungeonSync() {
    if (state.mode !== 'dungeon' || !state.dungeonRoomId) return;
    if (_dungeonSyncBusy) { _dungeonSyncQueued = true; return; }
    _dungeonSyncBusy = true;
    _dungeonSyncQueued = false;
    const p = state.player;
    const dmgOut = Math.round(state.dungeonPendingDamage || 0);
    state.dungeonPendingDamage = 0;
    const acts = dungeonPendingActions.splice(0, 10);
    const curBoss = state.enemies.find(e => e.isDungeonBoss);
    const bossPayload = (state.dungeonIsLeader && curBoss)
        ? { x: curBoss.x, y: curBoss.y, vx: curBoss.vx || 0, vy: curBoss.vy || 0, facing: curBoss.facing || 0 }
        : null;
    fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            roomId: state.dungeonRoomId,
            playerId: getPlayerUniqueId(),
            x: p ? p.x : 0, y: p ? p.y : 0,
            vx: p ? (p.vx || 0) : 0, vy: p ? (p.vy || 0) : 0,
            facing: p ? (p.facing || 0) : 0,
            walkAnim: p ? (p.walkAnim || 0) : 0,
            atkAnim: p ? (p.atkAnim || 0) : 0,
            hp: p ? Math.max(0, p.hp) : 0,
            maxHp: p ? p.hpMax : 1,
            dead: !p || p.hp <= 0,
            damageDealt: dmgOut,
            wave: state.dungeonWave || 1,
            bossState: bossPayload,
            actions: acts,
            sinceSeq: dungeonLastSeq
        })
    }, 2200).then(res => {
        _dungeonSyncBusy = false;
        if (!res || !res.ok || state.mode !== 'dungeon') {
            if (_dungeonSyncQueued) { _dungeonSyncQueued = false; flushDungeonSync(); }
            return;
        }
        if (typeof res.isLeader === 'boolean') state.dungeonIsLeader = res.isLeader;
        if (res.lastSeq) dungeonLastSeq = res.lastSeq;
        const alliesMap = res.allies || {};
        for (const en of state.enemies) {
            if (en.isDungeonAlly && alliesMap[en.allyId]) {
                en._remoteState = alliesMap[en.allyId];
                en._remoteRecvAt = Date.now();
            }
        }
        const chestsEarned = Number(res.chestsEarned || 0);
        if (chestsEarned > (state.dungeonChestsGranted || 0)) {
            const prev = state.dungeonChestsGranted || 0;
            const gained = chestsEarned - prev;
            state.dungeonChestsGranted = chestsEarned;
            if (state.dungeonRewardEligible) {
                save.dungeonDailyDate = getTodayStr();
                if (!save.dungeonChests) save.dungeonChests = { normal: 0, epic: 0 };
                const key = state.dungeonDiff === 'epic' ? 'epic' : 'normal';
                save.dungeonChests[key] = (save.dungeonChests[key] || 0) + gained;
                const mult = isDungeonXpBoostActive() ? 2 : 1;
                const xpPer = (key === 'epic' ? 20000 : 10000) * mult;
                state.dungeonXpEarned = (state.dungeonXpEarned || 0) + xpPer * gained;
                updateHUD();
                persist();
                toast(`🎁 +${gained} Baú ${key==='epic'?'Épico':'Normal'} (${chestsEarned}/20) na Mochila! (${xpPer.toLocaleString('pt-BR')} XP ao abrir)`, '#fbbf24');
            } else {
                toast('🤝 Boss derrotado! (Modo Ajuda — recompensa diária já resgatada hoje)', '#7ce8ff');
            }
        }
        if (res.finished) {
            finishDungeonRun(!!res.victory);
            return;
        }
        const srvWave = Number(res.wave || 1);
        if (srvWave !== (state.dungeonWave || 1) || !state.enemies.find(e => e.isDungeonBoss)) {
            state.dungeonWave = srvWave;
            spawnDungeonWaveBoss(state.dungeonWave, state.dungeonDiff);
        }
        const boss = state.enemies.find(e => e.isDungeonBoss);
        if (boss) {
            if (typeof res.bossHp === 'number') {
                boss.maxHp = Number(res.bossMaxHp || boss.maxHp);
                boss.hp = Math.max(1, Number(res.bossHp));
            }
            if (!state.dungeonIsLeader && res.bossState) {
                boss._remoteBossState = res.bossState;
                boss._remoteBossAt = Date.now();
            }
        }
        if (_dungeonSyncQueued || (state.dungeonPendingDamage || 0) > 0) {
            _dungeonSyncQueued = false;
            flushDungeonSync();
        }
    }).catch(() => {
        _dungeonSyncBusy = false;
        if (_dungeonSyncQueued) { _dungeonSyncQueued = false; }
    });
}

function startDungeonSyncLoop(roomId) {
    if (dungeonSyncTimer) clearInterval(dungeonSyncTimer);
    dungeonSyncTimer = setInterval(flushDungeonSync, 65);
}

function finishDungeonRun(victory) {
    if (state.transitioning) return;
    state.transitioning = true;
    stopDungeonTimers();
    state.dungeonSpectating = false;
    document.getElementById('game').classList.remove('spectating');
    document.getElementById('stun-vignette').classList.remove('show');
    if (victory) {
        Audio.sfx.phaseComplete();
        showWave('🏆 MASMORRA 20/20 CONCLUÍDA!');
    } else {
        Audio.sfx.gameOver();
        showWave('💀 GRUPO DERROTADO NA MASMORRA!');
    }
    const chests = state.dungeonChestsGranted || 0;
    const waveReached = state.dungeonWave || 1;
    const diffLabel = state.dungeonDiff === 'epic' ? 'Épica 🔥' : 'Normal 🛡️';
    setTimeout(() => {
        state.gameStarted = false;
        state.gameOver = true;
        Audio.stopMusic();
        const title = document.getElementById('duelResultTitle');
        const body = document.getElementById('duelResultBody');
        const rBox = document.getElementById('duelResultRematchBox');
        const acts = document.getElementById('duelResultActions');
        if (title) {
            title.textContent = victory ? '🏆 MASMORRA CONCLUÍDA!' : '💀 FIM DA MASMORRA';
            title.style.color = victory ? '#fbbf24' : '#f87171';
        }
        if (body) {
            const xpTot = state.dungeonXpEarned || 0;
            const rewHtml = state.dungeonRewardEligible
                ? `🎁 Baús ganhos (já na Mochila): <b>${chests}x Baú ${state.dungeonDiff === 'epic' ? 'Épico' : 'Normal'}</b><br>✨ XP nos Baús (ganha ao abrir na Mochila): <b style="color:#93c5fd">+${xpTot.toLocaleString('pt-BR')} XP</b>`
                : `🤝 <b>Modo Ajuda:</b> recompensa diária já resgatada hoje (nenhum baú ou XP ganho).`;
            body.innerHTML = `${victory ? 'Parabéns! O grupo derrotou todos os <b>20 chefões</b>!' : `O grupo caiu na <b>Onda ${waveReached}/20</b>.`}<br>Modo: <b>${diffLabel}</b><br><br>${rewHtml}`;
        }
        if (rBox) { rBox.style.display = 'none'; rBox.innerHTML = ''; }
        if (acts) {
            acts.innerHTML = `
                <button type="button" class="btn-primary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();openEquipFromLobby();">🎒 Abrir Mochila</button>
                <button type="button" class="btn-secondary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();">Lobby</button>
            `;
        }
        myDungeonRoom = null;
        openModal('duelResultModal');
    }, 1500);
}

/* ============================================================
   SANTUÁRIO ONLINE (MINI MUNDO ABERTO)
   ============================================================ */
let sanctuarySyncTimer = null;
let _sanctuarySyncBusy = false;

function spawnSingleSanctuaryMob(zone) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 40 + Math.random() * (zone.r - 75);
    const mx = zone.x + Math.cos(ang) * rad;
    const my = zone.y + Math.sin(ang) * rad;
    const type = zone.id === 'red' ? 'boss' : (zone.id === 'purple' ? 'orc' : 'skeleton');
    const m = createEnemy(type, mx, my, 10);
    m.isSanctuaryMob = true;
    m.sancZone = zone;
    m.sancTier = zone.id;
    m.sancDrop = zone.drop;
    m.sancGem = zone.gem;
    m.homeX = mx;
    m.homeY = my;
    m.hp = zone.hp;
    m.maxHp = zone.hp;
    m.dmg = zone.dmg;
    m.speed = zone.speed;
    m.r = zone.mobR;
    m.color = zone.color;
    m.body = zone.color;
    m.xp = 0;
    m.ranged = false;
    m.summonCd = 9999;
    state.enemies.push(m);
}

function handleSanctuaryMobKill(e) {
    const kills = getSanctuaryKillsToday();
    if (kills < 50) {
        save.sanctuaryDailyDate = getTodayStr();
        save.sanctuaryDailyKills = kills + 1;
        const qty = e.sancDrop || 1;
        save.diamonds = (save.diamonds || 0) + qty;
        const gObj = { white: qty, green: qty, yellow: qty, red: qty };
        addGems(gObj);
        persist();
        updateHUD();
        floatText(e.x, e.y - 44, `+${qty}💎 +${qty} de cada pedra`, '#fbbf24');
        toast(`⛩️ Abate ${save.sanctuaryDailyKills}/50 hoje • +${qty}💎 e +${qty} de cada pedra!`, '#86efac');
    } else {
        toast('⚠️ Limite de 50 monstros/dia no Santuário atingido!', '#fbbf24');
    }
    const z = e.sancZone;
    if (z) {
        setTimeout(() => {
            if (state.mode === 'sanctuary' && state.gameStarted) spawnSingleSanctuaryMob(z);
        }, 8000);
    }
}

function enterSanctuary() {
    clearBattle3DScene();
    closeModal('onlineModal');
    closeModal('modePicker');
    Audio.stopMusic();
    runLoadingScreen('ENTRANDO NO SANTUÁRIO...', 1000, () => {
        document.getElementById('game').classList.add('in-battle');
        document.getElementById('dailyBossHud').style.display = 'none';
        const chatHud = document.getElementById('sanctuaryChatHud');
        if (chatHud) chatHud.style.display = 'flex';
        state.mode = 'sanctuary';
        state.phase = 1;
        state.sanctuaryOthers = [];
        state.gameOver = false;
        state.gameStarted = true;
        state.transitioning = false;
        state.phaseInProgress = true;
        state.enemies = [];
        state.projectiles = [];
        state.enemyProjectiles = [];
        state.fx = [];
        state.traps = [];
        state.particles = [];
        state.ghosts = [];
        state.player = createPlayer(save.cls);
        state.player.x = 0;
        state.player.y = 0;
        state.camera.x = 0;
        state.camera.y = 0;
        for (const z of SANCTUARY_ZONES) {
            for (let i = 0; i < z.count; i++) spawnSingleSanctuaryMob(z);
        }
        buildAbilities();
        updateHUD();
        Audio.startMusic();
        showWave('⛩️ SANTUÁRIO ONLINE');
        startSanctuarySync();
    });
}

function leaveSanctuary() {
    if (sanctuarySyncTimer) { clearTimeout(sanctuarySyncTimer); sanctuarySyncTimer = null; }
    const chatHud = document.getElementById('sanctuaryChatHud');
    if (chatHud) chatHud.style.display = 'none';
    if (state.mode === 'sanctuary') {
        state.sanctuaryOthers = [];
        fetch(PAYMENT_API_URL + '/online/sanctuary/leave', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            keepalive: true,
            body: JSON.stringify({ id: getPlayerUniqueId() })
        }).catch(() => {});
    }
}

let _sanctuaryChatTs = 0;

function startSanctuarySync() {
    if (sanctuarySyncTimer) { clearTimeout(sanctuarySyncTimer); sanctuarySyncTimer = null; }
    _sanctuaryChatTs = 0;
    const doSync = () => {
        if (state.mode !== 'sanctuary' || !state.gameStarted) return;
        const tStart = Date.now();
        const p = state.player;
        fetchJsonTimeout(PAYMENT_API_URL + '/online/sanctuary/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: getPlayerUniqueId(),
                name: save.charName || save.playerName || 'Herói',
                cls: save.cls || 'tank',
                level: save.level || 1,
                power: calcPlayerPower(),
                equippedSkin: save.equippedSkin || 'default',
                equippedMount: save.equippedMount || null,
                equippedWing: save.equippedWing || null,
                gender: save.gender || 'male',
                x: p ? Math.round(p.x) : 0, y: p ? Math.round(p.y) : 0,
                vx: p ? Math.round(p.vx || 0) : 0, vy: p ? Math.round(p.vy || 0) : 0,
                facing: p ? Number((p.facing || 0).toFixed(2)) : 0,
                walkAnim: p ? Number((p.walkAnim || 0).toFixed(2)) : 0,
                atkAnim: p ? Number((p.atkAnim || 0).toFixed(2)) : 0,
                chatTs: _sanctuaryChatTs
            })
        }, 2500).then(res => {
            if (state.mode !== 'sanctuary' || !state.gameStarted) return;
            if (res && res.ok) {
                const prevMap = new Map((state.sanctuaryOthers || []).map(o => [o.id, o]));
                const nowMs = Date.now();
                state.sanctuaryOthers = (res.others || []).map(op => {
                    const old = prevMap.get(op.id);
                    if (old) { op._sx = old._sx; op._sy = old._sy; }
                    op._recvAt = nowMs;
                    return op;
                });
                if (res.chatTs) _sanctuaryChatTs = res.chatTs;
                if (Array.isArray(res.chat)) {
                    const msgBox = document.getElementById('sanctuaryChatMsgs');
                    if (msgBox) {
                        msgBox.innerHTML = res.chat.slice(-10).map(m => `<div><b style="color:#7ce8ff">${String(m.name||'').replace(/</g,'&lt;')}:</b> ${String(m.text||'').replace(/</g,'&lt;')}</div>`).join('');
                        msgBox.scrollTop = msgBox.scrollHeight;
                    }
                }
            }
            const wait = Math.max(25, 65 - (Date.now() - tStart));
            sanctuarySyncTimer = setTimeout(doSync, wait);
        }).catch(() => {
            if (state.mode === 'sanctuary' && state.gameStarted) {
                sanctuarySyncTimer = setTimeout(doSync, 150);
            }
        });
    };
    doSync();
}

/* ============================================================
   ARENA 3V3 - MATCHMAKING E SALAS
   ============================================================ */
let currentArenaRoom = null;
let arenaRoomPollTimer = null;
let arenaQueueCount = 0;
let arenaReadyTimer = null;
let arenaResultPollTimer = null;

function startArenaReadySync() {
    stopArenaReadySync();
    const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
    const meId = getPlayerUniqueId();
    const startedAt = Date.now();
    const ping = async () => {
        if (!state.gameStarted || state.mode !== 'brawl' || !state.arenaGathering) {
            stopArenaReadySync();
            return;
        }
        try {
            if (roomId) {
                const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/ready', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ roomId, playerId: meId })
                }, 1800);
                if (res && res.ok) {
                    state.arenaGatherInfo = { active: res.activeCount || 1, total: res.totalCount || 1 };
                    if (res.allReady) {
                        state.arenaGathering = false;
                        state.arenaCountdown = (typeof res.remainingMs === 'number') ? Math.max(0.2, Math.min(5.0, res.remainingMs / 1000)) : 5.0;
                        stopArenaReadySync();
                        return;
                    }
                }
            }
        } catch (e) {}
        if (Date.now() - startedAt >= 3000) {
            state.arenaGathering = false;
            state.arenaCountdown = 5.0;
            stopArenaReadySync();
        }
    };
    ping();
    arenaReadyTimer = setInterval(ping, 600);
}

function stopArenaReadySync() {
    if (arenaReadyTimer) { clearInterval(arenaReadyTimer); arenaReadyTimer = null; }
}

function stopArenaResultPoll() {
    if (arenaResultPollTimer) { clearInterval(arenaResultPollTimer); arenaResultPollTimer = null; }
}

function startArenaResultPoll() {
    stopArenaResultPoll();
    const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
    if (!roomId) return;
    const me = getMyOnlineProfile();
    arenaResultPollTimer = setInterval(async () => {
        if (!document.getElementById('duelResultModal')?.classList.contains('show')) {
            stopArenaResultPoll();
            return;
        }
        try {
            const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/room/' + encodeURIComponent(roomId), {}, 2000);
            if (!res || !res.ok || !res.room) return;
            currentArenaRoom = res.room;
            const rBox = document.getElementById('duelResultRematchBox');
            if (res.room.lastLeft && res.room.lastLeft.id !== me.id && (Date.now() - res.room.lastLeft.ts < 15000)) {
                if (rBox) {
                    rBox.style.display = 'block';
                    rBox.innerHTML = `🚪 <b>${escapeHtml(res.room.lastLeft.name)}</b> saiu da arena.`;
                }
            }
            const rm = res.room.rematch;
            if (rm) {
                if (rm.ready) {
                    stopArenaResultPoll();
                    if (state.lastArenaMatchData) {
                        launchArena3v3Match(state.lastArenaMatchData, false);
                    } else {
                        closeModal('duelResultModal');
                        startArena3v3Matchmaking(false);
                    }
                    return;
                }
                if (rm.fromId !== me.id && rBox) {
                    rBox.style.display = 'block';
                    rBox.innerHTML = `⚔️ <b>${escapeHtml(rm.fromName)}</b> está convidando para uma <b>REVANCHE</b>!<div style="margin-top:6px"><button type="button" class="btn-primary" style="padding:5px 12px;font-size:11px" onclick="acceptArenaRematch()">✅ Aceitar Revanche</button></div>`;
                }
            }
        } catch (e) {}
    }, 1500);
}

async function startArena3v3Matchmaking(silent) {
    if (!requireInternetConnection()) return;
    const me = getMyOnlineProfile();
    const members = (currentArenaRoom && Array.isArray(currentArenaRoom.members) && currentArenaRoom.members.length)
        ? currentArenaRoom.members : [me];
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/matchmake', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: currentArenaRoom ? currentArenaRoom.id : '', members })
        }, 3000);
        if (!res || !res.ok) {
            toast((res && res.error) || 'Erro ao entrar na fila 3v3.', '#ff6b6b');
            return;
        }
        if (res.room) currentArenaRoom = res.room;
        arenaQueueCount = res.queueCount || members.length;
        if (res.matched && res.matchData) {
            launchArena3v3Match(res.matchData, silent);
        } else {
            renderArenaRoomUI();
            if (arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
            arenaRoomPollTimer = setInterval(pollArenaRoomState, 2000);
            toast(`🔍 Na fila 3v3 (${arenaQueueCount}/6 jogadores reais)...`, '#7ce8ff');
        }
    } catch (e) {
        toast('Sem conexão com o servidor para parear jogadores reais.', '#ff6b6b');
    }
}

async function requestArenaRematch() {
    const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
    const me = getMyOnlineProfile();
    const rBox = document.getElementById('duelResultRematchBox');
    if (!roomId) {
        stopArenaResultPoll();
        closeModal('duelResultModal');
        if (state.lastArenaMatchData) launchArena3v3Match(state.lastArenaMatchData, false);
        else startArena3v3Matchmaking(false);
        return;
    }
    if (rBox) {
        rBox.style.display = 'block';
        rBox.innerHTML = '⚔️ Convite de revanche enviado! Aguardando resposta...';
    }
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/rematch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId, playerId: me.id, playerName: me.name, action: 'invite' })
        }, 2500);
        if (res && res.rematch && res.rematch.ready) {
            stopArenaResultPoll();
            if (state.lastArenaMatchData) launchArena3v3Match(state.lastArenaMatchData, false);
            else startArena3v3Matchmaking(false);
        }
    } catch (e) {
        toast('Erro ao enviar convite de revanche.', '#ff6b6b');
    }
}

async function acceptArenaRematch() {
    const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
    const me = getMyOnlineProfile();
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/rematch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId, playerId: me.id, playerName: me.name, action: 'accept' })
        }, 2500);
        if (res && res.rematch && res.rematch.ready) {
            stopArenaResultPoll();
            if (state.lastArenaMatchData) launchArena3v3Match(state.lastArenaMatchData, false);
            else startArena3v3Matchmaking(false);
        }
    } catch (e) {
        toast('Erro ao aceitar revanche.', '#ff6b6b');
    }
}

async function leaveArenaFromResult() {
    stopArenaResultPoll();
    stopArenaReadySync();
    const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
    const me = getMyOnlineProfile();
    if (roomId) {
        try {
            await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/rematch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomId, playerId: me.id, playerName: me.name, action: 'leave' })
            }, 2000);
        } catch (e) {}
    }
    currentArenaRoom = null;
    state.arenaRoomId = '';
    closeModal('duelResultModal');
    returnToLobbyFromDeath();
}

function enterBattleArena() {
    startArena3v3Matchmaking(false);
}

async function cancelArena3v3Search() {
    if (!currentArenaRoom) return;
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/cancel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: currentArenaRoom.id })
        }, 2500);
        if (res && res.room) currentArenaRoom = res.room;
        else currentArenaRoom.status = 'waiting';
    } catch (e) {
        currentArenaRoom.status = 'waiting';
    }
    renderArenaRoomUI();
    toast('Busca cancelada.', '#ffd54f');
}

async function openArenaRoom() {
    if (!requireInternetConnection()) return;
    closeModal('onlineModal');
    openModal('arenaRoomModal');
    const me = getMyOnlineProfile();
    currentArenaRoom = { id: 'ARENA-' + Math.floor(1000 + Math.random() * 9000), leaderId: me.id, status: 'waiting', members: [me] };
    arenaQueueCount = 0;
    renderArenaRoomUI();
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ player: me })
        }, 3000);
        if (res && res.ok && res.room) {
            currentArenaRoom = res.room;
            renderArenaRoomUI();
        }
    } catch (e) {}
    if (arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
    arenaRoomPollTimer = setInterval(pollArenaRoomState, 2000);
}

async function pollArenaRoomState() {
    if (!currentArenaRoom || !document.getElementById('arenaRoomModal')?.classList.contains('show')) return;
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/room/' + encodeURIComponent(currentArenaRoom.id), {}, 2500);
        if (res && res.ok && res.room) {
            currentArenaRoom = res.room;
            arenaQueueCount = res.queueCount || 0;
            renderArenaRoomUI();
            if (res.room.status === 'matched' && res.room.matchData) {
                launchArena3v3Match(res.room.matchData, false);
            }
        }
    } catch (e) {}
}

async function joinArenaRoomByCode(code) {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) { toast('Digite o ID da sala (ex: ARENA-1234)', '#ff6b6b'); return; }
    const me = getMyOnlineProfile();
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: cleanCode, player: me })
        }, 3000);
        if (res && res.ok && res.room) {
            currentArenaRoom = res.room;
            closeModal('onlineModal');
            openModal('arenaRoomModal');
            renderArenaRoomUI();
            if (arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
            arenaRoomPollTimer = setInterval(pollArenaRoomState, 2500);
            toast('Entrou na sala ' + res.room.id + '!', '#8bd48b');
        } else {
            toast((res && res.error) || 'Não foi possível entrar na sala.', '#ff6b6b');
        }
    } catch (e) {
        toast('Erro ao conectar na sala.', '#ff6b6b');
    }
}

function joinArenaRoomByInput() {
    const inp = document.getElementById('arenaJoinCodeInput');
    if (inp) joinArenaRoomByCode(inp.value);
}

function joinArenaRoomFromChat(roomId) {
    setOnlineChatKeyboardOpen(false);
    setOnlineChatPortrait(false);
    joinArenaRoomByCode(roomId);
}

async function inviteArenaInGlobalChat() {
    if (!currentArenaRoom) return;
    const me = getMyOnlineProfile();
    const msg = `⚔️ [SALA ${currentArenaRoom.id}] ${me.name} convidou para formar Trio 3v3! (⚡${(me.power||0).toLocaleString('pt-BR')})`;
    onlineChatCache.push({ name: me.name, text: msg, ts: Date.now() });
    try {
        await fetchJsonTimeout(PAYMENT_API_URL + '/online/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: me.name, text: msg })
        }, 2500);
    } catch (e) {}
    toast('📢 Convite enviado no Chat Global com ID ' + currentArenaRoom.id + '!', '#7ce8ff');
}

async function leaveArenaRoom() {
    if (arenaRoomPollTimer) { clearInterval(arenaRoomPollTimer); arenaRoomPollTimer = null; }
    if (currentArenaRoom) {
        try {
            await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/leave', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomId: currentArenaRoom.id, playerId: getPlayerUniqueId() })
            }, 2000);
        } catch (e) {}
        currentArenaRoom = null;
    }
    closeModal('arenaRoomModal');
}

/* ============================================================
   MASMORRA - SALAS E CONVITES
   ============================================================ */
async function pairDungeonGroup() {
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/pair', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ player: getMyOnlineProfile(), difficulty: myDungeonDifficulty })
        }, 4000);
        if (res && res.ok && res.room) {
            myDungeonRoom = res.room;
            startDungeonRoomPoll();
            renderDungeonLobby();
            if (res.paired) {
                toast(`🔍 Pareado no grupo ${res.room.id} (${(res.room.members||[]).length}/3)!`, '#8bd48b');
            } else {
                toast(`🔍 Grupo ${res.room.id} aberto na fila! Aguardando aliados...`, '#7ce8ff');
            }
        }
    } catch (e) { toast('Erro ao parear grupo da Masmorra.', '#ff6b6b'); }
}

async function createDungeonRoom() {
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ player: getMyOnlineProfile(), difficulty: myDungeonDifficulty })
        }, 4000);
        if (res && res.ok && res.room) {
            myDungeonRoom = res.room;
            startDungeonRoomPoll();
            renderDungeonLobby();
            toast(`🏰 Grupo ${res.room.id} criado! Chame mais 2 jogadores.`, '#7ce8ff');
        }
    } catch (e) { toast('Erro ao criar grupo da Masmorra.', '#ff6b6b'); }
}

async function joinDungeonRoom(roomId) {
    const code = String(roomId || '').trim().toUpperCase();
    if (!code) { toast('Digite o código do grupo!', '#ff6b6b'); return; }
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: code, player: getMyOnlineProfile() })
        }, 4000);
        if (res && res.ok && res.room) {
            myDungeonRoom = res.room;
            startDungeonRoomPoll();
            renderDungeonLobby();
            toast(`🏰 Entrou no grupo ${res.room.id}!`, '#8bd48b');
        } else {
            toast((res && res.error) || 'Não foi possível entrar.', '#ff6b6b');
        }
    } catch (e) { toast('Grupo não encontrado ou cheio (3/3).', '#ff6b6b'); }
}

function joinDungeonRoomByInput() {
    const inp = document.getElementById('dungeonCodeInput');
    if (inp) joinDungeonRoom(inp.value);
}

async function joinDungeonFromChat(roomId) {
    switchOnlineTab('dungeon');
    await joinDungeonRoom(roomId);
}

async function setDungeonDifficulty(diff) {
    if (!myDungeonRoom) return;
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/difficulty', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: myDungeonRoom.id, playerId: getPlayerUniqueId(), difficulty: diff })
        }, 3500);
        if (res && res.ok && res.room) { myDungeonRoom = res.room; renderDungeonLobby(); }
    } catch (e) {}
}

async function inviteDungeonInChat() {
    if (!myDungeonRoom) return;
    const diffTxt = myDungeonRoom.difficulty === 'epic' ? 'ÉPICA 🔥' : 'NORMAL 🛡️';
    const msg = `Venha para a Masmorra ${diffTxt} (20 Ondas)! [MASMORRA ${myDungeonRoom.id}]`;
    try {
        await fetchJsonTimeout(PAYMENT_API_URL + '/online/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: getPlayerUniqueId(), name: save.charName || save.playerName || 'Herói', text: msg })
        }, 3500);
        toast('📢 Convite enviado no Chat Global!', '#8bd48b');
    } catch (e) { toast('Erro ao enviar convite.', '#ff6b6b'); }
}

async function leaveDungeonRoom() {
    if (dungeonPollTimer) { clearInterval(dungeonPollTimer); dungeonPollTimer = null; }
    if (myDungeonRoom) {
        const rid = myDungeonRoom.id;
        myDungeonRoom = null;
        fetch(PAYMENT_API_URL + '/online/dungeon/leave', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: rid, playerId: getPlayerUniqueId() })
        }).catch(() => {});
    }
    renderDungeonLobby();
}

function startDungeonRoomPoll() {
    if (dungeonPollTimer) clearInterval(dungeonPollTimer);
    dungeonPollTimer = setInterval(async () => {
        if (!myDungeonRoom) return;
        try {
            const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/room/' + encodeURIComponent(myDungeonRoom.id), {}, 3000);
            if (res && res.ok && res.room) {
                myDungeonRoom = res.room;
                if (res.room.status === 'playing' && state.mode !== 'dungeon') {
                    clearInterval(dungeonPollTimer); dungeonPollTimer = null;
                    enterDungeonBattle(res.room);
                    return;
                }
                if (document.getElementById('otab-dungeon')?.classList.contains('active')) {
                    if (document.activeElement && document.activeElement.id === 'dungeonRoomChatInput') {
                        const dBox = document.getElementById('dungeonRoomChatMsgs');
                        if (dBox && Array.isArray(res.room.chat)) {
                            dBox.innerHTML = res.room.chat.length ? res.room.chat.map(m => `<div><b style="color:#7ce8ff">${String(m.name||'Herói').replace(/</g,'&lt;')}:</b> ${String(m.text||'').replace(/</g,'&lt;')}</div>`).join('') : '<div style="color:#64748b;font-size:11px">Nenhuma mensagem no grupo ainda.</div>';
                            dBox.scrollTop = dBox.scrollHeight;
                        }
                    } else {
                        renderDungeonLobby();
                    }
                }
            }
        } catch (e) {}
    }, 1500);
}

async function startDungeonGroup() {
    if (!myDungeonRoom) return;
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: myDungeonRoom.id, playerId: getPlayerUniqueId() })
        }, 4000);
        if (res && res.ok && res.room) {
            myDungeonRoom = res.room;
            if (dungeonPollTimer) { clearInterval(dungeonPollTimer); dungeonPollTimer = null; }
            enterDungeonBattle(res.room);
        } else {
            toast((res && res.error) || 'Não foi possível iniciar.', '#ff6b6b');
        }
    } catch (e) { toast('Erro ao iniciar a Masmorra.', '#ff6b6b'); }
}

async function sendDungeonRoomChat() {
    if (!myDungeonRoom) return;
    const inp = document.getElementById('dungeonRoomChatInput');
    if (!inp) return;
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const me = getMyOnlineProfile();
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: myDungeonRoom.id, id: me.id, name: me.name, text })
        }, 3000);
        if (res && res.ok) {
            myDungeonRoom.chat = res.chat || [];
            renderDungeonLobby();
        }
    } catch (e) {}
}

/* ============================================================
   ARENA 3V3 - CHAT E UI
   ============================================================ */
function renderArenaRoomChat(chatList) {
    const box = document.getElementById('arenaRoomChatMsgs');
    if (!box) return;
    const list = Array.isArray(chatList) ? chatList : [];
    const prevLen = Number(box.dataset.count || 0);
    if (list.length === 0) {
        box.innerHTML = '<div style="color:#64748b;font-size:11px">Nenhuma mensagem na sala ainda.</div>';
    } else {
        box.innerHTML = list.map(m => `<div><b style="color:#7ce8ff">${String(m.name||'Herói').replace(/</g,'&lt;')}:</b> ${String(m.text||'').replace(/</g,'&lt;')}</div>`).join('');
    }
    if (list.length !== prevLen) {
        box.dataset.count = String(list.length);
        box.scrollTop = box.scrollHeight;
    }
}

async function sendArenaRoomChat() {
    if (!currentArenaRoom) return;
    const inp = document.getElementById('arenaRoomChatInput');
    if (!inp) return;
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const me = getMyOnlineProfile();
    try {
        const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: currentArenaRoom.id, id: me.id, name: me.name, text })
        }, 3000);
        if (res && res.ok) {
            currentArenaRoom.chat = res.chat || [];
            renderArenaRoomChat(currentArenaRoom.chat);
        }
    } catch (e) {}
}

/* ============================================================
   SANTUÁRIO - CHAT E RECOMPENSAS
   ============================================================ */
let _sanctuaryRewardsOpen = false;

function toggleSanctuaryRewards() {
    _sanctuaryRewardsOpen = !_sanctuaryRewardsOpen;
    const panel = document.getElementById('sanctuaryRewardsPanel');
    if (panel) panel.style.display = _sanctuaryRewardsOpen ? 'flex' : 'none';
}

let _sanctuaryChatHidden = false;

function toggleSanctuaryChat() {
    _sanctuaryChatHidden = !_sanctuaryChatHidden;
    const hud = document.getElementById('sanctuaryChatHud');
    const body = document.getElementById('sanctuaryChatBody');
    const btn = document.getElementById('sanctuaryChatToggleBtn');
    if (body) body.style.display = _sanctuaryChatHidden ? 'none' : 'flex';
    if (btn) btn.textContent = _sanctuaryChatHidden ? '💬 Mostrar Chat' : '🔽 Ocultar';
    if (hud) hud.style.width = _sanctuaryChatHidden ? 'auto' : 'min(92vw,370px)';
}

async function sendSanctuaryChat() {
    const inp = document.getElementById('sanctuaryChatInput');
    if (!inp) return;
    const txt = inp.value.trim();
    if (!txt) return;
    inp.value = '';
    try {
        await fetchJsonTimeout(PAYMENT_API_URL + '/online/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: getPlayerUniqueId(), name: save.charName || save.playerName || 'Herói', text: txt })
        }, 3000);
    } catch (e) {}
}

/* ============================================================
   EXPORTAÇÃO GLOBAL
   ============================================================ */
Object.assign(window, {
    // Torre
    startTowerFloor,
    finishTowerFloor,
    nextTowerFloor,
    returnToTowerFromResult,
    returnToLobbyFromDailyBoss,
    // Arena 3v3
    triggerMLKillEffect,
    spawnSingleBrawlHero,
    finishArena3v3,
    launchArena3v3Match,
    startArenaReadySync,
    stopArenaReadySync,
    startArenaResultPoll,
    stopArenaResultPoll,
    startArena3v3Matchmaking,
    requestArenaRematch,
    acceptArenaRematch,
    leaveArenaFromResult,
    enterBattleArena,
    cancelArena3v3Search,
    openArenaRoom,
    pollArenaRoomState,
    joinArenaRoomByCode,
    joinArenaRoomByInput,
    joinArenaRoomFromChat,
    inviteArenaInGlobalChat,
    leaveArenaRoom,
    renderArenaRoomChat,
    sendArenaRoomChat,
    // Duelo 1v1
    stopDuelTimers,
    flushDuelSync,
    applyRemoteDuelAction,
    startOnlineDuel,
    finishOnlineDuel,
    stopDuel1v1RematchPoll,
    startDuel1v1RematchPoll,
    request1v1DuelRematch,
    respondDuelInvite,
    // Masmorra
    stopDungeonTimers,
    getDungeonAliveCount,
    enterDungeonBattle,
    startDungeonReadyFlow,
    flushDungeonSync,
    startDungeonSyncLoop,
    finishDungeonRun,
    pairDungeonGroup,
    createDungeonRoom,
    joinDungeonRoom,
    joinDungeonRoomByInput,
    joinDungeonFromChat,
    setDungeonDifficulty,
    inviteDungeonInChat,
    leaveDungeonRoom,
    startDungeonRoomPoll,
    startDungeonGroup,
    sendDungeonRoomChat,
    spawnDungeonWaveBoss,
    // Santuário
    spawnSingleSanctuaryMob,
    handleSanctuaryMobKill,
    enterSanctuary,
    leaveSanctuary,
    startSanctuarySync,
    toggleSanctuaryRewards,
    toggleSanctuaryChat,
    sendSanctuaryChat
});