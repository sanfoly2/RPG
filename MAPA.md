# MAPA ARQUITETURAL DO RPG

Este documento mapeia todas as funções e blocos estruturais dos arquivos monolíticos do projeto:
- **`game.js`**: 12.972 linhas (Cliente do jogo, engine gráfica híbrida 2D/3D, estado local e sincronização)
- **`server.js`**: 2.249 linhas (Servidor Node.js Express, API REST, banco de dados JSON criptografado e sincronização multiplayer)
- **`archer.js`**: 2.085 linhas (Engine 3D Three.js, carregadores FBX/GLTF, animações esqueléticas e modelos de personagens/armas)

---

## 1. AGRUPAMENTO POR SISTEMA

---

### SISTEMA 1: REDE & PERSISTÊNCIA (Rede)
Responsável por autenticação de contas, salvamento local/nuvem criptografado, API de ranking, chat, pareamento multiplayer (1v1, 3v3, Dungeon Coop, Santuário MMO), sincronização de estado e medição de latência.

#### `game.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **2358 - 2511** | Autenticação local, hash de senhas e sincronização de save na nuvem | `getPlayerUniqueId`, `hashPassword`, `loadAccounts`, `saveAccounts`, `normalizeItem`, `getSaveStorageKey`, `normalizeSaveData`, `loadUserSave`, `syncCloudSave`, `loadCloudSave`, `persist` |
| **5662 - 5677** | Verificação de contas e nomes de personagens | `findAccountKey`, `isCharNameTaken` |
| **6901 - 7071** | Sessões de autenticação social (Google, Facebook OAuth) e logout | `logout`, `confirmLogout`, `completeSocialSession`, `completeFacebookSession`, `checkOAuthReturn`, `loginWithGoogle`, `loginWithFacebook` |
| **8401 - 8552** | Integração de pagamentos PIX Mercado Pago e verificação de pedidos | `closePixModal`, `copyPixCode`, `grantPurchasedItem`, `checkPixNow`, `startPixCheckout`, `buyFirstRecharge` |
| **8905 - 9330** | Sincronização de perfil online, ranking global e busca de jogadores | `splashDone`, `backToOnlineGrid`, `openOnlineSubView`, `switchOnlineTab`, `getMyOnlineProfile`, `scheduleOnlineRankSync`, `syncOnlineProfile`, `fetchJsonTimeout`, `refreshOnlineData`, `sortOnlineRankingCache`, `switchRankingMode`, `renderOnlineRanking`, `copyPlayerId`, `getKnownOnlinePlayers`, `renderOnlineProfiles`, `openPlayerProfile` |
| **9331 - 9496** | Sistema de Duelo 1v1 (desafios, convites e polling de resposta) | `updateDuelLobbyUI`, `toggleDuelLobby`, `renderOnlineDuelLobby`, `challengeOnlinePlayer`, `renderDuelInviteBanner`, `respondDuelInvite`, `pollOnlineDuel` |
| **9497 - 9636** | Chat global online e detecção de conectividade/offline | `renderOnlineChat`, `setOnlineChatPortrait`, `setOnlineChatKeyboardOpen`, `sendOnlineChat`, `syncOfflineBanner`, `requireInternetConnection` |
| **9637 - 10191** | Sistema de Clãs (gerenciamento local, criação, solicitações e convites na nuvem) | `loadLocalClans`, `saveLocalClans`, `upsertLocalClan`, `getSavedClanSnapshot`, `refreshClanData`, `createClan`, `joinClan`, `respondClanJoinRequest`, `inviteToClan`, `addMemberToClan`, `setClanMemberRole`, `kickClanMember`, `respondClanInvite`, `leaveClan` |
| **10243 - 10770** | Arena 3v3 (pareamento, busca de partida, sincronização de prontidão e revanche) | `renderArenaRoomChat`, `sendArenaRoomChat`, `openArenaRoom`, `pollArenaRoomState`, `joinArenaRoomByCode`, `joinArenaRoomByInput`, `joinArenaRoomFromChat`, `inviteArenaInGlobalChat`, `leaveArenaRoom`, `cancelArena3v3Search`, `startArena3v3Matchmaking`, `launchArena3v3Match`, `stopArenaReadySync`, `startArenaReadySync`, `stopArenaResultPoll`, `startArenaResultPoll`, `requestArenaRematch`, `acceptArenaRematch`, `leaveArenaFromResult` |
| **10771 - 11071** | Sincronização de combate e ações de Duelo 1v1 PvP | `stopDuelTimers`, `flushDuelSync`, `applyRemoteDuelAction`, `startOnlineDuel`, `stopDuel1v1RematchPoll`, `startDuel1v1RematchPoll`, `request1v1DuelRematch`, `finishOnlineDuel` |
| **11072 - 11824** | Masmorra Cooperativa (Dungeon) (salas, convites no chat, pareamento e sincronização em tempo real) | `buyDungeonXpBoost`, `sendDungeonRoomChat`, `pairDungeonGroup`, `createDungeonRoom`, `joinDungeonRoom`, `joinDungeonRoomByInput`, `joinDungeonFromChat`, `setDungeonDifficulty`, `inviteDungeonInChat`, `leaveDungeonRoom`, `startDungeonRoomPoll`, `startDungeonGroup`, `startDungeonReadyFlow`, `flushDungeonSync`, `startDungeonSyncLoop`, `finishDungeonRun` |
| **11825 - 12230** | Sistema de Amigos, Mensagens Diretas (DM) e Convites Globais entre modos | `fetchAndRenderFriends`, `renderFriendRequests`, `respondFriendRequest`, `renderOnlineFriends`, `openFriendDm`, `closeFriendDm`, `loadFriendDm`, `sendFriendDm`, `addFriendById`, `addFriendByInput`, `removeFriendById`, `openFriendsToInvite`, `inviteFriendToMode`, `pollGlobalInvites`, `dismissGlobalRoomInvite`, `acceptGlobalRoomInvite` |
| **12231 - 12524** | Sincronização em tempo real do Santuário MMO (chat do mapa e posições dos jogadores) | `enterSanctuary`, `leaveSanctuary`, `startSanctuarySync`, `toggleSanctuaryChat`, `sendSanctuaryChat` |
| **12525 - 12570** | Medição de latência (ping) do servidor | `updatePingBadge`, `measureServerPing` |

