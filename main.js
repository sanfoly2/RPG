/* ============================================================
   MAIN.JS — Inicialização, Exposição Global e Service Worker
   Parte 5/5 do game.js dividido
   ============================================================ */

/* ---------- INICIALIZAÇÃO DO JOGO ---------- */
(function initGame() {
    'use strict';

    // Verifica se todos os módulos foram carregados
    const requiredGlobals = [
        'Audio', 'state', 'save', 'CONFIG', 'MAP_BOUNDS',
        'CLASSES', 'ENEMY_TYPES', 'SKINS', 'MOUNTS', 'WINGS',
        'TIERS', 'SHOP_CATALOG', 'ATTR_GEMS'
    ];

    const missing = requiredGlobals.filter(g => typeof window[g] === 'undefined');
    if (missing.length > 0) {
        console.warn('[Main] Módulos ausentes:', missing);
    }

    // Inicializa áudio no primeiro gesto do usuário
    function initAudioOnGesture() {
        if (typeof Audio !== 'undefined' && Audio.init) {
            Audio.init();
        }
        if (typeof Audio !== 'undefined' && Audio.resume) {
            Audio.resume();
        }
        window.removeEventListener('pointerdown', initAudioOnGesture);
        window.removeEventListener('keydown', initAudioOnGesture);
        window.removeEventListener('touchstart', initAudioOnGesture);
    }

    window.addEventListener('pointerdown', initAudioOnGesture, { passive: true });
    window.addEventListener('keydown', initAudioOnGesture, { passive: true });
    window.addEventListener('touchstart', initAudioOnGesture, { passive: true });

    // Aplica configurações salvas ao iniciar
    function applySavedSettings() {
        if (typeof save === 'undefined') return;

        if (typeof Audio !== 'undefined') {
            if (Audio.setMuted) Audio.setMuted(!!save.muted);
            if (Audio.setVolume) Audio.setVolume(save.volume || 0.7);
        }

        if (typeof applyHudOpacity === 'function') {
            setTimeout(applyHudOpacity, 100);
        }

        if (typeof syncCfgPills === 'function') {
            syncCfgPills();
        }
    }

    // Carrega save do usuário anterior
    function loadPreviousUser() {
        try {
            const lastUser = localStorage.getItem('epicos_last_user');
            if (lastUser && typeof loadUserSave === 'function') {
                const accounts = typeof loadAccounts === 'function' ? loadAccounts() : {};
                if (accounts[lastUser]) {
                    if (typeof save !== 'undefined') {
                        Object.assign(save, loadUserSave(lastUser));
                    }
                    applySavedSettings();
                    return true;
                }
            }
        } catch (e) {
            console.warn('[Main] Erro ao carregar usuário anterior:', e);
        }
        return false;
    }

    // Inicia o splash screen
    function startSplash() {
        if (typeof runLoadingScreen !== 'function') return;

        runLoadingScreen('APRESENTA', CONFIG.splashDuration, () => {
            try {
                if (typeof Audio !== 'undefined' && Audio.sfx && Audio.sfx.splash) {
                    Audio.sfx.splash();
                }
            } catch (e) {}

            if (typeof splashDone === 'function') {
                splashDone();
            }
        }, { cls: 'all', includeSkillsAndMobs: true });
    }

    // Pré-carrega assets essenciais
    function preloadEssentialAssets() {
        try {
            if (typeof preloadArcherBase === 'function') preloadArcherBase();
            if (typeof preloadWarriorBase === 'function') preloadWarriorBase();
            if (typeof preloadMageBase === 'function') preloadMageBase();
            if (typeof loadLobbyBgFromGLB === 'function') loadLobbyBgFromGLB();
            if (typeof initArcherPreview3D === 'function') initArcherPreview3D();
        } catch (e) {
            console.warn('[Main] Erro ao pré-carregar assets:', e);
        }
    }

    // Hidrata ícones estáticos do HTML
    function hydrateStaticIcons() {
        if (typeof diaIconSVG !== 'function') return;

        const set = (id, html) => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = html;
        };

        set('shopDiaIco', diaIconSVG(14));
        set('shopGoldIco', typeof coinIconSVG === 'function' ? coinIconSVG(14) : '');
        set('mountGoldIco', typeof coinIconSVG === 'function' ? coinIconSVG(14) : '');
        set('mountDiaIco', diaIconSVG(14));
        set('stonesDiaIco', diaIconSVG(14));
        set('buyDiaIco', diaIconSVG(14));
        set('forgeGoldIco', typeof coinIconSVG === 'function' ? coinIconSVG(14) : '');
        set('frDiaIco', diaIconSVG(14));
        set('towerShopCoinIco', typeof bossCoinSVG === 'function' ? bossCoinSVG(13) : '');
        set('diaBadge', diaIconSVG(14) + ' ' + (save.diamonds || 0));
    }

    // Inicia o game loop
    function startGameLoop() {
        if (typeof gameLoop !== 'function') {
            console.error('[Main] gameLoop não encontrado!');
            return;
        }

        requestAnimationFrame((t) => {
            if (typeof state !== 'undefined') {
                state.lastT = t;
            }
            requestAnimationFrame(gameLoop);
        });
    }

    // Registra Service Worker para PWA
    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        if (!location.protocol.startsWith('http')) return;

        navigator.serviceWorker.register('./sw.js?v=94', { updateViaCache: 'none' })
            .then((reg) => {
                try { reg.update(); } catch (e) {}
            })
            .catch((err) => {
                console.warn('[Main] SW registration failed:', err);
            });
    }

    // Limpa caches antigos
    function cleanupOldCaches() {
        if (!window.caches || typeof caches.keys !== 'function') return;

        caches.keys().then((keys) => {
            keys.forEach((k) => {
                if (k !== 'epicos-3d-models-v1' && k !== 'epicos-shell-v94') {
                    caches.delete(k).catch(() => {});
                }
            });
        }).catch(() => {});
    }

    // Inicializa eventos de visibilidade
    function initVisibilityHandlers() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                if (typeof Audio !== 'undefined' && Audio.stopMusic) {
                    // Pausa música quando a aba fica oculta (opcional)
                }
            } else {
                if (typeof Audio !== 'undefined' && Audio.resume) {
                    Audio.resume();
                }
            }
        });
    }

    // Inicializa redimensionamento
    function initResizeHandlers() {
        if (typeof layout !== 'function') return;

        window.addEventListener('resize', () => {
            setTimeout(layout, 50);
        });

        window.addEventListener('orientationchange', () => {
            setTimeout(layout, 150);
        });

        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', () => {
                layout();
            });
        }
    }

    // Boot principal
    function boot() {
        console.log('[Main] Épicos RPG v20 — inicializando...');

        // 1. Pré-carrega assets
        preloadEssentialAssets();

        // 2. Hidrata ícones
        hydrateStaticIcons();

        // 3. Carrega usuário anterior
        const hasUser = loadPreviousUser();

        // 4. Aplica configurações
        applySavedSettings();

        // 5. Inicializa handlers
        initVisibilityHandlers();
        initResizeHandlers();

        // 6. Inicia game loop
        startGameLoop();

        // 7. Registra Service Worker
        registerServiceWorker();

        // 8. Limpa caches antigos
        cleanupOldCaches();

        // 9. Inicia splash
        startSplash();

        console.log('[Main] Épicos RPG v20 — carregado' + (hasUser ? ' (usuário restaurado)' : ''));
    }

    // Aguarda DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        setTimeout(boot, 0);
    }
})();

