// Walkable Pixel Dungeon Room, Entities, Campfire Proximity, & Researcher Loop
(function () {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const TILE = 16;
  const COLS = 30; // 480 / 16
  const ROWS = 18; // 288 / 16

  const INSULTS = [
    '"YOU ABSOLUTE TURNIP OF A MAGE! DO YOU HAVE ANY IDEA HOW LONG I CALIBRATED THAT SIGIL?!"',
    '"REJECTED?! MY DISSERTATION IS IN SHAMBLES! GO HIT THINGS WITH A STICK THEN, YOU OVERGROWN GOBLIN!"',
    '"UNGRATEFUL KNUCKLE-DRAGGER! THAT RUNE WAS ART! PURE, RADIANT ART—WASTED ON A POTATO!"',
    '"MAY YOUR BOOTS FILL WITH COLD GRAVEL AND YOUR SEQUENCE ALWAYS SOFT-LOCK, YOU ILLITERATE PINECONE!"',
  ];

  let state = null;
  let keys = {};
  let moveTarget = null;
  let pendingInteractId = null;
  let modalOpen = false;
  let embers = [];
  let floorTiles = [];
  let lastTime = performance.now();
  let hoverEntityId = null;
  let lastLabelSig = '';
  let peekingMap = false;
  let libraryOpen = false;
  let activeSceneStop = null;

  const AVATARS = [
    { key: 'hero', name: 'Azure Knight', color: '#38bdf8', desc: 'Classic sapphire rune vanguard.' },
    { key: 'avatar_pyro', name: 'Crimson Mage', color: '#ef4444', desc: 'Scarlet robe flame conjurer.' },
    { key: 'avatar_ranger', name: 'Emerald Ranger', color: '#4ade80', desc: 'Deepwood cloak marksman.' },
    { key: 'avatar_void', name: 'Onyx Warlock', color: '#c084fc', desc: 'Horned twilight doom mystic.' },
    { key: 'avatar_paladin', name: 'Sun Paladin', color: '#facc15', desc: 'Gilded dawnplate champion.' },
    { key: 'avatar_rogue', name: 'Shadow Rogue', color: '#2dd4bf', desc: 'Twilight-scarf dungeon stalker.' },
    { key: 'avatar_frost', name: 'Frostweaver', color: '#38bdf8', desc: 'Ice-crowned glacial sorcerer.' },
    { key: 'avatar_amber', name: 'Solar Monk', color: '#fb923c', desc: 'Blazing headband fist adept.' },
    { key: 'avatar_iron', name: 'Iron Sentinel', color: '#9ca3af', desc: 'Unbreakable plate juggernaut.' },
    { key: 'avatar_reaper', name: 'Plague Doctor', color: '#4ade80', desc: 'Beak-masked alchemical shade.' },
    { key: 'avatar_samurai', name: 'Crimson Ronin', color: '#ef4444', desc: 'Horned kabuto blade master.' },
    { key: 'avatar_king', name: 'Rune Monarch', color: '#facc15', desc: 'Crowned sovereign of the vault.' },
    { key: 'avatar_slime', name: 'Slime Squire', color: '#2dd4bf', desc: 'Tiny pot-helmed ooze knight.' },
    { key: 'avatar_drake', name: 'Dragonkin', color: '#fb923c', desc: 'Horned ember-scaled wyrmling.' },
    { key: 'avatar_angel', name: 'Dawn Seraph', color: '#f8fafc', desc: 'Winged celestial halo bearer.' },
    { key: 'avatar_jester', name: 'Chaos Jester', color: '#c084fc', desc: 'Motley bells & twin-fate trickster.' },
    { key: 'avatar_skeleton', name: 'Crypt Lich', color: '#2dd4bf', desc: 'Soulfire skull necromancer.' },
    { key: 'avatar_cat', name: 'Shadow Lynx', color: '#facc15', desc: 'Swift-eared midnight prowler.' },
  ];

  const ACC_STORE_KEY = 'runecrawl_accounts_v1';
  const ACC_ACTIVE_KEY = 'runecrawl_active_user_v1';
  const AVATAR_PREF_KEY = 'runecrawl_avatar_v1';
  // Paste your free Supabase Project URL & anon/publishable key here for automatic cross-computer cloud sync
  const SUPABASE_URL = 'https://gahshnpazvslflzsvvia.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_CT4W6sZ4Ik-g1eJ7O1XYHg_NHsnzsj9';

  function getSavedAvatarPref() {
    try {
      const val = window.localStorage ? window.localStorage.getItem(AVATAR_PREF_KEY) : '';
      return AVATARS.some((a) => a.key === val) ? val : 'hero';
    } catch (_e) {
      return 'hero';
    }
  }

  function setSavedAvatarPref(avatarKey) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(AVATAR_PREF_KEY, avatarKey || 'hero');
      }
    } catch (_e) {}
  }

  function isCloudConfigured() {
    return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && typeof fetch === 'function');
  }

  async function cloudRpc(fnName, params) {
    if (!isCloudConfigured()) return null;
    try {
      const headers = {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      };
      if (SUPABASE_ANON_KEY.startsWith('eyJ')) {
        headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
      }
      const resp = await fetch(`${SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/${fnName}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(params || {}),
      });
      if (!resp.ok) return { ok: false, error: `Server error (${resp.status})` };
      return await resp.json();
    } catch (_err) {
      return { ok: false, networkError: true, error: 'Could not reach cloud server.' };
    }
  }

  function loadAccountsMap() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem(ACC_STORE_KEY) : null;
      return raw ? JSON.parse(raw) : {};
    } catch (_e) {
      return {};
    }
  }

  function saveAccountsMap(map) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(ACC_STORE_KEY, JSON.stringify(map));
      }
    } catch (_e) {}
  }

  function getActiveUsername() {
    try {
      return (window.localStorage && window.localStorage.getItem(ACC_ACTIVE_KEY)) || '';
    } catch (_e) {
      return '';
    }
  }

  function setActiveUsername(name) {
    try {
      if (!window.localStorage) return;
      if (name) window.localStorage.setItem(ACC_ACTIVE_KEY, name);
      else window.localStorage.removeItem(ACC_ACTIVE_KEY);
    } catch (_e) {}
  }

  function hashPassword(username, pw) {
    const src = `RC:${String(username).toLowerCase()}:${String(pw)}`;
    let h1 = 2166136261;
    let h2 = 33554467;
    for (let i = 0; i < src.length; i++) {
      h1 ^= src.charCodeAt(i);
      h1 = Math.imul(h1, 16777619);
      h2 = Math.imul(h2 ^ src.charCodeAt(i), 2246822519);
    }
    return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
  }

  function getActiveAccount() {
    const key = String(getActiveUsername() || '').toLowerCase();
    if (!key) return null;
    const all = loadAccountsMap();
    return all[key] || null;
  }

  function saveAccount(acc, syncCloud = true) {
    if (!acc || !acc.username) return;
    const key = acc.username.toLowerCase();
    const all = loadAccountsMap();
    all[key] = acc;
    saveAccountsMap(all);
    if (syncCloud && isCloudConfigured() && acc.passHash) {
      cloudRpc('rc_update_profile', {
        p_username: acc.username,
        p_pass_hash: acc.passHash,
        p_locked_avatar: acc.lockedAvatar || 'hero',
        p_skin_locked: Boolean(acc.skinLocked),
        p_runs: Array.isArray(acc.runs) ? acc.runs : [],
      });
    }
  }

  async function syncActiveAccountFromCloud() {
    if (!isCloudConfigured()) return;
    const localAcc = getActiveAccount();
    if (!localAcc || !localAcc.passHash) return;
    const res = await cloudRpc('rc_login', {
      p_username: localAcc.username,
      p_pass_hash: localAcc.passHash,
    });
    if (res && res.ok && res.account) {
      const merged = {
        username: res.account.username || localAcc.username,
        passHash: localAcc.passHash,
        lockedAvatar: res.account.lockedAvatar || localAcc.lockedAvatar || 'hero',
        skinLocked: res.account.skinLocked !== undefined ? Boolean(res.account.skinLocked) : Boolean(localAcc.skinLocked),
        runs: Array.isArray(res.account.runs) ? res.account.runs : localAcc.runs || [],
      };
      saveAccount(merged, false);
      if (merged.lockedAvatar) {
        setSavedAvatarPref(merged.lockedAvatar);
        if (state) {
          state.avatarKey = merged.lockedAvatar;
          updateHud();
        }
      }
    }
  }

  function setActiveAvatar(avatarKey) {
    const key = AVATARS.some((a) => a.key === avatarKey) ? avatarKey : 'hero';
    if (state) state.avatarKey = key;
    setSavedAvatarPref(key);
    const acc = getActiveAccount();
    if (acc) {
      acc.lockedAvatar = key;
      acc.skinLocked = true;
      saveAccount(acc);
    }
  }

  function recordRunHistory(outcomeText) {
    if (!state || state.runRecorded) return;
    const acc = getActiveAccount();
    if (!acc) return;
    state.runRecorded = true;
    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, '0');
    const dateStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    const runeSummary = ['A', 'B', 'C', 'D'].map((t) => {
      const r = state.runes && state.runes[t];
      return r ? `${r.name} (${CombatEngine.getRarityCode(r.rarityIdx)})` : 'Loaned';
    });
    acc.runs = Array.isArray(acc.runs) ? acc.runs : [];
    acc.runs.unshift({
      date: dateStr,
      outcome: outcomeText || 'Ended Run',
      floor: state.floor || 1,
      battles: state.battlesFaced || 0,
      avatarKey: state.avatarKey || 'hero',
      gold: state.gold || 0,
      runes: runeSummary,
    });
    if (acc.runs.length > 25) acc.runs.length = 25;
    saveAccount(acc);
  }

  function initRun() {
    const startCol = CombatEngine.createStartingCollection();
    const prevSpeed = state && state.combatSpeed ? state.combatSpeed : 'medium';
    const prevHideTips = state ? Boolean(state.hideFightTooltips) : false;
    const prevSort = state && state.researchSortMode ? state.researchSortMode : 'rarity';
    const acc = getActiveAccount();
    const prevAvatar = (acc && acc.lockedAvatar) || (state && state.avatarKey) || getSavedAvatarPref() || 'hero';
    state = {
      floor: 1,
      hp: 80,
      maxHp: 80,
      gold: 20,
      combatSpeed: prevSpeed,
      hideFightTooltips: prevHideTips,
      researchSortMode: prevSort,
      avatarKey: prevAvatar,
      runRecorded: false,
      runes: startCol.equipped,
      library: startCol.library,
      secretRunes: {},
      slotBuffs: {
        A: { hone: 0, replay: 0 },
        B: { hone: 0, replay: 0 },
        C: { hone: 0, replay: 0 },
        D: { hone: 0, replay: 0 },
      },
      superRelics: {},
      boughtArtifacts: [],
      floorQuestStats: {
        sameFirstLastWins: 0,
        eliteHighHpWin: false,
        stonesAcquired: 0,
        goldSpent: 0,
        winsThisFloor: 0,
        highHpWinsThisFloor: 0,
        fastWinsThisFloor: 0,
        peakBeatDmg: 0,
        peakEnemyDoom: 0,
        peakBlock: 0,
      },
      floorQuests: [],
      loanedType: null,
      loanedRune: null,
      researchFightsDone: 0,
      researchReady: false,
      researcherVisited: false,
      researchUsesThisFloor: 0,
      shopRefreshCount: 0,
      shopRefreshDiscount: 0,
      bonusFightGold: 0,
      campRestMaxHp: 0,
      battlesFaced: 0,
      exitCinematic: null,
      shopStock: null,
      lastSequence: ['A', 'B', 'A', 'C', 'D'],
      player: { x: 44, y: 146, speed: 108, facing: 1, walkTimer: 0 },
      entities: [],
      bossDefeated: false,
      restUsed: false,
      gameOver: false,
    };
    hideCampfirePopup();
    setupFloor(1);
    updateHud();
  }

  function equipRuneToSlot(rune, slotType) {
    if (!rune || rune.loaned) return;
    state.runes[slotType] = rune;
    for (const s of ['A', 'B', 'C', 'D']) {
      if (s !== slotType && state.runes[s] && state.runes[s].uid === rune.uid) {
        state.runes[s] = null;
        autoEquipFallback(s);
      }
    }
  }

  function spendGold(amt) {
    if (!state || amt <= 0) return;
    state.gold = Math.max(0, state.gold - amt);
    if (!state.floorQuestStats) {
      state.floorQuestStats = {
        sameFirstLastWins: 0, eliteHighHpWin: false, stonesAcquired: 0, goldSpent: 0,
        winsThisFloor: 0, highHpWinsThisFloor: 0, fastWinsThisFloor: 0,
        peakBeatDmg: 0, peakEnemyDoom: 0, peakBlock: 0,
      };
    }
    state.floorQuestStats.goldSpent = (state.floorQuestStats.goldSpent || 0) + amt;
  }

  function pickSuperRelicRewardKey(excludeKeys = []) {
    const excluded = new Set(excludeKeys);
    const unowned = CombatEngine.SUPER_KEYS.filter(
      (k) => !excluded.has(k) && CombatEngine.getRelicCopies(state.superRelics, k) === 0
    );
    if (unowned.length > 0) return pickRandom(unowned);
    const fallbackUnowned = CombatEngine.SUPER_KEYS.filter(
      (k) => CombatEngine.getRelicCopies(state.superRelics, k) === 0
    );
    if (fallbackUnowned.length > 0) return pickRandom(fallbackUnowned);
    const pool = CombatEngine.SUPER_KEYS.filter((k) => !excluded.has(k));
    return pickRandom(pool.length > 0 ? pool : CombatEngine.SUPER_KEYS);
  }

  function awardSuperRelic(forcedKey = null) {
    if (!state.superRelics) state.superRelics = {};
    const key = forcedKey || pickSuperRelicRewardKey();
    const prev = CombatEngine.getRelicCopies(state.superRelics, key);
    state.superRelics[key] = prev + 1;
    return { key, copies: prev + 1 };
  }

  const QUEST_TEMPLATES = [
    {
      id: 'match15_2',
      trial: 'Win 2 fights ON THIS FLOOR with the same stone in Beat 1 and Beat 5',
      progress: (fq) => `${Math.min(2, fq.sameFirstLastWins || 0)} / 2 fights`,
      ready: (fq) => (fq.sameFirstLastWins || 0) >= 2,
    },
    {
      id: 'elite_high',
      trial: 'Win a 4★ Extra Hard or Boss fight ON THIS FLOOR with ≥65% HP left',
      progress: (fq) => (fq.eliteHighHpWin ? 'Completed this floor' : '0 / 1 victory'),
      ready: (fq) => Boolean(fq.eliteHighHpWin),
    },
    {
      id: 'stones_3',
      trial: 'Acquire 3 stones ON THIS FLOOR (loot, Bazaar, or Lab)',
      progress: (fq) => `${Math.min(3, fq.stonesAcquired || 0)} / 3 stones`,
      ready: (fq) => (fq.stonesAcquired || 0) >= 3,
    },
    {
      id: 'spend_25',
      trial: 'Spend 25+ Coins ON THIS FLOOR',
      progress: (fq) => `${Math.min(25, fq.goldSpent || 0)} / 25 Coins`,
      ready: (fq) => (fq.goldSpent || 0) >= 25,
    },
    {
      id: 'wins_4',
      trial: 'Win 4 fights ON THIS FLOOR',
      progress: (fq) => `${Math.min(4, fq.winsThisFloor || 0)} / 4 fights`,
      ready: (fq) => (fq.winsThisFloor || 0) >= 4,
    },
    {
      id: 'flawless_2',
      trial: 'Finish 2 fights ON THIS FLOOR with ≥90% HP remaining',
      progress: (fq) => `${Math.min(2, fq.highHpWinsThisFloor || 0)} / 2 fights`,
      ready: (fq) => (fq.highHpWinsThisFloor || 0) >= 2,
    },
    {
      id: 'speed_2',
      trial: 'Win 2 fights ON THIS FLOOR within 1 Beat Cycle (≤1 Cycle)',
      progress: (fq) => `${Math.min(2, fq.fastWinsThisFloor || 0)} / 2 fights`,
      ready: (fq) => (fq.fastWinsThisFloor || 0) >= 2,
    },
    {
      id: 'doom_12',
      trial: 'Stack 12+ Doom on an enemy in one fight ON THIS FLOOR',
      progress: (fq) => `Best: ${Math.min(12, fq.peakEnemyDoom || 0)} / 12 Doom`,
      ready: (fq) => (fq.peakEnemyDoom || 0) >= 12,
    },
    {
      id: 'block_60',
      trial: 'Reach 60+ Block during a fight ON THIS FLOOR',
      progress: (fq) => `Best: ${Math.min(60, fq.peakBlock || 0)} / 60 Block`,
      ready: (fq) => (fq.peakBlock || 0) >= 60,
    },
    {
      id: 'burst_90',
      trial: 'Deal 90+ DMG in a single beat ON THIS FLOOR',
      progress: (fq) => `Best: ${Math.min(90, fq.peakBeatDmg || 0)} / 90 DMG`,
      ready: (fq) => (fq.peakBeatDmg || 0) >= 90,
    },
  ];

  function ensureSlotBuffs() {
    if (!state.slotBuffs) {
      state.slotBuffs = {
        A: { hone: 0, replay: 0 },
        B: { hone: 0, replay: 0 },
        C: { hone: 0, replay: 0 },
        D: { hone: 0, replay: 0 },
      };
    }
    return state.slotBuffs;
  }

  function applySlotBuff(slotType, kind, amount = 1) {
    const buffs = ensureSlotBuffs();
    if (!buffs[slotType]) buffs[slotType] = { hone: 0, replay: 0 };
    buffs[slotType][kind] = (buffs[slotType][kind] || 0) + amount;
    return buffs[slotType];
  }

  function getCombatRuneByKey(key) {
    if (!key) return null;
    if (CombatEngine.isSecretType(key)) return (state.secretRunes && state.secretRunes[key]) || null;
    return state.runes[key] || null;
  }

  function getActiveCombatSlotKeys() {
    const base = ['A', 'B', 'C', 'D'].filter((t) => Boolean(state && state.runes && state.runes[t]));
    const sec = CombatEngine.SECRET_KEYS.filter((k) => Boolean(state && state.secretRunes && state.secretRunes[k]));
    return [...base, ...sec];
  }

  function buffRandomSlot(kind, amount = 1) {
    const ownedSecrets = CombatEngine.SECRET_KEYS.filter(
      (k) => Boolean(state && state.secretRunes && state.secretRunes[k] && !CombatEngine.isConfoundingRune(state.secretRunes[k]))
    );
    const t = pickRandom(['A', 'B', 'C', 'D', ...ownedSecrets]);
    applySlotBuff(t, kind, amount);
    return t;
  }

  function addRuneToLibrary(rune, autoEquip = true) {
    if (!rune) return;
    if (!state.floorQuestStats) {
      state.floorQuestStats = { sameFirstLastWins: 0, eliteHighHpWin: false, stonesAcquired: 0, goldSpent: 0 };
    }
    state.floorQuestStats.stonesAcquired = (state.floorQuestStats.stonesAcquired || 0) + 1;

    if (rune.isSecret || CombatEngine.isSecretType(rune.type)) {
      if (!state.secretRunes) state.secretRunes = {};
      const sk = rune.secretKey || rune.type;
      state.secretRunes[sk] = rune;
      if (!state.library.some((x) => x.uid === rune.uid)) {
        state.library.push(rune);
      }
      return;
    }

    if (autoEquip) {
      const types = CombatEngine.getRuneTypes(rune);
      // For multicolored runes, prefer the matching slot with the lowest currently equipped rarity
      const sortedTypes = types.slice().sort((a, b) => {
        const ra = state.runes[a] ? (state.runes[a].rarityIdx || 0) : -1;
        const rb = state.runes[b] ? (state.runes[b].rarityIdx || 0) : -1;
        if (ra !== rb) return ra - rb;
        return (a === rune.type ? 0 : 1) - (b === rune.type ? 0 : 1);
      });
      const targetSlot = sortedTypes[0] || rune.type;
      const bestOwnedBefore = state.library.reduce((mx, r) => {
        if (!r.loaned && !r.isSecret && CombatEngine.getRuneTypes(r).includes(targetSlot)) {
          return Math.max(mx, r.rarityIdx || 0);
        }
        return mx;
      }, -1);
      const eqRar = state.runes[targetSlot] ? (state.runes[targetSlot].rarityIdx || 0) : -1;
      const rRar = rune.rarityIdx || 0;
      state.library.push(rune);
      if (eqRar < 0 || (rRar >= bestOwnedBefore && rRar > eqRar)) {
        equipRuneToSlot(rune, targetSlot);
      }
      return;
    }
    state.library.push(rune);
  }

  function autoEquipFallback(type) {
    const isBackup = (r) => (String(r.desc || '').includes('(backup)') ? 1 : 0);
    const statScore = (r) => (r.atk || 0) + (r.blk || 0) + (r.doom || 0) * 2 + (r.heal || 0) + (r.gold || 0);
    const candidates = state.library
      .filter((r) => CombatEngine.getRuneTypes(r).includes(type) && !r.loaned && !Object.entries(state.runes || {}).some(([k, eq]) => k !== type && eq && eq.uid === r.uid))
      .sort(
        (a, b) =>
          (b.rarityIdx || 0) - (a.rarityIdx || 0) ||
          isBackup(a) - isBackup(b) ||
          (b.honedCount || 0) - (a.honedCount || 0) ||
          statScore(b) - statScore(a)
      );
    state.runes[type] = candidates[0] || null;
  }

  function getBaseRuneName(name) {
    return String(name || '').replace(/\++$/, '');
  }

  function getOwnedRuneNames() {
    const lib = (state && state.library) || [];
    return new Set(lib.map((r) => getBaseRuneName(r.name)));
  }

  function pickUnownedRune(preferredType, rarIdx, extraExclude = null, allowedTypes = ['A', 'B', 'C', 'D']) {
    const blocked = new Set([...getOwnedRuneNames(), ...(extraExclude || [])]);
    const typesOrder = [preferredType, ...allowedTypes.filter((t) => t !== preferredType)].filter((t) =>
      allowedTypes.includes(t)
    );
    for (const t of typesOrder) {
      const picked = CombatEngine.getRandomRuneAtRarity(t, rarIdx, blocked, true);
      if (picked) return picked;
    }
    for (let step = 1; step <= 5; step++) {
      if (rarIdx + step <= 5) {
        for (const t of typesOrder) {
          const picked = CombatEngine.getRandomRuneAtRarity(t, rarIdx + step, blocked, true);
          if (picked) return picked;
        }
      }
      if (rarIdx - step >= 1) {
        for (const t of typesOrder) {
          const picked = CombatEngine.getRandomRuneAtRarity(t, rarIdx - step, blocked, true);
          if (picked) return picked;
        }
      }
    }
    return null;
  }

  function enchantRandomEquipped(mult = 2) {
    const pool = getActiveCombatSlotKeys()
      .map(getCombatRuneByKey)
      .filter((r) => r && !CombatEngine.isConfoundingRune(r));
    if (!pool.length) return null;
    const chosen = pickRandom(pool);
    chosen.repeatHits = CombatEngine.addReplayMultiplier(chosen.repeatHits, mult);
    return chosen;
  }

  function buildFloorTileMap() {
    floorTiles = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) {
        const hash = Math.abs(Math.sin(c * 12.9898 + r * 78.233 + state.floor * 37) * 43758.5453);
        const variant = Math.floor((hash % 1) * 10);
        row.push(variant);
      }
      floorTiles.push(row);
    }
  }

  function buildShopStock(floorNum) {
    const fb = Math.max(0, floorNum - 1);
    const fBonus = Math.floor(fb * 2);
    const targetRarity = Math.min(CombatEngine.MAX_STANDARD_RARITY, Math.max(1, Math.floor((floorNum + 1) / 2)));
    const highRarity = Math.min(CombatEngine.MAX_STANDARD_RARITY, targetRarity + 1);

    function pickTypeExcluding(ex) {
      for (let i = 0; i < 8; i++) {
        const t = rollWeightedType();
        if (t !== ex) return t;
      }
      return pickRandom(['A', 'B', 'C', 'D'].filter((x) => x !== ex));
    }

    const ownedSecretKeysList = CombatEngine.SECRET_KEYS.filter((k) => Boolean(state && state.secretRunes && state.secretRunes[k]));
    const allOwnedUpgradeSlots = ['A', 'B', 'C', 'D', ...ownedSecretKeysList];
    const gemType = rollWeightedType();
    const rareGemType = pickTypeExcluding(gemType);
    const polishType = pickRandom(allOwnedUpgradeSlots.filter((x) => x !== gemType));
    const slotBuffType = pickRandom(allOwnedUpgradeSlots);
    const slotReplayType = pickRandom(allOwnedUpgradeSlots.filter((x) => x !== slotBuffType));
    const shopUsedNames = new Set();
    const gemRune = pickUnownedRune(gemType, targetRarity, shopUsedNames);
    if (gemRune) shopUsedNames.add(gemRune.name);
    const rareGemRune = pickUnownedRune(rareGemType, Math.max(3, highRarity), shopUsedNames);
    if (rareGemRune) shopUsedNames.add(rareGemRune.name);
    const legGemRune = pickUnownedRune(rollWeightedType(), 5, shopUsedNames);
    if (legGemRune) shopUsedNames.add(legGemRune.name);
    const polishMeta = CombatEngine.getGemMeta(polishType);
    const slotMeta = CombatEngine.getGemMeta(slotBuffType);
    const slotReplayMeta = CombatEngine.getGemMeta(slotReplayType);

    const ownedSecretKeys = new Set(Object.keys((state && state.secretRunes) || {}));
    const hasUnownedSecret = CombatEngine.SECRET_KEYS.some((k) => !ownedSecretKeys.has(k));

    // Weighted pool: card upgrades apply to 1 rune; more expensive Slot upgrades apply permanently to whatever sits in that Slot!
    const catalog = [
      { id: 'vial', weight: 19, name: 'Crimson Vial', color: '#86efac', sprite: 'item_vial', baseCost: 6, sub: 'Healing Potion', desc: 'Restores +24 HP immediately.' },
      { id: 'bandage', weight: 15, name: 'Field Bandage', color: '#86efac', sprite: 'item_vial', baseCost: 4, sub: 'Quick Remedy', desc: 'Restores +16 HP immediately.' },
      { id: 'ration', weight: 13, name: 'Tavern Ration', color: '#fde68a', sprite: 'item_bag', baseCost: 4, sub: 'Camp Supply', desc: 'Restores +14 HP immediately.' },
      { id: 'iron_flask', weight: 11, name: 'Ironheart Flask', color: '#38bdf8', sprite: 'item_vial', baseCost: 11, sub: 'Vital Draught', desc: 'Full Heal + permanently gain +6 Max HP.' },
      { id: 'blood_chalice', weight: 7, name: 'Crimson Chalice', color: '#fb7185', sprite: 'item_vial', baseCost: 8, sub: 'Blood Bargain', desc: 'Pay 20 HP (non-lethal) to permanently gain +24 Max HP & +8 Coins!' },
      { id: 'golden_dice', weight: 7, name: 'Gilded Loaded Die', color: '#facc15', sprite: 'item_lucky', baseCost: 10, sub: 'Tavern Gamble', desc: '50% chance to win +25 Coins; otherwise permanently gain +10 Max HP!' },
      { id: 'polish', weight: 17, name: `${polishMeta.gem} Polish`, color: polishMeta.color, sprite: 'item_polish', baseCost: 11, polishType, sub: 'Rune Hone (1 Card)', desc: `Permanently hones ALL stats on your active ${polishMeta.gem} stone.` },
      { id: 'slot_polish', weight: 8 + fb * 0.8, name: `${slotMeta.gem} Slot Grindstone`, color: slotMeta.color, sprite: 'item_polish', baseCost: 22 + Math.round(fBonus * 0.5), slotType: slotBuffType, sub: 'Slot Hone (Permanent Slot)', desc: `Buffs your ${slotMeta.gem} SLOT (+1 Hone forever) — applies to ANY stone placed in ${slotMeta.gem}!` },
      { id: 'charm', weight: 12, name: "Haggler's Charm", color: '#5eead4', sprite: 'item_tonic', baseCost: 8, sub: 'Tiny Relic', desc: 'Gain +4 Max HP & Heal +8 HP.' },
      { id: 'tonic', weight: 10, name: 'Vitality Tonic', color: '#bbf7d0', sprite: 'item_tonic', baseCost: 14 + fBonus, sub: 'Boon Elixir', desc: 'Permanently gain +8 Max HP & Heal +8 HP.' },
      { id: 'twin_polish', weight: 7, name: 'Twin Whetstone', color: '#facc15', sprite: 'item_polish', baseCost: 17, sub: 'Rune Hone (2 Cards)', desc: 'Permanently hones ALL stats on TWO random equipped runes.' },
      { id: 'whetstone_box', weight: 4.5 + fb * 0.5, name: 'Master Polish Kit', color: '#fbbf24', sprite: 'item_polish', baseCost: 24 + fBonus, sub: 'Guild Craft', desc: 'Permanently +1 Hones ALL of your equipped stones (including Secrets)!' },
      { id: 'slot_master', weight: 2.5 + fb * 0.4, name: 'Universal Socket Charm', color: '#facc15', sprite: 'item_polish', baseCost: 34 + fBonus, sub: 'Omni Slot Buff', desc: 'Permanently grants +1 Hone to ALL of your active Slots forever!' },
      { id: 'chrono_hourglass', weight: 5, name: 'Chronos Hourglass', color: '#fbbf24', sprite: 'item_beaker', baseCost: 16 + fBonus, sub: 'Sub-Slot Catalyst', desc: 'Grants +SLOT permanently to a random equipped stone without one (or +2 Hone to a Slot)!' },
      { id: 'crucible', weight: 6, name: 'Pocket Crucible', color: '#c084fc', sprite: 'item_beaker', baseCost: 9, sub: 'Lab Catalyst', desc: 'Finishes active Researcher study, or hones a rune!' },
      { id: 'satchel', weight: 6, name: 'Gilded Satchel', color: '#fde047', sprite: 'item_bag', baseCost: 13, sub: 'Passive Income', desc: 'Earn +1 bonus Coin after every fight for the rest of the run!' },
      { id: 'merchant_vip', weight: 5, name: "Merchant's Charter", color: '#fde68a', sprite: 'item_scroll', baseCost: 15, sub: 'Trade Guild', desc: 'Lowers Shop Refresh cost by -2 Coins & grants +1 bonus Coin per fight!' },
      { id: 'hearth_kettle', weight: 8, name: 'Hearth Kettle', color: '#4ade80', sprite: 'item_tonic', baseCost: 14 + fBonus, sub: 'Campfire Relic', desc: 'Whenever you Rest at a Campfire (even at full HP!), permanently gain +6 Max HP & +6 HP!' },
      { id: 'barter_seal', weight: 6, name: 'Barter Writ', color: '#e2e8f0', sprite: 'item_scroll', baseCost: 9, sub: 'Merchant Seal', desc: 'Refreshes your floor Researcher upgrade & Heal +12 HP.' },
      { id: 'heart_gold', weight: 4, name: 'Elixir of Titans', color: '#4ade80', sprite: 'item_tonic', baseCost: 19 + fBonus, sub: 'Rare Draught', desc: 'Gain +14 Max HP & Full Heal!' },
      { id: 'archmage', weight: 4, name: 'Ascension Draught', color: '#c084fc', sprite: 'item_beaker', baseCost: 21, sub: 'Rare Alchemy', desc: 'Upgrades a random equipped rune to the NEXT rarity tier!' },
      { id: 'prism_mirror', weight: 3 + fb * 0.4, name: 'Prismatic Catalyst', color: '#e879f9', sprite: 'item_beaker', baseCost: 30 + fBonus, sub: 'Grand Alchemy', desc: 'Upgrades TWO random equipped runes to the NEXT rarity tier!' },
      { id: 'enchant_x2', weight: 4 + fb * 1.1, name: 'Twin Seal Scroll', color: '#facc15', sprite: 'item_scroll', baseCost: 18 + fBonus, sub: 'Rune Replay (+×2)', desc: 'Choose an equipped stone to add ×2 Replay (stacks additively: ×2 → ×4 → ×6; multiplies with Slot)!' },
      { id: 'enchant_x3', weight: 1.5 + fb * 0.5, name: 'Tri-Echo Sigil', color: '#c084fc', sprite: 'item_lucky', baseCost: 28 + fBonus, sub: 'Mythic Replay (+×3)', desc: 'Choose an equipped stone to add ×3 Replay (stacks additively on stone; multiplies with Slot buffs)!' },
      { id: 'slot_replay', weight: 2.5 + fb * 0.8, name: `${slotReplayMeta.gem} Slot Echo Sigil`, color: slotReplayMeta.color, sprite: 'item_lucky', baseCost: 36 + fBonus, slotType: slotReplayType, sub: 'Slot Replay (+×2)', desc: `Grants ×2 Replay to your ${slotReplayMeta.gem} SLOT forever (stacks ×2 → ×4 → ×6; multiplies against stones inside)!` },
      { id: 'lucky_winner', weight: 2, name: 'Lucky Winner!', color: '#facc15', sprite: 'item_lucky', baseCost: 0, isFree: true, sub: 'Ultra-Rare Ticket', desc: 'Claim +25 Gold for FREE!!' },
      { id: 'relic_frag', weight: 2, name: 'Super Rune Shard', color: '#2dd4bf', sprite: 'item_lucky', baseCost: 24, sub: 'Mythic Relic', desc: 'Awakens a random Super Rune passive relic (or stacks a copy if all 30 are owned)!' },
      ...(hasUnownedSecret
        ? [
            {
              id: 'secret_drop',
              weight: 0.45 + fb * 0.1,
              name: 'Astral Secret Vault',
              color: '#f0abfc',
              sprite: 'brand_rune',
              baseCost: 75 + fBonus * 2,
              sub: 'Ultra-Rare Secret Stone',
              desc: 'Unlocks 1 random unowned Secret Stone Type immediately (OPAL, CHROME, AMBER, etc.)!',
            },
          ]
        : []),
    ];
    if (gemRune) {
      const gemMeta = CombatEngine.getGemMeta(gemRune.type);
      catalog.push({ id: 'gem', weight: 18, name: gemRune.name, color: gemMeta.color, rune: gemRune, baseCost: 8 + (gemRune.rarityIdx || targetRarity) * 4 });
    }
    if (rareGemRune) {
      const rareGemMeta = CombatEngine.getGemMeta(rareGemRune.type);
      catalog.push({ id: 'rare_gem', weight: 6 + fb * 2.5, name: rareGemRune.name, color: rareGemMeta.color, rune: rareGemRune, baseCost: 16 + fBonus });
    }
    if (legGemRune) {
      const legGemMeta = CombatEngine.getGemMeta(legGemRune.type);
      catalog.push({ id: 'legend_gem', weight: 2 + fb * 1.5, name: legGemRune.name, color: legGemMeta.color, rune: legGemRune, baseCost: 26 + fBonus });
    }

    const chosen = [];
    const remaining = catalog.slice();
    for (let slot = 0; slot < 5 && remaining.length > 0; slot++) {
      const totalW = remaining.reduce((acc, it) => acc + it.weight, 0);
      let roll = Math.random() * totalW;
      let pickIdx = 0;
      for (let i = 0; i < remaining.length; i++) {
        roll -= remaining[i].weight;
        if (roll <= 0) {
          pickIdx = i;
          break;
        }
      }
      const raw = remaining.splice(pickIdx, 1)[0];
      let discountPct = 0;
      let cost = raw.baseCost;
      if (!raw.isFree && cost >= 6 && Math.random() < 0.28) {
        discountPct = Math.random() < 0.3 ? 50 : 25;
        cost = Math.max(1, Math.round(cost * (1 - discountPct / 100)));
      }
      chosen.push({
        ...raw,
        uid: `shop_${slot}_${Math.random().toString(36).slice(2, 7)}`,
        cost,
        discountPct,
        sold: false,
      });
    }

    return { items: chosen };
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function setupFloor(floorNum) {
    state.floor = floorNum;
    state.bossDefeated = false;
    state.restUsed = false;
    state.researcherVisited = false;
    state.researchUsesThisFloor = 0;
    state.shopRefreshCount = 0;
    state.floorQuestStats = {
      sameFirstLastWins: 0,
      eliteHighHpWin: false,
      stonesAcquired: 0,
      goldSpent: 0,
      winsThisFloor: 0,
      highHpWinsThisFloor: 0,
      fastWinsThisFloor: 0,
      peakBeatDmg: 0,
      peakEnemyDoom: 0,
      peakBlock: 0,
    };
    const pickedQuests = QUEST_TEMPLATES.slice().sort(() => Math.random() - 0.5).slice(0, 2);
    const firstReward = pickSuperRelicRewardKey([]);
    const secondReward = pickSuperRelicRewardKey([firstReward]);
    state.floorQuests = [
      { questId: pickedQuests[0].id, rewardKey: firstReward, claimed: false },
      { questId: pickedQuests[1].id, rewardKey: secondReward, claimed: false },
    ];
    state.exitCinematic = null;
    state.shopStock = buildShopStock(floorNum);
    state.player.x = 44;
    state.player.y = 146;
    moveTarget = null;
    pendingInteractId = null;
    buildFloorTileMap();

    const linearFloor = Math.min(floorNum, 5);
    const over5 = Math.max(0, floorNum - 5);
    const scale = (1 + (linearFloor - 1) * 0.45) * Math.pow(1.22, over5);
    const hpMul = (n) => Math.round(n * scale);
    const dmgScale = (1 + (linearFloor - 1) * 0.3) * Math.pow(1.16, over5);
    const dmgMul = (n) => Math.round(n * dmgScale);
    const doomLow = floorNum === 1 ? 1 : dmgMul(2);

    const slot1Pool = [
      // FIRE (2) — Attack-heavy
      {
        sprite: 'mite',
        elements: ['fire'],
        name: floorNum === 1 ? 'Ember Mite' : `Ember Mite Lv.${floorNum}`,
        hp: hpMul(36),
        trait: 'rubyThorns',
        traitDesc: 'Jagged Carapace: Deals 6 DMG back (hits Block first) whenever you play a Ruby.',
        moves: [
          { label: `Pincer`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Cinder Bite`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          floorNum === 1 ? { label: `Hiss`, desc: `Blank turn (no action)` } : { label: `Spark Flare`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Heat Shell`, blk: dmgMul(6), atk: dmgMul(6), desc: `${dmgMul(6)} DMG, +${dmgMul(6)} Blk` },
          { label: `Flame Slam`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
      {
        sprite: 'bat',
        elements: ['fire'],
        name: floorNum === 1 ? 'Cinder Bat' : `Blaze Bat Lv.${floorNum}`,
        hp: hpMul(34),
        trait: 'batSwoop',
        traitDesc: 'Echo Wing: Gains +4 Block whenever it uses an attack beat!',
        moves: [
          { label: `Swoop`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Ember Fang`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          floorNum === 1 ? { label: `Screech`, desc: `Blank turn (no action)` } : { label: `Ash Dive`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Wing Fold`, blk: dmgMul(6), atk: dmgMul(4), desc: `${dmgMul(4)} DMG, +${dmgMul(6)} Blk` },
          { label: `Dive Strike`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
      // WATER (2) — Block-heavy
      {
        sprite: 'slime',
        elements: ['water'],
        name: floorNum === 1 ? 'Tide Slime' : `Tide Slime Lv.${floorNum}`,
        hp: hpMul(40),
        startBlock: dmgMul(10),
        trait: 'slimeSplit',
        traitDesc: `Gelatinous Armor: Starts battle with +${dmgMul(10)} Block.`,
        moves: [
          { label: `Harden`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Splash Bash`, atk: dmgMul(8), desc: `Deal ${dmgMul(8)} DMG` },
          floorNum === 1 ? { label: `Ripple`, desc: `Blank turn (no action)` } : { label: `Foam Guard`, blk: dmgMul(10), desc: `Block ${dmgMul(10)}` },
          { label: `Brine Wall`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Wave Slam`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
        ],
      },
      {
        sprite: 'crab',
        elements: ['water'],
        name: floorNum === 1 ? 'Tide Crab' : `Reef Crab Lv.${floorNum}`,
        hp: hpMul(38),
        trait: 'secondTriggerBlock',
        traitDesc: 'Shell Reflex: Gains +4 Block the 2nd time each stone triggers in battle.',
        moves: [
          { label: `Carapace`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Pinch`, atk: dmgMul(8), blk: dmgMul(6), desc: `${dmgMul(8)} DMG, +${dmgMul(6)} Blk` },
          floorNum === 1 ? { label: `Bubbles`, desc: `Blank turn (no action)` } : { label: `Bubble Ward`, blk: dmgMul(10), desc: `Block ${dmgMul(10)}` },
          { label: `Shell Curl`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Claw Slam`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
        ],
      },
      // EARTH (2) — Heal-heavy
      {
        sprite: 'sprout',
        elements: ['earth'],
        name: floorNum === 1 ? 'Moss Sprout' : `Moss Sprout Lv.${floorNum}`,
        hp: hpMul(40),
        trait: 'emeraldDrain',
        traitDesc: 'Sap Leech: Heals +6 HP whenever you play an Emerald.',
        moves: [
          { label: `Root Ward`, blk: dmgMul(6), desc: `Block ${dmgMul(6)}` },
          { label: `Leaf Lash`, atk: dmgMul(8), desc: `Deal ${dmgMul(8)} DMG` },
          { label: `Photosynth`, healEnemy: dmgMul(8), desc: `Heal ${dmgMul(8)} HP` },
          { label: `Dew Sip`, healEnemy: dmgMul(8), blk: dmgMul(4), desc: `Heal ${dmgMul(8)}, +${dmgMul(4)} Blk` },
          { label: `Vine Strike`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
        ],
      },
      {
        sprite: 'toad',
        elements: ['earth'],
        name: floorNum === 1 ? 'Bog Toad' : `Mire Toad Lv.${floorNum}`,
        hp: hpMul(42),
        trait: 'thornAura',
        traitDesc: 'Briar Coat: Reflects 4 DMG back (hits Block first) whenever taking unblocked DMG!',
        moves: [
          { label: `Mud Coat`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `Tongue Lash`, atk: dmgMul(8), desc: `Deal ${dmgMul(8)} DMG` },
          { label: `Bog Mend`, healEnemy: dmgMul(10), desc: `Heal ${dmgMul(10)} HP` },
          { label: `Lily Balm`, healEnemy: dmgMul(8), atk: dmgMul(4), desc: `${dmgMul(4)} DMG & Heal ${dmgMul(8)}` },
          { label: `Belly Flop`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
        ],
      },
      // DARK (2) — Doom-heavy
      {
        sprite: 'rat',
        elements: ['dark'],
        name: floorNum === 1 ? 'Crypt Rat' : `Plague Rat Lv.${floorNum}`,
        hp: hpMul(36),
        trait: 'onyxFeed',
        traitDesc: 'Dark Echo: Inflicts +1 Doom on you whenever you play an Onyx.',
        moves: [
          { label: `Plague Nip`, atk: dmgMul(4), doomPlayer: doomLow, desc: `${dmgMul(4)} DMG & +${doomLow} Doom` },
          { label: `Burrow`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          floorNum === 1 ? { label: `Chitter`, doomPlayer: 1, desc: `+1 Doom` } : { label: `Pestilence`, doomPlayer: doomLow, desc: `+${doomLow} Doom` },
          { label: `Blight Scratch`, atk: dmgMul(6), doomPlayer: 1, desc: `${dmgMul(6)} DMG & +1 Doom` },
          { label: `Rot Frenzy`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
        ],
      },
      {
        sprite: 'wraith',
        elements: ['dark'],
        name: floorNum === 1 ? 'Dusk Shade' : `Gloom Shade Lv.${floorNum}`,
        hp: hpMul(36),
        trait: 'doomResist',
        traitDesc: 'Spectral Shroud: Halves all incoming Doom applied per trigger (min 1).',
        moves: [
          { label: `Shadow Fade`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `Hex Whisper`, doomPlayer: doomLow, desc: `+${doomLow} Doom` },
          { label: `Chill Touch`, atk: dmgMul(8), desc: `Deal ${dmgMul(8)} DMG` },
          { label: `Night Curse`, atk: dmgMul(4), doomPlayer: doomLow, desc: `${dmgMul(4)} DMG & +${doomLow} Doom` },
          { label: `Soul Chill`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
        ],
      },
    ];

    const slot2Pool = [
      // FIRE (2)
      {
        sprite: 'hound',
        elements: ['fire'],
        name: floorNum === 1 ? 'Ember Hound' : `Hell Hound Lv.${floorNum}`,
        hp: hpMul(42),
        trait: 'oddBeatFury',
        traitDesc: 'Flame Scent: Deals +4 bonus DMG on its odd beats (1, 3, and 5).',
        moves: [
          { label: `Lunge`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Brace`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `Flame Tear`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Blaze Fang`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Savage Jaw`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
      {
        sprite: 'imp',
        elements: ['fire'],
        name: floorNum === 1 ? 'Cinder Imp' : `Hell Imp Lv.${floorNum}`,
        hp: hpMul(40),
        trait: 'beat3Spite',
        traitDesc: 'Cinder Trap: Deals 4 extra fire DMG directly at Beat 3 every cycle.',
        moves: [
          { label: `Spark Ward`, blk: dmgMul(6), desc: `Block ${dmgMul(6)}` },
          { label: `Flame Claw`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Pyre Strike`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Ashen Snap`, atk: dmgMul(10), blk: dmgMul(4), desc: `${dmgMul(10)} DMG, +${dmgMul(4)} Blk` },
          { label: `Inferno Dive`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
      // WATER (2)
      {
        sprite: 'skeleton',
        elements: ['water'],
        name: floorNum === 1 ? 'Frost Sentinel' : `Frost Knight Lv.${floorNum}`,
        hp: hpMul(44),
        trait: 'sapphireTax',
        traitDesc: 'Shatter Shield: Gains +6 Block whenever you play a Sapphire.',
        moves: [
          { label: `Ice Wall`, blk: dmgMul(14), desc: `Block ${dmgMul(14)}` },
          { label: `Chill Blade`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Shield Bash`, atk: dmgMul(8), blk: dmgMul(8), desc: `${dmgMul(8)} DMG, +${dmgMul(8)} Blk` },
          { label: `Glacier Guard`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Frost Split`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
        ],
      },
      {
        sprite: 'serpent',
        elements: ['water'],
        name: floorNum === 1 ? 'Sea Serpent' : `Tide Serpent Lv.${floorNum}`,
        hp: hpMul(44),
        startBlock: dmgMul(8),
        trait: 'slimeSplit',
        traitDesc: `Scale Mist: Starts battle with +${dmgMul(8)} Block.`,
        moves: [
          { label: `Scale Coils`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Aqua Fang`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Tidal Shell`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Mist Guard`, blk: dmgMul(10), atk: dmgMul(4), desc: `${dmgMul(4)} DMG, +${dmgMul(10)} Blk` },
          { label: `Crush Tide`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
        ],
      },
      // EARTH (2)
      {
        sprite: 'golem',
        elements: ['earth'],
        name: floorNum === 1 ? 'Moss Golem' : `Stone Golem Lv.${floorNum}`,
        hp: hpMul(46),
        trait: 'emeraldDrain',
        traitDesc: 'Sap Leech: Heals +6 HP whenever you play an Emerald.',
        moves: [
          { label: `Granite`, blk: dmgMul(10), desc: `Block ${dmgMul(10)}` },
          { label: `Boulder`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Living Moss`, healEnemy: dmgMul(10), desc: `Heal ${dmgMul(10)} HP` },
          { label: `Regrowth`, healEnemy: dmgMul(8), blk: dmgMul(6), desc: `Heal ${dmgMul(8)}, +${dmgMul(6)} Blk` },
          { label: `Crush`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
        ],
      },
      {
        sprite: 'treant',
        elements: ['earth'],
        name: floorNum === 1 ? 'Bramble Sprite' : `Thornbark Lv.${floorNum}`,
        hp: hpMul(44),
        trait: 'thornAura',
        traitDesc: 'Briar Coat: Reflects 4 DMG back (hits Block first) whenever taking unblocked DMG!',
        moves: [
          { label: `Bark Skin`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `Thorn Whip`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Deep Root`, healEnemy: dmgMul(12), desc: `Heal ${dmgMul(12)} HP` },
          { label: `Sap Mend`, healEnemy: dmgMul(8), atk: dmgMul(6), desc: `${dmgMul(6)} DMG & Heal ${dmgMul(8)}` },
          { label: `Timber Smash`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
        ],
      },
      // DARK (2)
      {
        sprite: 'cultist',
        elements: ['dark'],
        name: floorNum === 1 ? 'Void Acolyte' : `Abyss Cultist Lv.${floorNum}`,
        hp: hpMul(44),
        trait: 'onyxFeed',
        traitDesc: 'Dark Echo: Inflicts +1 Doom on you whenever you play an Onyx.',
        moves: [
          { label: `Shadow Veil`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `Ruin Chant`, doomPlayer: doomLow, desc: `+${doomLow} Doom` },
          { label: `Dark Bolt`, atk: dmgMul(8), doomPlayer: 1, desc: `${dmgMul(8)} DMG & +1 Doom` },
          { label: `Dark Mend`, healEnemy: dmgMul(6), desc: `Heal ${dmgMul(6)} HP` },
          { label: `Soul Lash`, atk: dmgMul(10), doomPlayer: 1, desc: `${dmgMul(10)} DMG & +1 Doom` },
        ],
      },
      {
        sprite: 'skeleton',
        elements: ['dark'],
        name: floorNum === 1 ? 'Umbral Ghoul' : `Dread Ghoul Lv.${floorNum}`,
        hp: hpMul(42),
        trait: 'doomArmor',
        traitDesc: 'Pact Ward: Gains +6 Block each beat while you suffer from Doom.',
        moves: [
          { label: `Crypt Shroud`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `Blight Claw`, atk: dmgMul(8), doomPlayer: 1, desc: `${dmgMul(8)} DMG & +1 Doom` },
          { label: `Dread Howl`, doomPlayer: doomLow, desc: `+${doomLow} Doom` },
          { label: `Rot Bite`, atk: dmgMul(8), desc: `Deal ${dmgMul(8)} DMG` },
          { label: `Gloom Rend`, atk: dmgMul(10), doomPlayer: 1, desc: `${dmgMul(10)} DMG & +1 Doom` },
        ],
      },
    ];

    const slot3Pool = [
      // FIRE (2)
      {
        sprite: 'goblin',
        elements: ['fire'],
        name: floorNum === 1 ? 'Goblin Bruiser' : `Goblin Raider Lv.${floorNum}`,
        hp: hpMul(48),
        trait: 'cycleHaste',
        traitDesc: 'Skirmisher: Attacks deal +4 bonus DMG from Cycle 2 onward.',
        moves: [
          { label: `Guard`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `SMASH`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Shield Jab`, atk: dmgMul(10), blk: dmgMul(6), desc: `${dmgMul(10)} DMG, +${dmgMul(6)} Blk` },
          { label: `Fierce Swing`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Pyre Club`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
      {
        sprite: 'mage',
        elements: ['fire'],
        name: floorNum === 1 ? 'Flame Warlock' : `Pyre Warlock Lv.${floorNum}`,
        hp: hpMul(44),
        trait: 'beat3Spite',
        traitDesc: 'Cinder Trap: Deals 4 extra fire DMG directly at Beat 3 every cycle.',
        moves: [
          { label: `Spark Ward`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `Firebolt`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Blaze Surge`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Cinder Storm`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Solar Flare`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
        ],
      },
      // WATER (2)
      {
        sprite: 'mimic',
        elements: ['water'],
        name: floorNum === 1 ? 'Gilded Mimic' : `Vault Mimic Lv.${floorNum}`,
        hp: hpMul(48),
        startBlock: dmgMul(10),
        trait: 'greedyTax',
        traitDesc: `Goldsnap: Starts with +${dmgMul(10)} Block & steals +4 Block whenever you play an Emerald!`,
        moves: [
          { label: `Lid Slam`, blk: dmgMul(14), desc: `Block ${dmgMul(14)}` },
          { label: `Snap Bite`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Iron Coffer`, blk: dmgMul(14), desc: `Block ${dmgMul(14)}` },
          { label: `Swallow Balm`, healEnemy: dmgMul(6), blk: dmgMul(8), desc: `Heal ${dmgMul(6)}, +${dmgMul(8)} Blk` },
          { label: `Vault Chomp`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
        ],
      },
      {
        sprite: 'sentinel',
        elements: ['water'],
        name: floorNum === 1 ? 'Tide Warden' : `Abyss Guardian Lv.${floorNum}`,
        hp: hpMul(50),
        trait: 'sapphireTax',
        traitDesc: 'Shatter Shield: Gains +6 Block whenever you play a Sapphire.',
        moves: [
          { label: `Tidal Shield`, blk: dmgMul(16), desc: `Block ${dmgMul(16)}` },
          { label: `Trident Thrust`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Seafoam Guard`, atk: dmgMul(6), blk: dmgMul(12), desc: `${dmgMul(6)} DMG, +${dmgMul(12)} Blk` },
          { label: `Brine Ward`, blk: dmgMul(14), desc: `Block ${dmgMul(14)}` },
          { label: `Riptide`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
        ],
      },
      // EARTH (2)
      {
        sprite: 'treant',
        elements: ['earth'],
        name: floorNum === 1 ? 'Grove Dryad' : `Elder Dryad Lv.${floorNum}`,
        hp: hpMul(48),
        trait: 'emeraldDrain',
        traitDesc: 'Sap Leech: Heals +6 HP whenever you play an Emerald.',
        moves: [
          { label: `Bark Ward`, blk: dmgMul(10), desc: `Block ${dmgMul(10)}` },
          { label: `Briar Lash`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Bloom`, healEnemy: dmgMul(14), desc: `Heal ${dmgMul(14)} HP` },
          { label: `Verdant Mend`, healEnemy: dmgMul(10), blk: dmgMul(8), desc: `Heal ${dmgMul(10)}, +${dmgMul(8)} Blk` },
          { label: `Root Strike`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
        ],
      },
      {
        sprite: 'goblin',
        elements: ['earth'],
        name: floorNum === 1 ? 'Goblin Shaman' : `Bramble Shaman Lv.${floorNum}`,
        hp: hpMul(48),
        trait: 'antiRepeat',
        traitDesc: 'Anti-Spam: Gains +6 Block whenever you repeat the same gemstone back-to-back!',
        moves: [
          { label: `Totem Guard`, blk: dmgMul(8), desc: `Block ${dmgMul(8)}` },
          { label: `Club Smash`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Herb Brew`, healEnemy: dmgMul(14), desc: `Heal ${dmgMul(14)} HP` },
          { label: `Bandage Chant`, healEnemy: dmgMul(10), blk: dmgMul(6), desc: `Heal ${dmgMul(10)}, +${dmgMul(6)} Blk` },
          { label: `Earthquake`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
        ],
      },
      // DARK (2)
      {
        sprite: 'cultist',
        elements: ['dark'],
        name: floorNum === 1 ? 'Plague Cantor' : `Blight Cantor Lv.${floorNum}`,
        hp: hpMul(48),
        trait: 'doomArmor',
        traitDesc: 'Pact Ward: Gains +6 Block each beat while you suffer from Doom.',
        moves: [
          { label: `Ash Hymnal`, blk: dmgMul(10), desc: `Block ${dmgMul(10)}` },
          { label: `Plague Bell`, atk: dmgMul(6), doomPlayer: doomLow, desc: `${dmgMul(6)} DMG & +${doomLow} Doom` },
          { label: `Cenotaph`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Ruin Chorus`, doomPlayer: floorNum === 1 ? 2 : dmgMul(2), desc: `+${floorNum === 1 ? 2 : dmgMul(2)} Doom` },
          { label: `Bell Toll`, atk: dmgMul(12), doomPlayer: 1, desc: `${dmgMul(12)} DMG & +1 Doom` },
        ],
      },
      {
        sprite: 'wraith',
        elements: ['dark'],
        name: floorNum === 1 ? 'Shadow Wraith' : `Specter Wraith Lv.${floorNum}`,
        hp: hpMul(46),
        trait: 'doomResist',
        traitDesc: 'Spectral Shroud: Halves all incoming Doom applied per trigger (min 1).',
        moves: [
          { label: `Mist Fade`, blk: dmgMul(10), desc: `Block ${dmgMul(10)}` },
          { label: `Chill Touch`, atk: dmgMul(10), desc: `Deal ${dmgMul(10)} DMG` },
          { label: `Wail`, atk: dmgMul(6), doomPlayer: doomLow, desc: `${dmgMul(6)} DMG & +${doomLow} Doom` },
          { label: `Abyssal Hex`, doomPlayer: floorNum === 1 ? 2 : dmgMul(2), desc: `+${floorNum === 1 ? 2 : dmgMul(2)} Doom` },
          { label: `Phase Strike`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
    ];

    const slotHardPool = [
      // FIRE (2: 1 Pure Fire + 1 Fire/Dark mix)
      {
        sprite: 'elite',
        elements: ['fire'],
        name: floorNum === 1 ? 'Fury Berserker' : `Infernal Brute F${floorNum}`,
        hp: hpMul(62),
        trait: 'antiRepeatRage',
        traitDesc: 'EXTRA HARD // Berserker Rage: +6 Block on repeated gems & +4 ATK per cycle!',
        moves: [
          { label: `Iron Guard`, blk: dmgMul(10), desc: `Block ${dmgMul(10)}` },
          { label: `REND`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
          { label: `Fury Cleave`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Fury Mend`, healEnemy: dmgMul(6), atk: dmgMul(8), desc: `${dmgMul(8)} DMG & Heal ${dmgMul(6)}` },
          { label: `Brutalize`, atk: dmgMul(18), desc: `Deal ${dmgMul(18)} DMG` },
        ],
      },
      {
        sprite: 'mage',
        elements: ['fire', 'dark'],
        name: floorNum === 1 ? 'Infernal Pyrelord' : `Ashen Pyrelord F${floorNum}`,
        hp: hpMul(58),
        trait: 'beat3Spite',
        traitDesc: 'EXTRA HARD // Cinder Seal: Deals 4 extra fire DMG directly at Beat 3 every cycle!',
        moves: [
          { label: `Ashen Ward`, blk: dmgMul(10), desc: `Block ${dmgMul(10)}` },
          { label: `Hellflare`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
          { label: `Dread Ember`, atk: dmgMul(8), doomPlayer: floorNum === 1 ? 2 : dmgMul(2), desc: `${dmgMul(8)} DMG & +${floorNum === 1 ? 2 : dmgMul(2)} Doom` },
          { label: `Scorch Hex`, atk: dmgMul(12), doomPlayer: 1, desc: `${dmgMul(12)} DMG & +1 Doom` },
          { label: `Meteor Burst`, atk: dmgMul(18), desc: `Deal ${dmgMul(18)} DMG` },
        ],
      },
      // WATER (2: 1 Pure Water + 1 Water/Fire mix)
      {
        sprite: 'juggernaut',
        elements: ['water'],
        name: floorNum === 1 ? 'Ironclad Juggernaut' : `Steel Colossus F${floorNum}`,
        hp: hpMul(62),
        startBlock: dmgMul(18),
        trait: 'bastionThorns',
        traitDesc: `EXTRA HARD // Bastion Plate: Starts with +${dmgMul(18)} Block & reflects 4 DMG when struck with Block!`,
        moves: [
          { label: `Tower Shield`, blk: dmgMul(18), desc: `Block ${dmgMul(18)}` },
          { label: `Shield Slam`, atk: dmgMul(12), blk: dmgMul(10), desc: `${dmgMul(12)} DMG, +${dmgMul(10)} Blk` },
          { label: `Glacier Shell`, blk: dmgMul(16), desc: `Block ${dmgMul(16)}` },
          { label: `Crushing Iron`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Rampart`, blk: dmgMul(14), atk: dmgMul(8), desc: `${dmgMul(8)} DMG, +${dmgMul(14)} Blk` },
        ],
      },
      {
        sprite: 'sentinel',
        elements: ['water', 'fire'],
        name: floorNum === 1 ? 'Storm Sentinel' : `Arcane Sentinel F${floorNum}`,
        hp: hpMul(60),
        trait: 'thunderPulse',
        traitDesc: 'EXTRA HARD // Storm Core: Deals 6 lightning DMG directly at Beats 2 & 4 every cycle!',
        moves: [
          { label: `Aegis Coil`, blk: dmgMul(16), desc: `Block ${dmgMul(16)}` },
          { label: `Arc Bolt`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
          { label: `Tempest Guard`, blk: dmgMul(12), atk: dmgMul(8), desc: `${dmgMul(8)} DMG, +${dmgMul(12)} Blk` },
          { label: `Overcharge`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Thunderclap`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
        ],
      },
      // EARTH (2: 1 Pure Earth + 1 Earth/Water mix)
      {
        sprite: 'treant',
        elements: ['earth'],
        name: floorNum === 1 ? 'Verdant Elder' : `Elder Oak F${floorNum}`,
        hp: hpMul(64),
        trait: 'emeraldDrain',
        traitDesc: 'EXTRA HARD // Sap Leech: Heals +6 HP whenever you play an Emerald!',
        moves: [
          { label: `Canopy Guard`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Thorn Crush`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Heartwood`, healEnemy: dmgMul(16), desc: `Heal ${dmgMul(16)} HP` },
          { label: `Nature Balm`, healEnemy: dmgMul(14), blk: dmgMul(8), desc: `Heal ${dmgMul(14)}, +${dmgMul(8)} Blk` },
          { label: `Timber Slam`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
        ],
      },
      {
        sprite: 'golem',
        elements: ['earth', 'water'],
        name: floorNum === 1 ? 'Tidal Swampbeast' : `Mire Behemoth F${floorNum}`,
        hp: hpMul(64),
        startBlock: dmgMul(12),
        trait: 'thornAura',
        traitDesc: `EXTRA HARD // Bog Armor: Starts with +${dmgMul(12)} Block & reflects 4 DMG when taking unblocked DMG!`,
        moves: [
          { label: `Silt Shell`, blk: dmgMul(16), desc: `Block ${dmgMul(16)}` },
          { label: `Mire Crush`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Swamp Mend`, healEnemy: dmgMul(14), blk: dmgMul(10), desc: `Heal ${dmgMul(14)}, +${dmgMul(10)} Blk` },
          { label: `Algae Renew`, healEnemy: dmgMul(12), desc: `Heal ${dmgMul(12)} HP` },
          { label: `Tidal Slam`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
      // DARK (2: 1 Pure Dark + 1 Dark/Earth mix)
      {
        sprite: 'executioner',
        elements: ['dark'],
        name: floorNum === 1 ? 'Blight Executioner' : `Dread Headsman F${floorNum}`,
        hp: hpMul(58),
        trait: 'doomReaper',
        traitDesc: 'EXTRA HARD // Doom Reaper: Attacks deal +1 bonus DMG for every Doom stack on you!',
        moves: [
          { label: `Hooded Parries`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Mark of Axe`, atk: dmgMul(8), doomPlayer: floorNum === 1 ? 2 : dmgMul(2), desc: `${dmgMul(8)} DMG & +${floorNum === 1 ? 2 : dmgMul(2)} Doom` },
          { label: `Cleaver`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
          { label: `Soul Harvest`, doomPlayer: floorNum === 1 ? 2 : dmgMul(2), blk: dmgMul(6), desc: `+${floorNum === 1 ? 2 : dmgMul(2)} Doom, +${dmgMul(6)} Blk` },
          { label: `Behead`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
        ],
      },
      {
        sprite: 'cultist',
        elements: ['dark', 'earth'],
        name: floorNum === 1 ? 'Blood Scribe' : `Crimson Scribe F${floorNum}`,
        hp: hpMul(60),
        trait: 'leechStrike',
        traitDesc: 'EXTRA HARD // Blood Ink: Heals +4 HP whenever its attack deals unblocked damage!',
        moves: [
          { label: `Parchment Ward`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Seal of Debt`, atk: dmgMul(6), doomPlayer: floorNum === 1 ? 2 : dmgMul(2), desc: `${dmgMul(6)} DMG & +${floorNum === 1 ? 2 : dmgMul(2)} Doom` },
          { label: `Crimson Ink`, healEnemy: dmgMul(12), blk: dmgMul(8), desc: `Heal ${dmgMul(12)}, +${dmgMul(8)} Blk` },
          { label: `Sanguine Hex`, doomPlayer: floorNum === 1 ? 2 : dmgMul(2), healEnemy: dmgMul(8), desc: `Heal ${dmgMul(8)} & +${floorNum === 1 ? 2 : dmgMul(2)} Doom` },
          { label: `Rupture`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
    ];

    const bossPool = [
      // FIRE (2)
      {
        sprite: 'boss',
        elements: ['fire'],
        name: floorNum === 1 ? 'Dungeon Warden' : `Abyss Warden F${floorNum}`,
        hp: hpMul(76),
        trait: 'thornsA',
        traitDesc: 'Spiked Plate: Deals 4 DMG back every time you trigger a Ruby Strike!',
        moves: [
          { label: `Bastion`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Halberd`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
          { label: `Solar Slash`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `CLEAVE`, atk: dmgMul(20), desc: `Deal ${dmgMul(20)} DMG` },
          { label: `War Cry`, atk: dmgMul(10), blk: dmgMul(8), desc: `${dmgMul(10)} DMG, +${dmgMul(8)} Blk` },
        ],
      },
      {
        sprite: 'boss_drake',
        elements: ['fire', 'dark'],
        name: floorNum === 1 ? 'Infernal Drake' : `Cinder Wyrm F${floorNum}`,
        hp: hpMul(74),
        trait: 'oddBeatFury',
        traitDesc: 'Dragonfire: Deals +4 bonus DMG on its odd beats (1, 3, and 5)!',
        moves: [
          { label: `Dragon Breath`, atk: dmgMul(18), desc: `Deal ${dmgMul(18)} DMG` },
          { label: `Cinder Wing`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Ash Curse`, atk: dmgMul(10), doomPlayer: floorNum === 1 ? 2 : dmgMul(3), desc: `${dmgMul(10)} DMG & +${floorNum === 1 ? 2 : dmgMul(3)} Doom` },
          { label: `Meteor Dive`, atk: dmgMul(20), desc: `Deal ${dmgMul(20)} DMG` },
          { label: `Hellfire Roar`, atk: dmgMul(14), doomPlayer: 1, desc: `${dmgMul(14)} DMG & +1 Doom` },
        ],
      },
      // WATER (2)
      {
        sprite: 'boss_colossus',
        elements: ['water'],
        name: floorNum === 1 ? 'Glacier Colossus' : `Monolith Titan F${floorNum}`,
        hp: hpMul(72),
        startBlock: dmgMul(26),
        trait: 'startBastion',
        traitDesc: `Living Fortress: Starts with +${dmgMul(26)} Block & gains +4 Block whenever it takes unblocked damage.`,
        moves: [
          { label: `Ice Slab`, blk: dmgMul(18), desc: `Block ${dmgMul(18)}` },
          { label: `Glacier Fist`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Frost Wall`, blk: dmgMul(16), healEnemy: dmgMul(8), desc: `Heal ${dmgMul(8)}, +${dmgMul(16)} Blk` },
          { label: `Avalanche`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
          { label: `Tidal Guard`, atk: dmgMul(8), blk: dmgMul(12), desc: `${dmgMul(8)} DMG, +${dmgMul(12)} Blk` },
        ],
      },
      {
        sprite: 'boss_lich',
        elements: ['water', 'dark'],
        name: floorNum === 1 ? 'Chrono Lich' : `Chrono Archlich F${floorNum}`,
        hp: hpMul(72),
        trait: 'mirrorBeat5',
        traitDesc: 'Time Echo: On Beat 5, echoes its Beat 1 action at 50% power!',
        moves: [
          { label: `Hourglass`, atk: dmgMul(10), blk: dmgMul(10), desc: `${dmgMul(10)} DMG, +${dmgMul(10)} Blk` },
          { label: `Temporal Ward`, blk: dmgMul(18), desc: `Block ${dmgMul(18)}` },
          { label: `Time Rot`, doomPlayer: floorNum === 1 ? 2 : dmgMul(3), desc: `+${floorNum === 1 ? 2 : dmgMul(3)} Doom` },
          { label: `Rewind`, healEnemy: dmgMul(10), cleanseEnemyDoom: floorNum <= 2 ? 1 : 2, desc: `Heal ${dmgMul(10)} HP & -${floorNum <= 2 ? 1 : 2} Doom` },
          { label: `Frostburst`, atk: dmgMul(14), blk: dmgMul(8), desc: `${dmgMul(14)} DMG, +${dmgMul(8)} Blk` },
        ],
      },
      // EARTH (2)
      {
        sprite: 'boss_hydra',
        elements: ['earth'],
        name: floorNum === 1 ? 'Verdant Hydra' : `Elder Hydra F${floorNum}`,
        hp: hpMul(80),
        trait: 'hydraRegen',
        traitDesc: 'Hydra Scales: Heals +6 HP at start of Cycle 2+ & snaps for 4 DMG on Beat 1/5 Ruby hits.',
        moves: [
          { label: `Twin Bite`, atk: dmgMul(12), desc: `Deal ${dmgMul(12)} DMG` },
          { label: `Scale Wall`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Deep Mend`, healEnemy: dmgMul(14), blk: dmgMul(8), desc: `Heal ${dmgMul(14)}, +${dmgMul(8)} Blk` },
          { label: `Head Sprout`, healEnemy: dmgMul(16), desc: `Heal ${dmgMul(16)} HP` },
          { label: `Hydra Thrash`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
        ],
      },
      {
        sprite: 'boss_treant',
        elements: ['earth', 'water'],
        name: floorNum === 1 ? 'Worldroot Titan' : `Ancient Worldroot F${floorNum}`,
        hp: hpMul(78),
        startBlock: dmgMul(12),
        trait: 'emeraldDrain',
        traitDesc: `Sanctuary Core: Starts with +${dmgMul(12)} Block & heals +6 HP whenever you play an Emerald!`,
        moves: [
          { label: `Bark Citadel`, blk: dmgMul(16), desc: `Block ${dmgMul(16)}` },
          { label: `Root Slam`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Forest Bloom`, healEnemy: dmgMul(16), desc: `Heal ${dmgMul(16)} HP` },
          { label: `Sap Renewal`, healEnemy: dmgMul(12), blk: dmgMul(10), desc: `Heal ${dmgMul(12)}, +${dmgMul(10)} Blk` },
          { label: `Tidal Bough`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
        ],
      },
      // DARK (2)
      {
        sprite: 'boss_vampire',
        elements: ['dark', 'earth'],
        name: floorNum === 1 ? 'Crimson Sovereign' : `Blood Monarch F${floorNum}`,
        hp: hpMul(74),
        trait: 'bloodTribute',
        traitDesc: 'Sanguine Tithe: Heals +6 HP on every unblocked hit & gains +2 ATK each cycle.',
        moves: [
          { label: `Cloak`, blk: dmgMul(12), desc: `Block ${dmgMul(12)}` },
          { label: `Blood Fang`, atk: dmgMul(14), desc: `Deal ${dmgMul(14)} DMG` },
          { label: `Nightmare`, atk: dmgMul(8), doomPlayer: floorNum === 1 ? 2 : dmgMul(3), desc: `${dmgMul(8)} DMG & +${floorNum === 1 ? 2 : dmgMul(3)} Doom` },
          { label: `Feast`, atk: dmgMul(10), healEnemy: dmgMul(12), desc: `${dmgMul(10)} DMG & Heal ${dmgMul(12)}` },
          { label: `Crimson Dive`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
        ],
      },
      {
        sprite: 'boss_astral',
        elements: ['dark'],
        name: floorNum === 1 ? 'Astral Architect' : `Star Sovereign F${floorNum}`,
        hp: hpMul(76),
        trait: 'prismShift',
        traitDesc: 'Astral Matrix: Gains +6 Block & +2 ATK on every odd beat (1, 3, and 5)!',
        moves: [
          { label: `Starlight Prism`, atk: dmgMul(12), blk: dmgMul(8), desc: `${dmgMul(12)} DMG, +${dmgMul(8)} Blk` },
          { label: `Nebula Ward`, blk: dmgMul(14), cleanseEnemyDoom: 1, desc: `Block ${dmgMul(14)} & -1 Doom` },
          { label: `Cosmic Curse`, atk: dmgMul(8), doomPlayer: floorNum === 1 ? 2 : dmgMul(3), desc: `${dmgMul(8)} DMG & +${floorNum === 1 ? 2 : dmgMul(3)} Doom` },
          { label: `Void Eclipse`, doomPlayer: floorNum === 1 ? 2 : dmgMul(3), healEnemy: dmgMul(8), desc: `+${floorNum === 1 ? 2 : dmgMul(3)} Doom & Heal ${dmgMul(8)}` },
          { label: `Supernova`, atk: dmgMul(16), desc: `Deal ${dmgMul(16)} DMG` },
        ],
      },
    ];

    function pickDistinctCount(pool, count) {
      const bag = pool.slice().sort(() => Math.random() - 0.5);
      const out = [];
      for (let k = 0; k < count; k++) {
        out.push(bag[k % bag.length]);
      }
      return out;
    }

    const star1Count = Math.random() < 0.5 ? 1 : 2;
    const star2Count = Math.random() < 0.5 ? 2 : 3;
    const star3Count = Math.random() < 0.5 ? 1 : 2;
    const star4Count = Math.random() < 0.5 ? 1 : 2;

    const e1List = pickDistinctCount(slot1Pool, star1Count);
    const e2List = pickDistinctCount(slot2Pool, star2Count);
    const e3List = pickDistinctCount(slot3Pool, star3Count);
    const eHardList = pickDistinctCount(slotHardPool, star4Count);
    const boss = pickRandom(bossPool);

    const npcAndShrineEntities = [
      // Market Quarter (Top-Left)
      {
        id: 'researcher',
        kind: 'researcher',
        name: 'Rune Researcher',
        x: 56,
        y: 66,
        radius: 13,
      },
      {
        id: 'shop',
        kind: 'shop',
        name: 'Gem Merchant',
        x: 132,
        y: 74,
        radius: 13,
      },
      // Quest & Shrine Sanctum (Bottom-Left)
      {
        id: 'campfire',
        kind: 'campfire',
        name: 'Campfire',
        x: 56,
        y: 214,
        radius: 14,
      },
      {
        id: 'wanderer_1',
        kind: 'wanderer',
        sprite: 'wanderer',
        name: 'Hooded Arbiter',
        costGold: 5,
        x: 108,
        y: 186,
        radius: 13,
        resolved: false,
      },
      {
        id: 'wanderer_2',
        kind: 'wanderer',
        sprite: 'wanderer_alt',
        name: 'Hooded Arbiter',
        costGold: 7,
        x: 108,
        y: 242,
        radius: 13,
        resolved: false,
      },
      ...(floorNum >= 3
        ? [
            {
              id: 'quest_shrine',
              kind: 'quest',
              name: 'Quest Shrine',
              x: 156,
              y: 214,
              radius: 13,
            },
          ]
        : []),
      // Boss Lair (Far East) with subtle positional variation per floor
      {
        id: 'boss',
        kind: 'enemy',
        stars: 5,
        isBoss: true,
        x: 400 + Math.round((Math.random() - 0.5) * 10),
        y: 148 + Math.round((Math.random() - 0.5) * 28),
        maxHp: boss.hp,
        rewardGold: 18,
        bannedOrders: [],
        defeated: false,
        ...boss,
      },
      {
        id: 'exit_gate',
        kind: 'gate',
        name: 'Floor Stairs',
        x: 448,
        y: 148,
        radius: 14,
      },
    ];

    const arenaEnemies = [];
    function placeArenaEnemy(template, stars, idxSeed, minX, maxX) {
      let px = Math.round((minX + maxX) * 0.5);
      let py = 64 + ((idxSeed * 48) % 168);
      for (let attempt = 0; attempt < 60; attempt++) {
        const candX = Math.round(minX + Math.random() * (maxX - minX));
        const candY = Math.round(52 + Math.random() * 190);
        const minDist = attempt < 40 ? 40 : 31;
        const collidesNpcs = npcAndShrineEntities.some((e) => Math.hypot(candX - e.x, candY - e.y) < minDist);
        const collidesFoes = arenaEnemies.some((e) => Math.hypot(candX - e.x, candY - e.y) < minDist);
        if (!collidesNpcs && !collidesFoes) {
          px = candX;
          py = candY;
          break;
        }
      }
      arenaEnemies.push({
        id: `enemy_${stars}_${arenaEnemies.length + 1}`,
        kind: 'enemy',
        stars,
        isElite: stars >= 4,
        x: px,
        y: py,
        maxHp: template.hp,
        rewardGold: stars >= 4 ? 9 : 4,
        bannedOrders: [],
        defeated: false,
        ...template,
      });
    }

    // 1★ (1-2), 2★ (2-3), 3★ (1-2), 4★ (1-2) scattered dynamically in the central Fight Arena
    let seed = 0;
    e1List.forEach((tmpl) => placeArenaEnemy(tmpl, 1, seed++, 194, 260));
    e2List.forEach((tmpl) => placeArenaEnemy(tmpl, 2, seed++, 205, 290));
    e3List.forEach((tmpl) => placeArenaEnemy(tmpl, 3, seed++, 268, 344));
    eHardList.forEach((tmpl) => placeArenaEnemy(tmpl, 4, seed++, 286, 354));

    state.entities = [...npcAndShrineEntities, ...arenaEnemies];

    // Very rare hidden gold stash (~1 in 28 floors, 30-80 Coins) at a random open spot
    if (Math.random() < 0.035) {
      let gx = 180;
      let gy = 148;
      for (let attempt = 0; attempt < 40; attempt++) {
        const tx = Math.round(38 + Math.random() * 392);
        const ty = Math.round(44 + Math.random() * 202);
        const nearPlayer = Math.hypot(tx - 44, ty - 146) < 46;
        const nearEntity = state.entities.some((e) => Math.hypot(tx - e.x, ty - e.y) < 32);
        if (!nearPlayer && !nearEntity) {
          gx = tx;
          gy = ty;
          break;
        }
      }
      state.entities.push({
        id: 'gold_drop',
        kind: 'gold_drop',
        name: 'Glittering Gold Stash',
        goldAmount: 30 + Math.floor(Math.random() * 51),
        x: gx,
        y: gy,
        radius: 14,
        collected: false,
      });
    }
  }

  let faviconSynced = false;
  function syncBrandFavicon() {
    if (faviconSynced) return;
    faviconSynced = true;
    try {
      const link = document.getElementById('favicon');
      const frame = PixelSprites.getFrame('brand_rune', 0);
      if (!link || !frame || typeof document.createElement !== 'function') return;
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const cctx = c.getContext && c.getContext('2d');
      if (!cctx || typeof cctx.drawImage !== 'function' || typeof c.toDataURL !== 'function') return;
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(frame, 0, 0, 64, 64);
      const png = c.toDataURL('image/png');
      if (png) {
        link.setAttribute('type', 'image/png');
        link.setAttribute('href', png);
      }
    } catch (_e) {}
  }

  function syncHudSafeTop() {
    try {
      const hud = document.getElementById('hud');
      const rect = hud && hud.getBoundingClientRect ? hud.getBoundingClientRect() : null;
      const bottom = rect && rect.bottom > 0 ? Math.ceil(rect.bottom + 10) : 78;
      if (document.documentElement && document.documentElement.style) {
        document.documentElement.style.setProperty('--hud-safe-top', `${Math.max(74, bottom)}px`);
      }
    } catch (_e) {}
  }

  function updateHud() {
    syncBrandFavicon();
    syncHudSafeTop();
    const brandIconMount = document.getElementById('brand-icon-mount');
    if (brandIconMount && !brandIconMount.innerHTML) {
      brandIconMount.innerHTML = `<img class="brand-icon" src="${PixelSprites.getDataUrl('brand_rune', 0)}" alt="RuneCrawl" />`;
    }
    document.getElementById('hud-floor').textContent = `FLOOR ${state.floor}`;
    const hpIconMount = document.getElementById('hud-hp-icon');
    if (hpIconMount) {
      hpIconMount.innerHTML = `<img class="action-icon" src="${PixelSprites.getDataUrl('act_heal', 0)}" alt="HP" />`;
    }
    document.getElementById('hud-hp').textContent = `${state.hp}/${state.maxHp}`;
    const coinMount = document.getElementById('hud-coin-icon');
    if (coinMount) coinMount.innerHTML = CombatEngine.renderCoinImg();
    document.getElementById('hud-gold').textContent = `${state.gold}`;
    const avatarBtn = document.getElementById('btn-avatar');
    if (avatarBtn) {
      const avKey = state.avatarKey || 'hero';
      avatarBtn.innerHTML = `<img class="gem-icon" src="${PixelSprites.getDataUrl(avKey, 0)}" alt="Avatar" />`;
    }

    const runesEl = document.getElementById('hud-runes');
    const buffs = ensureSlotBuffs();
    const baseChips = ['A', 'B', 'C', 'D']
      .map((t) => {
        const raw = state.runes[t];
        const eff = raw ? CombatEngine.getEffectiveRune(raw, t, buffs) : null;
        const sb = buffs[t] || {};
        const meta = CombatEngine.getGemMeta(t);
        const slotMult = CombatEngine.getSlotReplayMult(sb);
        const slotNote = (sb.hone || slotMult > 1)
          ? ` | Slot Buff: ${sb.hone ? `+${sb.hone} Hone` : ''}${sb.hone && slotMult > 1 ? ', ' : ''}${slotMult > 1 ? `⚡×${slotMult} Slot` : ''}`
          : '';
        const tipAttrs = eff
          ? CombatEngine.runeTipAttrs(eff)
          : `data-tip-title="${meta.gem} (Loaned)" data-tip-sub="Research in Progress" data-tip-desc="Win 1 fight so the Rune Researcher finishes studying this slot.${slotNote}" data-tip-color="${meta.color}"`;
        const code = raw ? CombatEngine.getRarityCode(raw.rarityIdx) : '';
        const slotTag = (sb.hone || slotMult > 1)
          ? `<span class="rarity-code" style="color:#fbbf24">${sb.hone ? `+${sb.hone}H` : ''}${slotMult > 1 ? `⚡×${slotMult}` : ''}</span>`
          : '';
        return `
          <div class="rune-chip ${!raw ? 'loaned' : ''}" data-open-lib="${t}" ${tipAttrs}>
            ${eff ? CombatEngine.renderRuneGemImg(eff) : CombatEngine.renderGemImg(t)}
            <span style="color:${meta.color}">${raw ? raw.name : 'Loaned'}</span>
            ${code ? `<span class="rarity-code">${code}</span>` : ''}
            ${slotTag}
          </div>
        `;
      })
      .join('');
    const secretChips = CombatEngine.SECRET_KEYS
      .filter((k) => state.secretRunes && state.secretRunes[k])
      .map((k) => {
        const sr = state.secretRunes[k];
        const eff = CombatEngine.getEffectiveRune(sr, k, buffs);
        const sb = buffs[k] || {};
        const meta = CombatEngine.getGemMeta(k);
        const cardMult = (sr.repeatHits || 1) > 1 ? `×${sr.repeatHits}` : '';
        const secSlotMult = CombatEngine.getSlotReplayMult(sb);
        const slotTag = (sb.hone || secSlotMult > 1)
          ? `${sb.hone ? `+${sb.hone}H` : ''}${secSlotMult > 1 ? `⚡×${secSlotMult}` : ''}`
          : '';
        const extraTag = [cardMult, slotTag].filter(Boolean).join('');
        return `
          <div class="rune-chip" data-open-lib="SECRET" ${CombatEngine.runeTipAttrs(eff)}>
            ${CombatEngine.renderRuneGemImg(eff)}
            <span style="color:${meta.color}">${sr.name}</span>
            <span class="rarity-code" style="color:#fbbf24">SEC</span>
            ${extraTag ? `<span class="rarity-code" style="color:#facc15">${extraTag}</span>` : ''}
          </div>
        `;
      })
      .join('');
    runesEl.innerHTML = baseChips + secretChips;

    runesEl.querySelectorAll('[data-open-lib]').forEach((el) => {
      el.onclick = () => {
        if (state && state.exitCinematic) return;
        GameAudio.blip();
        openLibraryModal(el.dataset.openLib);
      };
    });
  }

  function closeLibraryModal() {
    libraryOpen = false;
    hideTooltip();
    const libBack = document.getElementById('library-backdrop');
    if (libBack) libBack.classList.add('hidden');
    updateHud();
    if (typeof CombatEngine.refreshActiveBattleUI === 'function') {
      CombatEngine.refreshActiveBattleUI();
    }
  }

  function recordBoughtArtifact(item) {
    if (!item || item.rune) return;
    if (['vial', 'bandage', 'ration', 'lucky_winner'].includes(item.id)) return;
    state.boughtArtifacts = Array.isArray(state.boughtArtifacts) ? state.boughtArtifacts : [];
    const existing = state.boughtArtifacts.find((a) => a.name === item.name && a.sub === (item.sub || 'Artifact'));
    if (existing) {
      existing.qty = (existing.qty || 1) + 1;
    } else {
      state.boughtArtifacts.push({
        id: item.id,
        name: item.name,
        sub: item.sub || 'Artifact',
        desc: item.desc || '',
        sprite: item.sprite || 'item_lucky',
        color: item.color || '#facc15',
        qty: 1,
      });
    }
  }

  function openLibraryModal(focusType = null, activeTab = 'stones') {
    syncHudSafeTop();
    libraryOpen = true;
    const locked = typeof CombatEngine.isBattleRunning === 'function' && CombatEngine.isBattleRunning();
    const validFocus = focusType && ['A', 'B', 'C', 'D'].includes(focusType);
    const types = validFocus ? [focusType, ...['A', 'B', 'C', 'D'].filter((x) => x !== focusType)] : ['A', 'B', 'C', 'D'];
    const backdrop = document.getElementById('library-backdrop');
    const titleEl = document.getElementById('library-title');
    const bodyEl = document.getElementById('library-body');
    const scrollEl = document.getElementById('library-scroll');
    if (scrollEl) scrollEl.scrollTop = 0;
    const closeBtn = document.getElementById('library-close');
    if (closeBtn) closeBtn.onclick = closeLibraryModal;

    const superKeys = CombatEngine.SUPER_KEYS.filter(
      (k) => CombatEngine.getRelicCopies(state.superRelics, k) > 0
    );
    const boughtList = Array.isArray(state.boughtArtifacts) ? state.boughtArtifacts : [];
    const superTotal = superKeys.reduce((sum, k) => sum + CombatEngine.getRelicCopies(state.superRelics, k), 0);
    const artifactTotal = superTotal + boughtList.reduce((sum, a) => sum + (a.qty || 1), 0);

    if (titleEl) {
      titleEl.textContent = activeTab === 'artifacts' ? 'LIBRARY // ARTIFACTS' : 'STONE COLLECTION';
    }

    const tabsHtml = `
      <div class="lab-toolbar" style="margin-bottom:2px">
        <div class="tutorial-tabs">
          <button class="pixel-btn small ${activeTab === 'stones' ? 'gold' : ''}" data-lib-tab="stones">
            STONES (${state.library.length})
          </button>
          <button class="pixel-btn small ${activeTab === 'artifacts' ? 'gold' : ''}" data-lib-tab="artifacts">
            ARTIFACTS (${artifactTotal})
          </button>
        </div>
      </div>
    `;

    if (activeTab === 'artifacts') {
      const superCards = superKeys.map((k) => {
        const meta = CombatEngine.SUPER_GEMS[k];
        const copies = CombatEngine.getRelicCopies(state.superRelics, k);
        return `
          <div class="choice-card equipped">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <div style="display:flex;align-items:center;gap:8px">
                ${CombatEngine.renderSuperGemImg(k, true)}
                <div>
                  <strong style="color:${meta.color};font-size:14px">${meta.gem} Super Rune</strong>
                  <div style="font-size:11px;color:var(--muted)">Passive Artifact · ${meta.role}</div>
                </div>
              </div>
              ${copies > 1 ? `<span class="badge floor-badge" style="margin:0;padding:2px 8px">×${copies}</span>` : ''}
            </div>
            <span style="font-size:12px;color:#fde68a">${meta.desc || ''}</span>
          </div>
        `;
      });

      const boughtCards = boughtList.map((art) => `
        <div class="choice-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;align-items:center;gap:8px">
              <img class="gem-icon lg" src="${PixelSprites.getDataUrl(art.sprite || 'item_lucky', 0)}" alt="${art.name}" />
              <div>
                <strong style="color:${art.color};font-size:14px">${art.name}</strong>
                <div style="font-size:11px;color:var(--muted)">${art.sub || 'Shop Artifact'}</div>
              </div>
            </div>
            ${art.qty > 1 ? `<span class="badge floor-badge" style="margin:0;padding:2px 8px">×${art.qty}</span>` : ''}
          </div>
          <span style="font-size:12px;color:var(--text)">${art.desc}</span>
        </div>
      `);

      bodyEl.innerHTML = `
        ${tabsHtml}
        ${
          superCards.length === 0 && boughtCards.length === 0
            ? `<div class="tutorial-card">
                 <span style="color:var(--muted);font-size:13px">No artifacts bought or awakened yet on this run. Visit the <strong>Gem Merchant</strong> for charms, tonics, satchels &amp; shards, or unlock Super Runes at the <strong>Quest Shrine</strong> (Floor 3+)!</span>
               </div>`
            : `<div class="choice-grid">
                 ${superCards.join('')}
                 ${boughtCards.join('')}
               </div>`
        }
      `;
    } else {
      const buffs = ensureSlotBuffs();
      const secretList = CombatEngine.SECRET_KEYS
        .map((k) => state.secretRunes && state.secretRunes[k])
        .filter(Boolean);
      const secretRowHtml = secretList.length
        ? `
          <div class="lib-stone-row">
            <div class="lib-stone-head">
              ${CombatEngine.renderRuneGemImg(secretList[0], true)}
              <span class="lib-stone-name" style="color:#fbbf24">Secrets (${secretList.length}/${CombatEngine.SECRET_KEYS.length})</span>
            </div>
            <div class="lib-stone-scatter">
              ${secretList
                .map((sr) => {
                  const sk = sr.secretKey || sr.type;
                  const sm = CombatEngine.getGemMeta(sk);
                  const eff = CombatEngine.getEffectiveRune(sr, sk, buffs);
                  return `
                    <div class="stone-specimen equipped" ${CombatEngine.runeTipAttrs(eff)}>
                      ${CombatEngine.renderRuneGemImg(eff)}
                      <span class="stone-title" style="color:${sm.color}">${sr.name}</span>
                      <span class="stone-rarity" style="color:#fbbf24">Secret (1/Fight)</span>
                      <span class="stone-effect">${CombatEngine.renderPlayerRuneSymbols(eff)}</span>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `
        : '';

      bodyEl.innerHTML = `
        ${tabsHtml}
        <div class="lib-collection">
         ${secretRowHtml}
         ${types
           .map((t) => {
             const meta = CombatEngine.getGemMeta(t);
             const sb = buffs[t] || {};
             const slotMult = CombatEngine.getSlotReplayMult(sb);
             const slotBadgeText = [
               sb.hone ? `+${sb.hone} Slot Hone` : '',
               slotMult > 1 ? `⚡×${slotMult} Slot` : '',
             ]
               .filter(Boolean)
               .join(' · ');
             const equippedUid = state.runes[t] ? state.runes[t].uid : null;
             // Sort: weakest -> rarest left-to-right, pickup order within same rarity, equipped pulled all the way to the right
             const owned = state.library
               .filter((r) => !r.isSecret && CombatEngine.getRuneTypes(r).includes(t))
               .slice()
               .sort((a, b) => {
                 const aEq = a.uid === equippedUid ? 1 : 0;
                 const bEq = b.uid === equippedUid ? 1 : 0;
                 if (aEq !== bEq) return aEq - bEq;
                 if ((a.rarityIdx || 0) !== (b.rarityIdx || 0)) return (a.rarityIdx || 0) - (b.rarityIdx || 0);
                 return (a.acquiredSeq || 0) - (b.acquiredSeq || 0);
               });
             return `
               <div class="lib-stone-row">
                 <div class="lib-stone-head">
                   ${CombatEngine.renderGemImg(t, true)}
                   <span class="lib-stone-name" style="color:${meta.color}">${meta.gem}</span>
                   ${slotBadgeText ? `<span style="font-size:10px;color:#fbbf24">${slotBadgeText}</span>` : ''}
                 </div>
                 <div class="lib-stone-scatter">
                   ${owned
                     .map((r) => {
                       const isEq = r.uid === equippedUid;
                       const disp = isEq ? CombatEngine.getEffectiveRune(r, t, buffs) : r;
                       const shade = CombatEngine.getRuneShadeFilter(r);
                       const rarIdx = r.rarityIdx || 0;
                       const rarName = CombatEngine.getRarityName(rarIdx);
                       const rarColors = ['#9ca3af', '#e2e8f0', '#86efac', '#38bdf8', '#e879f9', '#facc15', '#fb7185'];
                       const rarCol = rarColors[rarIdx] || '#fde68a';
                       return `
                         <button class="stone-specimen ${isEq ? 'equipped' : ''} ${r.loaned ? 'loaned' : ''}" data-equip-uid="${r.uid}" data-equip-slot="${t}" ${CombatEngine.runeTipAttrs(disp)} ${r.loaned || locked ? 'disabled' : ''}>
                           ${CombatEngine.renderRuneGemImg(disp, false, shade)}
                           <span class="stone-title" style="color:${meta.color}">${r.name}</span>
                           <span class="stone-rarity" style="color:${rarCol}">${rarName}</span>
                           <span class="stone-effect">${CombatEngine.renderPlayerRuneSymbols(disp)}</span>
                         </button>
                       `;
                     })
                     .join('')}
                 </div>
               </div>
             `;
           })
           .join('')}
       </div>`;
    }

    backdrop.classList.remove('hidden');
    bodyEl.querySelectorAll('[data-lib-tab]').forEach((tabBtn) => {
      tabBtn.onclick = () => {
        GameAudio.blip();
        openLibraryModal(focusType, tabBtn.dataset.libTab);
      };
    });
    bodyEl.querySelectorAll('[data-equip-uid]').forEach((btn) => {
      btn.onclick = () => {
        if (locked) return;
        const found = state.library.find((r) => r.uid === btn.dataset.equipUid);
        const targetSlot = btn.dataset.equipSlot || found.type;
        if (found && !found.loaned) {
          equipRuneToSlot(found, targetSlot);
          GameAudio.blip();
          updateHud();
          if (typeof CombatEngine.refreshActiveBattleUI === 'function') {
            CombatEngine.refreshActiveBattleUI();
          }
          openLibraryModal(focusType, 'stones');
        }
      };
    });
  }

  // Weighted random rune drop (27% A / 27% B / 27% C / 19% D)
  function rollWeightedType() {
    const roll = Math.random() * 100;
    if (roll < 27) return 'A';
    if (roll < 54) return 'B';
    if (roll < 81) return 'C';
    return 'D';
  }

  function stopActiveScene() {
    if (activeSceneStop) {
      activeSceneStop();
      activeSceneStop = null;
    }
  }

  function setMapPeek(show) {
    peekingMap = Boolean(show && modalOpen);
    const backdrop = document.getElementById('modal-backdrop');
    const banner = document.getElementById('peek-banner');
    if (backdrop) backdrop.classList.toggle('peeking', peekingMap);
    if (banner) banner.classList.toggle('hidden', !peekingMap);
  }

  function openSimpleModal(title, html, onSetup, opts = {}) {
    stopActiveScene();
    syncHudSafeTop();
    modalOpen = true;
    peekingMap = false;
    moveTarget = null;
    const backdrop = document.getElementById('modal-backdrop');
    backdrop.classList.remove('peeking');
    const peekBanner = document.getElementById('peek-banner');
    if (peekBanner) peekBanner.classList.add('hidden');
    document.getElementById('modal-title').textContent = title;
    const bodyEl = document.getElementById('modal-body');
    bodyEl.innerHTML = html;
    backdrop.classList.remove('hidden');
    const scrollEl = document.getElementById('modal-scroll');
    if (scrollEl) scrollEl.scrollTop = 0;
    const closeBtn = document.getElementById('modal-close');
    if (closeBtn) {
      closeBtn.classList.toggle('hidden', Boolean(opts.hideClose));
      closeBtn.onclick = closeModal;
    }
    const peekBtn = document.getElementById('btn-peek-map');
    if (peekBtn) {
      peekBtn.classList.toggle('hidden', Boolean(opts.hideMap));
      peekBtn.onclick = () => {
        if (opts.hideMap) return;
        GameAudio.blip();
        setMapPeek(true);
      };
    }
    onSetup && onSetup(bodyEl);
  }

  function hideTooltip() {
    const tt = document.getElementById('rune-tooltip');
    if (tt) tt.classList.add('hidden');
  }

  function hideCampfirePopup() {
    const popup = document.getElementById('campfire-popup');
    if (popup) {
      popup.classList.add('hidden');
      popup.innerHTML = '';
    }
  }

  function closeModal() {
    stopActiveScene();
    modalOpen = false;
    peekingMap = false;
    hideTooltip();
    hideCampfirePopup();
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) {
      backdrop.classList.add('hidden');
      backdrop.classList.remove('peeking');
    }
    const peekBanner = document.getElementById('peek-banner');
    if (peekBanner) peekBanner.classList.add('hidden');
    const closeBtn = document.getElementById('modal-close');
    if (closeBtn) closeBtn.classList.remove('hidden');
    updateHud();
  }

  function openCampfirePopup() {
    const popup = document.getElementById('campfire-popup');
    if (!popup) return;
    stopActiveScene();
    syncHudSafeTop();
    modalOpen = true;
    peekingMap = false;
    const larimarBonus = CombatEngine.getRelicCopies(state.superRelics, 'larimar') * Math.round(state.maxHp * 0.06);
    const healAmt = Math.round(state.maxHp * 0.5) + larimarBonus;
    const restMaxHpBonus = state.campRestMaxHp || 0;
    const cannotRest = Boolean(state.restUsed);
    const restLabel = state.restUsed
      ? 'RESTED'
      : state.hp >= state.maxHp
      ? restMaxHpBonus > 0
        ? `REST (+${restMaxHpBonus} MAX HP)`
        : 'REST (FULL HP)'
      : restMaxHpBonus > 0
      ? `HEAL +${healAmt} · +${restMaxHpBonus} MAX`
      : `HEAL +${healAmt}`;
    popup.innerHTML = `
      <button class="pixel-btn primary" id="btn-rest" ${cannotRest ? 'disabled' : ''}>
        ${restLabel}
      </button>
      <button class="pixel-btn" id="btn-leave-fire">LEAVE</button>
    `;
    popup.classList.remove('hidden');
    popup.querySelector('#btn-rest').onclick = () => {
      if (state.restUsed) return;
      if (restMaxHpBonus > 0) {
        state.maxHp += restMaxHpBonus;
        state.hp += restMaxHpBonus;
      }
      state.hp = Math.min(state.maxHp, state.hp + healAmt);
      state.restUsed = true;
      GameAudio.heal();
      updateHud();
      closeModal();
    };
    popup.querySelector('#btn-leave-fire').onclick = () => {
      GameAudio.blip();
      closeModal();
    };
  }

  let goldToastTimer = 0;
  let goldToastText = '';

  function collectGoldDrop(entity) {
    if (!entity || entity.kind !== 'gold_drop' || entity.collected) return;
    entity.collected = true;
    state.gold += entity.goldAmount;
    GameAudio.coin();
    goldToastTimer = 3.2;
    goldToastText = `💰 Found Hidden Gold Stash! +${entity.goldAmount} Coins`;
    updateHud();
  }

  function interactWith(entity) {
    if (!entity || modalOpen) return;
    GameAudio.unlock();
    GameAudio.blip();

    if (entity.kind === 'gold_drop') {
      collectGoldDrop(entity);
      return;
    }

    if (entity.kind === 'campfire') {
      openCampfirePopup();
      return;
    }

    if (entity.kind === 'gate') {
      if (!state.bossDefeated) {
        const bossEnt = state.entities.find((e) => e.isBoss);
        const bossTitle = bossEnt ? bossEnt.name : 'Dungeon Boss';
        openSimpleModal(
          'SEALED STAIRS',
          `<p>An ancient rune lock bars the stairs down. Defeat the <strong>${bossTitle}</strong> first!</p>
           <button class="pixel-btn" id="ok-close">OK</button>`,
          (b) => (b.querySelector('#ok-close').onclick = closeModal)
        );
      } else {
        openSimpleModal(
          'ROOM CLEARED!',
          `<p>You conquered Floor ${state.floor}! Advancing through the stairs restores you to <strong>FULL HP (${state.maxHp}/${state.maxHp})</strong>.</p>
           <button class="pixel-btn gold" id="btn-next-floor">ENTER FLOOR ${state.floor + 1} (FULL HEAL)</button>`,
          (b) => {
            b.querySelector('#btn-next-floor').onclick = () => {
              state.hp = state.maxHp;
              GameAudio.heal();
              closeModal();
              setupFloor(state.floor + 1);
              updateHud();
            };
          }
        );
      }
      return;
    }

    if (entity.kind === 'shop') {
      openShopModal();
      return;
    }

    if (entity.kind === 'researcher') {
      openResearcherModal();
      return;
    }

    if (entity.kind === 'wanderer') {
      openWandererModal(entity);
      return;
    }

    if (entity.kind === 'quest') {
      openQuestModal();
      return;
    }

    if (entity.kind === 'enemy' && !entity.defeated) {
      startEnemyEncounter(entity);
    }
  }

  function startBossExitSequence() {
    if (!state || state.exitCinematic) return;
    modalOpen = false;
    moveTarget = null;
    pendingInteractId = null;
    state.exitCinematic = {
      phase: 'walk',
      t: 0,
      jumpZ: 0,
      alpha: 1,
      jumpStartX: 0,
      jumpStartY: 0,
    };
  }

  function startEnemyEncounter(entity, opts = {}) {
    stopActiveScene();
    syncHudSafeTop();
    modalOpen = true;
    peekingMap = false;
    moveTarget = null;
    const peekBtn = document.getElementById('btn-peek-map');
    if (peekBtn) {
      peekBtn.classList.toggle('hidden', Boolean(opts.hideMap));
      peekBtn.onclick = () => {
        if (opts.hideMap) return;
        GameAudio.blip();
        setMapPeek(true);
      };
    }
    const closeBtn = document.getElementById('modal-close');
    if (closeBtn) closeBtn.classList.remove('hidden');
    CombatEngine.openBattleModal({
      state,
      enemy: entity,
      onComplete: (res) => {
        modalOpen = false;
        if (res.outcome === 'win') {
          if (res.maxHpGained) {
            state.maxHp += res.maxHpGained;
          }
          state.hp = Math.min(state.maxHp, res.newHp);
          entity.defeated = true;
          if (entity.isBoss) state.bossDefeated = true;
          if (!state.floorQuestStats) {
            state.floorQuestStats = {
              sameFirstLastWins: 0, eliteHighHpWin: false, stonesAcquired: 0, goldSpent: 0,
              winsThisFloor: 0, highHpWinsThisFloor: 0, fastWinsThisFloor: 0,
              peakBeatDmg: 0, peakEnemyDoom: 0, peakBlock: 0,
            };
          }
          const fq = state.floorQuestStats;
          fq.winsThisFloor = (fq.winsThisFloor || 0) + 1;
          if ((entity.isElite || entity.isBoss) && (res.hpRatioRemaining ?? 1) >= 0.65) {
            fq.eliteHighHpWin = true;
          }
          if ((res.hpRatioRemaining ?? 0) >= 0.9) {
            fq.highHpWinsThisFloor = (fq.highHpWinsThisFloor || 0) + 1;
          }
          if ((res.cyclesUsed || 99) <= 1) {
            fq.fastWinsThisFloor = (fq.fastWinsThisFloor || 0) + 1;
          }
          if (res.sameFirstLast) {
            fq.sameFirstLastWins = (fq.sameFirstLastWins || 0) + 1;
          }
          fq.peakBeatDmg = Math.max(fq.peakBeatDmg || 0, res.maxBeatDmg || 0);
          fq.peakEnemyDoom = Math.max(fq.peakEnemyDoom || 0, res.maxEnemyDoom || 0);
          fq.peakBlock = Math.max(fq.peakBlock || 0, res.maxPlayerBlock || 0);

          if (state.loanedType && !state.researchReady) {
            state.researchFightsDone += 1;
            if (state.researchFightsDone >= 1) {
              state.researchReady = true;
            }
          }
          if (opts.onWin) opts.onWin();
          updateHud();

          const totalGold = (res.goldEarned || 0) + (state.bonusFightGold || 0);
          offerVictoryLoot(totalGold, true, {
            stars: entity.stars || 1,
            isBoss: Boolean(entity.isBoss),
            isElite: Boolean(entity.isElite),
            minRarity: opts.minRarity || 0,
            onDone: entity.isBoss ? startBossExitSequence : null,
          });
        } else if (res.outcome === 'loss') {
          state.hp = 0;
          state.gameOver = true;
          recordRunHistory(`Defeated by ${entity.name}`);
          updateHud();
          openSimpleModal(
            'DEFEATED',
            `<p style="color:#f87171">You fell on Floor ${state.floor} against <strong>${entity.name}</strong>.</p>
             <button class="pixel-btn primary" id="btn-retry-run">START NEW RUN</button>`,
            (b) => {
              b.querySelector('#btn-retry-run').onclick = () => {
                closeModal();
                initRun();
              };
            }
          );
        }
      },
      onClose: () => {
        modalOpen = false;
        updateHud();
      },
    });
  }

  // Immersive 2.5D Pixel-Art Dioramas (matching the 2.5D Battle Canvas style)
  function mountLabSceneCanvas(canvasEl) {
    if (!canvasEl) return;
    const c = canvasEl.getContext('2d');
    c.imageSmoothingEnabled = false;
    const W = canvasEl.width;
    const H = canvasEl.height;
    let raf = null;
    const sparks = [];

    function draw(now) {
      const clock = now || 0;
      // 1. Stone & Timber Alchemy Room Back Wall
      c.fillStyle = '#120e1b';
      c.fillRect(0, 0, W, 44);
      c.fillStyle = '#1d182d';
      c.fillRect(0, 10, W, 34);
      c.fillStyle = '#130f1e';
      for (let x = 0; x < W; x += 24) {
        c.fillRect(x, 10, 1, 34);
        c.fillRect(x + 12, 24, 1, 20);
      }
      c.fillRect(0, 24, W, 1);

      // Wall potion racks strewn across back wall
      [
        [18, 13, 66],
        [236, 13, 66],
      ].forEach(([sx, sy, sw]) => {
        c.fillStyle = '#4a2b16';
        c.fillRect(sx, sy + 9, sw, 3);
        c.fillRect(sx, sy + 22, sw, 3);
        const flaskCols = ['#38bdf8', '#c084fc', '#4ade80', '#ef4444', '#facc15', '#2dd4bf'];
        for (let i = 0; i < 6; i++) {
          const fx = sx + 5 + i * 10;
          c.fillStyle = flaskCols[i % flaskCols.length];
          c.fillRect(fx, sy + 3, 4, 6);
          c.fillStyle = '#e2e8f0';
          c.fillRect(fx + 1, sy + 1, 2, 2);
          c.fillStyle = flaskCols[(i + 2) % flaskCols.length];
          c.fillRect(fx, sy + 15, 5, 7);
        }
      });

      // Hanging brass lanterns
      const flicker = Math.floor(clock / 160) % 3;
      [112, 208].forEach((lx) => {
        c.fillStyle = '#475569';
        c.fillRect(lx + 1, 0, 1, 12);
        c.fillStyle = '#92400e';
        c.fillRect(lx, 12, 3, 5);
        c.fillStyle = flicker === 0 ? '#38bdf8' : '#facc15';
        c.fillRect(lx, 13, 3, 3);
        c.fillStyle = 'rgba(56, 189, 248, 0.12)';
        c.beginPath();
        c.arc(lx + 1, 15, 18, 0, Math.PI * 2);
        c.fill();
      });

      // 2. 2.5D Perspective Stone Lab Floor
      const bands = [
        [44, 56, '#171426'],
        [56, 72, '#1c182d'],
        [72, 92, '#221d36'],
        [92, H, '#28223d'],
      ];
      for (const [y0, y1, col] of bands) {
        c.fillStyle = col;
        c.fillRect(0, y0, W, y1 - y0);
      }
      c.strokeStyle = '#110d1b';
      c.lineWidth = 1;
      for (let i = -6; i <= 6; i++) {
        c.beginPath();
        c.moveTo(Math.round(160 + i * 16), 44);
        c.lineTo(Math.round(160 + i * 48), H);
        c.stroke();
      }

      // 3. Researcher standing behind Lab Workbench
      const resSprite = PixelSprites.getFrame('researcher', Math.floor(clock / 380) % 2);
      if (resSprite) {
        c.drawImage(resSprite, 144, 34, 32, 32);
      }

      // 2.5D Foreground Oak Lab Bench strewn with bubbling flasks, retorts & skulls
      c.fillStyle = '#3b2110';
      c.fillRect(36, 72, 248, 22);
      c.fillStyle = '#5c3318';
      c.fillRect(34, 67, 252, 7);
      c.fillStyle = '#7c4521';
      c.fillRect(36, 68, 248, 3);

      // Floor scattered flasks & crates in foreground corners
      [
        [14, 92, '#38bdf8'],
        [24, 96, '#c084fc'],
        [292, 94, '#4ade80'],
        [302, 90, '#fb923c'],
      ].forEach(([bx, by, col]) => {
        c.fillStyle = '#0f172a';
        c.fillRect(bx - 1, by - 1, 8, 10);
        c.fillStyle = col;
        c.fillRect(bx, by + 2, 6, 6);
        c.fillStyle = '#cbd5e1';
        c.fillRect(bx + 2, by - 2, 2, 3);
      });

      // Bubbling crucible & glassware on bench
      const bob = Math.floor(clock / 200) % 4;
      c.fillStyle = '#38bdf8';
      c.fillRect(62, 57, 10, 12);
      c.fillStyle = '#bae6fd';
      c.fillRect(65, 53 - bob, 2, 2);
      // Coiled brass alembic tube
      c.fillStyle = '#d97706';
      c.fillRect(72, 55, 16, 2);
      c.fillRect(86, 55, 2, 10);
      c.fillStyle = '#c084fc';
      c.fillRect(82, 60, 10, 8);
      // Central glowing cauldron & goggles
      c.fillStyle = '#334155';
      c.fillRect(148, 60, 24, 14);
      c.fillStyle = flicker === 1 ? '#4ade80' : '#2dd4bf';
      c.fillRect(151, 58, 18, 4);
      const gogglesImg = PixelSprites.getFrame('item_goggles', 0);
      if (gogglesImg) c.drawImage(gogglesImg, 188, 52, 18, 18);
      const vialImg = PixelSprites.getFrame('item_vial', 0);
      if (vialImg) c.drawImage(vialImg, 224, 51, 18, 18);
      // Open pixel spellbook
      c.fillStyle = '#fef3c7';
      c.fillRect(110, 62, 18, 8);
      c.fillStyle = '#78350f';
      c.fillRect(118, 62, 2, 8);

      // Rising pixel cauldron sparks
      if (Math.random() < 0.25) {
        sparks.push({ x: 154 + Math.random() * 12, y: 57, vy: -14 - Math.random() * 12, life: 0.9, col: Math.random() < 0.5 ? '#2dd4bf' : '#c084fc' });
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.y += sp.vy * 0.016;
        sp.life -= 0.016;
        c.fillStyle = sp.col;
        c.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2);
        if (sp.life <= 0) sparks.splice(i, 1);
      }

      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    activeSceneStop = () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }

  function mountShopSceneCanvas(canvasEl) {
    if (!canvasEl) return;
    const c = canvasEl.getContext('2d');
    c.imageSmoothingEnabled = false;
    const W = canvasEl.width;
    const H = canvasEl.height;
    let raf = null;

    function draw(now) {
      const clock = now || 0;
      const sway = Math.round(Math.sin(clock / 420));

      // 1. Stone Tavern Bazaar Back Wall & Arches
      c.fillStyle = '#1d120c';
      c.fillRect(0, 0, W, 48);
      c.fillStyle = '#2d1c12';
      c.fillRect(0, 10, W, 38);
      c.fillStyle = '#180e09';
      for (let x = 0; x < W; x += 20) c.fillRect(x, 10, 1, 38);
      c.fillRect(0, 28, W, 1);

      // Wall shelves stocked with potions, gems & barrels in background
      [
        [18, 18],
        [244, 18],
      ].forEach(([sx, sy]) => {
        c.fillStyle = '#5c3318';
        c.fillRect(sx, sy + 9, 58, 3);
        const shelfCols = ['#ef4444', '#38bdf8', '#4ade80', '#facc15', '#c084fc'];
        for (let k = 0; k < 5; k++) {
          c.fillStyle = shelfCols[k];
          c.fillRect(sx + 5 + k * 10, sy + 2, 5, 7);
          c.fillStyle = '#fef3c7';
          c.fillRect(sx + 6 + k * 10, sy, 3, 2);
        }
      });

      // Pixel Cloth Market Canopy along top arch
      for (let sx = 48; sx < 272; sx += 16) {
        const alt = ((sx - 48) / 16) % 2 === 0;
        c.fillStyle = alt ? '#8c2128' : '#e6d2a4';
        c.fillRect(sx, 0, 16, 16);
        c.fillStyle = alt ? '#661419' : '#bda675';
        c.fillRect(sx, 16, 16, 4);
      }

      // Hanging swaying cloth % / SALE pennants rendered in pixel blocks
      [
        [78, '#dc2626', '%'],
        [230, '#ca8a04', 'SALE'],
      ].forEach(([bx, bg, txt]) => {
        c.fillStyle = '#475569';
        c.fillRect(bx + 8, 19, 2, 4);
        c.fillStyle = '#140c08';
        c.fillRect(bx - 1 + sway, 22, 22, 13);
        c.fillStyle = bg;
        c.fillRect(bx + sway, 23, 20, 11);
        c.font = 'bold 7px monospace';
        c.textAlign = 'center';
        c.fillStyle = '#fef08a';
        c.fillText(txt, bx + 10 + sway, 31);
      });

      // 2. 2.5D Perspective Cobblestone Floor
      const bands = [
        [48, 60, '#20140d'],
        [60, 76, '#281910'],
        [76, 96, '#301e13'],
        [96, H, '#382317'],
      ];
      for (const [y0, y1, col] of bands) {
        c.fillStyle = col;
        c.fillRect(0, y0, W, y1 - y0);
      }
      c.strokeStyle = '#150c07';
      c.lineWidth = 1;
      for (let i = -6; i <= 6; i++) {
        c.beginPath();
        c.moveTo(Math.round(160 + i * 16), 48);
        c.lineTo(Math.round(160 + i * 48), H);
        c.stroke();
      }

      // Crimson Merchant carpet runner
      c.fillStyle = '#5c1922';
      c.fillRect(108, 64, 104, 54);
      c.fillStyle = '#8c2836';
      c.fillRect(114, 68, 92, 50);

      // 3. Gem Merchant behind Oak Counter
      const merch = PixelSprites.getFrame('merchant', Math.floor(clock / 360) % 2);
      if (merch) c.drawImage(merch, 144, 34, 32, 32);

      c.fillStyle = '#3f2210';
      c.fillRect(52, 70, 216, 20);
      c.fillStyle = '#7c4521';
      c.fillRect(50, 66, 220, 6);
      // Display crates, coins & jewels scattered on & beside counter
      const coinImg = PixelSprites.getFrame('coin', 0);
      if (coinImg) {
        c.drawImage(coinImg, 72, 56, 12, 12);
        c.drawImage(coinImg, 84, 58, 12, 12);
      }
      const gA = PixelSprites.getFrame('gem_ruby', 0);
      const gB = PixelSprites.getFrame('gem_sapphire', 0);
      const gD = PixelSprites.getFrame('gem_emerald', 0);
      if (gA) c.drawImage(gA, 204, 56, 14, 14);
      if (gB) c.drawImage(gB, 220, 56, 14, 14);
      if (gD) c.drawImage(gD, 236, 56, 14, 14);

      // Wooden barrel foreground left
      c.fillStyle = '#5e3618';
      c.fillRect(14, 78, 20, 24);
      c.fillStyle = '#475569';
      c.fillRect(14, 83, 20, 2);
      c.fillRect(14, 94, 20, 2);

      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    activeSceneStop = () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }

  function mountArbiterWoodsCanvas(canvasEl, arbiterSpriteName, highStakes) {
    if (!canvasEl) return;
    const c = canvasEl.getContext('2d');
    c.imageSmoothingEnabled = false;
    const W = canvasEl.width;
    const H = canvasEl.height;
    let raf = null;
    const fireflies = Array.from({ length: 14 }, (_, i) => ({
      x: 20 + ((i * 53) % (W - 40)),
      y: 20 + ((i * 37) % 85),
      phase: i * 0.9,
    }));

    function drawPine(px, py, pw, ph, col) {
      c.fillStyle = '#1c120b';
      c.fillRect(px - Math.max(2, Math.round(pw * 0.12)), py - 6, Math.max(4, Math.round(pw * 0.24)), 8);
      c.fillStyle = col;
      for (let tier = 0; tier < 3; tier++) {
        const ty = py - 6 - tier * (ph * 0.26);
        const tw = pw * (1 - tier * 0.24);
        const th = ph * 0.38;
        c.fillRect(Math.round(px - tw / 2), Math.round(ty - th), Math.round(tw), Math.round(th));
        c.fillRect(Math.round(px - tw * 0.3), Math.round(ty - th - 4), Math.round(tw * 0.6), 4);
      }
    }

    function draw(now) {
      const clock = now || 0;
      const sway = Math.sin(clock / 550);
      const bob = Math.sin(clock / 380) * 2;

      // 1. Eerie Night Forest Sky + Crescent Moon
      c.fillStyle = '#070b14';
      c.fillRect(0, 0, W, 62);
      c.fillStyle = '#0c1622';
      c.fillRect(0, 26, W, 36);
      // Pale moon behind mist
      c.fillStyle = '#cbd5e1';
      c.fillRect(274, 12, 16, 16);
      c.fillStyle = '#070b14';
      c.fillRect(270, 10, 11, 14);

      // Distant trees along horizon
      for (let tx = 14; tx < W; tx += 36) {
        drawPine(tx, 64, 24, 42, '#0a1612');
      }

      // 2. 2.5D Forest Ground + Winding Path leading toward player
      const groundBands = [
        [62, 76, '#0b1913'],
        [76, 96, '#0e2119'],
        [96, 120, '#12291f'],
        [120, H, '#153024'],
      ];
      for (const [y0, y1, col] of groundBands) {
        c.fillStyle = col;
        c.fillRect(0, y0, W, y1 - y0);
      }
      // Dirt clearing path converging toward horizon
      c.fillStyle = '#201916';
      c.beginPath();
      c.moveTo(148, 62);
      c.lineTo(192, 62);
      c.lineTo(246, H);
      c.lineTo(94, H);
      c.closePath();
      c.fill();

      // Closer looming pine silhouettes framing the sides
      drawPine(26, 118, 42, 84, '#06100b');
      drawPine(314, 118, 42, 84, '#06100b');
      drawPine(58, 92, 30, 58, '#08140f');
      drawPine(282, 92, 30, 58, '#08140f');

      // 3. Creepy 3-Handed Hooded Arbiter towering directly in front of you!
      const ax = 170;
      const ay = Math.round(124 + bob * 0.6);
      const cloakDark = highStakes ? '#1e0b1a' : '#0b1812';
      const cloakMid = highStakes ? '#3b102d' : '#132e22';
      const cloakTrim = highStakes ? '#9333ea' : '#4ade80';
      const eyeGlow = highStakes ? '#e879f9' : '#facc15';

      // Dark forest mist pool under cloak
      c.fillStyle = 'rgba(0, 0, 0, 0.68)';
      c.beginPath();
      c.ellipse(ax, ay + 6, 40, 9, 0, 0, Math.PI * 2);
      c.fill();

      // Tattered flowing cloak body (drawn tall & imposing in 2.5D space)
      c.fillStyle = cloakDark;
      c.fillRect(ax - 26, ay - 62, 52, 66);
      c.fillRect(ax - 32, ay - 46, 64, 48);
      c.fillStyle = cloakMid;
      c.fillRect(ax - 20, ay - 58, 40, 58);
      // Jagged cloak hem & arcane trim
      c.fillStyle = cloakTrim;
      c.fillRect(ax - 18, ay - 56, 2, 46);
      c.fillRect(ax + 16, ay - 56, 2, 46);

      // Deep towering hood & black void face with creepy unblinking glowing eyes
      c.fillStyle = cloakDark;
      c.fillRect(ax - 17, ay - 90, 34, 30);
      c.fillRect(ax - 11, ay - 96, 22, 8);
      c.fillRect(ax - 5, ay - 101, 10, 6);
      // Hollow shadow inside hood
      c.fillStyle = '#040307';
      c.fillRect(ax - 11, ay - 84, 22, 22);
      // Piercing glowing eyes + eerie slit smile glint
      c.fillStyle = eyeGlow;
      c.fillRect(ax - 7, ay - 76, 4, 3);
      c.fillRect(ax + 3, ay - 76, 4, 3);
      c.fillStyle = '#ffffff';
      c.fillRect(ax - 6, ay - 75, 2, 1);
      c.fillRect(ax + 4, ay - 75, 2, 1);
      // Subtle crooked grin stitches
      c.fillStyle = '#475569';
      c.fillRect(ax - 5, ay - 67, 10, 1);

      // THREE Gaunt Pale Outstretched Hands offering choices!
      // Left Hand (reaches to bottom-left above Choice 1)
      // Third Center Hand (unnaturally emerges from chest robe above Choice 2!)
      // Right Hand (reaches to bottom-right above Choice 3)
      const hands = [
        { sx: ax - 24, sy: ay - 44, hx: 56, hy: Math.round(126 + Math.sin(clock / 320) * 3), orb: '#facc15' },
        { sx: ax, sy: ay - 36, hx: 170, hy: Math.round(128 + Math.sin(clock / 320 + 2.1) * 3), orb: highStakes ? '#e879f9' : '#4ade80' },
        { sx: ax + 24, sy: ay - 44, hx: 284, hy: Math.round(126 + Math.sin(clock / 320 + 4.2) * 3), orb: '#38bdf8' },
      ];
      for (const h of hands) {
        // Long tattered sleeve arm
        c.strokeStyle = cloakDark;
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(h.sx, h.sy);
        c.lineTo(h.hx, h.hy - 4);
        c.stroke();
        c.strokeStyle = cloakMid;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(h.sx, h.sy);
        c.lineTo(h.hx, h.hy - 4);
        c.stroke();
        // Pale gaunt palm & clawed pixel fingers
        c.fillStyle = '#cbd5e1';
        c.fillRect(h.hx - 5, h.hy - 4, 10, 7);
        c.fillStyle = '#94a3b8';
        c.fillRect(h.hx - 7, h.hy + 2, 2, 5);
        c.fillRect(h.hx - 3, h.hy + 3, 2, 5);
        c.fillRect(h.hx + 1, h.hy + 3, 2, 5);
        c.fillRect(h.hx + 5, h.hy + 2, 2, 5);
        // Eerie glowing choice-wisp floating in each palm
        c.fillStyle = h.orb;
        c.fillRect(h.hx - 2, h.hy - 9, 4, 4);
        c.fillStyle = '#ffffff';
        c.fillRect(h.hx - 1, h.hy - 8, 2, 2);
      }

      // Drifting eerie fireflies in forest clearing
      for (const ff of fireflies) {
        const fx = ff.x + Math.sin(clock / 900 + ff.phase) * 8 + sway * 3;
        const fy = ff.y + Math.cos(clock / 700 + ff.phase) * 5;
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(clock / 500 + ff.phase));
        c.fillStyle = highStakes ? `rgba(216, 180, 254, ${glow})` : `rgba(167, 243, 208, ${glow})`;
        c.fillRect(Math.round(fx), Math.round(fy), 2, 2);
      }

      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    activeSceneStop = () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }

  function openWandererModal(entity) {
    if (entity.resolved) {
      openSimpleModal(
        'HOODED ARBITER',
        `<p style="color:var(--muted)">Only cold mist lingers among the trees. This stranger will not meet you again on this floor.</p>`,
        () => {},
        { hideMap: true }
      );
      return;
    }

    const toll = entity.costGold || 5;
    const highStakes = toll >= 7;
    const f = state.floor || 1;
    const fScale = 1 + (f - 1) * 0.45;

    const scenarios = [
      {
        prompt: highStakes
          ? '"Step closer into the pines. Wager 7 Coins on any hand in the dark."'
          : '"Three hands emerge from the shadows. Wager 5 Coins on any offering..."',
        choices: [
          { label: 'Take Left Hand', pool: ['giftGoldHoard', 'doubleOrNothing', 'bloodForGold', 'stealGold', 'ambushHit'] },
          { label: 'Take Center Hand', pool: ['blessHealFull', 'giftVitality', 'bloodForVitality', 'heavySmite', 'ambushDuel'] },
          { label: 'Take Right Hand', pool: ['giftRuneNext', 'blessHealSmall', 'polishRandom', 'replayCard', 'stealGold', 'curseZap'] },
        ],
      },
      {
        prompt: '"Each finger holds a different fate. Which palm do you grasp?"',
        choices: [
          { label: 'Pale Claw', pool: ['giftRuneNext', 'polishRandom', 'polishTwin', 'slotPolish', 'cursedUpgrade', 'ambushHit'] },
          { label: 'Ash-Stained Palm', pool: ['giftRuneHigh', 'blessHealFull', 'giftVitalitySurge', 'goldAndHeal', 'relicSpark'] },
          { label: 'Hollow Grip', pool: ['stealGold', 'mugging', 'blessHealSmall', 'giftGoldModest', 'curseZap'] },
        ],
      },
      {
        prompt: '"You hear twigs snap behind you. Choose quickly before the woods close in..."',
        choices: [
          { label: 'Power', pool: ['giftRuneHigh', 'polishTwin', 'slotPolish', 'slotReplay', 'halfHpMiracle', 'bloodForRune', 'ambushDuel'] },
          { label: 'Fortune', pool: ['giftGoldHoard', 'doubleOrNothing', 'stealGold', 'mugging'] },
          { label: 'Mercy', pool: ['blessHealFull', 'giftVitalitySurge', 'goldAndHeal', 'heavySmite'] },
        ],
      },
      {
        prompt: '"Every floor sharpens both blessing and blade. Three offerings whisper..."',
        choices: [
          { label: 'Shadow Palm', pool: ['bloodForRune', 'giftRuneHigh', 'replayCard', 'curseZap', 'heavySmite', 'vitalDrain'] },
          { label: 'Moonlit Palm', pool: ['blessHealSmall', 'goldAndHeal', 'giftVitality', 'polishRandom', 'stealGold'] },
          { label: 'Middle Palm', pool: ['polishTwin', 'slotPolish', 'slotReplay', 'doubleOrNothing', 'mugging', 'ambushDuel'] },
        ],
      },
      {
        prompt: '"The Researcher watches from afar. Care to trade a drop of luck?"',
        choices: [
          { label: 'Left Offering', pool: ['giftRuneNext', 'researchFastForward', 'bloodForGold', 'ambushHit'] },
          { label: 'Middle Offering', pool: ['coinForHeal', 'blessHealSmall', 'giftGoldModest', 'stealGold'] },
          { label: 'Right Offering', pool: ['relicSpark', 'slotPolish', 'giftVitalitySurge', 'heavySmite', 'vitalDrain'] },
        ],
      },
      {
        prompt: '"A third arm unfolds from beneath his ribs. Name what you lack most."',
        choices: [
          { label: 'Strength', pool: ['polishRandom', 'replayCard', 'slotPolish', 'slotReplay', 'giftRuneHigh', 'cursedUpgrade', 'ambushHit'] },
          { label: 'Mending', pool: ['blessHealFull', 'coinForHeal', 'giftVitality', 'curseZap'] },
          { label: 'Coin', pool: ['giftGoldHoard', 'doubleOrNothing', 'researchFastForward', 'mugging'] },
        ],
      },
    ];

    if (entity.scenarioIdx === undefined) {
      entity.scenarioIdx = Math.floor(Math.random() * scenarios.length);
    }
    const sc = scenarios[entity.scenarioIdx];
    const canAfford = state.gold >= toll;

    function getArbiterDamageAmount(v) {
      if (v === 'bloodForGold') return Math.round((8 + f * 4) * (highStakes ? 1.2 : 1));
      if (v === 'bloodForVitality') return 10 + f * 4;
      if (v === 'bloodForRune') return Math.round((10 + f * 4) * (highStakes ? 1.25 : 1));
      if (v === 'cursedUpgrade') return 8 + f * 4;
      if (v === 'halfHpMiracle') return Math.max(6, Math.floor(state.hp * 0.35));
      if (v === 'ambushHit') return (highStakes ? 14 : 10) + f * 4;
      if (v === 'heavySmite') return (highStakes ? 18 : 14) + f * 6;
      if (v === 'mugging') return 8 + f * 4;
      if (v === 'vitalDrain') return state.maxHp > 52 ? 0 : 12 + f * 4;
      if (v === 'curseZap') return (highStakes ? 14 : 10) + f * 4;
      return 0;
    }

    function pickVerdict(pool) {
      if (pool.includes('ambushDuel') && Math.random() < (highStakes ? 0.08 : 0.05)) {
        return 'ambushDuel';
      }
      const rawCandidates = pool.filter((x) => x !== 'ambushDuel');
      const safeCandidates = rawCandidates.filter((x) => getArbiterDamageAmount(x) < state.hp);
      const candidates = safeCandidates.length > 0 ? safeCandidates : ['blessHealSmall', 'giftGoldModest', 'polishRandom'];
      // Weighted selection so permanent Slot buffs are rarer than single-rune hones/replays
      const weights = {
        polishRandom: 1.25,
        polishTwin: 0.9,
        cursedUpgrade: 0.9,
        replayCard: 0.55,
        slotPolish: highStakes ? 0.34 : 0.2,
        slotReplay: highStakes ? 0.16 : 0.08,
      };
      const totalW = candidates.reduce((s, k) => s + (weights[k] || 1), 0);
      let roll = Math.random() * totalW;
      for (const cand of candidates) {
        roll -= weights[cand] || 1;
        if (roll <= 0) return cand;
      }
      return candidates[candidates.length - 1];
    }

    function hurtPlayer(rawDmg) {
      const dmg = Math.min(Math.max(0, state.hp - 1), rawDmg);
      state.hp = Math.max(1, state.hp - dmg);
      GameAudio.hurt();
      return dmg;
    }

    function pickGiftRune(tierBoost) {
      const t = rollWeightedType();
      const cur = state.runes[t];
      const baseRar = cur ? cur.rarityIdx : 0;
      const targetRar = Math.min(CombatEngine.MAX_STANDARD_RARITY, Math.max(tierBoost >= 2 ? 3 : 1, baseRar + tierBoost));
      const gift = pickUnownedRune(t, targetRar) || CombatEngine.getRandomRuneAtRarity(t, targetRar);
      addRuneToLibrary(gift, true);
      return gift;
    }

    function polishRandomEquipped() {
      const active = getActiveCombatSlotKeys().filter((k) => {
        const r = getCombatRuneByKey(k);
        return r && !CombatEngine.isConfoundingRune(r);
      });
      if (!active.length) return null;
      const t = pickRandom(active);
      applyPolishToRune(t);
      return getCombatRuneByKey(t);
    }

    const arbiterSprite = entity.sprite || 'wanderer';

    // Remove the X button from the Hooded Arbiter room; player must choose a hand or RUN AWAY!!
    openSimpleModal(
      `THE WOODS // HOODED STRANGER`,
      `<div class="arbiter-woods-shell">
         <div class="arbiter-stage-wrap">
           <canvas id="arbiter-woods-canvas" class="scene-canvas woods" width="340" height="148"></canvas>
         </div>
         <div class="arbiter-dialogue-strip">${sc.prompt}</div>
         <div class="arbiter-3hands-row">
           ${sc.choices
             .map(
               (c, idx) => `
             <div class="arbiter-hand-slot">
               <button class="pixel-btn ${highStakes ? 'gold' : 'primary'}" data-wchoice="${idx}" ${!canAfford ? 'disabled' : ''}>
                 <span>${c.label}</span>
                 ${CombatEngine.renderCoinSpan(toll)}
               </button>
             </div>`
             )
             .join('')}
         </div>
         <div class="arbiter-runaway-row">
           <span style="font-size:11px;color:#fca5a5">
             ${canAfford ? '' : `Cannot afford ${toll} Coins`}
           </span>
           <button class="pixel-btn danger" id="btn-arbiter-runaway">RUN AWAY!!</button>
         </div>
       </div>`,
      (b) => {
        mountArbiterWoodsCanvas(document.getElementById('arbiter-woods-canvas'), arbiterSprite, highStakes);

        b.querySelector('#btn-arbiter-runaway').onclick = () => {
          entity.resolved = true;
          GameAudio.blip();
          closeModal();
        };

        b.querySelectorAll('[data-wchoice]').forEach((btn) => {
          btn.onclick = () => {
            if (entity.resolved || state.gold < toll) return;
            entity.resolved = true;
            b.querySelectorAll('[data-wchoice]').forEach((el) => {
              el.disabled = true;
            });
            spendGold(toll);
            const choice = sc.choices[Number(btn.dataset.wchoice)];
            const verdict = pickVerdict(choice.pool);
            updateHud();

            if (verdict === 'ambushDuel') {
              const linearF = Math.min(f, 5);
              const over5F = Math.max(0, f - 5);
              const s = (1 + (linearF - 1) * 0.4) * Math.pow(1.22, over5F);
              const d = (1 + (linearF - 1) * 0.28) * Math.pow(1.16, over5F);
              const arbiterFoe = {
                id: 'arbiter_duel',
                kind: 'enemy',
                stars: 4,
                sprite: 'wanderer',
                elements: ['dark', 'fire'],
                name: 'Masked Arbiter',
                hp: Math.round((highStakes ? 60 : 54) * s),
                maxHp: Math.round((highStakes ? 60 : 54) * s),
                rewardGold: highStakes ? 15 : 12,
                trait: 'none',
                traitDesc: 'RARE ARBITER TRIAL: Defeat him for massive gold & a guaranteed Rare+ rune!',
                moves: [
                  { label: `Gilded Guard`, blk: Math.round(12 * d), desc: `Block ${Math.round(12 * d)}` },
                  { label: `Judgment Cut`, atk: Math.round(12 * d), desc: `Deal ${Math.round(12 * d)} DMG` },
                  { label: `Mask Hex`, atk: Math.round(6 * d), doomPlayer: f === 1 ? 1 : Math.round(2 * d), desc: `${Math.round(6 * d)} DMG & +${f === 1 ? 1 : Math.round(2 * d)} Doom` },
                  { label: `Venom Vial`, healEnemy: Math.round(10 * d), desc: `Heal ${Math.round(10 * d)} HP` },
                  { label: `Sentence`, atk: Math.round(16 * d), desc: `Deal ${Math.round(16 * d)} DMG` },
                ],
                bannedOrders: [],
                defeated: false,
              };
              openSimpleModal(
                'ARBITER JUDGMENT // RARE TRIAL!',
                `<p style="color:#fde68a">"One in a hundred dares stand against me. Best my blades and claim Rare spoils!"</p>
                 <button class="pixel-btn danger" id="btn-arbiter-fight">ACCEPT RARE DUEL</button>`,
                (b2) => {
                  b2.querySelector('#btn-arbiter-fight').onclick = () => {
                    closeModal();
                    startEnemyEncounter(arbiterFoe, { noSealCheck: true, minRarity: 3 });
                  };
                }
              );
              return;
            }

            let verdictTitle = 'ARBITER JUDGMENT';
            let verdictBody = '';

            if (verdict === 'blessHealSmall') {
              const heal = Math.round(state.maxHp * (highStakes ? 0.55 : 0.4));
              state.hp = Math.min(state.maxHp, state.hp + heal);
              GameAudio.heal();
              verdictBody = `"Warmth returns to your bones." <strong style="color:#4ade80">+${heal} HP restored.</strong>`;
            } else if (verdict === 'blessHealFull') {
              const prev = state.hp;
              state.hp = state.maxHp;
              GameAudio.heal();
              verdictBody = `"Stand renewed before the abyss." <strong style="color:#4ade80">Full Heal (+${state.hp - prev} HP).</strong>`;
            } else if (verdict === 'giftGoldModest') {
              const amt = toll + Math.round((highStakes ? 8 : 5) * fScale) + Math.floor(Math.random() * 4);
              state.gold += amt;
              GameAudio.coin();
              verdictBody = `"A traveler deserves a heavy purse." ${CombatEngine.renderCoinSpan(amt, '+')}`;
            } else if (verdict === 'giftGoldHoard') {
              const amt = toll + Math.round((highStakes ? 14 : 10) * fScale) + Math.floor(Math.random() * 6);
              state.gold += amt;
              GameAudio.coin();
              verdictBody = `"Take the treasury's forgotten tithe!" ${CombatEngine.renderCoinSpan(amt, '+')}`;
            } else if (verdict === 'giftVitality') {
              const gain = ((highStakes ? 5 : 3) + Math.floor(f * 0.8)) * 2;
              state.maxHp += gain;
              state.hp = Math.min(state.maxHp, state.hp + gain);
              GameAudio.heal();
              verdictBody = `"Your heart hardens against the dark." <strong style="color:#4ade80">+${gain} Max HP & +${gain} HP.</strong>`;
            } else if (verdict === 'giftVitalitySurge') {
              const gain = ((highStakes ? 7 : 5) + f) * 2;
              const coins = toll + 3 + f * 2;
              state.maxHp += gain;
              state.hp = Math.min(state.maxHp, state.hp + gain);
              state.gold += coins;
              GameAudio.victory();
              verdictBody = `"Both vigor and coin answer your courage." <strong style="color:#4ade80">+${gain} Max HP</strong> & ${CombatEngine.renderCoinSpan(coins, '+')}`;
            } else if (verdict === 'goldAndHeal') {
              const heal = Math.round(state.maxHp * 0.35);
              const coins = toll + Math.round((highStakes ? 8 : 5) * fScale);
              state.hp = Math.min(state.maxHp, state.hp + heal);
              state.gold += coins;
              GameAudio.heal();
              verdictBody = `"Rest and wealth in equal measure." <strong style="color:#4ade80">+${heal} HP</strong> & ${CombatEngine.renderCoinSpan(coins, '+')}`;
            } else if (verdict === 'giftRuneNext' || verdict === 'giftRuneHigh') {
              const gift = pickGiftRune(verdict === 'giftRuneHigh' || highStakes ? 2 : 1);
              const gColor = CombatEngine.getGemMeta(gift.type).color;
              GameAudio.victory();
              verdictBody = `"A fitting stone for your hand." Received <strong class="rune-tip-target" style="color:${gColor}" ${CombatEngine.runeTipAttrs(gift)}>${CombatEngine.getFullRuneName(gift)}</strong>!`;
            } else if (verdict === 'polishRandom') {
              const pRune = polishRandomEquipped();
              GameAudio.victory();
              verdictBody = pRune
                ? `"He sharpens your stone on a silver wheel." Honed <strong class="rune-tip-target" style="color:${CombatEngine.getGemMeta(pRune.type).color}" ${CombatEngine.runeTipAttrs(pRune)}>${CombatEngine.getFullRuneName(pRune)}</strong>!`
                : `"You carry nothing to hone..."`;
            } else if (verdict === 'polishTwin') {
              const p1 = polishRandomEquipped();
              const p2 = polishRandomEquipped();
              GameAudio.victory();
              verdictBody = p1 && p2
                ? `"Twin sparks dance off his whetstone!" Honed <strong class="rune-tip-target" style="color:${CombatEngine.getGemMeta(p1.type).color}" ${CombatEngine.runeTipAttrs(p1)}>${p1.name}</strong> & <strong class="rune-tip-target" style="color:${CombatEngine.getGemMeta(p2.type).color}" ${CombatEngine.runeTipAttrs(p2)}>${p2.name}</strong>!`
                : p1
                ? `"A spark leaps off his whetstone!" Honed <strong class="rune-tip-target" style="color:${CombatEngine.getGemMeta(p1.type).color}" ${CombatEngine.runeTipAttrs(p1)}>${p1.name}</strong>!`
                : `"Your Confounding stones resist his whetstone..."`;
            } else if (verdict === 'replayCard') {
              const ench = enchantRandomEquipped(highStakes && Math.random() < 0.35 ? 3 : 2);
              GameAudio.victory();
              verdictBody = ench
                ? `"Temporal ink coils around your stone!" <strong class="rune-tip-target" style="color:${CombatEngine.getGemMeta(ench.type).color}" ${CombatEngine.runeTipAttrs(ench)}>${ench.name}</strong> now triggers <strong>${ench.repeatHits}x per beat</strong>!`
                : `"His ink bottle is empty..."`;
            } else if (verdict === 'slotPolish') {
              const sKey = buffRandomSlot('hone', 1);
              const sm = CombatEngine.getGemMeta(sKey);
              recordBoughtArtifact({
                id: `slot_hone_${sKey}`,
                name: `${sm.gem} Slot Hone`,
                sub: 'Permanent Slot Buff',
                desc: `All stones placed in your ${sm.gem} Slot gain +1 Hone permanently.`,
                sprite: 'item_polish',
                color: sm.color,
              });
              GameAudio.victory();
              verdictBody = `"The Arbiter carves eternal runes into the socket itself!" Your <strong style="color:${sm.color}">${sm.gem} SLOT</strong> gains <strong>+1 Hone permanently</strong> for ANY stone inside it!`;
            } else if (verdict === 'slotReplay') {
              const sKey = buffRandomSlot('replay', 1);
              const sm = CombatEngine.getGemMeta(sKey);
              const totalMult = CombatEngine.getSlotReplayMult(ensureSlotBuffs()[sKey]);
              recordBoughtArtifact({
                id: `slot_replay_${sKey}`,
                name: `${sm.gem} Slot Replay (×2)`,
                sub: 'Permanent Slot Buff',
                desc: `Adds ×2 Replay to your ${sm.gem} Slot (currently ×${totalMult}; multiplies against stones inside).`,
                sprite: 'item_lucky',
                color: sm.color,
              });
              GameAudio.victory();
              verdictBody = `"An impossible echo settles into your socket!" Your <strong style="color:${sm.color}">${sm.gem} SLOT</strong> is now <strong>×${totalMult} Replay (⚡)</strong> permanently (multiplies against stones inside)!`;
            } else if (verdict === 'relicSpark') {
              if (f >= 2 && Math.random() < (highStakes ? 0.35 : 0.2)) {
                const ench = enchantRandomEquipped(highStakes && f >= 3 && Math.random() < 0.45 ? 3 : 2);
                if (ench) {
                  GameAudio.victory();
                  verdictBody = `"Temporal ink coils around your stone!" <strong class="rune-tip-target" style="color:${CombatEngine.getGemMeta(ench.type).color}" ${CombatEngine.runeTipAttrs(ench)}>${ench.name}</strong> now triggers <strong>${ench.repeatHits}x per beat</strong>!`;
                }
              }
              if (!verdictBody && f >= 2 && Math.random() < (highStakes ? 0.65 : 0.45)) {
                const gained = awardSuperRelic();
                const sm = CombatEngine.SUPER_GEMS[gained.key];
                GameAudio.victory();
                verdictBody = `"An ancient Super Rune awakens inside you!" Unlocked <strong style="color:${sm.color}">${sm.gem}${gained.copies > 1 ? ` ×${gained.copies}` : ''} (${sm.role})</strong>!`;
              }
              if (!verdictBody) {
                const gift = pickGiftRune(2);
                const gColor = CombatEngine.getGemMeta(gift.type).color;
                GameAudio.victory();
                verdictBody = `"The Arbiter yields a vaulted relic." Received <strong class="rune-tip-target" style="color:${gColor}" ${CombatEngine.runeTipAttrs(gift)}>${CombatEngine.getFullRuneName(gift)}</strong>!`;
              }
            } else if (verdict === 'researchFastForward') {
              if (state.loanedType && !state.researchReady) {
                state.researchFightsDone = 1;
                state.researchReady = true;
                GameAudio.victory();
                verdictBody = `"I sped your Researcher's crucible." <strong style="color:#facc15">Research is READY to claim!</strong>`;
              } else {
                const coins = toll + 6 + f * 3;
                state.gold += coins;
                GameAudio.coin();
                verdictBody = `"No crucible awaits—take these instead." ${CombatEngine.renderCoinSpan(coins, '+')}`;
              }
            } else if (verdict === 'doubleOrNothing') {
              if (Math.random() < (highStakes ? 0.62 : 0.52)) {
                const winAmt = toll + Math.round((highStakes ? 16 : 11) * fScale);
                state.gold += winAmt;
                GameAudio.coin();
                verdictBody = `"The gilded die lands face up!" Won ${CombatEngine.renderCoinSpan(winAmt, '+')}`;
              } else {
                GameAudio.hurt();
                verdictBody = `"Snake eyes in the dark..." Your ${toll} Coin wager is lost.`;
              }
            } else if (verdict === 'bloodForGold') {
              const dmg = hurtPlayer(Math.round((8 + f * 4) * (highStakes ? 1.2 : 1)));
              const gain = toll + Math.round((9 + f * 5) * (highStakes ? 1.25 : 1));
              state.gold += gain;
              GameAudio.coin();
              verdictBody = `"Your blood buys gilded coin." <span style="color:#fca5a5">-${dmg} HP</span>, ${CombatEngine.renderCoinSpan(gain, '+')}`;
            } else if (verdict === 'bloodForVitality') {
              const dmg = hurtPlayer(10 + f * 4);
              const gain = 10 + f * 4;
              state.maxHp += gain;
              state.hp = Math.min(state.maxHp, state.hp + gain);
              GameAudio.heal();
              verdictBody = `"Pain carves deeper endurance." <span style="color:#fca5a5">-${dmg} HP</span>, <strong style="color:#4ade80">+${gain} Max HP &amp; +${gain} HP.</strong>`;
            } else if (verdict === 'bloodForRune') {
              const dmg = hurtPlayer(Math.round((10 + f * 4) * (highStakes ? 1.25 : 1)));
              const gift = pickGiftRune(2);
              const gColor = CombatEngine.getGemMeta(gift.type).color;
              GameAudio.victory();
              verdictBody = `"Paid in crimson!" <span style="color:#fca5a5">-${dmg} HP</span>, received <strong class="rune-tip-target" style="color:${gColor}" ${CombatEngine.runeTipAttrs(gift)}>${CombatEngine.getFullRuneName(gift)}</strong>!`;
            } else if (verdict === 'cursedUpgrade') {
              const dmg = hurtPlayer(8 + f * 4);
              const pRune = polishRandomEquipped();
              verdictBody = pRune
                ? `"Hot iron sears both hand and stone!" <span style="color:#fca5a5">-${dmg} HP</span>, honed <strong class="rune-tip-target" style="color:${CombatEngine.getGemMeta(pRune.type).color}" ${CombatEngine.runeTipAttrs(pRune)}>${CombatEngine.getFullRuneName(pRune)}</strong>!`
                : `"He strikes your ribs." <span style="color:#fca5a5">-${dmg} HP.</span>`;
            } else if (verdict === 'halfHpMiracle') {
              const cut = Math.max(6, Math.floor(state.hp * 0.35));
              const dmg = hurtPlayer(cut);
              const gift = pickGiftRune(3);
              const gColor = CombatEngine.getGemMeta(gift.type).color;
              GameAudio.victory();
              verdictBody = `"A staggering sacrifice!" <span style="color:#fca5a5">-${dmg} HP</span>, claimed <strong class="rune-tip-target" style="color:${gColor}" ${CombatEngine.runeTipAttrs(gift)}>${CombatEngine.getFullRuneName(gift)}</strong>!`;
            } else if (verdict === 'coinForHeal') {
              state.maxHp += 4;
              state.hp = state.maxHp;
              GameAudio.heal();
              verdictBody = `"Your ${toll} Coins melt into pure warmth." <strong style="color:#4ade80">+4 Max HP &amp; Full Heal!</strong>`;
            } else if (verdict === 'ambushHit') {
              const dmg = hurtPlayer((highStakes ? 14 : 10) + f * 4);
              verdictBody = `"A hidden dagger flashes beneath his cloak!" <span style="color:#fca5a5">-${dmg} HP.</span>`;
            } else if (verdict === 'heavySmite') {
              const dmg = hurtPlayer((highStakes ? 18 : 14) + f * 6);
              verdictBody = `"His iron staff crashes down without mercy!" <span style="color:#fca5a5">-${dmg} HP.</span>`;
            } else if (verdict === 'mugging') {
              const dmg = hurtPlayer(8 + f * 4);
              verdictBody = `"A quick blow from the shadows!" <span style="color:#fca5a5">-${dmg} HP.</span>`;
            } else if (verdict === 'vitalDrain') {
              if (state.maxHp > 52) {
                state.maxHp -= 4;
                state.hp = Math.min(state.hp, state.maxHp);
                GameAudio.hurt();
                verdictBody = `"Chill fingers siphon your vigor." <span style="color:#fca5a5">-4 Max HP.</span>`;
              } else {
                const dmg = hurtPlayer(12 + f * 4);
                verdictBody = `"A cold curse bites your chest." <span style="color:#fca5a5">-${dmg} HP.</span>`;
              }
            } else if (verdict === 'stealGold') {
              GameAudio.hurt();
              verdictBody = `"Empty palm! He pockets your ${toll} Coins and slips into the mist."`;
            } else {
              const dmg = hurtPlayer((highStakes ? 14 : 10) + f * 4);
              verdictBody = `"A bitter omen marks your ribs." <span style="color:#fca5a5">-${dmg} HP.</span>`;
            }
            updateHud();
            openSimpleModal(verdictTitle, `<p>${verdictBody}</p>`, () => {}, { hideMap: true });
          };
        });
      },
      { hideClose: true }
    );
  }

  function openQuestModal() {
    const fq = state.floorQuestStats || {};
    if (!Array.isArray(state.floorQuests) || state.floorQuests.length === 0) {
      const picked = QUEST_TEMPLATES.slice().sort(() => Math.random() - 0.5).slice(0, 2);
      const r1 = pickSuperRelicRewardKey([]);
      const r2 = pickSuperRelicRewardKey([r1]);
      state.floorQuests = [
        { questId: picked[0].id, rewardKey: r1, claimed: false },
        { questId: picked[1].id, rewardKey: r2, claimed: false },
      ];
    }

    openSimpleModal(
      `ANCIENT QUEST SHRINE // FLOOR ${state.floor} TRIALS (2)`,
      `<p style="margin:0 0 8px;font-size:12px;color:#94a3b8">Two trials roll each floor on <strong>Floor ${state.floor}</strong> only (progress resets every floor). After collecting all ${CombatEngine.SUPER_KEYS.length} Super Runes, extra copies stack!</p>
       <div class="choice-grid">
         ${state.floorQuests
           .map((entry, idx) => {
             const tmpl = QUEST_TEMPLATES.find((q) => q.id === entry.questId) || QUEST_TEMPLATES[0];
             const meta = CombatEngine.SUPER_GEMS[entry.rewardKey] || CombatEngine.SUPER_GEMS.amber;
             const copies = CombatEngine.getRelicCopies(state.superRelics, entry.rewardKey);
             const claimed = Boolean(entry.claimed);
             const ready = !claimed && tmpl.ready(fq);
             return `
               <div class="choice-card ${claimed ? 'equipped' : ''}">
                 <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                   <div style="display:flex;align-items:center;gap:8px">
                     ${CombatEngine.renderSuperGemImg(entry.rewardKey, true)}
                     <strong style="color:${meta.color};font-size:15px">${meta.gem}</strong>
                   </div>
                   ${copies > 0 ? `<span class="badge floor-badge" style="margin:0;padding:2px 7px">Owned ×${copies}</span>` : ''}
                 </div>
                 <span style="font-size:12px;color:var(--muted)">${tmpl.trial}</span>
                 <span style="font-size:11px;color:${ready || claimed ? '#4ade80' : '#cbd5e1'}">Floor ${state.floor}: ${tmpl.progress(fq)}</span>
                 <span style="font-size:12px;color:#fde68a">${meta.desc}</span>
                 <button class="pixel-btn small ${claimed ? 'gold' : ready ? 'primary' : ''}" data-claim-quest-idx="${idx}" ${
                   claimed || !ready ? 'disabled' : ''
                 }>
                   ${claimed ? 'AWAKENED' : ready ? `CLAIM ${meta.gem.toUpperCase()}` : 'INCOMPLETE'}
                 </button>
               </div>
             `;
           })
           .join('')}
       </div>`,
      (b) => {
        b.querySelectorAll('[data-claim-quest-idx]').forEach((btn) => {
          btn.onclick = () => {
            const entry = state.floorQuests[Number(btn.dataset.claimQuestIdx)];
            if (!entry || entry.claimed) return;
            const tmpl = QUEST_TEMPLATES.find((q) => q.id === entry.questId);
            if (!tmpl || !tmpl.ready(fq)) return;
            entry.claimed = true;
            awardSuperRelic(entry.rewardKey);
            GameAudio.victory();
            updateHud();
            openQuestModal();
          };
        });
      }
    );
  }

  function applyPolishToRuneObject(r, times = 1, slotHint = null) {
    CombatEngine.applyHoneToRuneObject(r, times, slotHint, true);
  }

  function applyPolishToRune(type) {
    const r = getCombatRuneByKey(type);
    if (!r || CombatEngine.isConfoundingRune(r)) return;
    applyPolishToRuneObject(r, 1, type);
  }

  function upgradeRandomEquippedTier() {
    const candidates = ['A', 'B', 'C', 'D'].filter(
      (t) => state.runes[t] && state.runes[t].rarityIdx < CombatEngine.MAX_STANDARD_RARITY
    );
    if (!candidates.length) return null;
    const t = pickRandom(candidates);
    const oldR = state.runes[t];
    const upgraded = CombatEngine.getRandomRuneAtRarity(t, oldR.rarityIdx + 1, getOwnedRuneNames());
    if (oldR.honedCount) applyPolishToRuneObject(upgraded, oldR.honedCount, t);
    state.library = state.library.filter((r) => r.uid !== oldR.uid);
    addRuneToLibrary(upgraded, true);
    return upgraded;
  }

  function openShopModal() {
    const stock = state.shopStock;
    const items = (stock && stock.items) || [];
    const coinHtml = CombatEngine.renderCoinImg();
    const refreshCost = Math.max(1, 5 + (state.shopRefreshCount || 0) * 2 - (state.shopRefreshDiscount || 0));

    function renderShopItemVisual(item) {
      if (item.rune) {
        return `<img class="item-icon" src="${
          CombatEngine.isRuneDual(item.rune)
            ? PixelSprites.getMultiGemDataUrl(CombatEngine.getRuneTypes(item.rune))
            : PixelSprites.getGemDataUrl(item.rune.type)
        }" alt="${item.name}" />`;
      }
      if (item.slotType) {
        return `<div style="display:flex;align-items:center;justify-content:center;gap:2px">${CombatEngine.renderGemImg(item.slotType)}<img class="item-icon" style="width:22px;height:22px" src="${PixelSprites.getDataUrl(item.sprite || 'item_polish', 0)}" alt="${item.name}" /></div>`;
      }
      return `<img class="item-icon" src="${PixelSprites.getDataUrl(item.sprite || 'item_vial', 0)}" alt="${item.name}" />`;
    }

    function getItemTipAttrs(item) {
      if (item.rune) return CombatEngine.runeTipAttrs(item.rune);
      return `data-tip-title="${item.name}" data-tip-sub="${item.sub || 'Store Item'}" data-tip-desc="${item.desc}" data-tip-color="${item.color}"`;
    }

    const enhanceableSlots = getActiveCombatSlotKeys().filter((k) => {
      const r = getCombatRuneByKey(k);
      return r && !CombatEngine.isConfoundingRune(r);
    });

    openSimpleModal(
      `GEM MERCHANT // FLOOR ${state.floor} BAZAAR`,
      `<div class="shop-store-shell">
         <canvas id="shop-scene-canvas" class="scene-canvas" width="320" height="118"></canvas>
         <div class="shop-counter">
           ${items
             .map((item, idx) => {
               const polishRune = item.id === 'polish' ? getCombatRuneByKey(item.polishType) : null;
               const polishConfounding = Boolean(polishRune && CombatEngine.isConfoundingRune(polishRune));
               const polishUnavailable = item.id === 'polish' && (!polishRune || polishConfounding);
               const needsEnhanceable =
                 (item.id === 'twin_polish' ||
                   item.id === 'whetstone_box' ||
                   item.id === 'enchant_x2' ||
                   item.id === 'enchant_x3' ||
                   (item.id === 'crucible' && !(state.loanedType && !state.researchReady))) &&
                 enhanceableSlots.length === 0;
               const vialFull = (item.id === 'vial' || item.id === 'bandage' || item.id === 'ration') && state.hp >= state.maxHp;
               const cantAfford = !item.isFree && state.gold < item.cost;
               const disabled = item.sold || polishUnavailable || needsEnhanceable || vialFull || cantAfford;
               const tagText = item.sold
                 ? 'SOLD'
                 : vialFull
                 ? 'FULL HP'
                 : polishConfounding || needsEnhanceable
                 ? 'CONFOUND'
                 : polishUnavailable
                 ? 'NONE'
                 : item.isFree
                 ? 'FREE!'
                 : `${coinHtml} ${item.cost}`;
               return `
                 <div class="shop-pedestal ${item.sold ? 'sold' : ''}" ${getItemTipAttrs(item)}>
                   ${item.discountPct > 0 && !item.sold ? `<span class="shop-discount-tag">-${item.discountPct}%</span>` : ''}
                   <div class="shop-item-display" data-buy-idx="${idx}">
                     ${renderShopItemVisual(item)}
                   </div>
                   <span class="shop-item-name" style="color:${item.color}">${item.name}</span>
                   <button class="price-tag" data-buy-btn="${idx}" ${disabled ? 'disabled' : ''}>
                     ${tagText}
                   </button>
                 </div>
               `;
             })
             .join('')}
         </div>
         <div class="shop-footer-bar">
           <button class="pixel-btn small gold" id="btn-refresh-shop" ${state.gold < refreshCost ? 'disabled' : ''}>
             ↻ REFRESH STOCK ${CombatEngine.renderCoinSpan(refreshCost)}
           </button>
         </div>
       </div>`,
      (b) => {
        mountShopSceneCanvas(document.getElementById('shop-scene-canvas'));
        function buyItem(idx) {
          const item = items[idx];
          if (!item || item.sold) return;
          if (!item.isFree && state.gold < item.cost) return;
          if ((item.id === 'vial' || item.id === 'bandage' || item.id === 'ration') && state.hp >= state.maxHp) return;
          if (item.id === 'polish') {
            const pr = getCombatRuneByKey(item.polishType);
            if (!pr || CombatEngine.isConfoundingRune(pr)) return;
          }
          if (
            (item.id === 'twin_polish' ||
              item.id === 'whetstone_box' ||
              item.id === 'enchant_x2' ||
              item.id === 'enchant_x3' ||
              (item.id === 'crucible' && !(state.loanedType && !state.researchReady))) &&
            enhanceableSlots.length === 0
          ) {
            return;
          }

          if (!item.isFree) spendGold(item.cost);
          item.sold = true;
          recordBoughtArtifact(item);

          if (item.id === 'vial') {
            state.hp = Math.min(state.maxHp, state.hp + 24);
            GameAudio.heal();
          } else if (item.id === 'bandage') {
            state.hp = Math.min(state.maxHp, state.hp + 16);
            GameAudio.heal();
          } else if (item.id === 'ration') {
            state.hp = Math.min(state.maxHp, state.hp + 14);
            GameAudio.heal();
          } else if (item.id === 'iron_flask') {
            state.maxHp += 6;
            state.hp = state.maxHp;
            GameAudio.heal();
          } else if (item.id === 'blood_chalice') {
            const hpCost = Math.min(Math.max(0, state.hp - 1), 20);
            state.hp = Math.max(1, state.hp - hpCost);
            state.maxHp += 24;
            state.gold += 8;
            GameAudio.victory();
          } else if (item.id === 'golden_dice') {
            if (Math.random() < 0.5) {
              state.gold += 25;
              GameAudio.coin();
            } else {
              state.maxHp += 10;
              state.hp = Math.min(state.maxHp, state.hp + 10);
              GameAudio.heal();
            }
          } else if (item.id === 'polish') {
            applyPolishToRune(item.polishType);
            GameAudio.coin();
          } else if (item.id === 'slot_polish') {
            applySlotBuff(item.slotType, 'hone', 1);
            GameAudio.victory();
          } else if (item.id === 'slot_replay') {
            applySlotBuff(item.slotType, 'replay', 1);
            GameAudio.victory();
          } else if (item.rune) {
            addRuneToLibrary(item.rune, true);
            GameAudio.victory();
          } else if (item.id === 'charm') {
            state.maxHp += 4;
            state.hp = Math.min(state.maxHp, state.hp + 8);
            GameAudio.heal();
          } else if (item.id === 'tonic') {
            state.maxHp += 8;
            state.hp = Math.min(state.maxHp, state.hp + 8);
            GameAudio.heal();
          } else if (item.id === 'twin_polish') {
            if (enhanceableSlots.length) applyPolishToRune(pickRandom(enhanceableSlots));
            if (enhanceableSlots.length) applyPolishToRune(pickRandom(enhanceableSlots));
            GameAudio.victory();
          } else if (item.id === 'whetstone_box') {
            enhanceableSlots.forEach((t) => applyPolishToRune(t));
            GameAudio.victory();
          } else if (item.id === 'slot_master') {
            const secOwned = CombatEngine.SECRET_KEYS.filter(
              (k) => state.secretRunes && state.secretRunes[k] && !CombatEngine.isConfoundingRune(state.secretRunes[k])
            );
            ['A', 'B', 'C', 'D', ...secOwned].forEach((t) => applySlotBuff(t, 'hone', 1));
            GameAudio.victory();
          } else if (item.id === 'chrono_hourglass') {
            const noSlot = getActiveCombatSlotKeys().filter((t) => {
              const r = getCombatRuneByKey(t);
              return r && !r.extraSlot;
            });
            if (noSlot.length > 0) {
              const chosen = getCombatRuneByKey(pickRandom(noSlot));
              chosen.extraSlot = true;
              chosen.desc = `${chosen.desc} + Sub-Slot`;
            } else {
              buffRandomSlot('hone', 2);
            }
            GameAudio.victory();
          } else if (item.id === 'crucible') {
            if (state.loanedType && !state.researchReady) {
              state.researchFightsDone = 1;
              state.researchReady = true;
            } else {
              if (enhanceableSlots.length) applyPolishToRune(pickRandom(enhanceableSlots));
            }
            GameAudio.victory();
          } else if (item.id === 'satchel') {
            state.bonusFightGold = (state.bonusFightGold || 0) + 1;
            GameAudio.coin();
          } else if (item.id === 'merchant_vip') {
            state.shopRefreshDiscount = (state.shopRefreshDiscount || 0) + 2;
            state.bonusFightGold = (state.bonusFightGold || 0) + 1;
            GameAudio.coin();
          } else if (item.id === 'hearth_kettle') {
            state.campRestMaxHp = (state.campRestMaxHp || 0) + 6;
            GameAudio.heal();
          } else if (item.id === 'barter_seal') {
            state.researchUsesThisFloor = 0;
            state.hp = Math.min(state.maxHp, state.hp + 12);
            GameAudio.heal();
          } else if (item.id === 'heart_gold') {
            state.maxHp += 14;
            state.hp = state.maxHp;
            GameAudio.heal();
          } else if (item.id === 'archmage') {
            upgradeRandomEquippedTier();
            GameAudio.victory();
          } else if (item.id === 'prism_mirror') {
            upgradeRandomEquippedTier();
            upgradeRandomEquippedTier();
            GameAudio.victory();
          } else if (item.id === 'secret_drop') {
            const ownedKeys = new Set(Object.keys(state.secretRunes || {}));
            const picked = CombatEngine.getSecretStoneOptions(ownedKeys, 1)[0];
            if (picked) {
              addRuneToLibrary(picked, true);
              const sm = CombatEngine.getGemMeta(picked.secretKey || picked.type);
              GameAudio.victory();
              updateHud();
              openSimpleModal(
                'BAZAAR // ASTRAL SECRET UNLOCKED!',
                `<div class="loot-stage">
                   <div class="loot-runes-row">
                     <div class="loot-rune-inspect claimed" ${CombatEngine.runeTipAttrs(picked)}>
                       <div class="loot-gem-halo">${CombatEngine.renderRuneGemImg(picked, true)}</div>
                       <div class="loot-rune-title-line">
                         <strong style="color:${sm.color};font-size:17px">${picked.name}</strong>
                         <span class="rarity-code" style="color:#fbbf24">SEC</span>
                       </div>
                       <div class="loot-rune-effects">${CombatEngine.renderPlayerRuneSymbols(picked)}</div>
                       <span class="loot-rune-sub">${picked.desc}</span>
                     </div>
                   </div>
                   <button class="pixel-btn gold" id="btn-secret-shop-ok">RETURN TO BAZAAR</button>
                 </div>`,
                (bSec) => {
                  bSec.querySelector('#btn-secret-shop-ok').onclick = openShopModal;
                },
                { hideClose: true, hideMap: true }
              );
              return;
            }
            awardSuperRelic();
            GameAudio.victory();
          } else if (item.id === 'enchant_x2' || item.id === 'enchant_x3') {
            const mult = item.id === 'enchant_x3' ? 3 : 2;
            const equippedSlots = getActiveCombatSlotKeys();
            if (equippedSlots.length > 0) {
              GameAudio.victory();
              updateHud();
              openSimpleModal(
                `CHOOSE RUNE TO ADD REPLAY (+×${mult})`,
                `<p style="margin:0 0 8px;font-size:13px;color:#fde68a">Select which equipped stone gains <strong>×${mult} Replay</strong> (additive on stone, e.g. ×10 + ×2 = ×12; multiplies against Slot buffs! Confounding stones cannot be enhanced):</p>
                 <div class="loot-runes-row">
                   ${equippedSlots
                     .map((t) => {
                       const r = getCombatRuneByKey(t);
                       const meta = CombatEngine.getGemMeta(t);
                       const isConf = CombatEngine.isConfoundingRune(r);
                       const curHits = r.repeatHits || 1;
                       const nextHits = CombatEngine.addReplayMultiplier(curHits, mult);
                       return `
                         <button class="loot-rune-inspect" data-enchant-slot="${t}" ${isConf ? 'disabled style="opacity:0.45;cursor:not-allowed"' : ''} ${CombatEngine.runeTipAttrs(r)}>
                           <div class="loot-gem-halo">${CombatEngine.renderRuneGemImg(r, true)}</div>
                           <div class="loot-rune-title-line">
                             <strong style="color:${meta.color}">${r.name}</strong>
                             <span class="rarity-code" style="color:${isConf ? '#cbd5e1' : '#facc15'}">${isConf ? 'CONFOUNDING' : `⚡×${curHits}→×${nextHits}`}</span>
                           </div>
                           <div class="loot-rune-effects">${CombatEngine.renderPlayerRuneSymbols(r)}</div>
                         </button>
                       `;
                     })
                     .join('')}
                 </div>`,
                (bPick) => {
                  bPick.querySelectorAll('[data-enchant-slot]').forEach((btn) => {
                    btn.onclick = () => {
                      const chosen = getCombatRuneByKey(btn.dataset.enchantSlot);
                      if (chosen && !CombatEngine.isConfoundingRune(chosen)) {
                        chosen.repeatHits = CombatEngine.addReplayMultiplier(chosen.repeatHits, mult);
                        GameAudio.victory();
                        updateHud();
                      }
                      openShopModal();
                    };
                  });
                },
                { hideClose: true, hideMap: true }
              );
              return;
            }
          } else if (item.id === 'lucky_winner') {
            state.gold += 25;
            GameAudio.victory();
          } else if (item.id === 'relic_frag') {
            awardSuperRelic();
            GameAudio.victory();
          }

          updateHud();
          openShopModal();
        }

        b.querySelectorAll('[data-buy-btn]').forEach((el) => {
          el.onclick = () => buyItem(Number(el.dataset.buyBtn));
        });
        b.querySelectorAll('[data-buy-idx]').forEach((el) => {
          el.onclick = () => buyItem(Number(el.dataset.buyIdx));
        });

        const refreshBtn = b.querySelector('#btn-refresh-shop');
        if (refreshBtn) {
          refreshBtn.onclick = () => {
            if (state.gold < refreshCost) return;
            spendGold(refreshCost);
            state.shopRefreshCount = (state.shopRefreshCount || 0) + 1;
            state.shopStock = buildShopStock(state.floor);
            GameAudio.coin();
            updateHud();
            openShopModal();
          };
        }
      },
      { hideMap: true }
    );
  }

  function rollDropRarityByStars(stars, minRarity = 0, floorNum = (state && state.floor) || 1) {
    const fb = Math.max(0, floorNum - 1);
    const r = Math.random();
    const clampMin = (rar) => Math.max(minRarity || 0, rar);
    if (stars >= 5) {
      if (r < 0.5) {
        const rSubPct = Math.max(0.1, 0.3 - fb * 0.03);
        return clampMin(r < rSubPct ? 3 : 4);
      }
      return 5;
    }
    if (stars === 4) {
      const cPct = Math.max(0.15, 0.5 - fb * 0.06);
      const uPct = Math.max(0.18, 0.3 - fb * 0.01);
      const rPct = 0.15 + fb * 0.04;
      let rolled = 1;
      if (r < cPct) rolled = 1;
      else if (r < cPct + uPct) rolled = 2;
      else if (r < cPct + uPct + rPct) rolled = 3;
      else {
        const topRem = Math.max(0.0001, 1 - (cPct + uPct + rPct));
        rolled = (r - (cPct + uPct + rPct)) / topRem < 0.7 ? 4 : 5;
      }
      return clampMin(rolled);
    }
    if (stars === 3) {
      const cPct = Math.max(0.28, 0.8 - fb * 0.07);
      const uPct = 0.15 + Math.min(0.25, fb * 0.03);
      const rPct = 0.05 + fb * 0.03;
      const urPct = fb * 0.01;
      let rolled = 5;
      if (r < cPct) rolled = 1;
      else if (r < cPct + uPct) rolled = 2;
      else if (r < cPct + uPct + rPct) rolled = 3;
      else if (r < cPct + uPct + rPct + urPct) rolled = 4;
      return clampMin(rolled);
    }
    if (stars === 2) {
      const cPct = Math.max(0.38, 0.9 - fb * 0.07);
      const uPct = 0.1 + Math.min(0.32, fb * 0.04);
      const rPct = Math.min(0.22, fb * 0.025);
      const urPct = fb * 0.005;
      let rolled = 5;
      if (r < cPct) rolled = 1;
      else if (r < cPct + uPct) rolled = 2;
      else if (r < cPct + uPct + rPct) rolled = 3;
      else if (r < cPct + uPct + rPct + urPct) rolled = 4;
      return clampMin(rolled);
    }
    // 1★: Floor 1 is 95% Common / 5% Uncommon; deeper floors shift gently upward
    const cPct = Math.max(0.45, 0.95 - fb * 0.06);
    const uPct = 0.05 + Math.min(0.35, fb * 0.045);
    const rPct = fb * 0.015;
    let rolled = 4;
    if (r < cPct) rolled = 1;
    else if (r < cPct + uPct) rolled = 2;
    else if (r < cPct + uPct + rPct) rolled = 3;
    return clampMin(rolled);
  }

  function offerVictoryLoot(goldEarned = 0, includeDrops = true, lootOpts = {}) {
    const isBoss = Boolean(lootOpts.isBoss);
    const isElite = Boolean(lootOpts.isElite);
    const stars = lootOpts.stars || (isBoss ? 5 : isElite ? 4 : 1);
    const minRarity = lootOpts.minRarity || 0;
    const onDone = lootOpts.onDone || null;
    // Exclude any slot currently being researched at the Researcher Lab AND any rune already owned
    const blockedType = state.loanedType || null;
    const allowedAll = ['A', 'B', 'C', 'D'].filter((t) => t !== blockedType);

    const usedNames = new Set();
    function pickDropForType(t, rarIdx) {
      const cand = pickUnownedRune(t, rarIdx, usedNames, allowedAll);
      if (cand) {
        usedNames.add(getBaseRuneName(cand.name));
        return cand;
      }
      return null;
    }

    let drops = [];
    if (includeDrops && allowedAll.length > 0) {
      let t1 = rollWeightedType();
      if (!allowedAll.includes(t1)) t1 = pickRandom(allowedAll);
      const rest = allowedAll.filter((x) => x !== t1);
      const t2 = rest.length ? pickRandom(rest) : t1;
      if (isBoss) {
        drops = [t1, t2].map((t) => pickDropForType(t, rollDropRarityByStars(5, minRarity))).filter(Boolean);
      } else {
        drops = [t1, t2].map((t) => pickDropForType(t, rollDropRarityByStars(stars, minRarity))).filter(Boolean);
      }
    }

    let goldClaimed = goldEarned <= 0;
    let runeResolved = drops.length === 0;
    let selectedDropIdx = null;
    let doneFired = false;

    function finishLoot() {
      if (doneFired) return;
      doneFired = true;
      closeModal();
      if (onDone) onDone();
    }

    function maybeFinish() {
      if (goldClaimed && runeResolved) {
        finishLoot();
      }
    }

    openSimpleModal(
      'SPOILS OF VICTORY',
      `<div class="loot-stage">
         ${
           goldEarned > 0
             ? `<div class="loot-gold-row" id="loot-gold-row">
                  <button class="pixel-btn gold loot-gold-btn" id="btn-claim-gold">
                    ${CombatEngine.renderCoinSpan(goldEarned, '+')} <span>PICK UP GOLD</span>
                  </button>
                </div>`
             : ''
         }
         ${
           drops.length > 0
             ? `<div class="loot-runes-row">
                  ${drops
                    .map((drop, idx) => {
                      const t = drop.type;
                      const meta = CombatEngine.getGemMeta(t);
                      const shade = CombatEngine.getRuneShadeFilter(drop);
                      return `
                        <button class="loot-rune-inspect" data-take-drop="${idx}" ${CombatEngine.runeTipAttrs(drop)}>
                          <div class="loot-gem-halo">
                            ${CombatEngine.renderRuneGemImg(drop, true, shade)}
                          </div>
                          <div class="loot-rune-title-line">
                            <strong style="color:${meta.color};font-size:16px">${drop.name}</strong>
                            <span class="rarity-code">${CombatEngine.getRarityCode(drop.rarityIdx)}</span>
                          </div>
                          <div class="loot-rune-effects">${CombatEngine.renderPlayerRuneSymbols(drop)}</div>
                          <span class="loot-rune-sub">${drop.desc}</span>
                        </button>
                      `;
                    })
                    .join('')}
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%">
                  <button class="pixel-btn small" id="btn-skip-drop">PASS ${CombatEngine.renderCoinSpan(3, '+')}</button>
                  <button class="pixel-btn gold" id="btn-confirm-drop" disabled>CONFIRM ➔</button>
                </div>`
             : ''
         }
       </div>`,
      (b) => {
        const confirmBtn = b.querySelector('#btn-confirm-drop');
        const skipBtn = b.querySelector('#btn-skip-drop');
        const dropCards = b.querySelectorAll('[data-take-drop]');

        const goldBtn = b.querySelector('#btn-claim-gold');
        if (goldBtn) {
          goldBtn.onclick = () => {
            if (goldClaimed) return;
            goldClaimed = true;
            state.gold += goldEarned;
            GameAudio.coin();
            const row = b.querySelector('#loot-gold-row');
            if (row) row.remove();
            else goldBtn.remove();
            updateHud();
            maybeFinish();
          };
        }

        dropCards.forEach((btn) => {
          btn.onclick = () => {
            if (runeResolved) return;
            selectedDropIdx = Number(btn.dataset.takeDrop);
            GameAudio.blip();
            dropCards.forEach((x) => {
              x.classList.toggle('claimed', x === btn);
            });
            if (confirmBtn) confirmBtn.disabled = false;
          };
        });

        if (confirmBtn) {
          confirmBtn.onclick = () => {
            if (runeResolved || selectedDropIdx === null || !drops[selectedDropIdx]) return;
            runeResolved = true;
            const drop = drops[selectedDropIdx];
            addRuneToLibrary(drop, true);
            GameAudio.victory();
            dropCards.forEach((x, idx) => {
              x.disabled = true;
              x.classList.toggle('claimed', idx === selectedDropIdx);
            });
            if (skipBtn) skipBtn.disabled = true;
            confirmBtn.disabled = true;
            updateHud();
            maybeFinish();
          };
        }

        if (skipBtn) {
          skipBtn.onclick = () => {
            if (runeResolved) return;
            runeResolved = true;
            selectedDropIdx = null;
            state.gold += 3;
            GameAudio.coin();
            skipBtn.disabled = true;
            if (confirmBtn) confirmBtn.disabled = true;
            dropCards.forEach((x) => {
              x.classList.remove('claimed');
              x.disabled = true;
            });
            updateHud();
            maybeFinish();
          };
        }
      },
      { hideClose: true }
    );
  }

  function renderScientistHeader() {
    return `<canvas id="lab-scene-canvas" class="scene-canvas" width="320" height="118"></canvas>`;
  }

  function getSecretSacrificePools(slotType) {
    const pools = [];
    for (let rar = 0; rar <= CombatEngine.MAX_STANDARD_RARITY; rar++) {
      const pool = state.library
        .filter((r) => !r.loaned && !r.isSecret && (r.rarityIdx || 0) === rar && CombatEngine.getRuneTypes(r).includes(slotType))
        .slice()
        .sort((a, b) => {
          const aEq = Object.values(state.runes || {}).some((eq) => eq && eq.uid === a.uid) ? 1 : 0;
          const bEq = Object.values(state.runes || {}).some((eq) => eq && eq.uid === b.uid) ? 1 : 0;
          if (aEq !== bEq) return aEq - bEq;
          if ((a.repeatHits || 1) !== (b.repeatHits || 1)) return (a.repeatHits || 1) - (b.repeatHits || 1);
          return (a.honedCount || 0) - (b.honedCount || 0);
        });
      if (!pool.length) return null;
      pools.push(pool);
    }
    return pools;
  }

  function getSecretSacrificeSet(slotType) {
    const pools = getSecretSacrificePools(slotType);
    return pools ? pools.map((p) => p[0]) : null;
  }

  function openResearcherModal() {
    const SECRET_COST = 100;
    const MAX_RESEARCH_PER_FLOOR = 1;
    const uses = state.researchUsesThisFloor || 0;
    const cost = 8;
    const ownedSecretKeys = new Set(Object.keys(state.secretRunes || {}));
    const remainingSecrets = CombatEngine.SECRET_KEYS.filter((k) => !ownedSecretKeys.has(k));
    const secretEligible = remainingSecrets.length > 0 ? ['A', 'B', 'C', 'D'].filter((t) => getSecretSacrificePools(t) !== null) : [];

    function renderSecretSectionHtml() {
      if (!secretEligible.length) return '';
      const canAffordSecret = state.gold >= SECRET_COST;
      return `
        <div class="seal-box" style="display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong>✦ SECRET STONE SYNTHESIS (${remainingSecrets.length} New Stone Types Remaining — Combines S→L · ${SECRET_COST} Coins)</strong>
          </div>
          ${!canAffordSecret ? `<div style="font-size:11px;color:#fca5a5">Need ${SECRET_COST} Coins to forge a Secret Stone (${state.gold} / ${SECRET_COST}).</div>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${secretEligible
              .map((t) => {
                const meta = CombatEngine.getGemMeta(t);
                return `
                  <button class="pixel-btn gold small" data-forge-secret="${t}" ${!canAffordSecret ? 'disabled' : ''}>
                    ${CombatEngine.renderGemImg(t)}
                    <span>FORGE SECRET (${meta.gem.toUpperCase()} S→L)</span>
                    ${CombatEngine.renderCoinSpan(SECRET_COST)}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    }

    function executeSecretSynthesis(sac) {
      if (!sac || sac.length !== 6 || state.gold < SECRET_COST) return;
      spendGold(SECRET_COST);
      const sacUids = new Set(sac.map((r) => r.uid));
      state.library = state.library.filter((r) => !sacUids.has(r.uid));
      ['A', 'B', 'C', 'D'].forEach((s) => {
        if (state.runes[s] && sacUids.has(state.runes[s].uid)) {
          state.runes[s] = null;
          autoEquipFallback(s);
        }
      });
      const secretOpts = CombatEngine.getSecretStoneOptions(new Set(Object.keys(state.secretRunes || {})), 2);
      state.researcherVisited = true;
      GameAudio.victory();
      updateHud();

      openSimpleModal(
        'RUNE RESEARCHER // CHOOSE YOUR SECRET STONE!',
        `<div class="scientist-lab-shell">
           ${renderScientistHeader()}
           <p style="margin:0;color:#fde68a;font-size:13px">"BY THE STARS! Six rarities fused into brand-new Secret Stone types — choose one to unlock (+1 combat rune option, 1/fight):"</p>
           <div class="loot-stage">
             <div class="loot-runes-row">
               ${secretOpts
                 .map((secret, idx) => {
                   const sm = CombatEngine.getGemMeta(secret.secretKey || secret.type);
                   return `
                     <button class="loot-rune-inspect" data-pick-secret="${idx}" ${CombatEngine.runeTipAttrs(secret)}>
                       <div class="loot-gem-halo">
                         ${CombatEngine.renderRuneGemImg(secret, true)}
                       </div>
                       <div class="loot-rune-title-line">
                         <strong style="color:${sm.color};font-size:17px">${secret.name}</strong>
                         <span class="rarity-code" style="color:#fbbf24">SEC</span>
                       </div>
                       <div class="loot-rune-effects">${CombatEngine.renderPlayerRuneSymbols(secret)}</div>
                       <span class="loot-rune-sub">${secret.desc}</span>
                     </button>
                   `;
                 })
                 .join('')}
             </div>
           </div>
         </div>`,
        (b2) => {
          mountLabSceneCanvas(document.getElementById('lab-scene-canvas'));
          b2.querySelectorAll('[data-pick-secret]').forEach((cardBtn) => {
            cardBtn.onclick = () => {
              const chosen = secretOpts[Number(cardBtn.dataset.pickSecret)];
              if (!chosen) return;
              addRuneToLibrary(chosen, true);
              GameAudio.victory();
              updateHud();
              closeModal();
            };
          });
        },
        { hideMap: true, hideClose: true }
      );
    }

    function openSacrificeSelectModal(t) {
      const pools = getSecretSacrificePools(t);
      if (!pools || state.gold < SECRET_COST) return;
      const meta = CombatEngine.getGemMeta(t);
      const selectedUids = pools.map((p) => p[0].uid);

      function renderSacrificeRows() {
        return pools
          .map((pool, rarIdx) => {
            const rarName = CombatEngine.getRarityName(rarIdx);
            const curUid = selectedUids[rarIdx];
            return `
              <div style="display:flex;flex-direction:column;gap:4px;padding:6px 8px;background:rgba(15,10,20,0.55);border:1px solid #3f2b22;border-radius:4px">
                <div style="font-size:11px;font-weight:700;color:#cbd5e1">${rarName} (${pool.length} ${pool.length === 1 ? 'option' : 'options'})</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  ${pool
                    .map((r) => {
                      const isSel = r.uid === curUid;
                      const isEq = Object.values(state.runes || {}).some((eq) => eq && eq.uid === r.uid);
                      return `
                        <button class="researcher-toggle rune-tip-target ${isSel ? 'selected' : ''}" data-sac-rar="${rarIdx}" data-sac-uid="${r.uid}" ${CombatEngine.runeTipAttrs(r)}>
                          ${CombatEngine.renderRuneGemImg(r)}
                          <span style="color:${meta.color}">${r.name}</span>
                          ${(r.repeatHits || 1) >= 2 ? `<span style="color:#facc15;font-size:10px">⚡×${r.repeatHits}</span>` : ''}
                          ${isEq ? `<span style="color:#38bdf8;font-size:10px">[EQ]</span>` : ''}
                        </button>
                      `;
                    })
                    .join('')}
                </div>
              </div>
            `;
          })
          .join('');
      }

      openSimpleModal(
        `SELECT ${meta.gem.toUpperCase()} SACRIFICE SET (S → L)`,
        `<div class="scientist-lab-shell">
           ${renderScientistHeader()}
           <p style="margin:0;color:#fde68a;font-size:12px">Choose <strong>which stone from each rarity</strong> to sacrifice for Secret Synthesis (safe unequipped/lowest runes pre-selected):</p>
           <div id="sac-list-mount" style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto">
             ${renderSacrificeRows()}
           </div>
           <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:4px">
             <button class="pixel-btn small" id="btn-sac-back">← BACK TO LAB</button>
             <button class="pixel-btn gold small" id="btn-sac-confirm" ${state.gold < SECRET_COST ? 'disabled' : ''}>
               SACRIFICE 6 RUNES &amp; FORGE ${CombatEngine.renderCoinSpan(SECRET_COST)}
             </button>
           </div>
         </div>`,
        (bPick) => {
          mountLabSceneCanvas(document.getElementById('lab-scene-canvas'));
          const mount = bPick.querySelector('#sac-list-mount');
          function bindPickRows() {
            mount.querySelectorAll('[data-sac-uid]').forEach((btn) => {
              btn.onclick = () => {
                const rarIdx = Number(btn.dataset.sacRar);
                selectedUids[rarIdx] = btn.dataset.sacUid;
                mount.querySelectorAll(`[data-sac-rar="${rarIdx}"]`).forEach((x) => {
                  x.classList.toggle('selected', x.dataset.sacUid === selectedUids[rarIdx]);
                });
                GameAudio.blip();
              };
            });
          }
          bindPickRows();
          bPick.querySelector('#btn-sac-back').onclick = () => {
            GameAudio.blip();
            openResearcherModal();
          };
          bPick.querySelector('#btn-sac-confirm').onclick = () => {
            const chosenSet = pools.map((p, idx) => p.find((r) => r.uid === selectedUids[idx])).filter(Boolean);
            if (chosenSet.length !== 6 || state.gold < SECRET_COST) return;
            executeSecretSynthesis(chosenSet);
          };
        },
        { hideMap: true }
      );
    }

    function bindSecretButtons(containerEl) {
      containerEl.querySelectorAll('[data-forge-secret]').forEach((btn) => {
        btn.onclick = () => {
          if (btn.disabled) return;
          const t = btn.dataset.forgeSecret;
          if (!getSecretSacrificePools(t) || state.gold < SECRET_COST) return;
          GameAudio.blip();
          openSacrificeSelectModal(t);
        };
      });
    }

    // Case 1: Research is finished! Same rune-reward inspection interface + Reject option + carry honed bonus
    if (state.loanedType && state.researchReady) {
      state.researcherVisited = true;
      const t = state.loanedType;
      const oldRune = state.loanedRune;
      const meta = CombatEngine.getGemMeta(t);
      const options = CombatEngine.getNextRarityOptions(oldRune, oldRune.rarityIdx, 0, getOwnedRuneNames());
      const honedSteps = oldRune.honedCount || (String(oldRune.name || '').endsWith('+') ? 1 : 0);
      if (honedSteps > 0) {
        options.forEach((opt) => applyPolishToRuneObject(opt, honedSteps, opt.type));
      }
      if ((oldRune.repeatHits || 1) > 1) {
        options.forEach((opt) => {
          if (!CombatEngine.isConfoundingRune(opt)) {
            opt.repeatHits = CombatEngine.addReplayMultiplier(opt.repeatHits, oldRune.repeatHits);
          }
        });
      }

      openSimpleModal(
        'RUNE RESEARCHER // BREAKTHROUGH!',
        `<div class="scientist-lab-shell">
           ${renderScientistHeader()}
           <p style="margin:0;color:#e2e8f0;font-size:13px">"Crucible synthesis complete! Inspect your refined evolutions of <strong class="rune-tip-target" style="color:${meta.color}" ${CombatEngine.runeTipAttrs(oldRune)}>${oldRune.name}</strong>:"</p>
           <div class="loot-stage">
             <div class="loot-runes-row">
               ${options
                 .map((opt, idx) => {
                   const om = CombatEngine.getGemMeta(opt.type);
                   const shade = CombatEngine.getRuneShadeFilter(opt);
                   return `
                     <button class="loot-rune-inspect" data-pick-opt="${idx}" ${CombatEngine.runeTipAttrs(opt)}>
                       <div class="loot-gem-halo">
                         ${CombatEngine.renderRuneGemImg(opt, true, shade)}
                       </div>
                       <div class="loot-rune-title-line">
                         <strong style="color:${om.color};font-size:16px">${opt.name}</strong>
                         <span class="rarity-code">${CombatEngine.getRarityCode(opt.rarityIdx)}</span>
                       </div>
                       <div class="loot-rune-effects">${CombatEngine.renderPlayerRuneSymbols(opt)}</div>
                       <span class="loot-rune-sub">${opt.desc}</span>
                     </button>
                   `;
                 })
                 .join('')}
             </div>
             <div style="display:flex;justify-content:center">
               <button class="pixel-btn danger small" id="btn-reject-research">REJECT BOTH (TAKE ${oldRune.name.toUpperCase()} BACK)</button>
             </div>
           </div>
           ${renderSecretSectionHtml()}
         </div>`,
        (b) => {
          mountLabSceneCanvas(document.getElementById('lab-scene-canvas'));
          bindSecretButtons(b);
          b.querySelectorAll('[data-pick-opt]').forEach((btn) => {
            btn.onclick = () => {
              const chosen = options[Number(btn.dataset.pickOpt)];
              state.library = state.library.filter((r) => r.uid !== oldRune.uid);
              addRuneToLibrary(chosen, true);
              state.loanedType = null;
              state.loanedRune = null;
              state.researchReady = false;
              state.researchFightsDone = 0;
              GameAudio.victory();
              closeModal();
            };
          });
          b.querySelector('#btn-reject-research').onclick = () => {
            oldRune.loaned = false;
            if (!state.runes[t] || (oldRune.rarityIdx || 0) > (state.runes[t].rarityIdx || 0)) {
              state.runes[t] = oldRune;
            }
            state.loanedType = null;
            state.loanedRune = null;
            state.researchReady = false;
            state.researchFightsDone = 0;
            GameAudio.insult();
            const line = INSULTS[Math.floor(Math.random() * INSULTS.length)];
            openSimpleModal(
              'RUNE RESEARCHER // FURIOUS',
              `<div class="scientist-lab-shell">
                 ${renderScientistHeader()}
                 <div class="researcher-quote">${line}</div>
                 <p style="font-size:12px;color:var(--muted)">You quietly pocket your old <strong class="rune-tip-target" ${CombatEngine.runeTipAttrs(oldRune)}>${oldRune.name}</strong> while he knocks over a beaker.</p>
                 <button class="pixel-btn" id="btn-leave-insult">WALK AWAY SLOWLY</button>
               </div>`,
              (b2) => {
                mountLabSceneCanvas(document.getElementById('lab-scene-canvas'));
                b2.querySelector('#btn-leave-insult').onclick = closeModal;
              },
              { hideMap: true }
            );
          };
        },
        { hideMap: true }
      );
      return;
    }

    // Case 2: Currently researching
    if (state.loanedType && !state.researchReady) {
      state.researcherVisited = true;
      openSimpleModal(
        'RUNE RESEARCHER // IN PROGRESS',
        `<div class="scientist-lab-shell">
           ${renderScientistHeader()}
           <div style="display:flex;align-items:center;gap:10px;padding:6px 0">
             ${CombatEngine.renderRuneGemImg(state.loanedRune, true)}
             <strong class="rune-tip-target" ${CombatEngine.runeTipAttrs(state.loanedRune)}>${state.loanedRune.name}</strong>
             <span style="color:#94a3b8;font-size:12px">— Crucible heating: win 1 fight to finish</span>
           </div>
           ${renderSecretSectionHtml()}
         </div>`,
        (b) => {
          mountLabSceneCanvas(document.getElementById('lab-scene-canvas'));
          bindSecretButtons(b);
        },
        { hideMap: true }
      );
      return;
    }

    // Case 2b: Floor evolution limit reached (1 per floor), Lab remains open for Secret Synthesis!
    if (uses >= MAX_RESEARCH_PER_FLOOR) {
      state.researcherVisited = true;
      openSimpleModal(
        'RUNE RESEARCHER // SECRET BENCH OPEN',
        `<div class="scientist-lab-shell">
           ${renderScientistHeader()}
           ${renderSecretSectionHtml()}
           <div class="seal-box">
             <strong>Floor evolution used (1 / 1 on Floor ${state.floor}).</strong><br/>
             Standard crucible evolutions reset next floor — the Lab stays open for <strong>Secret Synthesis</strong> (${SECRET_COST} Coins + any S→L set)!
           </div>
         </div>`,
        (b) => {
          mountLabSceneCanvas(document.getElementById('lab-scene-canvas'));
          bindSecretButtons(b);
        },
        { hideMap: true }
      );
      return;
    }

    // Case 3: Clean list of all unloaned standard runes inside Lab UI (flat 8 Coins, max 1/floor)
    state.researcherVisited = true;
    const sortMode = state.researchSortMode === 'type' ? 'type' : 'rarity';
    const typeRank = { A: 0, B: 1, C: 2, D: 3 };
    const candidates = state.library
      .filter((r) => !r.loaned && !r.isSecret)
      .slice()
      .sort((a, b) => {
        if (sortMode === 'type') {
          const ta = typeRank[a.type] ?? 9;
          const tb = typeRank[b.type] ?? 9;
          if (ta !== tb) return ta - tb;
          if ((a.rarityIdx || 0) !== (b.rarityIdx || 0)) return (a.rarityIdx || 0) - (b.rarityIdx || 0);
          return (a.acquiredSeq || 0) - (b.acquiredSeq || 0);
        }
        if ((a.rarityIdx || 0) !== (b.rarityIdx || 0)) return (a.rarityIdx || 0) - (b.rarityIdx || 0);
        const ta = typeRank[a.type] ?? 9;
        const tb = typeRank[b.type] ?? 9;
        if (ta !== tb) return ta - tb;
        return (a.acquiredSeq || 0) - (b.acquiredSeq || 0);
      });
    let selectedUid = (candidates.find((r) => (r.rarityIdx || 0) < CombatEngine.MAX_STANDARD_RARITY) || {}).uid || null;

    openSimpleModal(
      'RUNE RESEARCHER // LAB BENCH',
      `<div class="scientist-lab-shell">
         ${renderScientistHeader()}
         ${renderSecretSectionHtml()}
         <div class="lab-toolbar">
           <span style="font-size:12px;color:var(--muted)">Choose a stone to evolve (1 fight):</span>
           <button class="pixel-btn small" id="btn-lab-sort">
             ${sortMode === 'rarity' ? 'SORT: BY RARITY' : 'SORT: BY TYPE'}
           </button>
         </div>
         <div class="researcher-lab">
           <div class="researcher-list">
             ${candidates
               .map((r) => {
                 const meta = CombatEngine.getGemMeta(r.type);
                 const maxTier = (r.rarityIdx || 0) >= CombatEngine.MAX_STANDARD_RARITY;
                 const sel = r.uid === selectedUid;
                 return `
                   <button class="researcher-toggle rune-tip-target ${sel ? 'selected' : ''}" data-pick-uid="${r.uid}" ${
                     maxTier ? 'disabled' : ''
                   } ${CombatEngine.runeTipAttrs(r)}>
                     ${CombatEngine.renderRuneGemImg(r)}
                     <span style="color:${meta.color}">${r.name}</span>
                     <span class="rarity-code">${CombatEngine.getRarityCode(r.rarityIdx)}</span>
                   </button>
                 `;
               })
               .join('')}
           </div>
           <button class="pixel-btn gold researcher-arrow-btn" id="btn-submit-research" ${
             state.gold < cost || !selectedUid ? 'disabled' : ''
           }>
             &#10140; ${CombatEngine.renderCoinSpan(cost)}
           </button>
         </div>
         <div style="font-size:11px;color:#94a3b8">1 crucible evolution per floor (${cost} Coins) · Secret Synthesis remains open anytime (${SECRET_COST} Coins + S→L set)</div>
       </div>`,
      (b) => {
        mountLabSceneCanvas(document.getElementById('lab-scene-canvas'));
        bindSecretButtons(b);
        const sortBtn = b.querySelector('#btn-lab-sort');
        if (sortBtn) {
          sortBtn.onclick = () => {
            state.researchSortMode = state.researchSortMode === 'type' ? 'rarity' : 'type';
            GameAudio.blip();
            openResearcherModal();
          };
        }
        const submitBtn = b.querySelector('#btn-submit-research');
        const toggleBtns = b.querySelectorAll('[data-pick-uid]');
        toggleBtns.forEach((btn) => {
          btn.onclick = () => {
            if (btn.disabled) return;
            selectedUid = btn.dataset.pickUid;
            toggleBtns.forEach((x) => x.classList.toggle('selected', x.dataset.pickUid === selectedUid));
            submitBtn.disabled = state.gold < cost || !selectedUid;
            GameAudio.blip();
          };
        });
        submitBtn.onclick = () => {
          const target = state.library.find((r) => r.uid === selectedUid && !r.loaned);
          if (!target || state.gold < cost || (state.researchUsesThisFloor || 0) >= MAX_RESEARCH_PER_FLOOR) return;
          spendGold(cost);
          state.researchUsesThisFloor = (state.researchUsesThisFloor || 0) + 1;
          target.loaned = true;
          state.loanedType = target.type;
          state.loanedRune = target;
          state.researchFightsDone = 0;
          state.researchReady = false;
          state.researcherVisited = true;
          ['A', 'B', 'C', 'D'].forEach((s) => {
            if (state.runes[s] && state.runes[s].uid === target.uid) {
              state.runes[s] = null;
              autoEquipFallback(s);
            }
          });
          GameAudio.blip();
          closeModal();
        };
      },
      { hideMap: true }
    );
  }

  function getNearestInteractable() {
    let best = null;
    let bestDist = 28;
    for (const e of state.entities) {
      if ((e.kind === 'enemy' && e.defeated) || (e.kind === 'gold_drop' && e.collected)) continue;
      const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  function update(dt, nowMs) {
    if (!state || modalOpen || state.gameOver) {
      // Soften campfire slightly when in modal
      if (state) {
        const fire = state.entities.find((e) => e.kind === 'campfire');
        if (fire) {
          const d = Math.hypot(fire.x - state.player.x, fire.y - state.player.y);
          const prox = Math.max(0, 1 - d / 160);
          GameAudio.updateFireProximity(modalOpen ? prox * 0.35 : prox);
        }
      }
      return;
    }

    const p = state.player;
    if (state.exitCinematic) {
      const cin = state.exitCinematic;
      const gate = state.entities.find((e) => e.kind === 'gate') || { x: 448, y: 148 };
      if (cin.phase === 'walk') {
        const targetX = gate.x - 22;
        const targetY = gate.y + 4;
        const tx = targetX - p.x;
        const ty = targetY - p.y;
        const dist = Math.hypot(tx, ty);
        if (dist <= 4) {
          cin.phase = 'jump';
          cin.t = 0;
          cin.jumpStartX = p.x;
          cin.jumpStartY = p.y;
          p.facing = 1;
          GameAudio.heal();
        } else {
          const speed = p.speed * 1.45;
          p.x += (tx / dist) * speed * dt;
          p.y += (ty / dist) * speed * dt;
          p.facing = tx >= 0 ? 1 : -1;
          p.walkTimer += dt;
          if (p.walkTimer > 0.16) {
            p.walkTimer = 0;
            GameAudio.step();
          }
        }
      } else if (cin.phase === 'jump') {
        cin.t += dt * 1.9;
        const prog = Math.min(1, cin.t);
        p.x = cin.jumpStartX + (gate.x - cin.jumpStartX) * prog;
        p.y = cin.jumpStartY + (gate.y + 2 - cin.jumpStartY) * prog;
        cin.jumpZ = Math.sin(prog * Math.PI) * 26;
        cin.alpha = prog > 0.65 ? Math.max(0, 1 - (prog - 0.65) / 0.35) : 1;
        if (prog >= 1) {
          state.exitCinematic = null;
          state.hp = state.maxHp;
          setupFloor(state.floor + 1);
          updateHud();
        }
      }
      return;
    }

    let dx = 0;
    let dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

    if (dx !== 0 || dy !== 0) {
      moveTarget = null;
      pendingInteractId = null;
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    } else if (moveTarget) {
      if (pendingInteractId) {
        const targetEnt = state.entities.find((e) => e.id === pendingInteractId);
        if (!targetEnt || (targetEnt.kind === 'enemy' && targetEnt.defeated) || (targetEnt.kind === 'gold_drop' && targetEnt.collected)) {
          pendingInteractId = null;
          moveTarget = null;
        } else if (Math.hypot(targetEnt.x - p.x, targetEnt.y - p.y) <= 24) {
          moveTarget = null;
          pendingInteractId = null;
          interactWith(targetEnt);
          return;
        }
      }
      if (moveTarget) {
        const tx = moveTarget.x - p.x;
        const ty = moveTarget.y - p.y;
        const dist = Math.hypot(tx, ty);
        if (dist < 4) {
          moveTarget = null;
          if (pendingInteractId) {
            const targetEnt = state.entities.find((e) => e.id === pendingInteractId);
            pendingInteractId = null;
            if (targetEnt) interactWith(targetEnt);
          }
        } else {
          dx = tx / dist;
          dy = ty / dist;
        }
      }
    }

    if (dx !== 0 || dy !== 0) {
      if (Math.abs(dx) > 0.05) p.facing = dx >= 0 ? 1 : -1;
      const nx = p.x + dx * p.speed * dt;
      const ny = p.y + dy * p.speed * dt;
      // Room bounds inside walls
      p.x = Math.max(22, Math.min(458, nx));
      p.y = Math.max(32, Math.min(262, ny));
      p.walkTimer += dt;
      if (p.walkTimer > 0.24) {
        p.walkTimer = 0;
        GameAudio.step();
      }
    }

    // Auto-collect hidden gold drop when walking directly over it
    for (const e of state.entities) {
      if (e.kind === 'gold_drop' && !e.collected && Math.hypot(e.x - p.x, e.y - p.y) <= 18) {
        collectGoldDrop(e);
      }
    }

    // Campfire embers + proximity audio
    const fire = state.entities.find((e) => e.kind === 'campfire');
    if (fire) {
      const d = Math.hypot(fire.x - p.x, fire.y - p.y);
      const prox = Math.max(0, Math.min(1, 1 - d / 165));
      GameAudio.updateFireProximity(prox);

      const statusEl = document.getElementById('fire-status');
      if (goldToastTimer > 0) {
        goldToastTimer = Math.max(0, goldToastTimer - dt);
        statusEl.textContent = goldToastText;
      } else if (prox > 0.65) statusEl.textContent = '🔥 Cozy Hearth Crackling';
      else if (prox > 0.25) statusEl.textContent = '🔥 Distant Fire Crackle';
      else statusEl.textContent = '🔥 Quiet Dungeon';

      if (Math.random() < 0.28) {
        embers.push({
          x: fire.x + (Math.random() * 10 - 5),
          y: fire.y - 4,
          vx: (Math.random() - 0.5) * 8,
          vy: -12 - Math.random() * 12,
          life: 0.7 + Math.random() * 0.6,
          maxLife: 1.2,
          color: Math.random() < 0.5 ? '#facc15' : '#fb923c',
        });
      }
    }

    for (let i = embers.length - 1; i >= 0; i--) {
      const em = embers[i];
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      em.life -= dt;
      if (em.life <= 0) embers.splice(i, 1);
    }

    // Prompt banner
    const nearest = getNearestInteractable();
    const promptEl = document.getElementById('interact-prompt');
    if (nearest) {
      const actionLabel =
        nearest.kind === 'enemy'
          ? (nearest.stars === 4 || nearest.isElite) && !nearest.isBoss
            ? `Fight ${'★'.repeat(nearest.stars || 4)}`
            : `Fight ${nearest.name}`
          : nearest.kind === 'campfire'
          ? 'Rest at Campfire'
          : nearest.kind === 'shop'
          ? 'Browse Gem Merchant Shop'
          : nearest.kind === 'researcher'
          ? 'Talk to Rune Researcher'
          : nearest.kind === 'wanderer'
          ? 'Speak with Hooded Arbiter'
          : nearest.kind === 'quest'
          ? 'Inspect Quest Shrine'
          : nearest.kind === 'gold_drop'
          ? `Collect +${nearest.goldAmount} Coins`
          : state.bossDefeated
          ? 'Descend Stairs (Full Heal)'
          : 'Inspect Sealed Stairs';
      promptEl.textContent = actionLabel;
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
    }
  }

  function lerpRgb(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * k);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * k);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * k);
    return `rgb(${r},${g},${b})`;
  }

  function render(nowMs) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const fireFrame = Math.floor(nowMs / 170) % 3;

    // Subtle organic floor palettes that blend smoothly across zones
    const COL_MARKET = [37, 26, 20];  // warm tavern stone
    const COL_SANCTUM = [25, 36, 30]; // mossy cavern stone
    const COL_ARENA = [31, 27, 42];   // weathered slate
    const COL_LAIR = [25, 16, 28];    // deep basalt

    // 1. Continuous Smoothly-Blended Stone Floor
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * TILE;
        const y = r * TILE;
        const isWall = r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1;
        const v = floorTiles[r][c];
        const jit = ((v - 4.5) * 0.65);

        // Smooth blend weights from coordinates (no harsh lines!)
        const txEast = Math.max(0, Math.min(1, (c - 9) / 6));
        const txLair = Math.max(0, Math.min(1, (c - 20) / 5));
        const tySouth = Math.max(0, Math.min(1, (r - 6) / 6));

        const westColor = [
          COL_MARKET[0] + (COL_SANCTUM[0] - COL_MARKET[0]) * tySouth,
          COL_MARKET[1] + (COL_SANCTUM[1] - COL_MARKET[1]) * tySouth,
          COL_MARKET[2] + (COL_SANCTUM[2] - COL_MARKET[2]) * tySouth,
        ];
        const midColor = [
          westColor[0] + (COL_ARENA[0] - westColor[0]) * txEast,
          westColor[1] + (COL_ARENA[1] - westColor[1]) * txEast,
          westColor[2] + (COL_ARENA[2] - westColor[2]) * txEast,
        ];
        const finalBase = [
          midColor[0] + (COL_LAIR[0] - midColor[0]) * txLair + jit,
          midColor[1] + (COL_LAIR[1] - midColor[1]) * txLair + jit,
          midColor[2] + (COL_LAIR[2] - midColor[2]) * txLair + jit,
        ];

        if (isWall) {
          const wCol = r === 0
            ? [finalBase[0] + 12, finalBase[1] + 9, finalBase[2] + 11]
            : [finalBase[0] - 4, finalBase[1] - 4, finalBase[2] - 4];
          ctx.fillStyle = `rgb(${Math.max(8, Math.round(wCol[0]))},${Math.max(8, Math.round(wCol[1]))},${Math.max(8, Math.round(wCol[2]))})`;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = 'rgba(10, 7, 14, 0.55)';
          ctx.fillRect(x, y + TILE - 2, TILE, 2);
          ctx.fillRect(x + TILE - 1, y, 1, TILE);
        } else {
          ctx.fillStyle = `rgb(${Math.round(finalBase[0])},${Math.round(finalBase[1])},${Math.round(finalBase[2])})`;
          ctx.fillRect(x, y, TILE, TILE);
          // Soft organic cobblestone seams
          ctx.fillStyle = 'rgba(10, 8, 16, 0.32)';
          ctx.fillRect(x, y, TILE, 1);
          ctx.fillRect(x, y, 1, TILE);
          if (v === 9) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
            ctx.fillRect(x + 4, y + 6, 4, 2);
          }
        }
      }
    }

    // 1b. Market Area: Woven Merchant Rug, For-Sale Stall & Researcher Alchemy Corner
    // Subtle weathered stone pathing & rug
    ctx.fillStyle = 'rgba(107, 29, 41, 0.72)';
    ctx.fillRect(104, 58, 56, 34);
    ctx.strokeStyle = 'rgba(212, 161, 74, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(106.5, 60.5, 51, 29);

    // Merchant For-Sale Stall directly behind/beside Gem Merchant (x: 112..152, y: 28..56)
    // Timber support posts
    ctx.fillStyle = '#451a03';
    ctx.fillRect(114, 30, 3, 24);
    ctx.fillRect(147, 30, 3, 24);
    // Striped red & parchment awning canopy
    for (let sx = 0; sx < 40; sx += 4) {
      ctx.fillStyle = (sx / 4) % 2 === 0 ? '#991b1b' : '#e7d3a7';
      ctx.fillRect(112 + sx, 26, 4, 9);
      ctx.fillStyle = (sx / 4) % 2 === 0 ? '#6e1111' : '#bfa87a';
      ctx.fillRect(112 + sx, 35, 4, 2);
    }
    // Wooden display counter & wares for sale
    ctx.fillStyle = '#78350f';
    ctx.fillRect(113, 46, 38, 8);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(114, 47, 36, 4);
    // Tiny wares on counter: green potion, ruby gem, gold coin pile
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(119, 43, 3, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(128, 44, 4, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(138, 45, 5, 2);
    ctx.fillRect(139, 44, 3, 1);

    // Wooden barrels & crates near Market corner
    ctx.fillStyle = '#5e3618';
    ctx.fillRect(22, 22, 12, 11);
    ctx.fillRect(36, 22, 10, 10);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(24, 24, 8, 7);
    ctx.fillRect(38, 24, 6, 6);

    // Researcher's Alchemy Lab Setup: Specimen Shelf, Lab Workbench, Bubbling Beakers & Microscope
    ctx.fillStyle = '#3b2214';
    ctx.fillRect(54, 18, 28, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(57, 19, 3, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(63, 19, 3, 4);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(69, 19, 3, 4);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(75, 19, 3, 4);

    // Lab Bench Table beside Researcher (x: 24..54, y: 46..64)
    ctx.fillStyle = '#451a03';
    ctx.fillRect(24, 48, 28, 12);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(25, 49, 26, 7);
    // Glowing cyan flask, purple alembic, emerald condenser & open tome
    const bubbleY = (Math.floor(nowMs / 240) % 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(27, 45, 4, 5);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(28, 43 - bubbleY, 2, 1); // bubbling fizz
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(34, 44, 4, 6);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(41, 46, 3, 4);
    // Brass microscope & open spellbook on right side of bench
    ctx.fillStyle = '#facc15';
    ctx.fillRect(46, 44, 3, 6);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(38, 51, 9, 4);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(42, 51, 1, 4);

    // 1c. Rest Area & Sanctum Flora: Plants, Ferns, Moss Tufts & Glowing Mushrooms
    function drawFernPlant(px, py, glowCap = false) {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(px - 4, py - 1, 8, 3);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(px - 3, py - 3, 6, 3);
      ctx.fillRect(px - 5, py, 3, 2);
      ctx.fillRect(px + 2, py, 3, 2);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(px - 2, py - 4, 2, 2);
      ctx.fillRect(px + 1, py - 3, 2, 2);
      if (glowCap) {
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(px + 3, py - 2, 2, 2);
      }
    }
    [
      [26, 178, true],
      [34, 246, false],
      [80, 248, true],
      [40, 192, false],
      [134, 256, true],
      [148, 178, false],
      [74, 174, false],
      [164, 250, true],
    ].forEach(([fx, fy, cap]) => drawFernPlant(fx, fy, cap));

    // Creeping wall vines near Sanctum floor edge
    ctx.fillStyle = '#166534';
    [22, 48, 86, 122].forEach((vx) => {
      ctx.fillRect(vx, 266, 14, 3);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(vx + 3, 264, 5, 2);
      ctx.fillStyle = '#166534';
    });

    // Subtle stone glow circle under Quest Shrine & Arbiters
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(156, 216, 14, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 1d. Fight Arena Environment: Bones, Skulls, Iron Grates & Discarded Weapons
    function drawBoneAndSkull(bx, by, withSkull = true) {
      if (withSkull) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(bx, by, 4, 4);
        ctx.fillStyle = '#1e1b2e';
        ctx.fillRect(bx + 1, by + 1, 1, 1);
        ctx.fillRect(bx + 3, by + 1, 1, 1);
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(bx + 5, by + 2, 6, 2);
      ctx.fillRect(bx + 4, by + 1, 1, 1);
      ctx.fillRect(bx + 11, by + 3, 1, 1);
    }
    function drawDiscardedSword(sx, sy) {
      ctx.fillStyle = '#9ca3af'; // blade
      ctx.fillRect(sx, sy, 8, 2);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sx + 2, sy + 1, 5, 1);
      ctx.fillStyle = '#78350f'; // hilt
      ctx.fillRect(sx - 2, sy - 1, 2, 4);
      ctx.fillRect(sx - 4, sy, 2, 2);
    }
    function drawBrokenShield(dx, dy) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(dx, dy, 6, 7);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(dx + 1, dy + 1, 4, 2);
      ctx.fillStyle = '#1a1726'; // crack
      ctx.fillRect(dx + 3, dy + 2, 1, 4);
    }

    drawBoneAndSkull(202, 42, true);
    drawDiscardedSword(252, 54);
    drawBoneAndSkull(276, 114, false);
    drawBrokenShield(206, 178);
    drawDiscardedSword(262, 232);
    drawBoneAndSkull(326, 56, true);
    drawBoneAndSkull(332, 238, true);
    drawBrokenShield(328, 152);

    // Arena iron drainage grates
    [
      [256, 114],
      [256, 182],
    ].forEach(([gx, gy]) => {
      ctx.fillStyle = 'rgba(12, 10, 18, 0.8)';
      ctx.fillRect(gx, gy, 16, 12);
      ctx.fillStyle = '#37304a';
      for (let i = 2; i < 16; i += 4) ctx.fillRect(gx + i, gy + 1, 2, 10);
    });

    // 1e. Boss Lair: Tattered Crimson Runner, Summoning Sigil, Skulls & Braziers
    ctx.fillStyle = 'rgba(74, 18, 32, 0.82)';
    ctx.fillRect(366, 134, 88, 28);
    ctx.fillStyle = 'rgba(153, 27, 27, 0.85)';
    ctx.fillRect(368, 137, 84, 22);
    ctx.strokeStyle = state.bossDefeated ? 'rgba(250, 204, 21, 0.35)' : 'rgba(239, 68, 68, 0.45)';
    ctx.beginPath();
    ctx.ellipse(400, 150, 18, 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    drawBoneAndSkull(382, 54, true);
    drawBoneAndSkull(430, 236, true);

    [84, 212].forEach((by) => {
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(370, by, 8, 8);
      ctx.fillStyle = fireFrame === 0 ? '#ef4444' : '#fb923c';
      ctx.fillRect(371, by - 3, 6, 4);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(373, by - 2, 2, 2);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.14)';
      ctx.beginPath();
      ctx.arc(374, by, 20, 0, Math.PI * 2);
      ctx.fill();
    });

    // North wall torches & lanterns
    [4, 10, 15, 20, 25].forEach((tc) => {
      const tx = tc * TILE + 6;
      const ty = 7;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx + 1, ty + 3, 2, 5);
      ctx.fillStyle = fireFrame === 0 ? '#fb923c' : '#facc15';
      ctx.fillRect(tx, ty, 4, 4);
    });

    // Campfire warm floor glow
    const fire = state.entities.find((e) => e.kind === 'campfire');
    if (fire) {
      const pulse = 38 + Math.sin(nowMs / 240) * 4;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.1)';
      ctx.beginPath();
      ctx.arc(fire.x, fire.y + 2, pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
      ctx.beginPath();
      ctx.arc(fire.x, fire.y + 2, pulse * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Move target indicator
    if (moveTarget) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(moveTarget.x) - 3, Math.round(moveTarget.y) - 3, 6, 6);
    }

    // Depth-sort entities + player by Y
    const drawList = [];
    for (const e of state.entities) {
      if ((e.kind === 'enemy' && e.defeated) || (e.kind === 'gold_drop' && e.collected)) continue;
      drawList.push(e);
    }
    drawList.push({
      id: 'hero',
      kind: 'hero',
      x: state.player.x,
      y: state.player.y,
      facing: state.player.facing,
    });
    drawList.sort((a, b) => a.y - b.y);

    for (const ent of drawList) {
      if (ent.kind === 'gate') {
        const gx = Math.round(ent.x - 10);
        const gy = Math.round(ent.y - 14);
        ctx.fillStyle = '#3f3659';
        ctx.fillRect(gx, gy, 20, 24);
        ctx.fillStyle = state.bossDefeated ? '#facc15' : '#581c87';
        ctx.fillRect(gx + 3, gy + 3, 14, 21);
        if (!state.bossDefeated) {
          ctx.fillStyle = '#1f1a2b';
          ctx.fillRect(gx + 6, gy + 3, 2, 21);
          ctx.fillRect(gx + 12, gy + 3, 2, 21);
        }
        continue;
      }

      // Crisp pixel drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(Math.round(ent.x - 6), Math.round(ent.y + 5), 12, 3);

      let spriteName = ent.kind === 'hero' ? (state.avatarKey || 'hero') : ent.kind;
      let frame = Math.floor(nowMs / 360) % 2;
      if (ent.kind === 'hero') {
        frame = state.player.walkTimer > 0 ? Math.floor(state.player.walkTimer * 8) % 2 : frame;
      } else if (ent.kind === 'enemy') {
        spriteName = ent.sprite;
        const speedMs = ent.isElite ? 220 : 340;
        frame = Math.floor((nowMs + ent.x * 3) / speedMs) % 2;
      } else if (ent.kind === 'campfire') {
        frame = fireFrame;
      } else if (ent.kind === 'researcher') {
        frame = Math.floor((nowMs + 180) / 400) % 2;
      } else if (ent.kind === 'shop') {
        spriteName = 'merchant';
        frame = Math.floor((nowMs + 90) / 380) % 2;
      } else if (ent.kind === 'wanderer') {
        spriteName = ent.sprite || 'wanderer';
        frame = Math.floor((nowMs + 140) / 420) % 2;
      } else if (ent.kind === 'quest') {
        spriteName = 'quest_altar';
        frame = Math.floor(nowMs / 320) % 2;
      } else if (ent.kind === 'gold_drop') {
        spriteName = 'item_bag';
        frame = 0;
        const goldPulse = 8 + Math.sin(nowMs / 160) * 1.8;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
        ctx.beginPath();
        ctx.ellipse(ent.x, ent.y + 4, goldPulse, goldPulse * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Angry red rage aura under Extra Hard enemy
      if (ent.isElite) {
        const ragePulse = 9 + Math.sin(nowMs / 130) * 1.5;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.beginPath();
        ctx.ellipse(ent.x, ent.y + 4, ragePulse, ragePulse * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const sprite = PixelSprites.getFrame(spriteName, frame);
      if (sprite) {
        const heroJumpY = ent.kind === 'hero' && state.exitCinematic ? (state.exitCinematic.jumpZ || 0) : 0;
        const heroAlpha = ent.kind === 'hero' && state.exitCinematic ? state.exitCinematic.alpha : 1;
        const drawX = Math.round(ent.x - 8);
        const drawY = Math.round(ent.y - 10 - heroJumpY);
        if (ent.kind === 'hero') {
          ctx.save();
          ctx.globalAlpha = heroAlpha;
          if (ent.facing < 0) {
            ctx.translate(drawX + 16, drawY);
            ctx.scale(-1, 1);
            ctx.drawImage(sprite, 0, 0);
          } else {
            ctx.drawImage(sprite, drawX, drawY);
          }
          ctx.restore();
        } else if (ent.resolved) {
          ctx.save();
          ctx.globalAlpha = 0.38;
          ctx.drawImage(sprite, drawX, drawY);
          ctx.restore();
        } else {
          ctx.drawImage(sprite, drawX, drawY);
        }
      }

      // Angry pixel brow-vein pop on Extra Hard enemy
      if (ent.isElite) {
        const pop = Math.floor(nowMs / 220) % 2;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(Math.round(ent.x + 6), Math.round(ent.y - 11 - pop), 2, 1);
        ctx.fillRect(Math.round(ent.x + 7), Math.round(ent.y - 10 - pop), 1, 2);
      }

      // Researcher indicator (! when research evolution is ready)
      if (ent.kind === 'researcher' && state.researchReady) {
        const bob = (Math.floor(nowMs / 250) % 2) * -1;
        ctx.fillStyle = '#facc15';
        ctx.fillRect(Math.round(ent.x - 1), Math.round(ent.y - 19 + bob), 2, 5);
        ctx.fillRect(Math.round(ent.x - 1), Math.round(ent.y - 13 + bob), 2, 2);
      }
    }

    // Campfire pixel embers
    for (const em of embers) {
      ctx.fillStyle = em.color;
      ctx.fillRect(Math.round(em.x), Math.round(em.y), 1, 1);
    }

    syncMapLabels();
  }

  function getCanvasViewportMetrics() {
    const wrap = document.getElementById('viewport-wrap');
    if (!wrap) return null;
    const cRect = canvas.getBoundingClientRect();
    const wRect = wrap.getBoundingClientRect();
    if (!cRect.width || !cRect.height) return null;
    const canvasAspect = canvas.width / canvas.height;
    const boxAspect = cRect.width / cRect.height;
    let drawW = cRect.width;
    let drawH = cRect.height;
    if (boxAspect > canvasAspect) {
      drawW = drawH * canvasAspect;
    } else {
      drawH = drawW / canvasAspect;
    }
    return {
      offsetLeft: cRect.left - wRect.left + (cRect.width - drawW) / 2,
      offsetTop: cRect.top - wRect.top + (cRect.height - drawH) / 2,
      scaleX: drawW / canvas.width,
      scaleY: drawH / canvas.height,
    };
  }

  function syncMapLabels() {
    const container = document.getElementById('map-labels');
    if (!container || !state) return;
    const m = getCanvasViewportMetrics();
    if (!m) return;

    const items = [];
    for (const ent of state.entities) {
      if (ent.kind === 'gate' || (ent.kind === 'enemy' && ent.defeated) || (ent.kind === 'gold_drop' && ent.collected)) continue;
      const isEnemy = ent.kind === 'enemy';
      if (isEnemy || ent.id === hoverEntityId || ent.kind === 'shop' || ent.kind === 'quest' || ent.kind === 'researcher' || ent.kind === 'gold_drop' || (ent.kind === 'wanderer' && !ent.resolved)) {
        const starStr = isEnemy && ent.stars ? '★'.repeat(ent.stars) : '';
        const showFullName = ent.isBoss || !isEnemy || (ent.id === hoverEntityId && ent.stars !== 4 && !ent.isElite);
        const elemIcons = isEnemy ? CombatEngine.renderElementIcons(ent) : '';
        const primaryElem = isEnemy ? CombatEngine.getEnemyElements(ent)[0] : null;
        const elemCol = primaryElem && CombatEngine.ELEMENT_META[primaryElem] ? CombatEngine.ELEMENT_META[primaryElem].color : '';
        const arbiterCost = ent.kind === 'wanderer' && ent.costGold ? ` ${CombatEngine.renderCoinSpan(ent.costGold)}` : '';
        const label = ent.kind === 'gold_drop'
          ? `${CombatEngine.renderCoinSpan(ent.goldAmount, '+')}`
          : showFullName
          ? `${ent.name}${arbiterCost}${starStr ? ` <span class="map-stars">${starStr}</span>` : ''}${elemIcons ? ` ${elemIcons}` : ''}`
          : `<span class="map-stars">${starStr}</span>${elemIcons ? ` ${elemIcons}` : ''}`;
        const cls = ent.isBoss ? 'boss' : ent.isElite ? 'elite' : ent.kind === 'shop' || ent.kind === 'gold_drop' ? 'shop' : ent.kind === 'quest' ? 'quest' : isEnemy ? 'enemy-stars' : 'hover';
        const left = Math.round(m.offsetLeft + ent.x * m.scaleX);
        const top = Math.round(m.offsetTop + (ent.y - 13) * m.scaleY);
        const colorStyle = isEnemy && elemCol && !ent.isBoss && !ent.isElite ? `color:${elemCol};` : '';
        items.push({ label, cls, left, top, colorStyle });
      }
    }
    const sig = items.map((x) => `${x.cls}:${x.label}:${x.left},${x.top}`).join('|');
    if (sig === lastLabelSig) return;
    lastLabelSig = sig;
    container.innerHTML = items
      .map((x) => `<div class="map-label ${x.cls}" style="left:${x.left}px;top:${x.top}px;${x.colorStyle}">${x.label}</div>`)
      .join('');
  }

  function loop(nowMs) {
    const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
    lastTime = nowMs;
    update(dt, nowMs);
    render(nowMs);
    requestAnimationFrame(loop);
  }

  // Convert pointer coordinates to 384x240 canvas coordinates (accounting for object-fit: contain)
  function getCanvasPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const canvasAspect = canvas.width / canvas.height;
    const boxAspect = rect.width / rect.height;
    let drawW = rect.width;
    let drawH = rect.height;
    if (boxAspect > canvasAspect) {
      drawW = drawH * canvasAspect;
    } else {
      drawH = drawW / canvasAspect;
    }
    const offsetX = rect.left + (rect.width - drawW) / 2;
    const offsetY = rect.top + (rect.height - drawH) / 2;
    return {
      x: ((clientX - offsetX) / drawW) * canvas.width,
      y: ((clientY - offsetY) / drawH) * canvas.height,
    };
  }

  function findEntityAt(x, y) {
    for (const e of state.entities) {
      if ((e.kind === 'enemy' && e.defeated) || (e.kind === 'gold_drop' && e.collected)) continue;
      if (Math.hypot(e.x - x, e.y - 3 - y) <= 18) return e;
    }
    return null;
  }

  canvas.addEventListener('mousemove', (ev) => {
    if (!state) return;
    const pos = getCanvasPos(ev.clientX, ev.clientY);
    const ent = findEntityAt(pos.x, pos.y);
    hoverEntityId = ent ? ent.id : null;
  });

  canvas.addEventListener('click', (ev) => {
    if (!state || modalOpen || libraryOpen || peekingMap || state.gameOver || state.exitCinematic) return;
    GameAudio.unlock();
    const pos = getCanvasPos(ev.clientX, ev.clientY);
    const ent = findEntityAt(pos.x, pos.y);
    if (ent) {
      const dist = Math.hypot(ent.x - state.player.x, ent.y - state.player.y);
      if (dist <= 28) {
        interactWith(ent);
      } else {
        moveTarget = { x: ent.x, y: ent.y + 8 };
        pendingInteractId = ent.id;
      }
    } else {
      pendingInteractId = null;
      moveTarget = {
        x: Math.max(22, Math.min(458, pos.x)),
        y: Math.max(32, Math.min(262, pos.y)),
      };
    }
  });

  window.addEventListener('resize', syncHudSafeTop);

  window.addEventListener('keydown', (ev) => {
    const tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    GameAudio.unlock();
    keys[ev.code] = true;
    if (ev.code === 'Escape' && libraryOpen) {
      closeLibraryModal();
      return;
    }
    if (ev.code === 'KeyM' && modalOpen && !libraryOpen) {
      const peekBtn = document.getElementById('btn-peek-map');
      if (!peekingMap && peekBtn && peekBtn.classList.contains('hidden')) return;
      setMapPeek(!peekingMap);
      return;
    }
    if (ev.code === 'KeyE' && !modalOpen && !libraryOpen && !peekingMap && !state.exitCinematic) {
      const nearest = getNearestInteractable();
      if (nearest) interactWith(nearest);
    }
    if ((ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'NumpadEnter') && modalOpen && !libraryOpen && !peekingMap) {
      const fightBtn = document.getElementById('btn-fight');
      if (fightBtn && !fightBtn.disabled) {
        ev.preventDefault();
        fightBtn.click();
        return;
      }
    }
    if ((ev.code === 'Enter' || ev.code === 'NumpadEnter') && modalOpen && !libraryOpen && !peekingMap) {
      const confirmDropBtn = document.getElementById('btn-confirm-drop');
      if (confirmDropBtn && !confirmDropBtn.disabled) {
        ev.preventDefault();
        confirmDropBtn.click();
      }
    }
  });

  window.addEventListener('keyup', (ev) => {
    keys[ev.code] = false;
  });

  function openTutorialModal(pageIdx = 0) {
    const gemImg = (t) => `<img class="gem-icon" src="${PixelSprites.getGemDataUrl(t)}" alt="" />`;
    const multiImg = (types) => `<img class="gem-icon" src="${PixelSprites.getMultiGemDataUrl(types)}" alt="" />`;
    const actImg = (k) => `<img class="action-icon" src="${PixelSprites.getDataUrl(k, 0)}" alt="" />`;
    const sprImg = (k) => `<img class="gem-icon lg" src="${PixelSprites.getDataUrl(k, 0)}" alt="" />`;
    const coinImg = CombatEngine.renderCoinImg();

    const pages = [
      {
        tab: '1. Combat',
        title: '5-BEAT TEMPO COMBAT',
        html: `
          <p style="margin:0">Every battle plays out across <strong>5 Beats</strong> in order (1 → 2 → 3 → 4 → 5), then loops back to Beat 1 faster and faster until someone hits 0 HP.</p>
          <div class="beat-row" style="padding:8px">
            <div class="beat-slot player-slot gem-A" style="min-height:66px;margin-bottom:0"><span class="beat-num">1</span>${gemImg('A')}<span class="seq-stat" style="color:#ef4444">${actImg('act_atk')}6</span></div>
            <div class="beat-slot player-slot gem-B" style="min-height:66px;margin-bottom:0"><span class="beat-num">2</span>${gemImg('B')}<span class="seq-stat" style="color:#38bdf8">${actImg('act_blk')}5</span></div>
            <div class="beat-slot player-slot gem-C" style="min-height:66px;margin-bottom:0"><span class="beat-num">3</span>${gemImg('C')}<span class="seq-stat" style="color:#c084fc">${actImg('act_doom')}+2</span></div>
            <div class="beat-slot player-slot gem-D" style="min-height:66px;margin-bottom:0"><span class="beat-num">4</span>${gemImg('D')}<span class="seq-stat" style="color:#4ade80">${actImg('act_heal')}+3</span></div>
            <div class="beat-slot player-slot gem-A" style="min-height:66px;margin-bottom:0"><span class="beat-num">5</span>${gemImg('A')}<span class="seq-stat" style="color:#ef4444">${actImg('act_atk')}6</span></div>
          </div>
          <div class="tutorial-mini-grid">
            <div class="tutorial-box">
              <div class="tutorial-row-head">Ordering, 3-Copy Limit &amp; Sub-Slots</div>
              <span>Click any slot in <strong>Your Order</strong>, then pick a stone (<strong>Space / Enter</strong> to fight!). Each individual rune can appear at most <strong>3 times in Your Order</strong> (slotted <strong style="color:#facc15">+SLOT</strong> runes don't count toward this limit). Stones with <strong style="color:#facc15">+SLOT</strong> act as the base card to hold <strong>1 nested companion rune</strong> (1 slot per differently-named <strong style="color:#facc15">+SLOT</strong> card; non-slot cards never hold sub-slots).</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head">Heal After Damage Saves You</div>
              <span>Healing applies <strong>after</strong> beat damage &amp; Doom ticks. Even if you (or a foe!) hit <strong>0 HP</strong>, healing back above 0 in the same beat keeps you alive!</span>
            </div>
          </div>
        `,
      },
      {
        tab: '2. Runes',
        title: 'THE FOUR GEMSTONES & MULTI-TYPES',
        html: `
          <div class="tutorial-mini-grid">
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#ef4444">${gemImg('A')} Ruby — Attack</div>
              <span>Deals direct damage. Watch for Pierce (<strong>🛡+X</strong> bonus vs Block), <strong>%HP</strong>, combo chips (<strong>after♦+X</strong>), and exponential late-game scaling (<strong>+X×⚔</strong> battles faced, <strong>↗+X⚔</strong> growth).</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#38bdf8">${gemImg('B')} Sapphire — Block</div>
              <span><strong>Block carries over</strong> between beats! Look out for <strong>~Temp Block</strong> (this beat only), Thorns reflection, and Shield Slam (<strong>🛡→⚔</strong>).</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#c084fc">${gemImg('C')} Onyx — Inevitability</div>
              <span>Applies <strong>Doom</strong>, cleanses Self-Doom (<strong>-☠</strong>), and weakens foe attacks (<strong>-X⚔</strong>). Built for melting tanky enemies over multiple beats!</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#4ade80">${gemImg('D')} Emerald — Boon</div>
              <span>Heals HP and generates ${coinImg} Coins (only the <strong>Jade</strong> Secret stone raises <strong>▲MaxHP</strong>). <strong>Cap X means X triggers (uses) per fight</strong> — not X total HP or Coins. Only green Boon stats stop at cap; non-green stats on Dual stones still keep firing!</span>
            </div>
          </div>
          <div class="tutorial-box">
            <div class="tutorial-row-head">${multiImg(['A', 'D'])} Dual/Quad Stones &amp; ⚡×2 / ×3 Enchantments</div>
            <span>Multi-color stones (Uncommon+) have split pixel boxes &amp; gems and can be equipped in <strong>either</strong> matching slot! Rare shop Enchantments (<strong>⚡×2</strong> / <strong>⚡×3</strong>) make a stone trigger 2 or 3 times every beat.</span>
          </div>
        `,
      },
      {
        tab: '3. Doom',
        title: 'HOW DOOM (☠) WORKS',
        html: `
          <p style="margin:0"><strong>Doom</strong> deals damage on <strong>EVERY SINGLE BEAT</strong> after it is applied, and it <strong>stacks cleanly</strong> all battle long without decaying. Doom ticks hit <strong>Block first</strong> (both yours and the enemy's) before draining HP!</p>
          <div class="tutorial-box">
            <div class="tutorial-row-head" style="color:#c084fc">${actImg('act_doom')} Example: +2 Doom on Beat 1</div>
            <span>• Beat 1: Apply <strong>+2 Doom</strong> → Hits Block/HP for <strong>2 DMG</strong><br/>
                  • Beat 2–5: Enemy takes <strong>2 Doom DMG</strong> each beat (even while you Block or Heal!)<br/>
                  • Play Onyx again on Cycle 2 → Now ticks <strong>4, then 6, then 8 DMG</strong> every beat!</span>
          </div>
          <div class="tutorial-box">
            <div class="tutorial-row-head" style="color:#f472b6">Self-Doom (Self+☠) &amp; Enemy Curses</div>
            <span>Certain high-power pact stones add <strong>Self-Doom</strong> to you, and some foes inflict Doom back onto you. Counter it with <strong>-☠ Cleanse</strong> stones or finish fights fast before ticks snowball!</span>
          </div>
        `,
      },
      {
        tab: '4. Stars',
        title: 'STAR RATINGS & LOOT DROPS',
        html: `
          <p style="margin:0">Every enemy shows a star rating (<span style="color:#facc15">★</span> to <span style="color:#facc15">★★★★★</span>). Higher stars mean tougher foes, unique combat traits, bigger gold payouts, and much rarer rune rewards!</p>
          <div class="tutorial-mini-grid">
            <div class="tutorial-box">
              <div class="tutorial-row-head"><span style="color:#facc15">★</span> 1-Star (${coinImg} 4)</div>
              <span>Warmup fight. Floor 1 drops: <strong>95% Common / 5% Uncommon</strong>.</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head"><span style="color:#facc15">★★</span> 2-Star (${coinImg} 4)</div>
              <span>Moderate fight. Floor 1 drops: <strong>90% Common / 10% Uncommon</strong>.</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head"><span style="color:#facc15">★★★</span> 3-Star (${coinImg} 4)</div>
              <span>Challenging fight. Floor 1 drops: <strong>80% C / 15% U / 5% R</strong>.</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#fb7185"><span style="color:#facc15">★★★★</span> Extra Hard (${coinImg} 9)</div>
              <span>Dangerous elite! Floor 1 drops: <strong>50% C / 30% U / 15% R / 5% UR–L</strong>.</span>
            </div>
          </div>
          <div class="tutorial-box">
            <div class="tutorial-row-head" style="color:#fca5a5">${sprImg('boss_warden')} <span style="color:#facc15">★★★★★</span> Floor Boss (${coinImg} 18)</div>
            <span>Each floor rolls 1 of 8 elemental Bosses (Fire, Water, Earth, Dark, or dual mixes) and offers <strong>50% Rare/UR / 50% Legendary</strong> drops! On <strong>Floor 2, 3, 4+</strong>, higher-rarity odds gradually rise across tiers — and already-owned runes won't repeat!</span>
          </div>
        `,
      },
      {
        tab: '5. Areas',
        title: 'EXPLORING THE DUNGEON REALMS',
        html: `
          <div class="tutorial-mini-grid">
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#fdba74">${sprImg('merchant')} Gem Merchant</div>
              <span>Weighted stock with random <strong>-25% / -50%</strong> discounts, card <strong>Polish/Replay</strong> upgrades, and rarer, costlier permanent <strong>Slot Grindstones &amp; Echo Sigils</strong> that buff ANY rune placed in that slot!</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#5eead4">${sprImg('researcher')} Rune Researcher</div>
              <span><strong>1 evolution per floor</strong> (<strong>flat ${coinImg} 8</strong>, resets next floor). Loan 1 rune and win <strong>1 fight</strong> to inspect 2 next-rarity evolutions. Secret Synthesis stays open even after your evolution!</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#e2e8f0">${sprImg('wanderer')} Hooded Arbiters</div>
              <span>Two mysterious strangers in the woods (${coinImg} <strong>5</strong> vs riskier ${coinImg} <strong>7</strong>). Pick one of 3 eerie hands (can hone runes, replay cards, or rarely buff entire Slots!) or click <strong>RUN AWAY!!</strong>.</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head" style="color:#4ade80">${sprImg('campfire')} Campfire &amp; Shrine</div>
              <span>Rest at the Campfire once per floor for <strong>50% Max HP</strong>. On <strong>Floor 3+</strong>, roll <strong>2 same-floor trials</strong> per floor at the <strong>Quest Shrine</strong> to unlock from <strong>30 Super Relics</strong> (stacking copies once all 30 are owned)!</span>
            </div>
          </div>
        `,
      },
      {
        tab: '6. Secrets',
        title: 'SECRETS (SEC) & KEYWORDS',
        html: `
          <div class="tutorial-box" style="border-color:#facc15">
            <div class="tutorial-row-head" style="color:#fde68a">${sprImg('brand_rune')} 24 Secret Stone Types (SEC) &amp; Paradigm</div>
            <span>Collect <strong>1 stone of EVERY standard rarity</strong> (<strong>S, C, U, R, UR, L</strong>) of the same rune type to unlock <strong>FORGE SECRET</strong> in the Lab for ${coinImg} <strong>100</strong> (strictly requires 100 Coins)! Each of the <strong>24 unique Secret Stones</strong> adds a new playable stone type in combat and carries the <strong>Paradigm</strong> keyword — meaning it can only be played <strong>once per fight</strong>.</span>
          </div>
          <div class="tutorial-box">
            <div class="tutorial-row-head" style="color:#bae6fd">Combat Keywords</div>
            <span><strong>Intangible:</strong> Take no damage · <strong>Enraged:</strong> Deal 2× damage · <strong>Calm:</strong> Gain 2× block · <strong>Confounding:</strong> Cannot be honed, X-multiplied, or duplicated (except by Secrets) · <strong>Erosion:</strong> Permanently reduces all enemy ATK by -1 per stack · <strong>Lifesteal:</strong> Unblockable HP steal · <strong>Paradigm:</strong> Play at most once per fight.</span>
          </div>
          <div class="tutorial-mini-grid">
            <div class="tutorial-box">
              <div class="tutorial-row-head">Non-Destructive Peek</div>
              <span>Click <strong>MAP</strong> (or press <strong>M</strong>) or open <strong>LIBRARY</strong> at any time — even in the middle of Victory Loot — without losing your rewards!</span>
            </div>
            <div class="tutorial-box">
              <div class="tutorial-row-head">Smart Honing &amp; Passing</div>
              <span>Polish/Hone adds <strong>+1</strong> to rune stats and carries through Research evolutions (unless Confounding). Don't need either loot drop? Hit <strong>PASS +3 Coins</strong>!</span>
            </div>
          </div>
        `,
      },
    ];

    const clamped = Math.max(0, Math.min(pages.length - 1, pageIdx));
    const cur = pages[clamped];

    openSimpleModal(
      `RUNECRAWL GUIDE // ${cur.title}`,
      `<div class="tutorial-shell">
         <div class="tutorial-tabs">
           ${pages
             .map(
               (p, idx) =>
                 `<button class="pixel-btn small ${idx === clamped ? 'gold' : ''}" data-tut-tab="${idx}">${p.tab}</button>`
             )
             .join('')}
         </div>
         <div class="tutorial-card">${cur.html}</div>
         <div class="tutorial-footer">
           <button class="pixel-btn small" id="btn-tut-settings">← SETTINGS</button>
           <div style="display:flex;gap:8px;align-items:center">
             <span style="font-size:11px;color:var(--muted)">Page ${clamped + 1} / ${pages.length}</span>
             <button class="pixel-btn small" id="btn-tut-prev" ${clamped === 0 ? 'disabled' : ''}>◀ PREV</button>
             ${
               clamped < pages.length - 1
                 ? `<button class="pixel-btn small primary" id="btn-tut-next">NEXT ▶</button>`
                 : `<button class="pixel-btn small gold" id="btn-tut-done">DONE</button>`
             }
           </div>
         </div>
       </div>`,
      (b) => {
        b.querySelectorAll('[data-tut-tab]').forEach((btn) => {
          btn.onclick = () => {
            GameAudio.blip();
            openTutorialModal(Number(btn.dataset.tutTab));
          };
        });
        b.querySelector('#btn-tut-settings').onclick = () => {
          GameAudio.blip();
          openSettingsModal();
        };
        const prevBtn = b.querySelector('#btn-tut-prev');
        if (prevBtn) {
          prevBtn.onclick = () => {
            if (clamped > 0) {
              GameAudio.blip();
              openTutorialModal(clamped - 1);
            }
          };
        }
        const nextBtn = b.querySelector('#btn-tut-next');
        if (nextBtn) {
          nextBtn.onclick = () => {
            GameAudio.blip();
            openTutorialModal(clamped + 1);
          };
        }
        const doneBtn = b.querySelector('#btn-tut-done');
        if (doneBtn) {
          doneBtn.onclick = () => {
            GameAudio.blip();
            closeModal();
          };
        }
      },
      { hideMap: true }
    );
  }

  function openAccountModal(fromSettings = false, errMsg = '', okMsg = '') {
    const acc = getActiveAccount();
    const cloudMode = isCloudConfigured();

    if (!acc) {
      openSimpleModal(
        'ACCOUNT // SIGN IN OR REGISTER',
        `<div class="account-shell">
           <div class="tutorial-card">
             <p style="margin:0;color:var(--muted);font-size:12px">
               Sign into your account from any computer to keep your locked avatar skin and run history.
             </p>
             <div style="display:flex;flex-direction:column;gap:8px">
               <label style="font-size:12px;font-weight:800">Username
                 <input class="pixel-input" id="acc-username" type="text" maxlength="20" placeholder="Enter username..." autocomplete="username" />
               </label>
               <label style="font-size:12px;font-weight:800">Password
                 <input class="pixel-input" id="acc-password" type="password" maxlength="40" placeholder="Enter password..." autocomplete="current-password" />
               </label>
             </div>
             ${errMsg ? `<div class="banned-box">${errMsg}</div>` : ''}
             ${okMsg ? `<div class="seal-box">${okMsg}</div>` : ''}
             <div style="display:flex;gap:10px;flex-wrap:wrap">
               <button class="pixel-btn primary" id="btn-acc-register">CREATE ACCOUNT</button>
               <button class="pixel-btn gold" id="btn-acc-login">LOG IN</button>
             </div>
           </div>
           ${fromSettings ? `<div><button class="pixel-btn small" id="btn-acc-back">← SETTINGS</button></div>` : ''}
         </div>`,
        (b) => {
          const uInput = b.querySelector('#acc-username');
          const pInput = b.querySelector('#acc-password');
          const regBtn = b.querySelector('#btn-acc-register');
          const loginBtn = b.querySelector('#btn-acc-login');

          regBtn.onclick = async () => {
            const rawU = (uInput.value || '').trim();
            const pw = pInput.value || '';
            if (rawU.length < 2) {
              openAccountModal(fromSettings, 'Username must be at least 2 characters.');
              return;
            }
            if (pw.length < 3) {
              openAccountModal(fromSettings, 'Password must be at least 3 characters.');
              return;
            }
            const key = rawU.toLowerCase();
            const passHash = hashPassword(key, pw);
            const avatar = (state && state.avatarKey) || 'hero';

            if (cloudMode) {
              regBtn.disabled = true;
              loginBtn.disabled = true;
              const res = await cloudRpc('rc_register', { p_username: rawU, p_pass_hash: passHash, p_avatar: avatar });
              if (res && !res.ok && !res.networkError) {
                openAccountModal(fromSettings, res.error || 'Could not register.');
                return;
              }
            }

            const all = loadAccountsMap();
            if (!cloudMode && all[key]) {
              openAccountModal(fromSettings, 'That username already exists — try LOG IN.');
              return;
            }
            const newAcc = {
              username: rawU,
              passHash,
              lockedAvatar: avatar,
              skinLocked: true,
              runs: [],
            };
            all[key] = newAcc;
            saveAccountsMap(all);
            setActiveUsername(key);
            if (state) state.avatarKey = newAcc.lockedAvatar;
            GameAudio.victory();
            updateHud();
            openAccountModal(fromSettings);
          };

          loginBtn.onclick = async () => {
            const rawU = (uInput.value || '').trim();
            const pw = pInput.value || '';
            const key = rawU.toLowerCase();
            const passHash = hashPassword(key, pw);

            if (cloudMode) {
              regBtn.disabled = true;
              loginBtn.disabled = true;
              const res = await cloudRpc('rc_login', { p_username: rawU, p_pass_hash: passHash });
              if (res && res.ok && res.account) {
                const synced = {
                  username: res.account.username || rawU,
                  passHash,
                  lockedAvatar: res.account.lockedAvatar || 'hero',
                  skinLocked: res.account.skinLocked !== undefined ? Boolean(res.account.skinLocked) : true,
                  runs: Array.isArray(res.account.runs) ? res.account.runs : [],
                };
                saveAccount(synced, false);
                setActiveUsername(key);
                if (synced.lockedAvatar) {
                  setSavedAvatarPref(synced.lockedAvatar);
                  if (state) state.avatarKey = synced.lockedAvatar;
                }
                GameAudio.victory();
                updateHud();
                openAccountModal(fromSettings);
                return;
              }
              if (res && !res.networkError) {
                GameAudio.hurt();
                openAccountModal(fromSettings, res.error || 'Invalid username or password.');
                return;
              }
            }

            const all = loadAccountsMap();
            const found = all[key];
            if (!found || found.passHash !== passHash) {
              GameAudio.hurt();
              openAccountModal(fromSettings, 'Invalid username or password.');
              return;
            }
            setActiveUsername(key);
            if (found.lockedAvatar) {
              setSavedAvatarPref(found.lockedAvatar);
              if (state) state.avatarKey = found.lockedAvatar;
            }
            GameAudio.victory();
            updateHud();
            openAccountModal(fromSettings);
          };

          const backBtn = b.querySelector('#btn-acc-back');
          if (backBtn) {
            backBtn.onclick = () => {
              GameAudio.blip();
              openSettingsModal();
            };
          }
        },
        { hideMap: true }
      );
      return;
    }

    const runs = Array.isArray(acc.runs) ? acc.runs : [];
    const bestFloor = runs.reduce((m, r) => Math.max(m, r.floor || 1), 1);
    const mostBattles = runs.reduce((m, r) => Math.max(m, r.battles || 0), 0);
    const lockedKey = acc.lockedAvatar || (state && state.avatarKey) || 'hero';

    openSimpleModal(
      `ACCOUNT // ${acc.username.toUpperCase()}`,
      `<div class="account-shell">
         <div class="account-bar">
           <div>
             <strong style="font-size:15px;color:#fde68a">${acc.username}</strong>
             <div style="font-size:11px;color:var(--muted)">Runs: ${runs.length} · Best Floor: ${runs.length ? bestFloor : '—'} · Max Battles: ${runs.length ? mostBattles : '—'} · ${cloudMode ? 'Cloud Sync ON' : 'Local Browser'}</div>
           </div>
           <button class="pixel-btn danger small" id="btn-acc-logout">LOG OUT</button>
         </div>

         ${okMsg ? `<div class="seal-box">${okMsg}</div>` : ''}

         <div class="tutorial-card">
           <div class="lab-toolbar">
             <strong>Saved Avatar Skin</strong>
             <span style="font-size:11px;color:var(--muted)">Automatically remembered between sessions</span>
           </div>
           <div class="account-avatar-strip">
             ${AVATARS.map((av) => {
               const sel = av.key === lockedKey;
               return `
                 <button class="pixel-btn small ${sel ? 'gold' : ''}" data-acc-avatar="${av.key}" style="display:inline-flex;align-items:center;gap:6px">
                   <img class="gem-icon" src="${PixelSprites.getDataUrl(av.key, 0)}" alt="${av.name}" />
                   <span>${av.name}</span>
                 </button>
               `;
             }).join('')}
           </div>
         </div>

         <div class="tutorial-card">
           <div class="lab-toolbar">
             <strong>Run History</strong>
           </div>
           ${
             runs.length === 0
               ? `<span style="font-size:12px;color:var(--muted)">No completed runs recorded yet. Finish or reset a run after battling to log history!</span>`
               : `<div class="run-history-list">
                    ${runs
                      .map((run) => {
                        const avSrc = PixelSprites.getDataUrl(run.avatarKey || 'hero', 0);
                        return `
                          <div class="run-history-row">
                            <div style="display:flex;align-items:center;gap:8px">
                              <img class="gem-icon lg" src="${avSrc}" alt="" />
                              <div>
                                <div><strong>Floor ${run.floor}</strong> · ${run.battles} Battles · <span style="color:#fca5a5">${run.outcome}</span></div>
                                <div style="font-size:11px;color:var(--muted)">${(run.runes || []).join(' · ')}</div>
                              </div>
                            </div>
                            <span style="font-size:11px;color:var(--muted);white-space:nowrap">${run.date || ''}</span>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
           }
         </div>
         ${fromSettings ? `<div><button class="pixel-btn small" id="btn-acc-back">← SETTINGS</button></div>` : ''}
       </div>`,
      (b) => {
        b.querySelector('#btn-acc-logout').onclick = () => {
          setActiveUsername('');
          GameAudio.blip();
          updateHud();
          openAccountModal(fromSettings);
        };
        b.querySelectorAll('[data-acc-avatar]').forEach((btn) => {
          btn.onclick = () => {
            setActiveAvatar(btn.dataset.accAvatar);
            GameAudio.victory();
            updateHud();
            openAccountModal(fromSettings);
          };
        });
        const backBtn = b.querySelector('#btn-acc-back');
        if (backBtn) {
          backBtn.onclick = () => {
            GameAudio.blip();
            openSettingsModal();
          };
        }
      },
      { hideMap: true }
    );
  }

  function openAvatarModal(fromSettings = false) {
    const activeKey = (state && state.avatarKey) || getSavedAvatarPref() || 'hero';
    openSimpleModal(
      'CHOOSE YOUR AVATAR',
      `<div class="avatar-grid">
         ${AVATARS.map((av) => {
           const sel = av.key === activeKey;
           return `
             <button class="choice-card ${sel ? 'equipped' : ''}" data-pick-avatar="${av.key}" style="align-items:center;text-align:center;cursor:pointer">
               <img class="item-icon" src="${PixelSprites.getDataUrl(av.key, 0)}" alt="${av.name}" />
               <strong style="color:${av.color};font-size:14px">${av.name}</strong>
               <span style="font-size:11px;color:var(--muted)">${av.desc}</span>
               <span class="pixel-btn small ${sel ? 'gold' : 'primary'}" style="pointer-events:none">
                 ${sel ? 'ACTIVE' : 'SELECT'}
               </span>
             </button>
           `;
         }).join('')}
       </div>
       ${fromSettings ? `<div style="display:flex;justify-content:flex-start"><button class="pixel-btn small" id="btn-avatar-back">← SETTINGS</button></div>` : ''}`,
      (b) => {
        b.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
          btn.onclick = () => {
            setActiveAvatar(btn.dataset.pickAvatar);
            GameAudio.victory();
            updateHud();
            openAvatarModal(fromSettings);
          };
        });
        const backBtn = b.querySelector('#btn-avatar-back');
        if (backBtn) {
          backBtn.onclick = () => {
            GameAudio.blip();
            openSettingsModal();
          };
        }
      },
      { hideMap: true }
    );
  }

  function openSettingsModal() {
    const sfxOn = GameAudio.isEnabled();
    const speeds = ['slow', 'medium', 'fast'];
    const curSpeed = state.combatSpeed || 'medium';
    const labelMap = { slow: 'Slow', medium: 'Medium', fast: 'Fast' };
    const tipsOn = !state.hideFightTooltips;
    const curAv = AVATARS.find((a) => a.key === (state.avatarKey || 'hero')) || AVATARS[0];
    const acc = getActiveAccount();

    openSimpleModal(
      'SETTINGS // OPTIONS',
      `<div class="choice-grid">
         <div class="choice-card">
           <strong>Account (${acc ? acc.username : 'Guest'})</strong>
           <button class="pixel-btn gold" id="settings-account">${acc ? 'PROFILE & HISTORY' : 'LOGIN / REGISTER'}</button>
         </div>
         <div class="choice-card">
           <strong>How To Play</strong>
           <button class="pixel-btn gold" id="settings-tutorial">OPEN TUTORIAL</button>
         </div>
         <div class="choice-card">
           <strong>Avatar (${curAv.name})</strong>
           <button class="pixel-btn primary" id="settings-avatar">CHOOSE AVATAR</button>
         </div>
         <div class="choice-card">
           <strong>Combat Speed</strong>
           <button class="pixel-btn gold" id="settings-speed">Speed: ${labelMap[curSpeed]}</button>
         </div>
         <div class="choice-card">
           <strong>Fight Hover Tips</strong>
           <button class="pixel-btn ${tipsOn ? 'primary' : ''}" id="settings-tips">Fight Hover: ${tipsOn ? 'ON' : 'OFF'}</button>
         </div>
         <div class="choice-card">
           <strong>Audio</strong>
           <button class="pixel-btn ${sfxOn ? 'primary' : ''}" id="settings-sfx">SFX: ${sfxOn ? 'ON' : 'OFF'}</button>
         </div>
         <div class="choice-card">
           <strong>New Run</strong>
           <button class="pixel-btn danger" id="settings-new-run">START NEW RUN</button>
         </div>
       </div>`,
      (b) => {
        b.querySelector('#settings-account').onclick = () => {
          GameAudio.blip();
          openAccountModal(true);
        };
        b.querySelector('#settings-tutorial').onclick = () => {
          GameAudio.blip();
          openTutorialModal(0);
        };
        b.querySelector('#settings-avatar').onclick = () => {
          GameAudio.blip();
          openAvatarModal(true);
        };
        b.querySelector('#settings-speed').onclick = () => {
          const nextIdx = (speeds.indexOf(curSpeed) + 1) % speeds.length;
          state.combatSpeed = speeds[nextIdx];
          GameAudio.blip();
          openSettingsModal();
        };
        b.querySelector('#settings-tips').onclick = () => {
          state.hideFightTooltips = !state.hideFightTooltips;
          GameAudio.blip();
          openSettingsModal();
        };
        b.querySelector('#settings-sfx').onclick = () => {
          GameAudio.unlock();
          GameAudio.toggle();
          openSettingsModal();
        };
        b.querySelector('#settings-new-run').onclick = () => {
          if ((state.battlesFaced || 0) > 0 || state.floor > 1) {
            recordRunHistory('Ended Run');
          }
          GameAudio.blip();
          closeModal();
          initRun();
        };
      },
      { hideMap: true }
    );
  }

  function initTooltipListeners() {
    const tt = document.getElementById('rune-tooltip');
    if (!tt) return;

    function isFightTooltipSuppressed(target) {
      return Boolean(state && state.hideFightTooltips && document.getElementById('battle-canvas') && target.closest('#modal-body'));
    }

    function positionTip(ev) {
      const pad = 12;
      const w = tt.offsetWidth || 200;
      const h = tt.offsetHeight || 70;
      let left = ev.clientX + pad;
      let top = ev.clientY + pad;
      if (left + w > window.innerWidth - 8) left = ev.clientX - w - pad;
      if (top + h > window.innerHeight - 8) top = ev.clientY - h - pad;
      tt.style.left = `${Math.max(8, left)}px`;
      tt.style.top = `${Math.max(8, top)}px`;
    }

    document.addEventListener('mouseover', (ev) => {
      const target = ev.target && ev.target.closest ? ev.target.closest('[data-tip-title]') : null;
      if (!target || isFightTooltipSuppressed(target)) {
        tt.classList.add('hidden');
        return;
      }
      const title = target.dataset.tipTitle || '';
      const sub = target.dataset.tipSub || '';
      const desc = target.dataset.tipDesc || '';
      const color = target.dataset.tipColor || '#f4d35e';
      tt.innerHTML = `
        <div style="font-weight:800;color:${color};font-size:12px">${title}</div>
        ${sub ? `<div style="font-size:10px;color:#a89fbd;margin-bottom:4px">${sub}</div>` : ''}
        <div style="color:#f3eeff">${desc}</div>
      `;
      tt.classList.remove('hidden');
      positionTip(ev);
    });

    document.addEventListener('mousemove', (ev) => {
      if (!tt.classList.contains('hidden')) {
        const target = ev.target && ev.target.closest ? ev.target.closest('[data-tip-title]') : null;
        if (!target || isFightTooltipSuppressed(target)) {
          tt.classList.add('hidden');
          return;
        }
        positionTip(ev);
      }
    });

    document.addEventListener('mouseout', (ev) => {
      if (ev.relatedTarget === null) {
        tt.classList.add('hidden');
      }
    });

    // Physical click press feedback across buttons & tablets
    const pressSelector = '.pixel-btn, .rune-chip, .beat-slot.player-slot, .price-tag, .stone-specimen, .loot-rune-inspect';
    document.addEventListener('pointerdown', (ev) => {
      const el = ev.target && ev.target.closest ? ev.target.closest(pressSelector) : null;
      if (el && !el.disabled) {
        el.classList.add('is-pressed');
      }
    });
    const releasePressed = () => {
      document.querySelectorAll('.is-pressed').forEach((el) => el.classList.remove('is-pressed'));
    };
    window.addEventListener('pointerup', releasePressed);
    window.addEventListener('pointercancel', releasePressed);
  }

  document.getElementById('btn-library').onclick = () => {
    if (state && state.exitCinematic) return;
    GameAudio.blip();
    if (libraryOpen) {
      closeLibraryModal();
    } else {
      openLibraryModal();
    }
  };

  const avatarHudBtn = document.getElementById('btn-avatar');
  if (avatarHudBtn) {
    avatarHudBtn.onclick = () => {
      if (modalOpen || libraryOpen || (state && state.exitCinematic)) return;
      GameAudio.blip();
      openAvatarModal(false);
    };
  }

  document.getElementById('btn-settings').onclick = () => {
    if (modalOpen || libraryOpen || (state && state.exitCinematic)) return;
    GameAudio.blip();
    openSettingsModal();
  };

  const unpeekBtn = document.getElementById('btn-unpeek-modal');
  if (unpeekBtn) {
    unpeekBtn.onclick = () => {
      GameAudio.blip();
      setMapPeek(false);
    };
  }

  initTooltipListeners();
  initRun();
  syncActiveAccountFromCloud();
  requestAnimationFrame(loop);
})();