#### `server.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **1 - 202** | Configuração do servidor Express, CORS, headers de cache e constantes de banco | Middleware Express, JSON parser, CORS config |
| **203 - 377** | Persistência do banco de dados de jogadores e clãs com criptografia | `encryptSavePayload`, `decryptSavePayload`, `loadPlayersDb`, `ensureRankingBots`, `pruneEmptyClans`, `buildPlayersDbPayload`, `scheduleSavePlayersDb`, `savePlayersDb` |
| **378 - 561** | Rotas REST de autenticação, perfil, backup na nuvem e ranking global | `/api/save`, `/api/load-save`, `/api/profile`, `/api/ranking` |
| **562 - 829** | Rotas e controle do sistema de Duelos 1v1 | `cleanupDuelInvites`, `cleanupDuelMatches`, `resolveDuelMatch`, rotas `/api/duel/*` |
| **830 - 1119** | Fila de matchmaking e salas de Arena 3v3 | `cleanupArenaRooms`, `getArenaQueueStats`, `tryPairArena3v3Rooms`, rotas `/api/arena/*` |
| **1120 - 1533** | Rotas e lógica do sistema de Clãs | `buildClanDetails`, `getClanRankingList`, `findPlayerClan`, `getPendingRequestClanIds`, `getClanActivityStats`, rotas `/api/clan/*` |
| **1534 - 1931** | Salas, ondas e sincronização de Dungeon Coop | `cleanupDungeonRooms`, `getDungeonBossServerMaxHp`, `sanitizeDungeonMember`, rotas `/api/dungeon/*` |
| **1932 - 2180** | Rotas de amizades, DMs privadas e convites para partidas | `cleanupRoomInvites`, `getFriendsListForPlayer`, `getFriendRequestsForPlayer`, `getDmKey`, rotas `/api/friends/*`, `/api/dm/*`, `/api/invites/*` |
| **2181 - 2249** | Sincronização de jogadores no Santuário e inicialização do servidor | `cleanupSanctuaryPlayers`, rotas `/api/sanctuary/*`, `app.listen` |

#### `archer.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **235 - 325** | Gerenciador de download, timeout e cache assíncrono de modelos 3D | `_notify3DProgress`, `get3DDownloadStats`, `fetchWithTimeout`, `fetchCachedArrayBuffer`, `loadFBXRaw` |

---

### SISTEMA 2: COMBATE & ENTIDADES (Combate)
Responsável por atributos de heróis e monstros, cálculo de dano, defesa, imunidade, habilidades ativas/passivas, projéteis, partículas, efeitos visuais (VFX 2D/3D), mortes, subida de nível e chefes de masmorra/campanha.