/* ---------- EXPOSIÇÃO GLOBAL DE FUNÇÕES ---------- */
// Torna todas as funções acessíveis para eventos inline do HTML
// e compatibilidade com <script type="module">
Object.assign(window, {
    // === ÍCONES SVG ===
    _parseRGB,
    abilityIconSVG,
    attrGemSVG,
    bossCoinSVG,
    coinIconSVG,
    diaIconSVG,
    equipSprite,
    mountSprite,
    rpgIcon,
    skinSprite,
    stoneDiamond,
    wingSprite,

    // === ÁUDIO ===
    Audio,

    // === CONFIGURAÇÃO ===
    CONFIG,
    MAP_BOUNDS,
    MAP_SIZE,
    MAX_GEM_LEVEL,
    MAX_PLAYER_LEVEL,
    DASH_CD,
    DASH_DIST,
    DASH_DUR,

    // === ESTADO DO JOGO ===
    state,
    save,

    // === CLASSES E INIMIGOS ===
    CLASSES,
    ENEMY_TYPES,
    SKINS,
    MOUNTS,
    WINGS,
    TIERS,
    TIER_ORDER,
    LEVEL_BRACKETS,
    SHOP_CATALOG,
    ATTR_GEMS,
    ATTR_GEM_ORDER,

    // === CÁLCULOS ===
    calcItemPower,
    calcMountPower,
    calcPlayerPower,
    calcPlayerStats,
    calcSkinPower,
    calcTowerBossHitDmg,
    calcWingPower,
    calcDamage,
    getAttrGemBonus,
    getEquipBonus,
    getItemDisplayName,
    getItemTotalStats,
    getOwnedMountsBonus,
    getOwnedSkinsBonus,
    getOwnedWingsBonus,
    getWeaponDisplay,
    xpNeeded,
    playerScaleFactor,
    playerScaleDamage,
    phaseHpScale,
    phaseDmgScale,

    // === COMBATE ===
    applyDefense,
    dealDamage,
    isHostileToPlayer,
    nearestEnemy,
    pointToSegmentDist,
    tryBasicAttack,
    tryDash,
    castAbility,
    getAbilityAimMeta,

    // === ENTIDADES ===
    createPlayer,
    createEnemy,
    killEntity,
    playerDeath,
    respawnInPhase,
    processLevelUps,
    recalcPlayerStats,

    // === FASES ===
    startPhase,
    onPhaseClear,
    nextPhase,
    returnToLobby,
    getPhasePool,
    isBossPhase,
    phaseEnemyCount,
    spawnTraps,

    // === UPDATE ===
    update,
    updateEnemy,
    updateAttackButton,
    updateDashButton,
    updateAbilityButtons,
    updateHUD,
    updateLobbyUI,
    updateDailyBossHUD,
    updateCheckinDot,
    updateEventsDot,
    updatePingBadge,
    updateVKBPreview,
    updateDuelLobbyUI,
    updateConfirmBtn,

    // === RENDERIZAÇÃO ===
    render,
    drawWorld,
    drawCampaignWorld,
    drawEdgeMountains,
    drawMountain,
    drawPalmTree,
    drawTrap,
    drawHeroModel,
    drawPlayerEntity,
    drawEnemy,
    drawProjectile,
    drawFX,
    drawParticles,
    drawDamageNums,
    drawFloatingTexts,
    drawAmbient,
    drawHeroGhosts,
    drawSkillAimIndicator,
    drawArenaCountdownOverlay,
    drawSanctuaryZones,
    drawSanctuaryMinimap,
    drawSingleSanctuaryOther,
    drawLobbyBg,
    drawProfileIconToCanvas,
    drawArcher3DPreview,

    // === 3D ===
    archer3d,
    archerPreview3d,
    initArcher3D,
    initArcherPreview3D,
    syncArcher3DRendererSize,
    syncArcher3DMeshPos,
    syncArcher3DAppearance,
    is3DHeroClass,
    shouldUseArcher3D,
    shouldRenderCampaign3D,
    updateArcher3D,
    renderArcher3D,
    triggerArcher3DAttack,
    world2Dto3D,
    clearBattle3DScene,
    preloadCampaignGLB,
    requestCampaignGLB,
    preloadClassAssets,
    preloadArcherBase,
    preloadWarriorBase,
    preloadMageBase,
    areCore3DModelsReady,
    isClassAssetsReady,
    get3DDownloadStats,

    // === VFX 3D ===
    spawnSkillVFX3D,
    updateSkillVFX3D,
    spawn3DSparks,
    spawn3DVisualArrow,
    spawn3DMuzzleBurst,
    spawn3DTrapVFX,
    spawn3DRainVFX,
    spawn3DImpactVFX,
    spawn3DFallingSwordVFX,
    spawnSimple3DCirclePulse,
    attach3DArrowToProjectile,
    attach3DFireballToProjectile,
    removeProjectile3DMesh,
    build3DArrowGroup,
    getVfxGlowTex,
    getVfxRuneTex,

    // === CAMPANHA 3D ===
    initCampaign3D,
    updateCampaign3D,
    syncCampaignEnemies3D,
    resolveCampaignTreeCollisions,
    buildCampaignTree3D,
    buildSpinningTrap3D,
    createCampaignBarkTex,
    createCampaignLeafTex,

    // === LAYOUT ===
    layout,
    tryFullscreen,
    w2s,
    hash2,

    // === LOJA ===
    switchShopTab,
    renderShop,
    renderSkins,
    renderDiamondSkins,
    renderMounts,
    renderWings,
    renderStoneGemShop,
    renderBuyDiamonds,
    renderQuickSkinWing,
    buyShopItem,
    buySkin,
    buyDiamondSkin,
    buyMount,
    buyWing,
    buyTowerMount,
    buyClanMount,
    buyStoneWithDia,
    buyAttrGemWithDia,
    buyDiamondPack,
    equipSkin,
    equipMount,
    equipWing,
    unequipMount,
    unequipWing,
    canAffordGems,
    payGems,
    spendDiamonds,
    makeShopItem,
    buildShopCatalog,
    selectGemLevelToBuy,
    renderGemAttrPicker,
    renderSkinThumbToCanvas,
    ensureMountThumbnailLoaded,
    openQuickSkinWingModal,
    closeQuickSkinWingModal,
    switchQuickSkinWingTab,

    // === MOCHILA / EQUIPAMENTOS ===
    renderEquip,
    renderSlotCard,
    equipItem,
    sellItem,
    confirmSellItem,
    socketSummary,
    statsToStr,
    normalizeItem,
    itemSellGems,
    openEquipFromLobby,

    // === FERREIRO ===
    renderForge,
    switchForgeTab,
    fuseAttrGem,
    socketGemOnItem,
    removeGemFromItem,
    getGemFuseGoldCost,
    getItemByRef,
    openForgeFromLobby,

    // === GEMAS E PEDRAS ===
    addGems,
    addAttrGem,
    rollGemDrop,
    rollAttrGemDrop,
    gemSummary,
    gemSummaryHtml,

    // === CHECK-IN ===
    renderCheckin,
    claimCheckin,
    canClaimCheckinToday,
    getTodayStr,
    grantStarterKit6,
    openCheckinFromLobby,

    // === CONFIGURAÇÕES ===
    openCfgModal,
    syncCfgPills,
    setCfgGender,
    setCfgAtkMode,
    applyHudOpacity,

    // === EVENTOS ===
    renderEvents,
    switchEventTab,
    claimKillEvent,
    claimRechargeEvent,
    claimConsumeEvent,
    claimLevelEvent,
    claimPowerEvent,
    claimPurpleWingEvent,
    claimOneMillionDiamondEvent,
    checkTodayOneMillionDiamondPromo,
    hasClaimableEvent,
    ensureWeeklyEvent,
    isPurpleWingEventActive,
    isOneMillionDiamondEventActive,
    getWeekKey,
    openEventsFromLobby,

    // === PIX / PRIMEIRA RECARGA ===
    startPixCheckout,
    checkPixNow,
    closePixModal,
    copyPixCode,
    grantPurchasedItem,
    openFirstRecharge,
    buyFirstRecharge,

    // === TORRE DOS CHEFÕES ===
    renderTowerModal,
    renderTowerShop,
    switchTowerTab,
    startTowerFloor,
    finishTowerFloor,
    nextTowerFloor,
    returnToTowerFromResult,
    getTowerBossStats,
    openTowerModal,

    // === DESAFIO DIÁRIO ===
    startDailyBoss,
    finishDailyBoss,
    canPlayDailyBossToday,
    returnToLobbyFromDailyBoss,

    // === MODO ONLINE ===
    openOnlineModal,
    closeOnlineModal,
    switchOnlineTab,
    openOnlineSubView,
    backToOnlineGrid,
    refreshOnlineData,
    syncOnlineProfile,
    scheduleOnlineRankSync,
    getMyOnlineProfile,
    getKnownOnlinePlayers,
    sortOnlineRankingCache,
    renderOnlineRanking,
    renderOnlineDuelLobby,
    renderOnlineProfiles,
    renderOnlineChat,
    sendOnlineChat,
    toggleDuelLobby,
    challengeOnlinePlayer,
    respondDuelInvite,
    renderDuelInviteBanner,
    pollOnlineDuel,
    copyPlayerId,
    fallbackCopyText,
    bindProfileSearchVKB,
    clearProfileSearch,
    openPlayerProfile,
    startProfileHeroAnim,
    switchRankingMode,
    setOnlineChatPortrait,
    setOnlineChatKeyboardOpen,
    requireInternetConnection,
    syncOfflineBanner,
    fetchJsonTimeout,

    // === DUELO 1V1 ===
    startOnlineDuel,
    finishOnlineDuel,
    applyRemoteDuelAction,
    flushDuelSync,
    stopDuelTimers,
    request1v1DuelRematch,
    startDuel1v1RematchPoll,
    stopDuel1v1RematchPoll,

    // === ARENA 3V3 ===
    openArenaRoom,
    pollArenaRoomState,
    joinArenaRoomByCode,
    joinArenaRoomByInput,
    joinArenaRoomFromChat,
    inviteArenaInGlobalChat,
    leaveArenaRoom,
    spawnSingleBrawlHero,
    cancelArena3v3Search,
    startArena3v3Matchmaking,
    launchArena3v3Match,
    startArenaReadySync,
    stopArenaReadySync,
    startArenaResultPoll,
    stopArenaResultPoll,
    requestArenaRematch,
    acceptArenaRematch,
    leaveArenaFromResult,
    enterBattleArena,
    renderArenaRoomUI,
    renderArenaRoomChat,
    sendArenaRoomChat,
    startArenaHeroPreviews,
    getArena3v3AliveCounts,
    finishArena3v3,
    triggerMLKillEffect,
    bindArenaVKBInput,
    clsLabelShort,

    // === MASMORRA ===
    renderDungeonLobby,
    pairDungeonGroup,
    createDungeonRoom,
    joinDungeonRoom,
    joinDungeonRoomByInput,
    joinDungeonFromChat,
    setDungeonDifficulty,
    inviteDungeonInChat,
    leaveDungeonRoom,
    startDungeonGroup,
    spawnDungeonWaveBoss,
    enterDungeonBattle,
    startDungeonReadyFlow,
    flushDungeonSync,
    startDungeonSyncLoop,
    finishDungeonRun,
    openDungeonChest,
    buyDungeonXpBoost,
    isDungeonDailyRewardAvailable,
    isDungeonXpBoostActive,
    getDungeonBossStats,
    getDungeonAliveCount,
    stopDungeonTimers,
    buildDungeonSlotsHtml,
    startDungeonHeroPreviews,
    sendDungeonRoomChat,

    // === SANTUÁRIO ===
    renderSanctuaryLobby,
    enterSanctuary,
    leaveSanctuary,
    startSanctuarySync,
    toggleSanctuaryChat,
    sendSanctuaryChat,
    spawnSingleSanctuaryMob,
    handleSanctuaryMobKill,
    getSanctuaryKillsToday,
    toggleSanctuaryRewards,

    // === CLÃS ===
    openClanModal,
    closeClanModal,
    switchClanTab,
    renderClanUI,
    refreshClanData,
    createClan,
    joinClan,
    leaveClan,
    inviteToClan,
    addMemberToClan,
    respondClanJoinRequest,
    respondClanInvite,
    setClanMemberRole,
    kickClanMember,
    bindClanVKBInputs,
    loadLocalClans,
    saveLocalClans,
    upsertLocalClan,
    getSavedClanSnapshot,

    // === AMIGOS ===
    fetchAndRenderFriends,
    renderOnlineFriends,
    renderFriendRequests,
    respondFriendRequest,
    addFriendById,
    addFriendByInput,
    removeFriendById,
    openFriendDm,
    closeFriendDm,
    loadFriendDm,
    sendFriendDm,
    openFriendsToInvite,
    inviteFriendToMode,
    pollGlobalInvites,
    dismissGlobalRoomInvite,
    acceptGlobalRoomInvite,
    openFriendsModal,
    openChatModal,
    openRankingModal,

    // === PING ===
    measureServerPing,

    // === AUTH / SAVE ===
    loadAccounts,
    saveAccounts,
    loadUserSave,
    loadCloudSave,
    syncCloudSave,
    persist,
    normalizeSaveData,
    getSaveStorageKey,
    getPlayerUniqueId,
    hashPassword,
    findAccountKey,
    isCharNameTaken,

    // === LOGIN SOCIAL ===
    loginWithGoogle,
    loginWithFacebook,
    completeSocialSession,
    completeFacebookSession,
    checkOAuthReturn,

    // === LOGOUT ===
    logout,
    confirmLogout,

    // === CRIAÇÃO DE PERSONAGEM ===
    showClassPicker,
    renderClassCards,
    setPendingGender,
    updateConfirmBtn,
    startClassPickerHeroAnim,
    stopClassPickerHeroAnim,

    // === LOBBY / MODE PICKER ===
    showModePicker,
    closeModePicker,
    startLobbyHeroAnim,
    startAuthHeroesAnim,
    stopAuthHeroesAnim,
    renderLobbyAvatarPortrait,
    openMyProfileModal,
    renderMyProfileModal,
    selectProfileIcon,
    getDefaultProfileIconId,

    // === MODAIS ===
    openModal,
    closeModal,
    openBuyConfirm,
    openExitBattleModal,
    confirmExitBattle,
    exitBattleToLobby,
    startCampaign,
    returnToLobbyFromDeath,
    initModalBackButtons,

    // === TECLADO VIRTUAL ===
    openVKB,
    closeVKB,
    renderVKB,
    renderVKBRows,
    vkbType,
    isPortraitRotated,

    // === HUD ===
    refreshAllBalances,
    buildAbilities,

    // === JOYSTICK ===
    setupJoystick,

    // === UTILS ===
    rand,
    dist,
    toast,
    showWave,
    flashScreen,
    particle,
    damageNum,
    floatText,
    lightenColor,
    darkenColor,
    clampToMap,
    escapeHtml,
    nextSvgId,

    // === GAME LOOP ===
    gameLoop,

    // === SPLASH ===
    runLoadingScreen,
    splashDone,
    loadLobbyBgFromGLB,
    loadLobbyBgFromGLBAsync,
    drawLobbyBgFromGLB,
    preloadGameAssetsForClass,

    // === MONTARIAS ===
    renderMyMounts,
    openMyMountsModal,
    getActiveMount,
    getActiveWing,
    calcMountPower,

    // === PERFIL ===
    openMyProfileModal,
    selectProfileIcon,

    // === OUTROS ===
    getEffectiveSkin,
    getPlayerColor,
    getBracketForLevel,
    getBracketById,
    getPhasePool,
    isBossPhase,
    phaseEnemyCount,
    spawnTraps,
    getWeaponDisplay,
    getActiveMount,
    getActiveWing,
    getEquipBonus,
    getItemTotalStats,
    calcItemPower,
    calcPlayerPower,
    getItemDisplayName,
    makeShopItem,
    buildShopCatalog,
    canAffordGems,
    payGems,
    rollGemDrop,
    rollAttrGemDrop,
    addAttrGem,
    addGems,
    stoneDiamond,
    gemSummary,
    gemSummaryHtml,
    getOwnedSkinsBonus,
    getOwnedMountsBonus,
    getOwnedWingsBonus,
    calcPlayerStats,
    createPlayer,
    recalcPlayerStats,
    createEnemy,
    applyDefense,
    calcTowerBossHitDmg,
    isWarriorImmune,
    floatWarriorImmune,
    dealDamage,
    processLevelUps,
    killEntity,
    getArena3v3AliveCounts,
    finishArena3v3,
    playerDeath,
    respawnInPhase,
    returnToLobbyFromDeath,
    tryDash,
    updateDashButton,
    tryBasicAttack,
    updateAttackButton,
    getAbilityAimMeta,
    castAbility,
    isHostileToPlayer,
    nearestEnemy,
    updateEnemy,
    startPhase,
    onPhaseClear,
    nextPhase,
    returnToLobby,
    openShopFromLobby,
    openEquipFromLobby,
    openForgeFromLobby,
    openCheckinFromLobby,
    update,
    render,
    drawArenaCountdownOverlay,
    gameLoop,
    refreshAllBalances,
    updateHUD,
    buildAbilities,
    updateAbilityButtons,
    openModal,
    closeModal,
    renderVKBRows,
    updateVKBPreview,
    vkbType,
    renderVKB,
    openVKB,
    closeVKB,
    findAccountKey,
    isCharNameTaken,
    loadLobbyBgFromGLBAsync,
    preloadGameAssetsForClass,
    runLoadingScreen,
    updateConfirmBtn,
    setPendingGender,
    stopClassPickerHeroAnim,
    startClassPickerHeroAnim,
    renderClassCards,
    showClassPicker,
    drawLobbyBg,
    stopAuthHeroesAnim,
    startAuthHeroesAnim,
    loadLobbyBgFromGLB,
    drawLobbyBgFromGLB,
    startLobbyHeroAnim,
    updateLobbyUI,
    showModePicker,
    closeModePicker,
    openExitBattleModal,
    confirmExitBattle,
    exitBattleToLobby,
    startCampaign,
    canPlayDailyBossToday,
    updateDailyBossHUD,
    startDailyBoss,
    finishDailyBoss,
    getTowerBossStats,
    switchTowerTab,
    renderTowerShop,
    buyTowerMount,
    renderTowerModal,
    openTowerModal,
    startTowerFloor,
    finishTowerFloor,
    nextTowerFloor,
    returnToTowerFromResult,
    returnToLobbyFromDailyBoss,
    logout,
    confirmLogout,
    completeSocialSession,
    completeFacebookSession,
    checkOAuthReturn,
    loginWithGoogle,
    loginWithFacebook,
    switchShopTab,
    renderStoneGemShop,
    selectGemLevelToBuy,
    renderGemAttrPicker,
    buyStoneWithDia,
    buyAttrGemWithDia,
    renderBuyDiamonds,
    buyDiamondPack,
    renderMounts,
    buyMount,
    equipMount,
    openMyMountsModal,
    ensureMountThumbnailLoaded,
    renderMyMounts,
    openQuickSkinWingModal,
    closeQuickSkinWingModal,
    switchQuickSkinWingTab,
    renderQuickSkinWing,
    renderWings,
    buyWing,
    equipWing,
    unequipWing,
    unequipMount,
    renderShop,
    openBuyConfirm,
    buyShopItem,
    renderSkinThumbToCanvas,
    renderSkins,
    renderDiamondSkins,
    buySkin,
    buyDiamondSkin,
    equipSkin,
    socketSummary,
    renderSlotCard,
    renderEquip,
    statsToStr,
    equipItem,
    sellItem,
    confirmSellItem,
    switchForgeTab,
    getGemFuseGoldCost,
    fuseAttrGem,
    getItemByRef,
    socketGemOnItem,
    removeGemFromItem,
    renderForge,
    grantStarterKit6,
    getTodayStr,
    canClaimCheckinToday,
    updateCheckinDot,
    claimCheckin,
    renderCheckin,
    syncCfgPills,
    setCfgGender,
    setCfgAtkMode,
    applyHudOpacity,
    openCfgModal,
    closePixModal,
    copyPixCode,
    grantPurchasedItem,
    checkPixNow,
    startPixCheckout,
    openFirstRecharge,
    buyFirstRecharge,
    spendDiamonds,
    claimConsumeEvent,
    claimLevelEvent,
    claimPowerEvent,
    switchEventTab,
    claimRechargeEvent,
    getWeekKey,
    ensureWeeklyEvent,
    isPurpleWingEventActive,
    isOneMillionDiamondEventActive,
    claimOneMillionDiamondEvent,
    checkTodayOneMillionDiamondPromo,
    claimPurpleWingEvent,
    hasClaimableEvent,
    updateEventsDot,
    openEventsFromLobby,
    claimKillEvent,
    renderEvents,
    backToOnlineGrid,
    openOnlineSubView,
    switchOnlineTab,
    getMyOnlineProfile,
    scheduleOnlineRankSync,
    syncOnlineProfile,
    fetchJsonTimeout,
    refreshOnlineData,
    sortOnlineRankingCache,
    switchRankingMode,
    renderOnlineRanking,
    copyPlayerId,
    fallbackCopyText,
    getKnownOnlinePlayers,
    bindProfileSearchVKB,
    clearProfileSearch,
    renderOnlineProfiles,
    openPlayerProfile,
    startProfileHeroAnim,
    updateDuelLobbyUI,
    toggleDuelLobby,
    renderOnlineDuelLobby,
    challengeOnlinePlayer,
    renderDuelInviteBanner,
    respondDuelInvite,
    pollOnlineDuel,
    renderOnlineChat,
    setOnlineChatPortrait,
    setOnlineChatKeyboardOpen,
    sendOnlineChat,
    syncOfflineBanner,
    requireInternetConnection,
    openOnlineModal,
    openRankingModal,
    openFriendsModal,
    openChatModal,
    closeOnlineModal,
    triggerMLKillEffect,
    clsLabelShort,
    bindArenaVKBInput,
    startArenaHeroPreviews,
    renderArenaRoomChat,
    sendArenaRoomChat,
    renderArenaRoomUI,
    openArenaRoom,
    pollArenaRoomState,
    joinArenaRoomByCode,
    joinArenaRoomByInput,
    joinArenaRoomFromChat,
    inviteArenaInGlobalChat,
    leaveArenaRoom,
    spawnSingleBrawlHero,
    cancelArena3v3Search,
    startArena3v3Matchmaking,
    launchArena3v3Match,
    stopArenaReadySync,
    startArenaReadySync,
    stopArenaResultPoll,
    startArenaResultPoll,
    requestArenaRematch,
    acceptArenaRematch,
    leaveArenaFromResult,
    enterBattleArena,
    stopDuelTimers,
    flushDuelSync,
    applyRemoteDuelAction,
    startOnlineDuel,
    stopDuel1v1RematchPoll,
    startDuel1v1RematchPoll,
    request1v1DuelRematch,
    finishOnlineDuel,
    isDungeonDailyRewardAvailable,
    isDungeonXpBoostActive,
    buyDungeonXpBoost,
    getDungeonBossStats,
    getDungeonAliveCount,
    stopDungeonTimers,
    openDungeonChest,
    buildDungeonSlotsHtml,
    renderDungeonLobby,
    sendDungeonRoomChat,
    startDungeonHeroPreviews,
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
    spawnDungeonWaveBoss,
    enterDungeonBattle,
    startDungeonReadyFlow,
    flushDungeonSync,
    startDungeonSyncLoop,
    finishDungeonRun,
    initModalBackButtons,
    fetchAndRenderFriends,
    renderFriendRequests,
    respondFriendRequest,
    renderOnlineFriends,
    openFriendDm,
    closeFriendDm,
    loadFriendDm,
    sendFriendDm,
    addFriendById,
    addFriendByInput,
    removeFriendById,
    openFriendsToInvite,
    inviteFriendToMode,
    pollGlobalInvites,
    dismissGlobalRoomInvite,
    acceptGlobalRoomInvite,
    getSanctuaryKillsToday,
    toggleSanctuaryRewards,
    renderSanctuaryLobby,
    spawnSingleSanctuaryMob,
    handleSanctuaryMobKill,
    enterSanctuary,
    leaveSanctuary,
    startSanctuarySync,
    toggleSanctuaryChat,
    sendSanctuaryChat,
    drawSanctuaryZones,
    drawSingleSanctuaryOther,
    drawSanctuaryMinimap,
    updatePingBadge,
    measureServerPing,
    loadLocalClans,
    saveLocalClans,
    upsertLocalClan,
    getSavedClanSnapshot,
    escapeHtml,
    openClanModal,
    closeClanModal,
    switchClanTab,
    bindClanVKBInputs,
    refreshClanData,
    createClan,
    joinClan,
    respondClanJoinRequest,
    inviteToClan,
    addMemberToClan,
    setClanMemberRole,
    kickClanMember,
    respondClanInvite,
    leaveClan,
    buyClanMount,
    renderClanUI
});

/* ---------- SERVICE WORKER REGISTRATION ---------- */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js?v=94', { updateViaCache: 'none' })
        .then((reg) => {
            try { reg.update(); } catch (e) {}
        })
        .catch(() => {});
}

/* ---------- CACHE CLEANUP ---------- */
if (window.caches && typeof caches.keys === 'function') {
    caches.keys().then((keys) => keys.forEach((k) => {
        if (k !== 'epicos-3d-models-v1' && k !== 'epicos-shell-v94') {
            caches.delete(k).catch(() => {});
        }
    })).catch(() => {});
}

/* ---------- LOG FINAL ---------- */
console.log('Épicos RPG v20 — main.js carregado com sucesso');