#### `game.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **754 - 1399** | Efeitos visuais 3D de combate (projéteis, arcos, espadas, faíscas, círculos mágicos) | `spawnSkillVFX3D`, `updateSkillVFX3D`, `build3DArrowGroup`, `spawn3DSparks`, `spawn3DVisualArrow`, `spawn3DMuzzleBurst`, `spawn3DTrapVFX`, `spawn3DRainVFX`, `spawn3DImpactVFX`, `attach3DArrowToProjectile`, `spawnSimple3DCirclePulse`, `attach3DFireballToProjectile`, `triggerArcher3DAttack`, `spawn3DFallingSwordVFX` |
| **2512 - 2531** | Fórmulas de escalonamento de poder, dano por nível e curvas de XP | `playerScaleFactor`, `playerScaleDamage`, `xpNeeded`, `phaseHpScale`, `phaseDmgScale` |
| **2802 - 2842** | Inicialização de atributos do jogador e recálculo dinâmico | `calcPlayerStats`, `createPlayer`, `recalcPlayerStats` |
| **2843 - 2879** | Fábrica de criação de monstros e inteligência de IA | `createEnemy` |
| **2880 - 2905** | Utilitários matemáticos e de feedback de combate | `rand`, `dist`, `damageNum`, `floatText`, `particle` |
| **2906 - 2977** | Mecânica de defesa, imunidade do Guerreiro e aplicação de dano | `applyDefense`, `calcTowerBossHitDmg`, `isWarriorImmune`, `floatWarriorImmune`, `dealDamage` |
| **2978 - 3120** | Subida de nível, recompensas de morte e finalização de partida Arena | `processLevelUps`, `killEntity`, `getArena3v3AliveCounts`, `finishArena3v3` |
| **3121 - 3264** | Morte do herói, respawn e fluxo de derrota | `playerDeath`, `respawnInPhase`, `returnToLobbyFromDeath` |
| **3265 - 3408** | Ações básicas de combate (Dash, Ataque básico, mira de habilidades) | `tryDash`, `updateDashButton`, `tryBasicAttack`, `updateAttackButton`, `getAbilityAimMeta` |
| **3409 - 3611** | Execução de habilidades de classe (Arqueira, Guerreira, Mago) | `castAbility`, `isHostileToPlayer`, `nearestEnemy` |
| **3612 - 4009** | Máquina de estados e loop de IA dos inimigos normais e chefes | `updateEnemy` |
| **4010 - 4131** | Ondas da campanha, contagem de monstros e chefes periódicos | `getPhasePool`, `isBossPhase`, `phaseEnemyCount`, `startPhase`, `onPhaseClear`, `nextPhase` |
| **4138 - 4537** | Loop de atualização física e combate (`update`) | `update` (movimentação, projéteis, colisões, cooldowns e áreas de efeito) |
| **4941 - 5153** | Desenho 2D de entidades em batalha | `drawPlayerEntity`, `drawEnemy`, `drawProjectile`, `drawFX`, `drawParticles`, `drawDamageNums`, `drawHeroGhosts`, `drawSkillAimIndicator` |
| **6642 - 6724** | Sistema do Chefe Diário | `canPlayDailyBossToday`, `startDailyBoss`, `finishDailyBoss` |
| **6725 - 6890** | Sistema de Chefes da Torre de Desafio | `getTowerBossStats`, `startTowerFloor`, `finishTowerFloor`, `nextTowerFloor` |
| **10484 - 10513** | Spawn de bots e heróis na Arena 3v3 | `spawnSingleBrawlHero` |
| **11097 - 11131** | Status e mecânicas de chefes de Masmorra Coop | `getDungeonBossStats`, `getDungeonAliveCount`, `spawnDungeonWaveBoss`, `enterDungeonBattle` |
| **12271 - 12321** | Inimigos e recompensas de abates no Santuário | `spawnSingleSanctuaryMob`, `handleSanctuaryMobKill` |

#### `server.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **673 - 829** | Validação de dano, status e vitória em Duelos 1v1 no servidor | `resolveDuelMatch`, processamento de turnos e status de vitória |
| **879 - 1119** | Controle de estado, vida e morte em Arena 3v3 | Gestão de abates e verificação de fim de round no servidor |
| **1541 - 1650** | Balanceamento de vida máxima dos chefes de Masmorra por dificuldade | `getDungeonBossServerMaxHp` |

#### `archer.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **102 - 234** | Processamento de animações de ataque, recoil, draw arrow e reações | `normalizeBoneTrackName`, `retargetClipToModel`, `sanitizeClip`, `extractSeatedPoseClip`, `fixMeshMaterials` |
| **450 - 567** | Armas 3D vinculadas aos esqueletos durante ataques | `ensureBowModel`, `ensureArrowModel`, `createArrow3DModel`, `ensureSwordModel`, `createGreatSword3DModel` |
| **568 - 993** | Modelos FBX e animações das três classes (Arqueira, Guerreira, Mago) | `preloadArcherBase`, `preloadWarriorBase`, `preloadMageBase`, `ensureMageClip`, `ensureWarriorClip`, `ensureClip` |
| **994 - 2085** | Instância viva do herói com máquina de estados de animação (Idle, Run, Attack, Aim, Recoil, Cast) | `createArcher` |

---

### SISTEMA 3: INVENTÁRIO & ECONOMIA (Inventário)
Responsável por equipamentos, brackets de nível, engaste de gemas de atributos, forja e fusão, catálogo da loja, compra e ativação de cosméticos (skins, asas, montarias), bônus passivos acumulados e eventos de consumo/recarga.

#### `game.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **1793 - 1835** | Cálculo de poder cumulativo de skins, asas e montarias | `calcSkinPower`, `calcMountPower`, `getActiveMount`, `calcWingPower`, `getActiveWing` |
| **2230 - 2357** | Geração e visualização de sprites de itens de equipamento | `equipSprite` |
| **2527 - 2603** | Brackets de nível e cálculo de bônus de gemas nos itens | `getBracketForLevel`, `getBracketById`, `getAttrGemBonus`, `getItemTotalStats` |
| **2604 - 2627** | Cálculo do poder individual de itens e do herói | `calcItemPower`, `calcPlayerPower`, `getItemDisplayName` |
| **2628 - 2694** | Geração procedural de catálogo da loja de equipamentos | `makeShopItem`, `buildShopCatalog` |
| **2695 - 2759** | Economia de gemas básicas e de atributos (compra, drop, venda) | `canAffordGems`, `payGems`, `rollGemDrop`, `rollAttrGemDrop`, `addAttrGem`, `addGems`, `gemSummary`, `getEquipBonus`, `itemSellGems` |
| **2760 - 2801** | Bônus globais por colecionar skins, montarias e asas | `getOwnedSkinsBonus`, `getOwnedMountsBonus`, `getOwnedWingsBonus` |
| **6738 - 6792** | Loja de recompensas e montarias da Torre de Desafio | `switchTowerTab`, `renderTowerShop`, `buyTowerMount` |
| **7072 - 7256** | Loja de gemas, atributos e pacotes de diamantes | `switchShopTab`, `renderStoneGemShop`, `selectGemLevelToBuy`, `renderGemAttrPicker`, `buyStoneWithDia`, `buyAttrGemWithDia`, `renderBuyDiamonds`, `buyDiamondPack` |
| **7257 - 7592** | Loja e inventário de montarias e asas | `renderMounts`, `buyMount`, `equipMount`, `openMyMountsModal`, `renderMyMounts`, `renderWings`, `buyWing`, `equipWing`, `unequipWing`, `unequipMount` |
| **7593 - 7870** | Loja de equipamentos, skins e skins de diamante | `renderShop`, `buyShopItem`, `renderSkins`, `renderDiamondSkins`, `buySkin`, `buyDiamondSkin`, `equipSkin` |
| **7871 - 8064** | Gestão do inventário de equipamentos (equipar, desequipar, vender) | `socketSummary`, `renderSlotCard`, `renderEquip`, `statsToStr`, `equipItem`, `sellItem`, `confirmSellItem` |
| **8065 - 8239** | Sistema de Forja (fusão de gemas e engaste/remoção em slots de equipamentos) | `switchForgeTab`, `getGemFuseGoldCost`, `fuseAttrGem`, `getItemByRef`, `socketGemOnItem`, `removeGemFromItem`, `renderForge` |
| **8240 - 8321** | Kit inicial para novatos e recompensas de Check-in diário | `grantStarterKit6`, `getTodayStr`, `canClaimCheckinToday`, `claimCheckin`, `renderCheckin` |
| **8553 - 8904** | Eventos e recompensas com base em consumo de diamantes, nível, poder e recarga | `spendDiamonds`, `claimConsumeEvent`, `claimLevelEvent`, `claimPowerEvent`, `claimRechargeEvent`, `ensureWeeklyEvent`, `claimPurpleWingEvent`, `claimKillEvent`, `renderEvents` |
| **9948 - 9967** | Loja de clã e compra de montarias exclusivas de clã | `buyClanMount` |
| **11072 - 11171** | Baús e recompensas de Masmorra Coop | `isDungeonDailyRewardAvailable`, `openDungeonChest` |

#### `server.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **203 - 377** | Validação estrutural de itens e integridade das moedas salvas | `normalizeSaveData`, encriptação e persistência |

#### `archer.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **326 - 449** | Carregamento de malhas 3D de montarias (cavalos, leões, feras) | `normalizeHorseGLB`, `ensureMountModels`, `createMountThumbnailDataURL` |

---

### SISTEMA 4: MAPA & MUNDO (Mapa)
Responsável pelos limites de mundo, geração de cenários 2D/3D, sistema de câmera móvel, armadilhas, obstáculos, florestas com colisão, modo campanha, torre, masmorras e zonas do santuário aberto.

#### `game.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **289 - 612** | Cenário 3D da campanha (árvores procedurais com colisão, armadilha giratória e pré-carregamento) | `is3DHeroClass`, `shouldRenderCampaign3D`, `resolveCampaignTreeCollisions`, `createCampaignBarkTex`, `createCampaignLeafTex`, `buildCampaignTree3D`, `buildSpinningTrap3D`, `initCampaign3D`, `preloadCampaignGLB`, `requestCampaignGLB`, `getCampaignEnemyGLBUrl` |
| **613 - 753** | Limpeza de cena 3D e descarte de texturas/materiais | `syncCampaignEnemies3D`, `dispose3DObjectMaterials`, `clearBattle3DScene` |
| **856 - 913** | Atualização contínua do mundo 3D (rotação de armadilhas, sombras, câmera 3D) | `updateCampaign3D` |
| **1072 - 1080** | Conversão de coordenadas (2D Screen/World para 3D Vector3) | `world2Dto3D` |
| **1734 - 1747** | Renderização final da cena 3D com Three.js | `renderArcher3D` |
| **2888 - 2889** | Matemática de geometria do mundo (distância ponto-segmento e limites do mapa) | `pointToSegmentDist`, `clampToMap` |
| **4013 - 4045** | Geração e posicionamento de armadilhas de fase | `spawnTraps` |
| **4538 - 4767** | Renderização 2D do terreno, montanhas de borda, árvores e armadilhas | `w2s`, `hash2`, `getCampaignGroundPattern`, `drawCampaignWorld`, `drawWorld`, `drawEdgeMountains`, `drawMountain`, `drawPalmTree`, `drawTrap` |
| **5123 - 5135** | Efeitos ambientais e de clima | `drawAmbient` |
| **6076 - 6165** | Carregamento do cenário 3D de fundo para a tela de Lobby | `loadLobbyBgFromGLB`, `drawLobbyBgFromGLB` |
| **6623 - 6641** | Inicialização do modo de jogo Campanha | `startCampaign` |
| **6793 - 6890** | Controle de andares da Torre de Desafio | `renderTowerModal`, `openTowerModal`, `startTowerFloor`, `finishTowerFloor` |
| **11526 - 11613** | Instanciação do mapa e ondas da Masmorra Coop | `spawnDungeonWaveBoss`, `enterDungeonBattle` |
| **12450 - 12524** | Zonas, minimapa e posicionamento do Santuário MMO | `drawSanctuaryZones`, `drawSingleSanctuaryOther`, `drawSanctuaryMinimap` |

#### `server.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **2181 - 2249** | Controle de coordenadas de jogadores presentes no mapa Santuário | Validação de limites espaciais e broadcast de presença |

#### `archer.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **1 - 101** | Inicialização do subsistema de geometria Three.js | Carregadores de assets de ambiente e modelos globais |

---

### SISTEMA 5: INTERFACE & APRESENTAÇÃO (UI)
Responsável por HUD de vida/mana/experiência, botões de ação e habilidades com cooldowns, teclado virtual móvel (VKB), modais de configuração, previews 2D/3D no perfil do herói e menus do Lobby.

#### `game.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **39 - 211** | Sintetizador de áudio Web Audio API e efeitos sonoros da interface/combate | `Audio`, `initAudioOnce` |
| **1400 - 1493** | Pré-visualização 3D do personagem em mini-telas/canvas | `initArcherPreview3D`, `drawArcher3DPreview` |
| **1748 - 1792** | Gerenciador responsivo de layout e botão de tela cheia | `layout`, `tryFullscreen` |
| **1836 - 2229** | Geradores de sprites SVG e ícones de moedas, gemas e botões | `wingSprite`, `mountSprite`, `skinSprite`, `abilityIconSVG`, `getWeaponDisplay`, `diaIconSVG`, `coinIconSVG`, `bossCoinSVG`, `attrGemSVG` |
| **2726 - 2737** | Formatadores de texto e resumos visuais de diamantes/gemas | `stoneDiamond`, `gemSummary`, `gemSummaryHtml` |
| **2882 - 2887** | Alertas flutuantes (toast, anúncio de onda, flash de tela) | `toast`, `showWave`, `flashScreen` |
| **5212 - 5282** | Pipeline principal de renderização de tela e overlays de batalha | `render`, `drawArenaCountdownOverlay` |
| **5283 - 5312** | Game loop contínuo e sincronização de requestAnimationFrame | `gameLoop` |
| **5313 - 5475** | HUD em tempo real: barras de vida, mana, ouro, diamantes e botões de skill | `refreshAllBalances`, `updateHUD`, `buildAbilities`, `updateAbilityButtons` |
| **5476 - 5486** | Gerenciador centralizado de abertura e fechamento de modais | `openModal`, `closeModal` |
| **5487 - 5661** | Teclado Virtual Integrado (VKB) para digitação sem perder proporção de tela | `renderVKBRows`, `updateVKBPreview`, `vkbType`, `isPortraitRotated`, `renderVKB`, `openVKB`, `closeVKB` |
| **5678 - 6075** | Telas de carregamento, seleção de classe, gênero e tela de autenticação | `runLoadingScreen`, `updateConfirmBtn`, `setPendingGender`, `startClassPickerHeroAnim`, `renderClassCards`, `showClassPicker`, `drawLobbyBg`, `startAuthHeroesAnim` |
| **6166 - 6304** | Ícones de perfil, avatar e modal "Meu Perfil" | `getDefaultProfileIconId`, `getFixedProfileIconDataURL`, `drawProfileIconToCanvas`, `renderLobbyAvatarPortrait`, `openMyProfileModal`, `renderMyProfileModal` |
| **6305 - 6622** | Animação do herói no Lobby, atualização de botões e seletor de modos | `startLobbyHeroAnim`, `updateLobbyUI`, `showModePicker`, `openExitBattleModal` |
| **7399 - 7511** | Modal de troca rápida de visual (Quick Skin & Wing) | `openQuickSkinWingModal`, `closeQuickSkinWingModal`, `switchQuickSkinWingTab`, `renderQuickSkinWing` |
| **7711 - 7771** | Renderização de thumbnails de skins em canvas 2D | `renderSkinThumbToCanvas` |
| **8322 - 8400** | Modal de configurações gerais (opacidade do HUD, modo de ataque, gênero) | `syncCfgPills`, `setCfgGender`, `setCfgAtkMode`, `applyHudOpacity`, `openCfgModal` |
| **8696 - 8739** | Indicadores de notificação (red dots) no Lobby | `hasClaimableEvent`, `updateEventsDot`, `openEventsFromLobby` |
| **9630 - 9636** | Auxiliar de renderização de ícones de RPG | `rpgIcon`, `escapeHtml` |
| **9673 - 10191** | Interface completa de Clãs (abas de membros, ranking de clã, solicitações) | `openClanModal`, `closeClanModal`, `switchClanTab`, `bindClanVKBInputs`, `renderClanUI` |
| **10192 - 10242** | Notificação de abates no estilo MOBA ("Godlike", "Dominating") | `triggerMLKillEffect` |
| **10247 - 10483** | Interface de sala de espera e chat da Arena 3v3 | `bindArenaVKBInput`, `startArenaHeroPreviews`, `renderArenaRoomUI` |
| **11172 - 11378** | Interface da sala e previews de heróis em Masmorra Coop | `buildDungeonSlotsHtml`, `renderDungeonLobby`, `startDungeonHeroPreviews` |
| **12571 - 12972** | Bindings de eventos de entrada (Window resize, Touch controls, Mouse e Keyboard) | `initModalBackButtons`, bindings de toque, joystick móvel e listeners DOM |

#### `archer.js`
| Faixa de Linhas | Responsabilidade | Funções Principais |
|---|---|---|
| **405 - 449** | Geração dinâmica de miniaturas de montarias para a UI em DataURL | `createMountThumbnailDataURL` |

---

## 2. MAPEAMENTO LINEAR POR ARQUIVO

---

### `game.js` (12.972 linhas)

| Bloco | Faixa de Linhas | Sistema Dominante | Resumo do Conteúdo |
|:---:|:---:|:---:|---|
| **G-01** | `1 - 38` | Base / Setup | Imports (Three.js, archer.js, archerMobileController.js) e inicialização de constantes globais |
| **G-02** | `39 - 211` | UI / Áudio | Sistema Web Audio API (`Audio`), sintetizador de passos, ataques, magias e interface |
| **G-03** | `212 - 753` | Mapa / Combate | Motor 3D Three.js: renderizador, árvores com colisão, armadilhas giratórias e cache GLB |
| **G-04** | `754 - 1399` | Combate (VFX) | Efeitos de partículas 3D, projéteis visuais de flecha/fogo/espadas cadentes e luzes dinâmicas |
| **G-05** | `1400 - 1747` | UI / 3D | Pré-visualização 3D para modais de perfil e renderização da cena principal do jogo |
| **G-06** | `1748 - 2357` | UI / Inventário | Layout de tela, cálculo de poder de cosméticos, ícones SVG e sprites de equipamentos 2D |
| **G-07** | `2358 - 2511` | Rede / Persistência | Criptografia, hash de senhas, localStorage de contas e backup/restore na nuvem |
| **G-08** | `2512 - 2842` | Inventário / Combate | Balanceamento de atributos, poder total, XP, catálogo da loja e mecânicas de gemas |
| **G-09** | `2843 - 3611` | Combate | Criação de monstros, IA, fórmulas de dano, morte, renascimento e lançamento de magias |
| **G-10** | `3612 - 4137` | Combate / Mapa | Comportamento de monstros, progressão de fases da campanha e spawn de armadilhas |
| **G-11** | `4138 - 4537` | Combate / Motor | Loop de atualização física (`update`), colisões e avanço no tempo de projéteis e buffs |
| **G-12** | `4538 - 5312` | Mapa / UI | Renderizador 2D Canvas (mundo, montanhas, chão texturizado, entidades, HUD e gameLoop) |
| **G-13** | `5313 - 5661` | UI | Atualização do HUD (vida/mana/skills), controle de modais e Teclado Virtual (VKB) |
| **G-14** | `5662 - 6304` | UI / Rede | Seleção de personagem, tela de login, carregamento de assets 3D e avatar de perfil |
| **G-15** | `6305 - 7071` | UI / Rede / Mapa | Animação do lobby, seletor de modos, Chefe Diário, Torre de Desafio e Login Social |
| **G-16** | `7072 - 8064` | Inventário / UI | Lojas de gemas, montarias, asas, skins e gerenciador de equipamentos do personagem |
| **G-17** | `8065 - 8552` | Inventário / UI / Rede | Forja de gemas, check-in de 7 dias, configurações de jogo e checkout de pagamentos PIX |
| **G-18** | `8553 - 8904` | Inventário / UI | Sistema de eventos e promoções (consumo de diamantes, asa roxa e metas semanais) |
| **G-19** | `8905 - 9636` | Rede / UI | Hub Online: ranking global, perfis de outros jogadores, chat público e lobby de duelos |
| **G-20** | `9637 - 10242` | Rede / UI | Sistema completo de Clãs (gerenciamento, membros, banco e compras exclusivas) |
| **G-21** | `10243 - 11071` | Rede / Combate | Modo Arena 3v3 e Duelo 1v1 PvP com sincronização em tempo real |
| **G-22** | `11072 - 11824` | Rede / Combate / Mapa | Masmorra Cooperativa (Dungeon Coop): salas, ondas de monstros, chefes e baús |
| **G-23** | `11825 - 12230` | Rede / UI | Lista de amigos, chat privado (DM) e convites globais entre modos de jogo |
| **G-24** | `12231 - 12524` | Mapa / Rede / Combate | Modo Santuário MMO: mapa compartilhado em mundo aberto e minimapa |
| **G-25** | `12525 - 12972` | Rede / UI / Base | Monitoramento de ping, tratamento de resize, controles virtuais touch e inicialização |

---

### `server.js` (2.249 linhas)

| Bloco | Faixa de Linhas | Sistema Dominante | Resumo do Conteúdo |
|:---:|:---:|:---:|---|
| **S-01** | `1 - 202` | Rede / Base | Express, middlewares de segurança/CORS, rotas de webhook PIX e estado em memória |
| **S-02** | `203 - 377` | Rede / Persistência | Criptografia de dados de save (`aes-256-cbc`), persistência atômica e bots de ranking |
| **S-03** | `378 - 561` | Rede / API | Rotas REST de salvamento, carregamento na nuvem, perfis públicos e ranking geral |
| **S-04** | `562 - 829` | Rede / Combate | Controlador de Duelos 1v1: criação de desafios, aceitação e reconciliação de turnos |
| **S-05** | `830 - 1119` | Rede / Combate | Controlador de Arena 3v3: fila de pareamento, criação de salas e heartbeat de prontidão |
| **S-06** | `1120 - 1533` | Rede / Clãs | Controlador de Clãs: rotas para criar, convidar, promover, banir e ranking de clãs |
| **S-07** | `1534 - 1931** | Rede / Combate / Mapa | Controlador de Masmorra Coop: ciclo de vida das salas, vida dos chefes e recompensas |
| **S-08** | `1932 - 2180` | Rede / Social | Controlador Social: gerenciamento de amizades, mensagens diretas (DM) e convites |
| **S-09** | `2181 - 2249` | Rede / Mapa | Controlador de presença no Santuário MMO, rota de status e `app.listen` |

---

### `archer.js` (2.085 linhas)

| Bloco | Faixa de Linhas | Sistema Dominante | Resumo do Conteúdo |
|:---:|:---:|:---:|---|
| **A-01** | `1 - 101` | Mapa / 3D | Imports Three.js, FBXLoader, GLTFLoader e dicionário de ossos do esqueleto Mixamo |
| **A-02** | `102 - 234` | Combate / 3D | Retargeting de animações, normalização de faixas de ossos e correção de transparências |
| **A-03** | `235 - 325` | Rede / 3D | Download de malhas 3D com cache local (`ArrayBuffer`) e emissão de eventos de progresso |
| **A-04** | `326 - 449` | Inventário / 3D | Tratamento de modelos 3D de montarias (cavalos/animais) e renderizador de miniaturas |
| **A-05** | `450 - 567` | Combate / 3D | Carregamento de modelos de armas (arco, flecha e espada grande) com materiais físicos |
| **A-06** | `568 - 993` | Combate / 3D | Modelos base FBX e animações das três classes: Arqueira, Guerreira e Mago |
| **A-07** | `994 - 2085` | Combate / 3D | Fábrica `createArcher`: montagem de herói 3D com montaria, asas, armas e animações de ataque |

---

## 3. ORDEM SUGERIDA PARA EXTRAÇÃO MODULAR (UM MÓDULO POR VEZ)

A estratégia de extração recomendada prioriza desacoplar os sistemas sem dependências circulares, permitindo testar o funcionamento a cada módulo extraído:

```
[FASE 1: Utilitários & Persistência]
   ├── 1.1 Audio & Sons (game.js: 39-211) -> src/audio/audioManager.js
   ├── 1.2 Storage & Criptografia (game.js: 2358-2511) -> src/network/saveService.js
   └── 1.3 Teclado Virtual (game.js: 5487-5661) -> src/ui/virtualKeyboard.js

[FASE 2: Engine 3D & Modelos (Isolar archer.js)]
   ├── 2.1 Animações & Retargeting (archer.js: 102-234) -> src/three/animationRetarget.js
   ├── 2.2 Modelos de Armas & Montarias (archer.js: 326-567) -> src/three/itemModels.js
   └── 2.3 Controlador 3D do Herói (archer.js: 568-2085) -> src/three/hero3DController.js

[FASE 3: Economia & Inventário]
   ├── 3.1 Atributos, Poder & Níveis (game.js: 2512-2627) -> src/inventory/statsCalculator.js
   ├── 3.2 Lojas, Moedas & Gemas (game.js: 2628-2801) -> src/inventory/shopManager.js
   ├── 3.3 Equipamentos & Forja (game.js: 7871-8239) -> src/inventory/equipmentForge.js
   └── 3.4 Cosméticos (Montarias, Asas, Skins) (game.js: 7257-7870) -> src/inventory/cosmeticsManager.js

[FASE 4: Núcleo de Combate]
   ├── 4.1 Fórmulas de Dano & Defesa (game.js: 2906-2977) -> src/combat/damageSystem.js
   ├── 4.2 Habilidades de Classe (game.js: 3265-3611) -> src/combat/skillsEngine.js
   ├── 4.3 IA de Inimigos & Chefes (game.js: 3612-4009) -> src/combat/enemyAI.js
   └── 4.4 Projéteis & Efeitos Visuais (game.js: 754-1399) -> src/combat/vfxSystem.js

[FASE 5: Modos de Jogo & Mapa]
   ├── 5.1 Campanha & Terreno 2D/3D (game.js: 4538-4767) -> src/map/campaignWorld.js
   ├── 5.2 Torre de Desafio & Chefe Diário (game.js: 6642-6890) -> src/modes/towerAndDailyBoss.js
   └── 5.3 Masmorra Coop & Santuário (game.js: 11072-11824, 12231-12524) -> src/modes/dungeonAndSanctuary.js

[FASE 6: Servidor & Multiplayer (Modularizar server.js)]
   ├── 6.1 Persistência & Criptografia Server (server.js: 203-377) -> server/db/playerStore.js
   ├── 6.2 Rotas de Autenticação & Ranking (server.js: 378-561) -> server/routes/authRanking.js
   ├── 6.3 Módulo Duelo 1v1 & Arena 3v3 (server.js: 562-1119) -> server/multiplayer/pvpEngine.js
   ├── 6.4 Módulo de Clãs (server.js: 1120-1533) -> server/clan/clanController.js
   ├── 6.5 Módulo Masmorra Coop (server.js: 1534-1931) -> server/multiplayer/dungeonEngine.js
   └── 6.6 Módulo Social & Chat (server.js: 1932-2180) -> server/social/socialEngine.js
```
