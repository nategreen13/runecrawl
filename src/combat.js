// Gemstone Rune Catalog + 2.5D Pixel Battle Stage + Balatro Tempo Autobattler
window.CombatEngine = (function () {
  const RARITIES = ['Starter', 'Common', 'Uncommon', 'Rare', 'Ultra Rare', 'Legendary', 'Secret'];
  const MAX_STANDARD_RARITY = 5; // Legendary (6 = Secret, forged in Lab via Secret Synthesis)

  const GEM_META = {
    A: { key: 'A', gem: 'Ruby', color: '#ef4444', sprite: 'gem_ruby', role: 'Attack' },
    B: { key: 'B', gem: 'Sapphire', color: '#38bdf8', sprite: 'gem_sapphire', role: 'Block' },
    C: { key: 'C', gem: 'Onyx', color: '#c084fc', sprite: 'gem_onyx', role: 'Inevitability' },
  };
  const CORE_TYPES = ['A', 'B', 'C'];

  // Distinct Endgame Secret Stone Types (Rarity 6): forged in Lab for 100 Coins; each grants a new combat rune type with Paradigm (1 play/fight)
  const SECRET_STONES = {
    OPAL: {
      key: 'OPAL', secretKey: 'OPAL', name: 'Opal', gem: 'Opal',
      color: '#f0abfc', slotHex: '#5c2863', sprite: 'gem_opal', role: '', fx: 'boon_nova',
      paradigm: true, secDoubleBefore: true,
      desc: 'Paradigm: Echoes & doubles EVERY beat played before it this fight.',
    },
    AMBER: {
      key: 'AMBER', secretKey: 'AMBER', name: 'Amber', gem: 'Amber',
      color: '#fbbf24', slotHex: '#6e4710', sprite: 'gem_sec_amber', role: '', fx: 'meteor_fire',
      paradigm: true, grantsExtraBeats: 2, secStunBeats: 1,
      desc: 'Grants +2 peaceful extra beats per fight (Beats 6 & 7: Enemy cannot act). Paradigm: Stuns the enemy on its beat.',
    },
    CHROME: {
      key: 'CHROME', secretKey: 'CHROME', name: 'Chrome', gem: 'Chrome',
      color: '#e2e8f0', slotHex: '#3f4959', sprite: 'gem_chrome', role: '', fx: 'flip_fire',
      paradigm: true, confounding: true, pctHp: 90,
      desc: "Paradigm: Deals damage equal to 90% of Enemy's current HP (Confounding).",
    },
    JADE: {
      key: 'JADE', secretKey: 'JADE', name: 'Jade', gem: 'Jade',
      color: '#34d399', slotHex: '#134e3a', sprite: 'gem_jade', role: '', fx: 'boon_nova',
      paradigm: true, maxHp: 6, heal: 50, cleanseDoom: 8, gold: 8,
      desc: 'Paradigm: Permanently gain +6 Max HP, Heal 50 HP, Cleanse 8 Doom & +8 Coins.',
    },
    BLOODSTONE: {
      key: 'BLOODSTONE', secretKey: 'BLOODSTONE', name: 'Bloodstone', gem: 'Bloodstone',
      color: '#fb7185', slotHex: '#591625', sprite: 'gem_bloodstone', role: '', fx: 'meteor_fire',
      paradigm: true, blk: 40, blockToAtk: 3, secLifestealPct: 40,
      desc: 'Paradigm: +40 Block, slam 300% of total Block as DMG (keeps Block) & Heal 40% of DMG dealt!',
    },
    OBSIDIAN: {
      key: 'OBSIDIAN', secretKey: 'OBSIDIAN', name: 'Obsidian', gem: 'Obsidian',
      color: '#a78bfa', slotHex: '#2e1c59', sprite: 'gem_obsidian', role: '', fx: 'void_nova',
      paradigm: true, secShatterBlock: true, secTripleDoom: 12, secStunBeats: 2,
      desc: 'Paradigm: Shatters Enemy Block to 0, Triples Enemy Doom (min +12) & Stuns Enemy for 2 beats!',
    },
    PYROPE: {
      key: 'PYROPE', secretKey: 'PYROPE', name: 'Pyrope', gem: 'Pyrope',
      color: '#f87171', slotHex: '#631d1d', sprite: 'A', tint: 'hue-rotate(-10deg) saturate(140%) brightness(110%)',
      role: '', fx: 'meteor_fire', paradigm: true, atk: 80, perBattleAtk: 10,
      desc: 'Paradigm: Deals 80 + 10x Battles Faced DMG!',
    },
    CELESTITE: {
      key: 'CELESTITE', secretKey: 'CELESTITE', name: 'Celestite', gem: 'Celestite',
      color: '#7dd3fc', slotHex: '#18446b', sprite: 'B', tint: 'hue-rotate(15deg) saturate(125%) brightness(115%)',
      role: '', fx: 'ice_fortress', paradigm: true, blk: 3000,
      desc: 'Paradigm: +3,000 Block!',
    },
    BISMUTH: {
      key: 'BISMUTH', secretKey: 'BISMUTH', name: 'Bismuth', gem: 'Bismuth',
      color: '#f472b6', slotHex: '#59204c', sprite: 'CHROME', tint: 'hue-rotate(285deg) saturate(155%) brightness(108%)',
      role: '', fx: 'flip_fire', paradigm: true, secShatterBlock: true, secPreventEnemyBlock: true,
      desc: 'Paradigm: Removes all Enemy Block. Enemies can no longer gain Block this battle.',
    },
    MOLDAVITE: {
      key: 'MOLDAVITE', secretKey: 'MOLDAVITE', name: 'Moldavite', gem: 'Moldavite',
      color: '#a3e635', slotHex: '#2f4d14', sprite: 'JADE', tint: 'hue-rotate(-32deg) saturate(135%) brightness(108%)',
      role: '', fx: 'void_nova', paradigm: true, doom: 21, cleanseDoom: 99, secDetonateDoom: 2,
      desc: 'Paradigm: +21 Doom, cleanses ALL Self-Doom & ticks Enemy Doom TWICE this beat!',
    },
    SERAPHINITE: {
      key: 'SERAPHINITE', secretKey: 'SERAPHINITE', name: 'Seraphinite', gem: 'Seraphinite',
      color: '#86efac', slotHex: '#1b573b', sprite: 'gem_emerald', tint: 'hue-rotate(22deg) saturate(110%) brightness(118%)',
      role: '', fx: 'boon_nova', paradigm: true, secFullHeal: true, tempBlk: 70,
      desc: 'Paradigm: Restores you to FULL HP & +70 Temp Block!',
    },
    CHAROITE: {
      key: 'CHAROITE', secretKey: 'CHAROITE', name: 'Charoite', gem: 'Charoite',
      color: '#d8b4fe', slotHex: '#4b226b', sprite: 'C', tint: 'hue-rotate(18deg) saturate(135%) brightness(112%)',
      role: '', fx: 'void_nova', paradigm: true, secSelfDoomToEnemyMul: 8,
      desc: 'Paradigm: Converts all Self-Doom into 8x Enemy Doom!',
    },
    LABRADORITE: {
      key: 'LABRADORITE', secretKey: 'LABRADORITE', name: 'Labradorite', gem: 'Labradorite',
      color: '#38bdf8', slotHex: '#1b3d59', sprite: 'OPAL', tint: 'hue-rotate(190deg) saturate(130%)',
      role: '', fx: 'boon_nova', paradigm: true, secEchoFirstLastTimes: 3,
      desc: 'Paradigm: Replays BOTH Beat 1 & Beat 5 runes right now, three times each (does not count itself).',
    },
    SPECTROLITE: {
      key: 'SPECTROLITE', secretKey: 'SPECTROLITE', name: 'Spectrolite', gem: 'Spectrolite',
      color: '#facc15', slotHex: '#4f3a11', sprite: 'diamond', tint: 'saturate(150%) brightness(108%)',
      role: '', fx: 'meteor_fire', paradigm: true, secAllFourSlots: true,
      desc: 'Paradigm: Unleashes ALL 3 of your equipped Ruby, Sapphire & Onyx runes simultaneously!',
    },
    METEORITE: {
      key: 'METEORITE', secretKey: 'METEORITE', name: 'Meteorite', gem: 'Meteorite',
      color: '#fb923c', slotHex: '#592914', sprite: 'BLOODSTONE', tint: 'hue-rotate(25deg) saturate(125%) brightness(105%)',
      role: '', fx: 'meteor_fire', paradigm: true, atk: 100, growAtkPerUse: 10,
      desc: 'Paradigm: Deal 100 DMG. Gains +10 permanent damage per trigger.',
    },
    ORICHALCUM: {
      key: 'ORICHALCUM', secretKey: 'ORICHALCUM', name: 'Orichalcum', gem: 'Orichalcum',
      color: '#fcd34d', slotHex: '#5c4610', sprite: 'AMBER', tint: 'hue-rotate(14deg) saturate(145%) brightness(110%)',
      role: '', fx: 'meteor_fire', paradigm: true, secMidFightHone: true,
      desc: 'Paradigm: Permanently +1 Hones your active Ruby & Sapphire stones mid-fight.',
    },
    TEKTITE: {
      key: 'TEKTITE', secretKey: 'TEKTITE', name: 'Tektite', gem: 'Tektite',
      color: '#94a3b8', slotHex: '#2c3340', sprite: 'OBSIDIAN', tint: 'hue-rotate(-25deg) saturate(85%) brightness(115%)',
      role: '', fx: 'void_nova', paradigm: true, atk: 300, blk: 300,
      desc: 'Paradigm: Deal 300 DMG and gain 300 Block!',
    },
    KYANITE: {
      key: 'KYANITE', secretKey: 'KYANITE', name: 'Kyanite', gem: 'Kyanite',
      color: '#60a5fa', slotHex: '#183063', sprite: 'B', tint: 'hue-rotate(-14deg) saturate(145%) brightness(106%)',
      role: '', fx: 'ice_fortress', paradigm: true, confounding: true, intangibleBeats: 3,
      desc: 'Paradigm: Become Intangible for 3 beats (Confounding).',
    },
    CINNABAR: {
      key: 'CINNABAR', secretKey: 'CINNABAR', name: 'Cinnabar', gem: 'Cinnabar',
      color: '#ef4444', slotHex: '#631414', sprite: 'A', tint: 'hue-rotate(12deg) saturate(150%) brightness(98%)',
      role: '', fx: 'meteor_fire', paradigm: true, doom: 8, doubleEnemyDoom: true,
      desc: 'Paradigm: Apply 8 Doom, then double all Enemy Doom!',
    },
    PHENAKITE: {
      key: 'PHENAKITE', secretKey: 'PHENAKITE', name: 'Phenakite', gem: 'Phenakite',
      color: '#f8fafc', slotHex: '#3f4754', sprite: 'OPAL', tint: 'saturate(60%) brightness(120%)',
      role: '', fx: 'boon_nova', paradigm: true, gold: 50,
      desc: 'Paradigm: +50 Coins!',
    },
    SHUNGITE: {
      key: 'SHUNGITE', secretKey: 'SHUNGITE', name: 'Shungite', gem: 'Shungite',
      color: '#cbd5e1', slotHex: '#232730', sprite: 'CHROME', tint: 'brightness(78%) contrast(120%)',
      role: '', fx: 'void_nova', paradigm: true, secSilenceTraits: true, atk: 50, blk: 50,
      desc: 'Paradigm: Permanently silences ALL Enemy passive traits for this fight + 50 DMG & 50 Block!',
    },
    SELENITE: {
      key: 'SELENITE', secretKey: 'SELENITE', name: 'Selenite', gem: 'Selenite',
      color: '#e0f2fe', slotHex: '#274357', sprite: 'pearl', tint: 'hue-rotate(180deg) brightness(112%)',
      role: '', fx: 'ice_fortress', paradigm: true, secHalveDamage: true, heal: 40, blk: 30,
      desc: 'Paradigm: HALVES all Enemy attack DMG for the rest of the fight + Heal 40 & 30 Block!',
    },
    SUGILITE: {
      key: 'SUGILITE', secretKey: 'SUGILITE', name: 'Sugilite', gem: 'Sugilite',
      color: '#e879f9', slotHex: '#52175c', sprite: 'C', tint: 'hue-rotate(38deg) saturate(140%) brightness(112%)',
      role: '', fx: 'void_nova', paradigm: true, lifesteal: 80,
      desc: 'Paradigm: Lifesteal 80!',
    },
    IOLITE: {
      key: 'IOLITE', secretKey: 'IOLITE', name: 'Iolite', gem: 'Iolite',
      color: '#818cf8', slotHex: '#22265c', sprite: 'B', tint: 'hue-rotate(36deg) saturate(135%) brightness(108%)',
      role: '', fx: 'boon_nova', paradigm: true, enragedForever: true, calmForever: true, secTransformEquippedAfter1: true,
      desc: 'Paradigm: Become Enraged and Calm for the rest of the fight. Transforms into a random rune you have equipped after 1 trigger.',
    },
  };
  const SECRET_KEYS = Object.keys(SECRET_STONES);

  // 30 Gem-Named Super Runes (stackable passive relics — after collecting all 30, duplicates multiply bonuses!)
  const SUPER_GEMS = {
    amber:         { gem: 'Amber',         color: '#fb923c', sprite: 'gem_amber',      tint: '',                                          role: 'Echo Trigger',    desc: 'Beat 5 echoes Beat 1 Attack/Block/Doom at 50% per copy.' },
    diamond:       { gem: 'Diamond',       color: '#f8fafc', sprite: 'gem_diamond',    tint: '',                                          role: 'Opening Burst',   desc: 'Beat 1 gains +8 ATK & +8 Block per copy every cycle.' },
    turquoise:     { gem: 'Turquoise',     color: '#2dd4bf', sprite: 'gem_turquoise',  tint: '',                                          role: 'Closing Strike',  desc: 'Beat 5 gains +16 ATK & +8 Block per copy every cycle.' },
    pearl:         { gem: 'Pearl',         color: '#f1f5f9', sprite: 'gem_pearl',      tint: '',                                          role: 'Pure Opening',    desc: 'Combat start (Cycle 1 Beat 1) grants +8 Block & +8 HP per copy.' },
    sunstone:      { gem: 'Sunstone',      color: '#f97316', sprite: 'gem_ruby',       tint: 'hue-rotate(20deg) saturate(140%)',          role: 'Ruby Amplifier',  desc: 'Every Ruby main beat deals +6 ATK per copy.' },
    moonstone:     { gem: 'Moonstone',     color: '#bae6fd', sprite: 'gem_sapphire',   tint: 'hue-rotate(-15deg) brightness(122%)',       role: 'Sapphire Ward',   desc: 'Every Sapphire main beat grants +6 Block per copy.' },
    amethyst:      { gem: 'Amethyst',      color: '#c084fc', sprite: 'gem_onyx',       tint: 'hue-rotate(-12deg) brightness(112%)',       role: 'Onyx Curse',      desc: 'Every Onyx main beat inflicts +1 Doom per copy.' },
    peridot:       { gem: 'Peridot',       color: '#a3e635', sprite: 'gem_emerald',    tint: 'hue-rotate(-30deg) brightness(115%)',       role: 'Verdant Mend',    desc: 'Whenever a rune heals you in combat, heal +4 extra HP per copy.' },
    citrine:       { gem: 'Citrine',       color: '#facc15', sprite: 'gem_amber',      tint: 'hue-rotate(15deg) brightness(118%)',        role: 'Solar Tithe',     desc: 'Start of fight +2 Coins & Beat 3 gains +4 ATK per copy.' },
    topaz:         { gem: 'Topaz',         color: '#fbbf24', sprite: 'gem_diamond',    tint: 'hue-rotate(30deg) saturate(135%)',          role: 'Shield Piercer',  desc: 'All attacks gain +2 Pierce vs Enemy Block per copy.' },
    garnet:        { gem: 'Garnet',        color: '#dc2626', sprite: 'gem_ruby',       tint: 'hue-rotate(-12deg) saturate(125%)',         role: 'Blood Thorns',    desc: 'Every beat gains +4 Thorns reflection per copy.' },
    aquamarine:    { gem: 'Aquamarine',    color: '#67e8f9', sprite: 'gem_turquoise',  tint: 'hue-rotate(-18deg) brightness(115%)',       role: 'Tidal Shield',    desc: 'Every beat grants +6 Temp Block per copy.' },
    tourmaline:    { gem: 'Tourmaline',    color: '#f472b6', sprite: 'gem_ruby',       tint: 'hue-rotate(310deg) saturate(130%)',         role: 'Beat 2 Surge',    desc: 'Beat 2 gains +10 ATK & +6 Block per copy every cycle.' },
    tanzanite:     { gem: 'Tanzanite',     color: '#818cf8', sprite: 'gem_sapphire',   tint: 'hue-rotate(42deg) saturate(130%)',          role: 'Beat 3 Hex',      desc: 'Beat 3 inflicts +3 Doom & cleanses -1 Self-Doom per copy.' },
    morganite:     { gem: 'Morganite',     color: '#fda4af', sprite: 'gem_pearl',      tint: 'hue-rotate(320deg) saturate(180%)',         role: 'Beat 4 Balm',     desc: 'Beat 4 grants +8 HP & +8 Block per copy every cycle.' },
    alexandrite:   { gem: 'Alexandrite',   color: '#e879f9', sprite: 'gem_opal',       tint: 'hue-rotate(60deg) saturate(135%)',          role: 'Dual Tempo',      desc: 'Even beats gain +8 ATK; odd beats gain +8 Block per copy.' },
    spinel:        { gem: 'Spinel',        color: '#fb7185', sprite: 'gem_ruby',       tint: 'hue-rotate(340deg) brightness(110%)',       role: 'Cycle Rage',      desc: 'From Cycle 2 onward, gain +12 ATK every beat per copy.' },
    zircon:        { gem: 'Zircon',        color: '#94a3b8', sprite: 'gem_chrome',     tint: 'brightness(112%)',                          role: 'Disarming Gleam', desc: 'Weakens Enemy attacks by -2 ATK every beat per copy.' },
    lapis:         { gem: 'Lapis',         color: '#2563eb', sprite: 'gem_sapphire',   tint: 'hue-rotate(15deg) saturate(140%)',          role: 'Citadel Start',   desc: 'Begin every combat with +16 starting Block per copy.' },
    malachite:     { gem: 'Malachite',     color: '#10b981', sprite: 'gem_jade',       tint: 'hue-rotate(10deg) saturate(125%)',          role: 'Purifying Vein',  desc: 'Cleanses -1 Self-Doom at the end of every beat per copy.' },
    fluorite:      { gem: 'Fluorite',      color: '#a78bfa', sprite: 'gem_opal',       tint: 'hue-rotate(120deg) saturate(135%)',         role: 'Sub-Slot Boost',  desc: 'Whenever a companion +SLOT triggers, gain +8 ATK & +8 Blk per copy.' },
    kunzite:       { gem: 'Kunzite',       color: '#f0abfc', sprite: 'gem_diamond',    tint: 'hue-rotate(285deg) saturate(140%)',         role: 'Synergy Prism',   desc: 'Whenever a Synergy bonus triggers in combat, gain +8 HP & +8 ATK per copy.' },
    azurite:       { gem: 'Azurite',       color: '#38bdf8', sprite: 'gem_sapphire',   tint: 'hue-rotate(-10deg) contrast(115%)',         role: 'Counter Stance',  desc: 'Whenever an Enemy blocks, gain +6 Block & +6 ATK per copy.' },
    heliodor:      { gem: 'Heliodor',      color: '#fde047', sprite: 'gem_sec_amber',  tint: 'hue-rotate(18deg) brightness(115%)',        role: 'Blight Punisher', desc: 'When Enemy has >=5 Doom, deal +12 bonus ATK per copy.' },
    pyrite:        { gem: 'Pyrite',        color: '#eab308', sprite: 'gem_amber',      tint: 'hue-rotate(25deg) contrast(115%)',          role: "Fool's Bounty",   desc: 'Earn +2 bonus Coins after every fight victory per copy.' },
    tigereye:      { gem: 'Tiger Eye',     color: '#d97706', sprite: 'gem_amber',      tint: 'hue-rotate(-12deg) contrast(120%)',         role: 'Exposed Crit',    desc: 'Attacking an unblocked Enemy deals +10 bonus DMG per copy.' },
    aventurine:    { gem: 'Aventurine',    color: '#34d399', sprite: 'gem_emerald',    tint: 'hue-rotate(22deg) brightness(110%)',        role: 'Lucky Cycle',     desc: 'Beat 1 of every cycle heals +6 HP & +1 Coin per copy.' },
    beryl:         { gem: 'Beryl',         color: '#60a5fa', sprite: 'gem_turquoise',  tint: 'hue-rotate(30deg) saturate(120%)',          role: 'Percent Shred',   desc: 'Every attack beat adds +2% of Enemy Current HP per copy.' },
    rhodochrosite: { gem: 'Rhodochrosite', color: '#f43f5e', sprite: 'gem_bloodstone', tint: 'hue-rotate(-20deg) brightness(115%)',       role: 'Secret Amplifier',desc: 'Every Secret Stone activation grants +30 ATK & +30 Blk per copy.' },
    larimar:       { gem: 'Larimar',       color: '#38bdf8', sprite: 'gem_pearl',      tint: 'hue-rotate(175deg) saturate(210%)',         role: 'Serene Tide',     desc: 'Beat 5 heals +6 HP & Campfire restores extra +6% Max HP per copy.' },
  };
  const SUPER_KEYS = Object.keys(SUPER_GEMS);

  // Core 3 Runes (Ruby, Sapphire, Onyx) — upgraded continuously across the run
  const CORE_STARTER_DEFS = {
    A: { type: 'A', name: 'Ruby', atk: 16, fx: 'flip_fire', desc: 'Deal 16 DMG' },
    B: { type: 'B', name: 'Sapphire', blk: 10, fx: 'ice_shield', desc: 'Gain 10 Block' },
    C: { type: 'C', name: 'Onyx', doom: 1, fx: 'void_nova', desc: '+1 Doom' },
  };

  // Star-scaled upgrade tiers [1★, 2★, 3★, 4★, 5★ Boss]; floor bonus scales flat stats deeper in the dungeon
  const UPGRADE_POOL = {
    A: [
      { id: 'r_atk', minStar: 1, weight: 18, tiers: [{ atk: 4 }, { atk: 7 }, { atk: 11 }, { atk: 16 }, { atk: 24 }] },
      { id: 'r_cinder', minStar: 1, weight: 9, tiers: [{ atk: 2, doom: 1 }, { atk: 4, doom: 1 }, { atk: 7, doom: 1 }, { atk: 10, doom: 2 }, { atk: 15, doom: 2 }] },
      { id: 'r_lifesteal', minStar: 1, weight: 9, tiers: [{ lifesteal: 1 }, { lifesteal: 2 }, { lifesteal: 4 }, { lifesteal: 6 }, { lifesteal: 9 }] },
      { id: 'r_pierce', minStar: 1, weight: 9, tiers: [{ atk: 2, pierce: 3 }, { atk: 4, pierce: 5 }, { atk: 7, pierce: 8 }, { atk: 10, pierce: 12 }, { atk: 15, pierce: 18 }] },
      { id: 'r_syn_sapphire', minStar: 1, weight: 10, tiers: [{ condFollow: { type: 'B', atk: 5 } }, { condFollow: { type: 'B', atk: 8 } }, { condFollow: { type: 'B', atk: 13 } }, { condFollow: { type: 'B', atk: 19 } }, { condFollow: { type: 'B', atk: 27 } }] },
      { id: 'r_syn_onyx', minStar: 1, weight: 9, tiers: [{ condFollow: { type: 'C', atk: 5 } }, { condFollow: { type: 'C', atk: 8 } }, { condFollow: { type: 'C', atk: 13 } }, { condFollow: { type: 'C', atk: 19 } }, { condFollow: { type: 'C', atk: 27 } }] },
      { id: 'r_syn_ruby', minStar: 2, weight: 8, tiers: [{}, { condFollow: { type: 'A', atk: 7 } }, { condFollow: { type: 'A', atk: 12 } }, { condFollow: { type: 'A', atk: 18 } }, { condFollow: { type: 'A', atk: 25 } }] },
      { id: 'r_vs_blk', minStar: 1, weight: 8, tiers: [{ condType: 'blk', condAtk: 6 }, { condType: 'blk', condAtk: 10 }, { condType: 'blk', condAtk: 15 }, { condType: 'blk', condAtk: 22 }, { condType: 'blk', condAtk: 32 }] },
      { id: 'r_vs_atk', minStar: 2, weight: 7, tiers: [{}, { condType: 'atk', condAtk: 10 }, { condType: 'atk', condAtk: 15 }, { condType: 'atk', condAtk: 22 }, { condType: 'atk', condAtk: 32 }] },
      { id: 'r_heal', minStar: 1, weight: 8, tiers: [{ atk: 2, heal: 1 }, { atk: 4, heal: 2 }, { atk: 7, heal: 4 }, { atk: 10, heal: 6 }, { atk: 15, heal: 8 }] },
      { id: 'r_gold', minStar: 1, weight: 7, tiers: [{ atk: 3, gold: 1, goldCap: 2 }, { atk: 5, gold: 1, goldCap: 3 }, { atk: 8, gold: 2, goldCap: 3 }, { atk: 12, gold: 2, goldCap: 4 }, { atk: 18, gold: 3, goldCap: 5 }] },
      { id: 'r_maxhp', minStar: 2, weight: 7, tiers: [{}, { atk: 4, immediateMaxHp: 2 }, { atk: 7, immediateMaxHp: 4 }, { atk: 11, immediateMaxHp: 6 }, { atk: 16, immediateMaxHp: 8 }] },
      { id: 'r_veteran', minStar: 2, weight: 6, tiers: [{}, { perBattleAtk: 2 }, { perBattleAtk: 3 }, { perBattleAtk: 4 }, { perBattleAtk: 6 }] },
      { id: 'r_grow', minStar: 2, weight: 5, tiers: [{}, { growAtkPerUse: 1 }, { growAtkPerUse: 1, atk: 3 }, { growAtkPerUse: 2 }, { growAtkPerUse: 3 }] },
      { id: 'r_enraged', minStar: 3, weight: 5, tiers: [{}, {}, { atk: 5, doom: 1, enragedBeats: 1 }, { atk: 8, doom: 1, enragedBeats: 2 }, { atk: 12, doom: 2, enragedBeats: 2 }] },
      { id: 'r_pct', minStar: 3, weight: 4.5, tiers: [{}, {}, { pctHp: 5 }, { pctHp: 8 }, { pctHp: 13 }] },
      { id: 'r_pact', minStar: 2, weight: 5, tiers: [{}, { atk: 12, doom: 1, selfDoom: 1 }, { atk: 18, doom: 1, selfDoom: 1 }, { atk: 26, doom: 2, selfDoom: 2 }, { atk: 36, doom: 2, selfDoom: 2 }] },
      { id: 'r_cleanse', minStar: 2, weight: 5, tiers: [{}, { atk: 4, cleanseDoom: 1 }, { atk: 7, cleanseDoom: 1, cleanseErosion: 1 }, { atk: 11, cleanseDoom: 2, cleanseErosion: 1 }, { atk: 16, cleanseDoom: 2, cleanseErosion: 2 }] },
      { id: 'r_subslot', minStar: 3, weight: 2.8, noDuplicateSlot: true, tiers: [{}, {}, { atk: 4, extraSlot: true }, { atk: 7, extraSlot: true }, { atk: 11, extraSlot: true }] },
      { id: 'r_replay', minStar: 4, weight: 1.5, skipIfConfounding: true, tiers: [{}, {}, {}, { addReplay: 1 }, { atk: 8, addReplay: 1 }] },
    ],
    B: [
      { id: 's_blk', minStar: 1, weight: 18, tiers: [{ blk: 2 }, { blk: 3 }, { blk: 5 }, { blk: 8 }, { blk: 12 }] },
      { id: 's_temp', minStar: 1, weight: 10, tiers: [{ tempBlk: 3 }, { tempBlk: 5 }, { tempBlk: 8 }, { tempBlk: 12 }, { tempBlk: 17 }] },
      { id: 's_thorns', minStar: 1, weight: 9, tiers: [{ blk: 1, thorns: 2 }, { blk: 2, thorns: 3 }, { blk: 3, thorns: 4 }, { blk: 5, thorns: 6 }, { blk: 7, thorns: 9 }] },
      { id: 's_syn_ruby', minStar: 1, weight: 10, tiers: [{ condFollow: { type: 'A', blk: 3 } }, { condFollow: { type: 'A', blk: 5 } }, { condFollow: { type: 'A', blk: 7 } }, { condFollow: { type: 'A', blk: 11 } }, { condFollow: { type: 'A', blk: 16 } }] },
      { id: 's_syn_onyx', minStar: 1, weight: 9, tiers: [{ condFollow: { type: 'C', blk: 3 } }, { condFollow: { type: 'C', blk: 5 } }, { condFollow: { type: 'C', blk: 7 } }, { condFollow: { type: 'C', blk: 11 } }, { condFollow: { type: 'C', blk: 16 } }] },
      { id: 's_syn_sapphire', minStar: 2, weight: 8, tiers: [{}, { condFollow: { type: 'B', blk: 4 } }, { condFollow: { type: 'B', blk: 7 } }, { condFollow: { type: 'B', blk: 10 } }, { condFollow: { type: 'B', blk: 15 } }] },
      { id: 's_vs_atk', minStar: 1, weight: 9, tiers: [{ condType: 'atk', condBlk: 3 }, { condType: 'atk', condBlk: 5 }, { condType: 'atk', condBlk: 8 }, { condType: 'atk', condBlk: 12 }, { condType: 'atk', condBlk: 17 }] },
      { id: 's_slam', minStar: 2, weight: 6.5, tiers: [{}, { blk: 2, blockToAtk: 0.2 }, { blk: 3, blockToAtk: 0.3 }, { blk: 4, blockToAtk: 0.45 }, { blk: 6, blockToAtk: 0.65 }] },
      { id: 's_cleanse', minStar: 1, weight: 9, tiers: [{ blk: 1, cleanseDoom: 1 }, { blk: 2, cleanseDoom: 1, cleanseErosion: 1 }, { blk: 4, cleanseDoom: 1, cleanseErosion: 1 }, { blk: 6, cleanseDoom: 2, cleanseErosion: 1 }, { blk: 8, cleanseDoom: 2, cleanseErosion: 2 }] },
      { id: 's_heal', minStar: 1, weight: 9, tiers: [{ blk: 1, heal: 1 }, { blk: 2, heal: 2 }, { blk: 3, heal: 4 }, { blk: 4, heal: 6 }, { blk: 6, heal: 8 }] },
      { id: 's_maxhp', minStar: 1, weight: 7, tiers: [{ blk: 1, immediateMaxHp: 1 }, { blk: 2, immediateMaxHp: 2 }, { blk: 3, immediateMaxHp: 3 }, { blk: 4, immediateMaxHp: 5 }, { blk: 6, immediateMaxHp: 7 }] },
      { id: 's_gold', minStar: 2, weight: 6, tiers: [{}, { blk: 2, gold: 1, goldCap: 2 }, { blk: 3, gold: 1, goldCap: 3 }, { blk: 5, gold: 2, goldCap: 4 }, { blk: 7, gold: 2, goldCap: 4 }] },
      { id: 's_vital4', minStar: 2, weight: 4.5, noDuplicateVital: true, tiers: [{}, { blk: 2, vitalMaxHpStarsGte: 4 }, { blk: 4, vitalMaxHpStarsGte: 4 }, { blk: 6, vitalMaxHpStarsGte: 4 }, { blk: 8, vitalMaxHpStarsGte: 4 }] },
      { id: 's_veteran', minStar: 2, weight: 6, tiers: [{}, { perBattleBlk: 1 }, { perBattleBlk: 1, blk: 2 }, { perBattleBlk: 2 }, { perBattleBlk: 3 }] },
      { id: 's_grow', minStar: 3, weight: 5, tiers: [{}, {}, { growBlkPerUse: 1 }, { growBlkPerUse: 1, blk: 2 }, { growBlkPerUse: 2 }] },
      { id: 's_calm', minStar: 3, weight: 5, tiers: [{}, {}, { blk: 2, calmBeats: 1 }, { blk: 4, calmBeats: 1 }, { blk: 6, calmBeats: 2 }] },
      { id: 's_weaken', minStar: 2, weight: 6, tiers: [{}, { blk: 2, weakenAtk: 2 }, { blk: 3, weakenAtk: 3 }, { blk: 5, weakenAtk: 5 }, { blk: 7, weakenAtk: 7 }] },
      { id: 's_subslot', minStar: 3, weight: 2.8, noDuplicateSlot: true, tiers: [{}, {}, { blk: 2, extraSlot: true }, { blk: 4, extraSlot: true }, { blk: 6, extraSlot: true }] },
      { id: 's_intangible', minStar: 4, weight: 1.6, skipIfConfounding: true, tiers: [{}, {}, {}, { intangibleOnce: 1, confounding: true }, { blk: 5, intangibleOnce: 1, confounding: true }] },
      { id: 's_replay', minStar: 4, weight: 1.4, skipIfConfounding: true, tiers: [{}, {}, {}, { addReplay: 1 }, { blk: 4, addReplay: 1 }] },
    ],
    C: [
      { id: 'o_doom', minStar: 1, weight: 18, tiers: [{ doom: 1, atk: 2 }, { doom: 2 }, { doom: 3 }, { doom: 4 }, { doom: 6 }] },
      { id: 'o_erosion', minStar: 1, weight: 11, tiers: [{ erosion: 1, doom: 1 }, { erosion: 2, doom: 1 }, { erosion: 3, doom: 1 }, { erosion: 4, doom: 2 }, { erosion: 6, doom: 2 }] },
      { id: 'o_weaken', minStar: 1, weight: 9, tiers: [{ doom: 1, weakenAtk: 3 }, { doom: 1, weakenAtk: 5 }, { doom: 2, weakenAtk: 7 }, { doom: 3, weakenAtk: 10 }, { doom: 4, weakenAtk: 14 }] },
      { id: 'o_syn_ruby', minStar: 1, weight: 10, tiers: [{ condFollow: { type: 'A', doom: 2 } }, { condFollow: { type: 'A', doom: 2, erosion: 1 } }, { condFollow: { type: 'A', doom: 3, erosion: 1 } }, { condFollow: { type: 'A', doom: 4, erosion: 2 } }, { condFollow: { type: 'A', doom: 6, erosion: 2 } }] },
      { id: 'o_syn_sapphire', minStar: 1, weight: 9, tiers: [{ condFollow: { type: 'B', doom: 1, erosion: 1 } }, { condFollow: { type: 'B', doom: 2, erosion: 1 } }, { condFollow: { type: 'B', doom: 3, erosion: 1 } }, { condFollow: { type: 'B', doom: 4, erosion: 2 } }, { condFollow: { type: 'B', doom: 5, erosion: 3 } }] },
      { id: 'o_syn_onyx', minStar: 2, weight: 8, tiers: [{}, { condFollow: { type: 'C', doom: 2 } }, { condFollow: { type: 'C', doom: 3 } }, { condFollow: { type: 'C', doom: 5 } }, { condFollow: { type: 'C', doom: 7 } }] },
      { id: 'o_shadow_atk', minStar: 1, weight: 8, tiers: [{ atk: 5, doom: 1 }, { atk: 9, doom: 1 }, { atk: 14, doom: 2 }, { atk: 20, doom: 2 }, { atk: 28, doom: 3 }] },
      { id: 'o_vs_healdoom', minStar: 1, weight: 8, tiers: [{ condType: 'healOrDoom', condDoom: 2 }, { condType: 'healOrDoom', condDoom: 3 }, { condType: 'healOrDoom', condDoom: 5 }, { condType: 'healOrDoom', condDoom: 7 }, { condType: 'healOrDoom', condDoom: 10 }] },
      { id: 'o_interrupt', minStar: 2, weight: 6, tiers: [{}, { doom: 1, atkIfEnemyDoomLt: { threshold: 4, atk: 10 } }, { doom: 1, atkIfEnemyDoomLt: { threshold: 5, atk: 16 } }, { doom: 2, atkIfEnemyDoomLt: { threshold: 6, atk: 24 } }, { doom: 2, atkIfEnemyDoomLt: { threshold: 8, atk: 34 } }] },
      { id: 'o_pact', minStar: 1, weight: 7, tiers: [{ doom: 3, selfDoom: 1 }, { doom: 4, selfDoom: 1 }, { doom: 6, selfDoom: 1 }, { doom: 8, selfDoom: 2 }, { doom: 11, selfDoom: 2 }] },
      { id: 'o_purge', minStar: 1, weight: 9, tiers: [{ doom: 1, cleanseDoom: 1 }, { doom: 1, cleanseDoom: 1, cleanseErosion: 1 }, { doom: 2, cleanseDoom: 2, cleanseErosion: 1 }, { doom: 2, cleanseDoom: 2, cleanseErosion: 2 }, { doom: 3, cleanseDoom: 3, cleanseErosion: 3 }] },
      { id: 'o_heal', minStar: 1, weight: 8, tiers: [{ doom: 1, heal: 3 }, { doom: 1, heal: 5 }, { doom: 2, heal: 7 }, { doom: 3, heal: 10 }, { doom: 4, heal: 14 }] },
      { id: 'o_gold', minStar: 1, weight: 7, tiers: [{ doom: 1, gold: 1, goldCap: 2 }, { doom: 1, gold: 1, goldCap: 3 }, { doom: 2, gold: 2, goldCap: 4 }, { doom: 3, gold: 2, goldCap: 5 }, { doom: 4, gold: 3, goldCap: 5 }] },
      { id: 'o_maxhp', minStar: 2, weight: 7, tiers: [{}, { doom: 2, immediateMaxHp: 3 }, { doom: 2, immediateMaxHp: 5 }, { doom: 3, immediateMaxHp: 8 }, { doom: 4, immediateMaxHp: 11 }] },
      { id: 'o_leech', minStar: 2, weight: 6, tiers: [{}, { doom: 1, lifesteal: 4 }, { doom: 2, lifesteal: 6 }, { doom: 3, lifesteal: 9 }, { doom: 4, lifesteal: 13 }] },
      { id: 'o_grow', minStar: 3, weight: 5, tiers: [{}, {}, { growDoomPerUse: 1, doom: 1 }, { growDoomPerUse: 1, doom: 2, erosion: 1 }, { growDoomPerUse: 2, doom: 2 }] },
      { id: 'o_pct', minStar: 3, weight: 4.5, tiers: [{}, {}, { doom: 1, pctHp: 6 }, { doom: 2, pctHp: 10 }, { doom: 3, pctHp: 15 }] },
      { id: 'o_doubledoom', minStar: 5, weight: 3, tiers: [{}, {}, {}, {}, { doubleEnemyDoom: true, doom: 3 }] },
      { id: 'o_subslot', minStar: 3, weight: 2.8, noDuplicateSlot: true, tiers: [{}, {}, { doom: 2, extraSlot: true }, { doom: 3, extraSlot: true }, { doom: 4, extraSlot: true }] },
      { id: 'o_replay', minStar: 4, weight: 1.4, skipIfConfounding: true, tiers: [{}, {}, {}, { addReplay: 1 }, { doom: 2, addReplay: 1 }] },
    ],
  };

  // Backwards-compatible placeholder catalog for any external helper queries
  const RUNE_CATALOG = {
    A: { Starter: [CORE_STARTER_DEFS.A] },
    B: { Starter: [CORE_STARTER_DEFS.B] },
    C: { Starter: [CORE_STARTER_DEFS.C] },
  };

  let nextRuneUid = 1;
  let nextRuneSeq = 1;
  let activeBattleHook = null;

  function makeRuneInstance(def) {
    return {
      uid: `rune_${nextRuneUid++}`,
      acquiredSeq: nextRuneSeq++,
      loaned: false,
      ...def,
    };
  }

  function getGemMeta(type) {
    if (GEM_META[type]) return GEM_META[type];
    if (SECRET_STONES[type]) {
      const s = SECRET_STONES[type];
      return {
        key: s.key,
        gem: s.name,
        color: s.color,
        sprite: s.sprite,
        tint: s.tint || '',
        role: s.role,
        slotHex: s.slotHex,
        isSecret: true,
      };
    }
    return GEM_META.A;
  }

  function getRelicCopies(relics, key) {
    if (!relics || !relics[key]) return 0;
    return relics[key] === true ? 1 : Math.max(0, Number(relics[key]) || 0);
  }

  function isSecretType(type) {
    return Boolean(type && SECRET_STONES[type]);
  }

  function isParadigmRune(rune) {
    return Boolean(rune && (rune.paradigm || rune.isSecret || isSecretType(rune.type)));
  }

  function isConfoundingRune(rune) {
    return Boolean(rune && rune.confounding);
  }

  function buildRuneDesc(r) {
    if (!r) return '';
    if (r.isSecret || isSecretType(r.type)) return r.desc || '';
    const parts = [];
    if (r.atk) parts.push(`Deal ${r.atk} DMG`);
    if (r.lifesteal) parts.push(`Lifesteal ${r.lifesteal}`);
    if (r.pierce) parts.push(`+${r.pierce} Pierce vs Block`);
    if (r.pctHp) parts.push(`+${r.pctHp}% Enemy Current HP DMG`);
    if (r.blk) parts.push(`Gain ${r.blk} Block`);
    if (r.tempBlk) parts.push(`+${r.tempBlk} Temp Block`);
    if (r.thorns) parts.push(`Reflect ${r.thorns} DMG`);
    if (r.blockToAtk) parts.push(`Slam ${Math.round(r.blockToAtk * 100)}% Block as DMG`);
    if (r.doom) parts.push(`+${r.doom} Doom`);
    if (r.doubleEnemyDoom) parts.push(`Double Enemy Doom`);
    if (r.erosion) parts.push(`+${r.erosion} Erosion`);
    if (r.weakenAtk) parts.push(`-${r.weakenAtk} Enemy ATK this beat`);
    if (r.heal) parts.push(`Heal ${r.heal} HP`);
    if (r.gold) parts.push(`+${r.gold} Coins${r.goldCap ? ` (max ${r.goldCap}/fight)` : ''}`);
    if (r.vitalMaxHpStarsGte) parts.push(`+1 Max HP (1/fight vs ${r.vitalMaxHpStarsGte}★+)`);
    if (r.cleanseDoom) parts.push(`Cleanse ${r.cleanseDoom} Self-Doom`);
    if (r.cleanseErosion) parts.push(`Cleanse ${r.cleanseErosion} Self-Erosion`);
    if (r.selfDoom) parts.push(`+${r.selfDoom} Self-Doom`);
    if (r.perBattleAtk) parts.push(`+${r.perBattleAtk}× Battles Faced DMG`);
    if (r.perBattleBlk) parts.push(`+${r.perBattleBlk}× Battles Faced Block`);
    if (r.growAtkPerUse) parts.push(`Permanently +${r.growAtkPerUse} ATK per trigger`);
    if (r.growBlkPerUse) parts.push(`Permanently +${r.growBlkPerUse} Block per trigger`);
    if (r.growDoomPerUse) parts.push(`Permanently +${r.growDoomPerUse} Doom per trigger`);
    if (r.growHealPerUse) parts.push(`Permanently +${r.growHealPerUse} Heal per trigger`);
    if (r.enragedForever) parts.push(`Enraged permanently`);
    else if (r.enragedBeats) parts.push(`Enraged ${r.enragedBeats} beat(s)`);
    if (r.calmForever) parts.push(`Calm permanently`);
    else if (r.calmBeats) parts.push(`Calm ${r.calmBeats} beat(s)`);
    if (r.intangibleOnce) parts.push(`Intangible ${r.intangibleOnce} beat (1/fight)`);
    if (r.intangibleBeats) parts.push(`Intangible ${r.intangibleBeats} beat(s)`);
    const follows = Array.isArray(r.condFollows) ? r.condFollows : (r.condFollow ? [r.condFollow] : []);
    for (const f of follows) {
      const gName = getGemMeta(f.type).gem;
      const eff = [];
      if (f.atk) eff.push(`+${f.atk} DMG`);
      if (f.blk) eff.push(`+${f.blk} Block`);
      if (f.thorns) eff.push(`Reflect ${f.thorns}`);
      if (f.doom) eff.push(`+${f.doom} Doom`);
      if (f.erosion) eff.push(`+${f.erosion} Erosion`);
      if (eff.length) parts.push(`${gName} Synergy: ${eff.join(' & ')}`);
    }
    const condList = Array.isArray(r.conds) ? r.conds : (r.condType ? [r] : []);
    for (const c of condList) {
      const label = c.condType === 'atk' ? 'Enemy attacks' : c.condType === 'blk' ? 'Enemy blocks' : c.condType === 'healOrDoom' ? 'Enemy heals/dooms' : 'Enemy rests';
      const eff = [];
      if (c.condAtk) eff.push(`+${c.condAtk} DMG`);
      if (c.condBlk) eff.push(`+${c.condBlk} Block`);
      if (c.condDoom) eff.push(`+${c.condDoom} Doom`);
      if (c.condEnragedBeats) eff.push(`Enraged ${c.condEnragedBeats}`);
      if (eff.length) parts.push(`If ${label}: ${eff.join(' & ')}`);
    }
    if (r.atkIfEnemyDoomLt) {
      parts.push(`If Enemy Doom < ${r.atkIfEnemyDoomLt.threshold}: +${r.atkIfEnemyDoomLt.atk} DMG`);
    }
    if (r.extraSlot) parts.push(`+1 Sub-Slot`);
    if (r.confounding) parts.push(`Confounding`);
    if (r.honedCount > 0) parts.push(`Honed +${r.honedCount}`);
    r.desc = parts.join(' · ') || 'Base Rune';
    return r.desc;
  }

  function formatUpgradeEffectText(eff, runeType = 'A') {
    if (!eff) return '';
    const bits = [];
    if (eff.atk) bits.push(`+${eff.atk} DMG`);
    if (eff.lifesteal) bits.push(`+${eff.lifesteal} Lifesteal`);
    if (eff.pierce) bits.push(`+${eff.pierce} Pierce`);
    if (eff.pctHp) bits.push(`+${eff.pctHp}% Enemy Current HP DMG`);
    if (eff.blk) bits.push(`+${eff.blk} Block`);
    if (eff.tempBlk) bits.push(`+${eff.tempBlk} Temp Block`);
    if (eff.thorns) bits.push(`+${eff.thorns} Reflect`);
    if (eff.blockToAtk) bits.push(`+${Math.round(eff.blockToAtk * 100)}% Block as DMG`);
    if (eff.doom) bits.push(`+${eff.doom} Doom`);
    if (eff.doubleEnemyDoom) bits.push(`Double Enemy Doom`);
    if (eff.erosion) bits.push(`+${eff.erosion} Erosion`);
    if (eff.weakenAtk) bits.push(`-${eff.weakenAtk} Enemy ATK`);
    if (eff.heal) bits.push(`+${eff.heal} Heal`);
    if (eff.gold) bits.push(`+${eff.gold} Coins (max ${eff.goldCap || 4}/fight)`);
    if (eff.immediateMaxHp) bits.push(`+${eff.immediateMaxHp} Max HP`);
    if (eff.vitalMaxHpStarsGte) bits.push(`+1 Max HP (1/fight vs 4★+)`);
    if (eff.cleanseDoom) bits.push(`Cleanse ${eff.cleanseDoom} Self-Doom`);
    if (eff.cleanseErosion) bits.push(`Cleanse ${eff.cleanseErosion} Self-Erosion`);
    if (eff.selfDoom) bits.push(`+${eff.selfDoom} Self-Doom`);
    if (eff.perBattleAtk) bits.push(`+${eff.perBattleAtk}× Battles Faced DMG`);
    if (eff.perBattleBlk) bits.push(`+${eff.perBattleBlk}× Battles Faced Block`);
    if (eff.growAtkPerUse) bits.push(`↗ +${eff.growAtkPerUse} ATK per trigger`);
    if (eff.growBlkPerUse) bits.push(`↗ +${eff.growBlkPerUse} Block per trigger`);
    if (eff.growDoomPerUse) bits.push(`↗ +${eff.growDoomPerUse} Doom per trigger`);
    if (eff.enragedBeats) bits.push(`Enraged ${eff.enragedBeats} beat(s)`);
    if (eff.calmBeats) bits.push(`Calm ${eff.calmBeats} beat(s)`);
    if (eff.condFollow) {
      const f = eff.condFollow;
      const gn = getGemMeta(f.type).gem;
      const fe = [];
      if (f.atk) fe.push(`+${f.atk} DMG`);
      if (f.blk) fe.push(`+${f.blk} Block`);
      if (f.doom) fe.push(`+${f.doom} Doom`);
      if (f.erosion) fe.push(`+${f.erosion} Erosion`);
      bits.push(`${gn} Synergy: ${fe.join(' & ')}`);
    }
    if (eff.condType) {
      const lbl = eff.condType === 'atk' ? 'Enemy attacks' : eff.condType === 'blk' ? 'Enemy blocks' : 'Enemy heals/dooms';
      const ce = [];
      if (eff.condAtk) ce.push(`+${eff.condAtk} DMG`);
      if (eff.condBlk) ce.push(`+${eff.condBlk} Block`);
      if (eff.condDoom) ce.push(`+${eff.condDoom} Doom`);
      bits.push(`If ${lbl}: ${ce.join(' & ')}`);
    }
    if (eff.atkIfEnemyDoomLt) {
      bits.push(`If Enemy <${eff.atkIfEnemyDoomLt.threshold} Doom: +${eff.atkIfEnemyDoomLt.atk} DMG`);
    }
    if (eff.extraSlot) bits.push(`+1 Sub-Slot`);
    if (eff.addReplay) bits.push(`⚡ +${eff.addReplay}× Replay`);
    if (eff.intangibleOnce) bits.push(`Intangible 1 beat (1/fight · Confounding: disables Hone & ×Mult!)`);
    return bits.join(' · ') || `+1 ${getGemMeta(runeType).gem}`;
  }

  function applyHoneToRuneObject(r, times = 1, slotHint = null, mutateName = true) {
    if (!r || times <= 0 || isConfoundingRune(r)) return;
    const t = slotHint || r.type;
    for (let k = 0; k < times; k++) {
      r.honedCount = (r.honedCount || 0) + 1;
      let buffed = false;
      if (r.atk) { r.atk += 1; buffed = true; }
      if (r.blk) { r.blk += 1; buffed = true; }
      if (r.tempBlk) { r.tempBlk += 1; buffed = true; }
      if (r.thorns) { r.thorns += 1; buffed = true; }
      if (r.pierce) { r.pierce += 1; buffed = true; }
      if (r.condAtk) { r.condAtk += 1; buffed = true; }
      if (r.condBlk) { r.condBlk += 1; buffed = true; }
      if (r.condDoom) { r.condDoom += 1; buffed = true; }
      if (Array.isArray(r.conds)) {
        r.conds = r.conds.map((c) => {
          const nc = { ...c };
          if (nc.condAtk) nc.condAtk += 1;
          if (nc.condBlk) nc.condBlk += 1;
          if (nc.condDoom) nc.condDoom += 1;
          return nc;
        });
        if (r.conds.length) buffed = true;
      }
      const bumpFollow = (f) => {
        const nf = { ...f };
        if (nf.atk) nf.atk += 1;
        if (nf.blk) nf.blk += 1;
        if (nf.thorns) nf.thorns += 1;
        if (nf.doom) nf.doom += 1;
        if (nf.erosion) nf.erosion += 1;
        return nf;
      };
      if (r.condFollow) {
        r.condFollow = bumpFollow(r.condFollow);
        buffed = true;
      }
      if (Array.isArray(r.condFollows)) {
        r.condFollows = r.condFollows.map(bumpFollow);
        if (r.condFollows.length) buffed = true;
      }
      if (r.atkIfEnemyDoomLt) {
        r.atkIfEnemyDoomLt = { ...r.atkIfEnemyDoomLt, atk: (r.atkIfEnemyDoomLt.atk || 0) + 1 };
        buffed = true;
      }
      if (r.bonusAtkIfNoSelfDoom) { r.bonusAtkIfNoSelfDoom += 1; buffed = true; }
      if (r.lifesteal) { r.lifesteal += 1; buffed = true; }
      if (r.erosion) { r.erosion += 1; buffed = true; }
      if (r.cleanseErosion) { r.cleanseErosion += 1; buffed = true; }
      if (r.pctHp) { r.pctHp += 3; buffed = true; }
      if (r.doom) { r.doom += 1; buffed = true; }
      if (r.heal) { r.heal += 1; buffed = true; }
      if (r.gold) { r.gold += 1; buffed = true; }
      if (r.weakenAtk) { r.weakenAtk += 1; buffed = true; }
      if (r.cleanseDoom) { r.cleanseDoom += 1; buffed = true; }
      if (r.perBattleAtk) { r.perBattleAtk += 1; buffed = true; }
      if (r.perBattleBlk) { r.perBattleBlk += 1; buffed = true; }
      if (r.growAtkPerUse) { r.growAtkPerUse += 1; buffed = true; }
      if (r.growBlkPerUse) { r.growBlkPerUse += 1; buffed = true; }
      if (r.growDoomPerUse) { r.growDoomPerUse += 1; buffed = true; }
      if (r.growHealPerUse) { r.growHealPerUse += 1; buffed = true; }
      if (r.secTripleDoom) { r.secTripleDoom += 2; buffed = true; }
      if (r.secLeechAura) { r.secLeechAura += 2; buffed = true; }
      if (r.secDoomBurstMul) { r.secDoomBurstMul += 1; buffed = true; }
      if (r.secStealBlockMul) { r.secStealBlockMul += 1; buffed = true; }
      if (r.secConsumeBlockMul) { r.secConsumeBlockMul += 1; buffed = true; }
      if (r.secMissingHpMul) { r.secMissingHpMul += 1; buffed = true; }
      if (r.secLifestealPct) { r.secLifestealPct += 10; buffed = true; }
      if (r.secMaxHpCutPct) { r.secMaxHpCutPct = Math.min(85, r.secMaxHpCutPct + 5); buffed = true; }
      if (r.secCounterEnemyMul) { r.secCounterEnemyMul += 1; buffed = true; }
      if (!buffed) {
        if (t === 'A') r.atk = (r.atk || 0) + 1;
        else if (t === 'B') r.blk = (r.blk || 0) + 1;
        else if (t === 'C') r.doom = (r.doom || 0) + 1;
        else if (r.isSecret || isSecretType(t)) { r.atk = (r.atk || 0) + 1; r.blk = (r.blk || 0) + 1; }
      }
    }
    if (mutateName) {
      if (r.isSecret || isSecretType(t)) {
        if (!String(r.name || '').endsWith('+')) r.name = `${r.name}+`;
        if (r.honedCount > 0) {
          const cleanDesc = String(r.desc || '').replace(/\s*\(Honed \+\d+\)$/, '');
          r.desc = `${cleanDesc} (Honed +${r.honedCount})`;
        }
      } else {
        buildRuneDesc(r);
      }
    }
  }

  function applyUpgradeToRune(rune, upg, recordHistory = true) {
    if (!rune || !upg) return rune;
    const eff = upg.effect || upg;
    const flatAddKeys = [
      'atk', 'blk', 'tempBlk', 'thorns', 'pierce', 'lifesteal', 'pctHp',
      'doom', 'erosion', 'weakenAtk', 'cleanseDoom', 'cleanseErosion', 'selfDoom',
      'heal', 'gold', 'perBattleAtk', 'perBattleBlk',
      'growAtkPerUse', 'growBlkPerUse', 'growDoomPerUse', 'growHealPerUse',
      'enragedBeats', 'calmBeats',
    ];
    for (const k of flatAddKeys) {
      if (eff[k]) rune[k] = (rune[k] || 0) + eff[k];
    }
    if (eff.goldCap) rune.goldCap = Math.max(rune.goldCap || 0, eff.goldCap);
    if (eff.blockToAtk) rune.blockToAtk = (rune.blockToAtk || 0) + eff.blockToAtk;
    if (eff.vitalMaxHpStarsGte) {
      rune.vitalMaxHpStarsGte = rune.vitalMaxHpStarsGte
        ? Math.min(rune.vitalMaxHpStarsGte, eff.vitalMaxHpStarsGte)
        : eff.vitalMaxHpStarsGte;
    }
    if (eff.doubleEnemyDoom) rune.doubleEnemyDoom = true;
    if (eff.extraSlot) rune.extraSlot = true;
    if (eff.enragedForever) rune.enragedForever = true;
    if (eff.calmForever) rune.calmForever = true;
    if (eff.intangibleOnce) rune.intangibleOnce = (rune.intangibleOnce || 0) || eff.intangibleOnce;
    if (eff.confounding) {
      rune.confounding = true;
      rune.repeatHits = 1;
    }
    if (eff.addReplay && !isConfoundingRune(rune)) {
      rune.repeatHits = (rune.repeatHits || 1) + eff.addReplay;
    }
    if (eff.condFollow) {
      if (!Array.isArray(rune.condFollows)) rune.condFollows = [];
      const existing = rune.condFollows.find((f) => f.type === eff.condFollow.type);
      if (existing) {
        if (eff.condFollow.atk) existing.atk = (existing.atk || 0) + eff.condFollow.atk;
        if (eff.condFollow.blk) existing.blk = (existing.blk || 0) + eff.condFollow.blk;
        if (eff.condFollow.thorns) existing.thorns = (existing.thorns || 0) + eff.condFollow.thorns;
        if (eff.condFollow.doom) existing.doom = (existing.doom || 0) + eff.condFollow.doom;
        if (eff.condFollow.erosion) existing.erosion = (existing.erosion || 0) + eff.condFollow.erosion;
      } else {
        rune.condFollows.push({ ...eff.condFollow });
      }
    }
    if (eff.condType) {
      if (!Array.isArray(rune.conds)) rune.conds = [];
      const existingC = rune.conds.find((c) => c.condType === eff.condType);
      if (existingC) {
        if (eff.condAtk) existingC.condAtk = (existingC.condAtk || 0) + eff.condAtk;
        if (eff.condBlk) existingC.condBlk = (existingC.condBlk || 0) + eff.condBlk;
        if (eff.condDoom) existingC.condDoom = (existingC.condDoom || 0) + eff.condDoom;
        if (eff.condEnragedBeats) existingC.condEnragedBeats = (existingC.condEnragedBeats || 0) + eff.condEnragedBeats;
      } else {
        rune.conds.push({
          condType: eff.condType,
          ...(eff.condAtk ? { condAtk: eff.condAtk } : {}),
          ...(eff.condBlk ? { condBlk: eff.condBlk } : {}),
          ...(eff.condDoom ? { condDoom: eff.condDoom } : {}),
          ...(eff.condEnragedBeats ? { condEnragedBeats: eff.condEnragedBeats } : {}),
        });
      }
    }
    if (eff.atkIfEnemyDoomLt) {
      if (rune.atkIfEnemyDoomLt) {
        rune.atkIfEnemyDoomLt = {
          threshold: Math.max(rune.atkIfEnemyDoomLt.threshold, eff.atkIfEnemyDoomLt.threshold),
          atk: (rune.atkIfEnemyDoomLt.atk || 0) + (eff.atkIfEnemyDoomLt.atk || 0),
        };
      } else {
        rune.atkIfEnemyDoomLt = { ...eff.atkIfEnemyDoomLt };
      }
    }
    if (recordHistory) {
      if (!Array.isArray(rune.upgrades)) rune.upgrades = [];
      rune.upgrades.push({
        text: upg.summary || formatUpgradeEffectText(eff, rune.type),
        stars: upg.stars || 1,
      });
    }
    buildRuneDesc(rune);
    return rune;
  }

  function scaleUpgradeEffectForFloor(rawEff, floorNum = 1) {
    const scale = 1 + Math.max(0, floorNum - 1) * 0.12;
    const out = { ...rawEff };
    const scaleInt = (v) => Math.max(1, Math.round(v * scale));
    const scaleKeys = [
      'atk', 'blk', 'tempBlk', 'thorns', 'pierce', 'lifesteal',
      'weakenAtk', 'heal', 'immediateMaxHp', 'condAtk', 'condBlk',
    ];
    for (const k of scaleKeys) {
      if (out[k]) out[k] = scaleInt(out[k]);
    }
    if (out.condFollow) {
      const f = { ...out.condFollow };
      if (f.atk) f.atk = scaleInt(f.atk);
      if (f.blk) f.blk = scaleInt(f.blk);
      if (f.thorns) f.thorns = scaleInt(f.thorns);
      out.condFollow = f;
    }
    if (out.atkIfEnemyDoomLt) {
      out.atkIfEnemyDoomLt = {
        ...out.atkIfEnemyDoomLt,
        atk: scaleInt(out.atkIfEnemyDoomLt.atk),
      };
    }
    return out;
  }

  function rollUpgradeForRune(type, stars = 1, floorNum = 1, currentRune = null, excludeArchIds = null) {
    const sIdx = Math.max(0, Math.min(4, (Number(stars) || 1) - 1));
    const starTier = sIdx + 1;
    const pool = (UPGRADE_POOL[type] || UPGRADE_POOL.A).filter((arch) => {
      if ((arch.minStar || 1) > starTier) return false;
      const tierObj = arch.tiers && arch.tiers[sIdx];
      if (!tierObj || Object.keys(tierObj).length === 0) return false;
      if (excludeArchIds && excludeArchIds.has(arch.id)) return false;
      if (currentRune) {
        if (arch.noDuplicateSlot && currentRune.extraSlot) return false;
        if (arch.noDuplicateVital && currentRune.vitalMaxHpStarsGte) return false;
        if (arch.skipIfConfounding && isConfoundingRune(currentRune)) return false;
      }
      return true;
    });
    const candidates = pool.length > 0 ? pool : [UPGRADE_POOL[type][0]];
    const totalW = candidates.reduce((s, a) => s + (a.weight || 1), 0);
    let roll = Math.random() * totalW;
    let picked = candidates[candidates.length - 1];
    for (const a of candidates) {
      roll -= a.weight || 1;
      if (roll <= 0) {
        picked = a;
        break;
      }
    }
    const rawEff = picked.tiers[sIdx] || picked.tiers.find((t) => t && Object.keys(t).length > 0) || {};
    const effect = scaleUpgradeEffectForFloor(rawEff, floorNum);
    return {
      archId: picked.id,
      type,
      stars: starTier,
      effect,
      summary: formatUpgradeEffectText(effect, type),
    };
  }

  function rollUpgradeSetByStars(stars = 1, floorNum = 1, runesMap = null) {
    return CORE_TYPES.map((t) => {
      const cur = runesMap && runesMap[t];
      return rollUpgradeForRune(t, stars, floorNum, cur, null);
    });
  }

  function previewRuneWithUpgrade(rune, upg) {
    if (!rune) return null;
    const copy = {
      ...rune,
      condFollows: Array.isArray(rune.condFollows) ? rune.condFollows.map((f) => ({ ...f })) : undefined,
      conds: Array.isArray(rune.conds) ? rune.conds.map((c) => ({ ...c })) : undefined,
      upgrades: Array.isArray(rune.upgrades) ? rune.upgrades.slice() : [],
    };
    return applyUpgradeToRune(copy, upg, false);
  }

  function addReplayMultiplier(current, addMult) {
    const cur = Math.max(1, Number(current) || 1);
    const add = Math.max(1, Number(addMult) || 1);
    if (add <= 1) return cur;
    return cur <= 1 ? add : cur + add;
  }

  function getSlotReplayMult(sb) {
    if (!sb) return 1;
    if (sb.replayMult && sb.replayMult > 1) return sb.replayMult;
    return sb.replay > 0 ? sb.replay * 2 : 1;
  }

  function getEffectiveRune(rune, slotType, slotBuffs) {
    if (!rune) return rune;
    if (isConfoundingRune(rune)) {
      return (rune.repeatHits || 1) > 1 ? { ...rune, repeatHits: 1, _raw: rune } : rune;
    }
    const sb = slotBuffs && slotBuffs[slotType];
    const slotMult = getSlotReplayMult(sb);
    if (!sb || (!sb.hone && slotMult <= 1)) return rune;
    const eff = {
      ...rune,
      condFollows: Array.isArray(rune.condFollows) ? rune.condFollows.map((f) => ({ ...f })) : rune.condFollows,
      conds: Array.isArray(rune.conds) ? rune.conds.map((c) => ({ ...c })) : rune.conds,
      _raw: rune,
    };
    if (sb.hone > 0) {
      applyHoneToRuneObject(eff, sb.hone, slotType, false);
    }
    if (slotMult > 1) {
      eff.repeatHits = (eff.repeatHits || 1) * slotMult;
    }
    const notes = [];
    if (sb.hone > 0) notes.push(`+${sb.hone} Slot Hone`);
    if (slotMult > 1) notes.push(`⚡×${slotMult} Slot`);
    eff._slotBuffDesc = notes.join(', ');
    return eff;
  }

  function instantiateSecretStone(secretKey) {
    const def = SECRET_STONES[secretKey] || SECRET_STONES.OPAL;
    return makeRuneInstance({
      ...def,
      type: def.key,
      isSecret: true,
      paradigm: true,
      rarityIdx: 6,
    });
  }

  function getSecretStoneOptions(excludeKeys = null, count = 2) {
    const unowned = SECRET_KEYS.filter((k) => !excludeKeys || !excludeKeys.has(k));
    const pool = unowned.length > 0 ? unowned : SECRET_KEYS;
    const shuffled = pool.slice().sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length)).map((k) => instantiateSecretStone(k));
  }

  function getRuneTypes(rune) {
    if (!rune) return [];
    if (Array.isArray(rune.types) && rune.types.length > 0) return rune.types;
    return [rune.type];
  }

  function isRuneDual(rune) {
    return getRuneTypes(rune).length > 1;
  }

  function getFullRuneName(rune) {
    if (!rune) return '';
    if (rune.isSecret || isSecretType(rune.type)) return rune.name;
    return getGemMeta(rune.type).gem;
  }

  function getRarityName(idx) {
    return RARITIES[idx] || 'Core';
  }

  function getRarityCode(idx) {
    return ['CORE', 'C', 'U', 'R', 'UR', 'L', 'SEC'][idx] || 'CORE';
  }

  function createStarterRunes() {
    return {
      A: makeRuneInstance({ ...CORE_STARTER_DEFS.A, rarityIdx: 0, upgrades: [] }),
      B: makeRuneInstance({ ...CORE_STARTER_DEFS.B, rarityIdx: 0, upgrades: [] }),
      C: makeRuneInstance({ ...CORE_STARTER_DEFS.C, rarityIdx: 0, upgrades: [] }),
    };
  }

  function createStartingCollection() {
    const equipped = createStarterRunes();
    const library = [equipped.A, equipped.B, equipped.C];
    return { equipped, library };
  }

  function getSecretRune(type, excludeKeys = null) {
    const opts = getSecretStoneOptions(excludeKeys, 1);
    return opts[0] || instantiateSecretStone('OPAL');
  }

  function renderGemImg(type, lg = false, extraStyle = '') {
    const meta = getGemMeta(type);
    const spriteKey = isSecretType(type) ? (meta.sprite || type) : type;
    const src = PixelSprites.getGemDataUrl(spriteKey);
    const styleVal = extraStyle || (meta.tint ? `filter: ${meta.tint}` : '');
    const styleAttr = styleVal ? ` style="${styleVal}"` : '';
    return `<img class="gem-icon ${lg ? 'lg' : ''}" src="${src}" alt="${meta.gem}"${styleAttr} />`;
  }

  function renderRuneGemImg(rune, lg = false, extraStyle = '') {
    if (!rune) return '';
    if (rune.isSecret || isSecretType(rune.type)) {
      return renderGemImg(rune.secretKey || rune.type, lg, '');
    }
    const types = getRuneTypes(rune);
    if (types.length > 1) {
      const src = PixelSprites.getMultiGemDataUrl(types);
      const styleAttr = extraStyle ? ` style="${extraStyle}"` : '';
      const alt = types.map((t) => getGemMeta(t).gem).join('/');
      return `<img class="gem-icon ${lg ? 'lg' : ''}" src="${src}" alt="${alt}"${styleAttr} />`;
    }
    return renderGemImg(types[0], lg, extraStyle);
  }

  function renderSuperGemImg(key, lg = false) {
    const meta = SUPER_GEMS[key] || SUPER_GEMS.amber;
    const src = PixelSprites.getDataUrl(meta.sprite || 'gem_amber', 0);
    const styleAttr = meta.tint ? ` style="filter: ${meta.tint}"` : '';
    return `<img class="gem-icon ${lg ? 'lg' : ''}" src="${src}" alt="${meta.gem}"${styleAttr} />`;
  }

  function getRuneShadeFilter(rune) {
    if (!rune) return '';
    // Subtle deterministic hue/brightness shade variations per rune so owned stones look distinct
    let hash = 0;
    const str = String(rune.name || '');
    for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) & 255;
    const r = rune.rarityIdx || 0;
    const hueShift = ((hash % 5) - 2) * 5 + (r - 2) * 3;
    const sat = 88 + r * 7 + (hash % 12);
    const bri = 90 + r * 4 + ((hash >> 2) % 10);
    return `filter: hue-rotate(${hueShift}deg) saturate(${sat}%) brightness(${bri}%)`;
  }

  function renderActionImg(iconName) {
    return `<img class="action-icon" src="${PixelSprites.getDataUrl(iconName, 0)}" alt="" />`;
  }

  function renderPlayerRuneSymbols(rune, opts = {}) {
    if (!rune) return `<span style="color:var(--muted)">—</span>`;
    const chips = [];
    if (rune.atk) chips.push(`<span class="seq-stat" style="color:#ef4444">${renderActionImg('act_atk')}${rune.atk}</span>`);
    if (rune.lifesteal) chips.push(`<span class="cond-chip" style="color:#fb7185;border-color:#fb7185">LEECH ${rune.lifesteal}</span>`);
    if (rune.pctHp) chips.push(`<span class="seq-stat" style="color:#fb7185">${renderActionImg('act_atk')}${rune.pctHp}%</span>`);
    if (rune.pierce) chips.push(`<span class="cond-chip">🛡+${rune.pierce}</span>`);
    const follows = Array.isArray(rune.condFollows) ? rune.condFollows : (rune.condFollow ? [rune.condFollow] : []);
    for (const f of follows) {
      const fGem = renderGemImg(f.type);
      if (f.atk) chips.push(`<span class="cond-chip cond-follow">${fGem}${renderActionImg('act_atk')}${f.atk}</span>`);
      if (f.blk) chips.push(`<span class="cond-chip cond-follow">${fGem}${renderActionImg('act_blk')}${f.blk}</span>`);
      if (f.doom) chips.push(`<span class="cond-chip cond-follow">${fGem}${renderActionImg('act_doom')}+${f.doom}</span>`);
      if (f.erosion) chips.push(`<span class="cond-chip cond-follow">${fGem}${renderActionImg('act_erode')}+${f.erosion}</span>`);
      if (f.thorns) chips.push(`<span class="cond-chip cond-follow">${fGem}⚡${f.thorns}</span>`);
    }
    if (rune.atkIfEnemyDoomLt) {
      chips.push(`<span class="cond-chip">&lt;${rune.atkIfEnemyDoomLt.threshold}${renderActionImg('act_doom')}${renderActionImg('act_atk')}${rune.atkIfEnemyDoomLt.atk}</span>`);
    }
    const condList = Array.isArray(rune.conds) ? rune.conds : (rune.condType ? [rune] : []);
    for (const c of condList) {
      const condPrefix = c.condType === 'atk' ? '⚔' : c.condType === 'blk' ? '🛡' : c.condType === 'blank' ? '—' : '✦';
      const cBits = [];
      if (c.condAtk) cBits.push(`${renderActionImg('act_atk')}${c.condAtk}`);
      if (c.condBlk) cBits.push(`${renderActionImg('act_blk')}${c.condBlk}`);
      if (c.condDoom) cBits.push(`${renderActionImg('act_doom')}+${c.condDoom}`);
      if (c.condEnragedBeats) cBits.push(`ENR ${c.condEnragedBeats}`);
      chips.push(`<span class="cond-chip">${condPrefix}${cBits.length ? cBits.join(' ') : 'BONUS'}</span>`);
    }
    if (rune.blk) chips.push(`<span class="seq-stat" style="color:#38bdf8">${renderActionImg('act_blk')}${rune.blk}</span>`);
    if (rune.tempBlk) chips.push(`<span class="seq-stat" style="color:#67e8f9">${renderActionImg('act_blk')}~${rune.tempBlk}</span>`);
    if (rune.blockToAtk) chips.push(`<span class="seq-stat" style="color:#7dd3fc">🛡→${renderActionImg('act_atk')}</span>`);
    if (rune.thorns) chips.push(`<span class="seq-stat" style="color:#38bdf8">${renderActionImg('act_atk')}${rune.thorns}</span>`);
    if (rune.doom) chips.push(`<span class="seq-stat" style="color:#c084fc">${renderActionImg('act_doom')}+${rune.doom}</span>`);
    if (rune.erosion) chips.push(`<span class="seq-stat" style="color:#fb923c">${renderActionImg('act_erode')}+${rune.erosion}</span>`);
    if (rune.cleanseErosion) chips.push(`<span class="seq-stat" style="color:#a7f3d0">-${rune.cleanseErosion}${renderActionImg('act_erode')}</span>`);
    if (rune.weakenAtk) chips.push(`<span class="seq-stat" style="color:#fde047">-${rune.weakenAtk}⚔</span>`);
    if (rune.cleanseDoom) chips.push(`<span class="seq-stat" style="color:#a7f3d0">-${rune.cleanseDoom}${renderActionImg('act_doom')}</span>`);
    if (rune.heal) chips.push(`<span class="seq-stat" style="color:#4ade80">${renderActionImg('act_heal')}+${rune.heal}</span>`);
    if (rune.gold) chips.push(`<span class="seq-stat" style="color:#facc15">+${renderCoinImg()}${rune.gold}</span>`);
    if (rune.maxHp) chips.push(`<span class="seq-stat" style="color:#4ade80">▲+${rune.maxHp}</span>`);
    if (rune.vitalMaxHpStarsGte) chips.push(`<span class="cond-chip" style="color:#4ade80">${rune.vitalMaxHpStarsGte}★ ▲+1</span>`);
    if (rune.selfDoom) chips.push(`<span class="seq-stat" style="color:#f472b6">Self+${rune.selfDoom}☠</span>`);
    if (rune.perBattleAtk) chips.push(`<span class="cond-chip">+${rune.perBattleAtk}×⚔</span>`);
    if (rune.perBattleBlk) chips.push(`<span class="cond-chip">+${rune.perBattleBlk}×🛡</span>`);
    if (rune.growAtkPerUse) chips.push(`<span class="cond-chip">↗+${rune.growAtkPerUse}⚔</span>`);
    if (rune.growBlkPerUse) chips.push(`<span class="cond-chip">↗+${rune.growBlkPerUse}🛡</span>`);
    if (rune.growDoomPerUse) chips.push(`<span class="cond-chip">↗+${rune.growDoomPerUse}☠</span>`);
    if (rune.growHealPerUse) chips.push(`<span class="cond-chip">↗+${rune.growHealPerUse}❤</span>`);
    if (rune.intangibleOnce) chips.push(`<span class="cond-chip" style="color:#93c5fd;border-color:#93c5fd">INTANGIBLE 1/F</span>`);
    if (rune.intangibleBeats) chips.push(`<span class="cond-chip" style="color:#93c5fd;border-color:#93c5fd">INTANGIBLE ${rune.intangibleBeats}</span>`);
    if (rune.enragedBeats || rune.enragedForever || rune.enragedIfEnemyAtkGte) chips.push(`<span class="cond-chip" style="color:#f87171;border-color:#f87171">ENRAGED${rune.enragedForever ? ' ∞' : rune.enragedBeats ? ` ${rune.enragedBeats}` : ''}</span>`);
    if (rune.calmBeats || rune.calmForever) chips.push(`<span class="cond-chip" style="color:#38bdf8;border-color:#38bdf8">CALM${rune.calmForever ? ' ∞' : ` ${rune.calmBeats}`}</span>`);
    if (rune.doubleEnemyDoom) chips.push(`<span class="cond-chip" style="color:#e879f9;border-color:#e879f9">2×☠!</span>`);
    if (rune.secDoubleBefore) chips.push(`<span class="cond-chip" style="color:#f0abfc;border-color:#f0abfc">2×PRIOR</span>`);
    if (rune.secPreventEnemyBlock) chips.push(`<span class="cond-chip" style="color:#f472b6;border-color:#f472b6">NO FOE 🛡</span>`);
    if (rune.grantsExtraBeats) chips.push(`<span class="cond-chip" style="color:#fbbf24;border-color:#fbbf24">+${rune.grantsExtraBeats} BEATS</span>`);
    if (rune.secLifestealPct) chips.push(`<span class="cond-chip" style="color:#fb7185;border-color:#fb7185">${rune.secLifestealPct}% DRAIN</span>`);
    if (rune.secShatterBlock && !rune.secPreventEnemyBlock) chips.push(`<span class="cond-chip" style="color:#a78bfa;border-color:#a78bfa">0🛡${rune.secTripleDoom ? ' 3×☠' : ''}${rune.secStunBeats ? ' STUN' : ''}</span>`);
    if (rune.secDetonateDoom) chips.push(`<span class="cond-chip" style="color:#a3e635;border-color:#a3e635">2×TICK</span>`);
    if (rune.secFullHeal) chips.push(`<span class="cond-chip" style="color:#86efac;border-color:#86efac">FULL❤</span>`);
    if (rune.secSelfDoomToEnemyMul) chips.push(`<span class="cond-chip" style="color:#d8b4fe;border-color:#d8b4fe">SELF☠→×${rune.secSelfDoomToEnemyMul}</span>`);
    if (rune.secEchoFirstLastTimes) chips.push(`<span class="cond-chip" style="color:#38bdf8;border-color:#38bdf8">B1+B5×${rune.secEchoFirstLastTimes}</span>`);
    if (rune.secAllFourSlots) chips.push(`<span class="cond-chip" style="color:#facc15;border-color:#facc15">ALL 3</span>`);
    if (rune.secMidFightHone) chips.push(`<span class="cond-chip" style="color:#fcd34d;border-color:#fcd34d">+HONE A/B</span>`);
    if (rune.secStunBeats && !rune.secShatterBlock) chips.push(`<span class="cond-chip" style="color:#fde047;border-color:#fde047">STUN ${rune.secStunBeats}</span>`);
    if (rune.warbrandStunOnce) chips.push(`<span class="cond-chip" style="color:#fde047;border-color:#fde047">STUN C1</span>`);
    if (isConfoundingRune(rune)) chips.push(`<span class="cond-chip" style="color:#cbd5e1;border-color:#cbd5e1">CONFOUNDING</span>`);
    if (isParadigmRune(rune)) chips.push(`<span class="cond-chip" style="color:#fde68a;border-color:#fde68a">PARADIGM</span>`);
    if ((rune.repeatHits || 1) >= 2) chips.push(`<span class="cond-chip" style="color:#facc15;border-color:#facc15">⚡×${rune.repeatHits}</span>`);
    if (rune.extraSlot && !opts.hideExtraSlot) chips.push(`<span class="seq-stat" style="color:#facc15">+SLOT</span>`);
    return `<div class="seq-stats">${chips.join('')}</div>`;
  }

  function renderUpgradeGainSymbols(eff) {
    if (!eff) return `<span style="color:var(--muted)">—</span>`;
    const chips = [];
    if (eff.atk) chips.push(`<span class="seq-stat" style="color:#ef4444">+${renderActionImg('act_atk')}${eff.atk}</span>`);
    if (eff.lifesteal) chips.push(`<span class="cond-chip" style="color:#fb7185;border-color:#fb7185">+${eff.lifesteal} LEECH</span>`);
    if (eff.pctHp) chips.push(`<span class="seq-stat" style="color:#fb7185">+${renderActionImg('act_atk')}${eff.pctHp}%</span>`);
    if (eff.pierce) chips.push(`<span class="cond-chip">+🛡+${eff.pierce}</span>`);
    if (eff.condFollow) {
      const f = eff.condFollow;
      const fGem = renderGemImg(f.type);
      if (f.atk) chips.push(`<span class="cond-chip cond-follow">${fGem}${renderActionImg('act_atk')}+${f.atk}</span>`);
      if (f.blk) chips.push(`<span class="cond-chip cond-follow">${fGem}${renderActionImg('act_blk')}+${f.blk}</span>`);
      if (f.doom) chips.push(`<span class="cond-chip cond-follow">${fGem}${renderActionImg('act_doom')}+${f.doom}</span>`);
      if (f.erosion) chips.push(`<span class="cond-chip cond-follow">${fGem}${renderActionImg('act_erode')}+${f.erosion}</span>`);
      if (f.thorns) chips.push(`<span class="cond-chip cond-follow">${fGem}⚡+${f.thorns}</span>`);
    }
    if (eff.atkIfEnemyDoomLt) {
      chips.push(`<span class="cond-chip">&lt;${eff.atkIfEnemyDoomLt.threshold}${renderActionImg('act_doom')}${renderActionImg('act_atk')}+${eff.atkIfEnemyDoomLt.atk}</span>`);
    }
    if (eff.condType) {
      const condPrefix = eff.condType === 'atk' ? '⚔' : eff.condType === 'blk' ? '🛡' : eff.condType === 'blank' ? '—' : '✦';
      const cBits = [];
      if (eff.condAtk) cBits.push(`${renderActionImg('act_atk')}+${eff.condAtk}`);
      if (eff.condBlk) cBits.push(`${renderActionImg('act_blk')}+${eff.condBlk}`);
      if (eff.condDoom) cBits.push(`${renderActionImg('act_doom')}+${eff.condDoom}`);
      chips.push(`<span class="cond-chip">${condPrefix}${cBits.length ? cBits.join(' ') : 'BONUS'}</span>`);
    }
    if (eff.blk) chips.push(`<span class="seq-stat" style="color:#38bdf8">+${renderActionImg('act_blk')}${eff.blk}</span>`);
    if (eff.tempBlk) chips.push(`<span class="seq-stat" style="color:#67e8f9">+${renderActionImg('act_blk')}~${eff.tempBlk}</span>`);
    if (eff.blockToAtk) chips.push(`<span class="seq-stat" style="color:#7dd3fc">+${Math.round(eff.blockToAtk * 100)}% 🛡→${renderActionImg('act_atk')}</span>`);
    if (eff.thorns) chips.push(`<span class="seq-stat" style="color:#38bdf8">+⚡${eff.thorns}</span>`);
    if (eff.doom) chips.push(`<span class="seq-stat" style="color:#c084fc">+${renderActionImg('act_doom')}${eff.doom}</span>`);
    if (eff.erosion) chips.push(`<span class="seq-stat" style="color:#fb923c">+${renderActionImg('act_erode')}${eff.erosion}</span>`);
    if (eff.cleanseErosion) chips.push(`<span class="seq-stat" style="color:#a7f3d0">-${eff.cleanseErosion}${renderActionImg('act_erode')}</span>`);
    if (eff.weakenAtk) chips.push(`<span class="seq-stat" style="color:#fde047">-${eff.weakenAtk}⚔</span>`);
    if (eff.cleanseDoom) chips.push(`<span class="seq-stat" style="color:#a7f3d0">-${eff.cleanseDoom}${renderActionImg('act_doom')}</span>`);
    if (eff.heal) chips.push(`<span class="seq-stat" style="color:#4ade80">+${renderActionImg('act_heal')}${eff.heal}</span>`);
    if (eff.gold) chips.push(`<span class="seq-stat" style="color:#facc15">+${renderCoinImg()}${eff.gold}</span>`);
    if (eff.immediateMaxHp) chips.push(`<span class="seq-stat" style="color:#4ade80">▲+${eff.immediateMaxHp}</span>`);
    if (eff.vitalMaxHpStarsGte) chips.push(`<span class="cond-chip" style="color:#4ade80">${eff.vitalMaxHpStarsGte}★ ▲+1</span>`);
    if (eff.selfDoom) chips.push(`<span class="seq-stat" style="color:#f472b6">Self+${eff.selfDoom}☠</span>`);
    if (eff.perBattleAtk) chips.push(`<span class="cond-chip">+${eff.perBattleAtk}×⚔</span>`);
    if (eff.perBattleBlk) chips.push(`<span class="cond-chip">+${eff.perBattleBlk}×🛡</span>`);
    if (eff.growAtkPerUse) chips.push(`<span class="cond-chip">↗+${eff.growAtkPerUse}⚔</span>`);
    if (eff.growBlkPerUse) chips.push(`<span class="cond-chip">↗+${eff.growBlkPerUse}🛡</span>`);
    if (eff.growDoomPerUse) chips.push(`<span class="cond-chip">↗+${eff.growDoomPerUse}☠</span>`);
    if (eff.intangibleOnce) chips.push(`<span class="cond-chip" style="color:#93c5fd;border-color:#93c5fd">INTANGIBLE 1/F</span>`);
    if (eff.enragedBeats) chips.push(`<span class="cond-chip" style="color:#f87171;border-color:#f87171">ENRAGED +${eff.enragedBeats}</span>`);
    if (eff.calmBeats) chips.push(`<span class="cond-chip" style="color:#38bdf8;border-color:#38bdf8">CALM +${eff.calmBeats}</span>`);
    if (eff.doubleEnemyDoom) chips.push(`<span class="cond-chip" style="color:#e879f9;border-color:#e879f9">2×☠!</span>`);
    if (eff.confounding) chips.push(`<span class="cond-chip" style="color:#cbd5e1;border-color:#cbd5e1">CONFOUNDING</span>`);
    if (eff.addReplay) chips.push(`<span class="cond-chip" style="color:#facc15;border-color:#facc15">⚡+${eff.addReplay}×</span>`);
    if (eff.extraSlot) chips.push(`<span class="seq-stat" style="color:#facc15">+SLOT</span>`);
    return `<div class="seq-stats">${chips.join('')}</div>`;
  }

  function renderCoinImg() {
    const src = PixelSprites.getDataUrl('coin', 0);
    return `<img class="coin-icon" src="${src}" alt="Coin" />`;
  }

  function renderCoinSpan(amount, prefix = '') {
    return `<span class="coin-inline">${prefix}${renderCoinImg()}<span>${amount}</span></span>`;
  }

  function escAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function runeTipAttrs(rune, upg = null) {
    if (!rune) return '';
    const types = getRuneTypes(rune);
    const meta = getGemMeta(types[0]);
    const upgCount = Array.isArray(rune.upgrades) ? rune.upgrades.length : 0;
    const typeLabel = upg && upg.summary
      ? `${'★'.repeat(upg.stars || 1)} Upgrade · ${meta.role}`
      : (meta.isSecret
          ? `Secret Stone`
          : `${meta.role} · ${upgCount} Upgrade${upgCount === 1 ? '' : 's'}`);
    let desc = rune.desc || '';
    if (isConfoundingRune(rune) && !desc.includes('Confounding')) {
      desc = `${desc} | Confounding`;
    }
    if (isParadigmRune(rune)) {
      desc = `${desc} | Paradigm: Can only be played once per fight.`;
    }
    if (rune._slotBuffDesc) {
      desc = `${desc} | Slot Buff: ${rune._slotBuffDesc}`;
    }
    if ((rune.repeatHits || 1) >= 2) {
      desc = `${desc} | Triggers ${rune.repeatHits}x per beat!`;
    }
    if (upg && upg.summary) {
      desc = `Upgrade: ${upg.summary} | New Total: ${desc}`;
    }
    return `data-tip-title="${escAttr(rune.name)}" data-tip-sub="${escAttr(typeLabel)}" data-tip-desc="${escAttr(desc)}" data-tip-color="${meta.color}"`;
  }

  // 2.5D Perspective Pixel Arena Animator
  function createArenaStage(canvas, enemySpriteName, heroSpriteName = 'hero') {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const W = canvas.width;  // 500
    const H = canvas.height; // 128

    // Hero stands foreground-left (closer, larger); Enemy mid-right (further, slightly smaller)
    const HERO_HOME = { x: 145, y: 102, scale: 2.25 };
    const ENEMY_HOME = { x: 355, y: 74, scale: 1.85 };

    const anim = {
      hero: { x: 0, y: 0, jump: 0, rot: 0, flash: 0, aura: null, auraT: 0, ghosts: [] },
      enemy: { x: 0, y: 0, jump: 0, rot: 0, flash: 0, aura: null, auraT: 0 },
      shake: 0,
      darkT: 0,
      vfx: [],
      floats: [],
      idleClock: 0,
      speedScale: 1,
    };

    function spawnBurst(x, y, colors, count, speedScale = 1) {
      const animRate = Math.min(3.5, Math.max(1, (anim.speedScale || 1) * 0.55));
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (24 + Math.random() * 58) * speedScale * animRate;
        anim.vfx.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          life: (0.3 + Math.random() * 0.25) / animRate,
          maxLife: 0.55 / animRate,
          size: Math.random() < 0.35 ? 3 : 2,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    function addFloat(side, text, color, offsetY = 0) {
      const base = side === 'hero' ? HERO_HOME : ENEMY_HOME;
      const fRate = Math.min(4, Math.max(1, (anim.speedScale || 1) * 0.6));
      anim.floats.push({
        x: base.x + (Math.random() * 14 - 7),
        y: base.y - 26 + offsetY,
        vy: -26 * fRate,
        text,
        color,
        life: 0.78 / fRate,
        maxLife: 0.78 / fRate,
      });
    }

    function triggerAction({
      type,
      rune,
      dmgToEnemy,
      dmgToPlayer,
      pBlk,
      eAtk,
      eBlk,
      eHeal,
      eDoomApplied,
      pDoom,
      pHeal,
      beatSec,
    }) {
      const tier = rune ? rune.rarityIdx : 0;
      const fx = rune && rune.fx ? rune.fx : '';
      const durScale = Math.max(0.06, Math.min(1, beatSec / 0.45));
      anim.speedScale = Math.max(1, 0.45 / Math.max(0.02, beatSec));

      // Enemy attack lunge if enemy attacked this beat
      if (eAtk > 0) {
        anim.enemy.x = -38;
        anim.enemy.y = 10;
        anim.enemy.jump = 6;
        if (dmgToPlayer > 0) {
          anim.hero.flash = 0.16;
          anim.hero.x = -6;
          anim.shake = Math.max(anim.shake, 3);
          spawnBurst(HERO_HOME.x, HERO_HOME.y - 14, ['#ef4444', '#fca5a5', '#ffffff'], 8);
          addFloat('hero', `-${dmgToPlayer}`, '#f87171');
        } else if (pBlk > 0 || dmgToPlayer === 0) {
          spawnBurst(HERO_HOME.x + 12, HERO_HOME.y - 14, ['#38bdf8', '#bae6fd', '#ffffff'], 7);
          addFloat('hero', 'BLOCKED!', '#38bdf8');
        }
      }

      // Player high-rarity choreography vs basic animations
      if (type === 'A') {
        if (tier >= 4 || fx.startsWith('flip') || fx === 'meteor_fire') {
          const isIce = fx.includes('ice');
          anim.darkT = 0.34 * durScale;
          anim.hero.x = 128;
          anim.hero.y = -14;
          anim.hero.jump = 30;
          anim.hero.rot = Math.PI * 2;
          anim.shake = 6;
          // Afterimage ghosts along leap arc
          for (let g = 1; g <= 4; g++) {
            anim.hero.ghosts.push({
              x: HERO_HOME.x + g * 34,
              y: HERO_HOME.y - Math.sin((g / 5) * Math.PI) * 28,
              color: isIce ? '#67e8f9' : '#fb923c',
              life: 0.28 * durScale,
            });
          }
          // Projectile wave + floor spikes / meteors!
          if (isIce) {
            anim.vfx.push({ kind: 'ice_spikes', x: ENEMY_HOME.x, y: ENEMY_HOME.y, life: 0.42 * durScale, maxLife: 0.42 * durScale });
            spawnBurst(ENEMY_HOME.x, ENEMY_HOME.y - 12, ['#38bdf8', '#cffafe', '#ffffff'], 18, 1.35);
          } else {
            anim.vfx.push({ kind: 'fire_pillar', x: ENEMY_HOME.x, y: ENEMY_HOME.y, life: 0.44 * durScale, maxLife: 0.44 * durScale });
            spawnBurst(ENEMY_HOME.x, ENEMY_HOME.y - 14, ['#ef4444', '#fb923c', '#facc15', '#ffffff'], 20, 1.4);
          }
          anim.enemy.flash = 0.22;
          anim.enemy.x = 9;
        } else {
          // Starter - Rare: snappy forward step + crimson pixel slash arc
          anim.hero.x = 56;
          anim.hero.y = -8;
          anim.hero.jump = 7;
          anim.vfx.push({
            kind: 'slash',
            x: ENEMY_HOME.x,
            y: ENEMY_HOME.y - 12,
            color: tier >= 2 ? '#fb923c' : '#ef4444',
            life: 0.25 * durScale,
            maxLife: 0.25 * durScale,
          });
          if (dmgToEnemy > 0) {
            anim.enemy.flash = 0.16;
            anim.enemy.x = 5;
            anim.shake = Math.max(anim.shake, 2.5);
            spawnBurst(ENEMY_HOME.x, ENEMY_HOME.y - 12, ['#ef4444', '#fca5a5', '#facc15'], 9);
          } else {
            spawnBurst(ENEMY_HOME.x - 6, ENEMY_HOME.y - 12, ['#93c5fd', '#ffffff'], 6);
          }
        }
        if (dmgToEnemy > 0) {
          addFloat('enemy', `-${dmgToEnemy}`, tier >= 4 ? '#facc15' : '#fb7185');
        } else {
          addFloat('enemy', 'WARDED', '#93c5fd');
        }
      } else if (type === 'B') {
        const isBig = tier >= 4;
        anim.hero.jump = isBig ? 10 : 4;
        anim.hero.aura = isBig ? '#67e8f9' : '#38bdf8';
        anim.hero.auraT = (isBig ? 0.36 : 0.24) * durScale;
        if (isBig) {
          anim.vfx.push({ kind: 'ice_spikes', x: ENEMY_HOME.x, y: ENEMY_HOME.y, life: 0.34 * durScale, maxLife: 0.34 * durScale });
        }
        spawnBurst(HERO_HOME.x, HERO_HOME.y - 14, ['#38bdf8', '#bae6fd', '#ffffff'], isBig ? 14 : 8);
        addFloat('hero', `+${pBlk} BLK`, '#38bdf8', -10);
      } else if (type === 'C') {
        const isBig = tier >= 4;
        anim.hero.jump = isBig ? 16 : 5;
        if (isBig) anim.darkT = 0.28 * durScale;
        anim.vfx.push({
          kind: 'onyx_ring',
          x: ENEMY_HOME.x,
          y: ENEMY_HOME.y + 2,
          life: 0.36 * durScale,
          maxLife: 0.36 * durScale,
        });
        spawnBurst(ENEMY_HOME.x, ENEMY_HOME.y - 10, ['#c084fc', '#e9d5ff', '#6b21a8'], isBig ? 16 : 9);
        addFloat('enemy', `+${pDoom} DOOM`, '#c084fc', -10);
      } else if (type === 'D') {
        const isBig = tier >= 4;
        anim.hero.jump = isBig ? 22 : 6;
        if (isBig) anim.hero.rot = Math.PI * 2;
        anim.hero.aura = '#4ade80';
        anim.hero.auraT = 0.3 * durScale;
        spawnBurst(HERO_HOME.x, HERO_HOME.y - 14, ['#4ade80', '#86efac', '#facc15'], isBig ? 15 : 8);
        if (pHeal > 0) addFloat('hero', `+${pHeal} HP`, '#4ade80', -10);
        else addFloat('hero', 'BOON', '#4ade80', -10);
      }

      if (eBlk > 0) {
        anim.enemy.aura = '#60a5fa';
        anim.enemy.auraT = 0.22;
        addFloat('enemy', `+${eBlk} BLK`, '#60a5fa', -18);
      }
      if (eHeal > 0) {
        anim.enemy.aura = '#4ade80';
        anim.enemy.auraT = 0.24;
        spawnBurst(ENEMY_HOME.x, ENEMY_HOME.y - 12, ['#4ade80', '#bbf7d0'], 8);
        addFloat('enemy', `+${eHeal} HP`, '#4ade80', -18);
      }
      if (eDoomApplied > 0) {
        anim.vfx.push({
          kind: 'onyx_ring',
          x: HERO_HOME.x,
          y: HERO_HOME.y + 2,
          life: 0.34 * durScale,
          maxLife: 0.34 * durScale,
        });
        spawnBurst(HERO_HOME.x, HERO_HOME.y - 12, ['#c084fc', '#e9d5ff', '#6b21a8'], 9);
        addFloat('hero', `+${eDoomApplied} DOOM`, '#c084fc', -18);
      }
    }

    function tick(dt) {
      anim.idleClock += dt * 1000;

      // Spring-return hero & enemy cleanly (accelerates exponentially with battle tempo)
      const rateMul = Math.min(8, Math.max(1, anim.speedScale || 1));
      const spring = Math.min(1, dt * 11 * rateMul);
      anim.hero.x += (0 - anim.hero.x) * spring;
      anim.hero.y += (0 - anim.hero.y) * spring;
      anim.hero.jump += (0 - anim.hero.jump) * spring;
      anim.hero.rot += (0 - anim.hero.rot) * Math.min(1, dt * 13 * rateMul);
      anim.hero.flash = Math.max(0, anim.hero.flash - dt * rateMul);
      anim.hero.auraT = Math.max(0, anim.hero.auraT - dt * rateMul);

      anim.enemy.x += (0 - anim.enemy.x) * spring;
      anim.enemy.y += (0 - anim.enemy.y) * spring;
      anim.enemy.jump += (0 - anim.enemy.jump) * spring;
      anim.enemy.flash = Math.max(0, anim.enemy.flash - dt * rateMul);
      anim.enemy.auraT = Math.max(0, anim.enemy.auraT - dt * rateMul);

      anim.shake = Math.max(0, anim.shake - dt * 20 * rateMul);
      anim.darkT = Math.max(0, anim.darkT - dt * rateMul);

      for (let i = anim.hero.ghosts.length - 1; i >= 0; i--) {
        anim.hero.ghosts[i].life -= dt;
        if (anim.hero.ghosts[i].life <= 0) anim.hero.ghosts.splice(i, 1);
      }
      for (let i = anim.vfx.length - 1; i >= 0; i--) {
        const v = anim.vfx[i];
        v.life -= dt;
        if (v.kind === 'spark') {
          v.x += v.vx * dt;
          v.y += v.vy * dt;
          v.vy += 90 * dt;
        }
        if (v.life <= 0) anim.vfx.splice(i, 1);
      }
      for (let i = anim.floats.length - 1; i >= 0; i--) {
        const f = anim.floats[i];
        f.y += f.vy * dt;
        f.life -= dt;
        if (f.life <= 0) anim.floats.splice(i, 1);
      }
    }

    const ARENA_THEMES = {
      slime: { sky: '#0a1912', wall: '#142e20', seam: '#0b1b13', trim: '#22543d', floor: ['#10261b', '#143022', '#173a29', '#1c4430'], grid: '#091810', accent: '#4ade80', prop: 'sewer' },
      mite: { sky: '#1a0e0a', wall: '#321810', seam: '#1f0e09', trim: '#7c2d12', floor: ['#24130d', '#2b1610', '#331b13', '#3b2016'], grid: '#170a06', accent: '#fb923c', prop: 'rust_forge' },
      rat: { sky: '#16110c', wall: '#2c2015', seam: '#1a120b', trim: '#5c3d22', floor: ['#1e160f', '#241b13', '#2c2117', '#34271b'], grid: '#120d08', accent: '#facc15', prop: 'cellar' },
      bat: { sky: '#090d1f', wall: '#131b38', seam: '#0c1226', trim: '#1e3a8a', floor: ['#0f1429', '#131933', '#171f3d', '#1c264a'], grid: '#080b18', accent: '#38bdf8', prop: 'cave' },
      skeleton: { sky: '#10141c', wall: '#202636', seam: '#141924', trim: '#475569', floor: ['#181d29', '#1e2433', '#242b3d', '#2b3347'], grid: '#0f131c', accent: '#93c5fd', prop: 'catacomb' },
      hound: { sky: '#070b18', wall: '#0f182e', seam: '#0a1020', trim: '#334155', floor: ['#111a26', '#15202e', '#1a2738', '#1f2e42'], grid: '#0a1018', accent: '#e2e8f0', prop: 'graveyard' },
      golem: { sky: '#0d1a14', wall: '#1b3024', seam: '#101f17', trim: '#365314', floor: ['#17291f', '#1d3327', '#233d2e', '#2a4736'], grid: '#0d1912', accent: '#86efac', prop: 'ruins' },
      treant: { sky: '#09150d', wall: '#142919', seam: '#0b190f', trim: '#3f6212', floor: ['#132417', '#172e1c', '#1c3822', '#224229'], grid: '#0b160d', accent: '#a3e635', prop: 'briar_woods' },
      goblin: { sky: '#19100b', wall: '#2e1d13', seam: '#1a1009', trim: '#78350f', floor: ['#24170f', '#2b1b12', '#332015', '#3c2619'], grid: '#160d08', accent: '#fb923c', prop: 'camp' },
      imp: { sky: '#1c0907', wall: '#33110c', seam: '#1c0906', trim: '#991b1b', floor: ['#240e0b', '#2c110d', '#361510', '#401813'], grid: '#170705', accent: '#ef4444', prop: 'magma' },
      mimic: { sky: '#191307', wall: '#2e220c', seam: '#1c1406', trim: '#a16207', floor: ['#29181c', '#331d22', '#3d2228', '#47282f'], grid: '#1b0e11', accent: '#facc15', prop: 'treasure' },
      cultist: { sky: '#13081c', wall: '#241036', seam: '#150821', trim: '#6b21a8', floor: ['#1a0d26', '#211130', '#28153b', '#301947'], grid: '#10061a', accent: '#c084fc', prop: 'cult' },
      mage: { sky: '#1a0a12', wall: '#2d1220', seam: '#1a0912', trim: '#881337', floor: ['#220f19', '#29121e', '#321625', '#3b1a2b'], grid: '#14080e', accent: '#f43f5e', prop: 'library' },
      wraith: { sky: '#07151a', wall: '#0f2730', seam: '#08171c', trim: '#0f766e', floor: ['#0c1e24', '#10262e', '#14303a', '#193a47'], grid: '#061114', accent: '#2dd4bf', prop: 'spectral' },
      elite: { sky: '#1d0a0a', wall: '#361313', seam: '#1c0808', trim: '#991b1b', floor: ['#261111', '#2e1515', '#381919', '#421e1e'], grid: '#170909', accent: '#f87171', prop: 'arena' },
      juggernaut: { sky: '#151210', wall: '#29221d', seam: '#171310', trim: '#9a3412', floor: ['#1f1b19', '#26211e', '#2e2824', '#362f2b'], grid: '#120f0d', accent: '#fb923c', prop: 'furnace' },
      executioner: { sky: '#0d1112', wall: '#1b2224', seam: '#0e1314', trim: '#3f6212', floor: ['#151a1c', '#1a2124', '#20282b', '#263033'], grid: '#0b0e10', accent: '#84cc16', prop: 'gallows' },
      sentinel: { sky: '#091426', wall: '#122645', seam: '#0a162b', trim: '#0284c7', floor: ['#101e33', '#142640', '#192f4f', '#1e385e'], grid: '#08101c', accent: '#38bdf8', prop: 'storm' },
      boss: { sky: '#180a16', wall: '#2c1328', seam: '#160814', trim: '#7e22ce', floor: ['#1e1121', '#251529', '#2d1a33', '#361f3d'], grid: '#110814', accent: '#facc15', prop: 'fortress' },
      boss_lich: { sky: '#081320', wall: '#11253b', seam: '#091524', trim: '#b45309', floor: ['#0f1c2b', '#142436', '#192c42', '#1f364f'], grid: '#08101a', accent: '#38bdf8', prop: 'clockwork' },
      boss_colossus: { sky: '#1c0f08', wall: '#331c10', seam: '#1a0d07', trim: '#b45309', floor: ['#241712', '#2b1c16', '#33211a', '#3c271f'], grid: '#140c09', accent: '#f59e0b', prop: 'obsidian' },
      boss_vampire: { sky: '#18060c', wall: '#2e0d18', seam: '#18060c', trim: '#be123c', floor: ['#210a12', '#290d16', '#33101b', '#3d1321'], grid: '#120509', accent: '#fb7185', prop: 'cathedral' },
      boss_hydra: { sky: '#061712', wall: '#0c2b22', seam: '#061a14', trim: '#15803d', floor: ['#092119', '#0c2b21', '#0f3629', '#134232'], grid: '#05140f', accent: '#4ade80', prop: 'swamp' },
      boss_astral: { sky: '#09071f', wall: '#13103b', seam: '#0a0824', trim: '#6366f1', floor: ['#0f0d2b', '#141138', '#191547', '#1f1a57'], grid: '#07061a', accent: '#fde047', prop: 'cosmos' },
      wanderer: { sky: '#070f16', wall: '#11212b', seam: '#09141a', trim: '#1e3a4c', floor: ['#0d1a21', '#11222b', '#152b36', '#1a3442'], grid: '#071015', accent: '#c084fc', prop: 'woods' },
      wanderer_alt: { sky: '#0c081c', wall: '#1a1236', seam: '#0e0921', trim: '#581c87', floor: ['#120d26', '#171130', '#1d153d', '#241a4a'], grid: '#0a0717', accent: '#e879f9', prop: 'woods' },
    };

    function drawBrazier(bx, by, tF, flameCol = '#fb923c') {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.14)';
      ctx.beginPath();
      ctx.arc(bx + 2, by + 2, 24 + (tF === 1 ? 3 : 0), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx - 2, by + 6, 8, 4);
      ctx.fillStyle = flameCol;
      ctx.fillRect(bx - 1, by + 1 - tF, 6, 5 + tF);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx, by + 2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 1, by + 3, 2, 2);
    }

    function drawArenaBackdrop(theme, tF, clock) {
      // 1. Custom Sky & Panoramic Back Wall
      ctx.fillStyle = theme.sky;
      ctx.fillRect(0, 0, W, 46);
      ctx.fillStyle = theme.wall;
      ctx.fillRect(0, 12, W, 32);
      ctx.fillStyle = theme.seam;
      for (let x = 0; x < W; x += 26) {
        ctx.fillRect(x, 12, 1, 32);
        ctx.fillRect(x + 13, 26, 1, 18);
      }
      ctx.fillRect(0, 26, W, 1);
      ctx.fillStyle = theme.trim;
      ctx.fillRect(0, 44, W, 2);

      // 2. Thematic Side Scenery (Panoramic Left + Right Wings + Center Vista)
      const p = theme.prop;
      if (p === 'sewer') {
        [38, 124, 376, 458].forEach((gx) => {
          ctx.fillStyle = '#0f2419';
          ctx.fillRect(gx - 8, 16, 16, 18);
          ctx.fillStyle = '#334155';
          for (let b = -6; b <= 6; b += 4) ctx.fillRect(gx + b, 17, 2, 16);
          const drip = (Math.floor(clock / 180 + gx) % 14);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(gx - 2, 34 + drip, 3, 4);
          ctx.fillRect(gx - 8, 56, 18, 6);
        });
      } else if (p === 'rust_forge') {
        [34, 96, 400, 462].forEach((fx) => {
          ctx.fillStyle = '#451a03';
          ctx.fillRect(fx - 10, 14, 20, 30);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(fx - 6, 22, 12, 16);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(fx - 4, 26, 8, 8);
          ctx.fillStyle = '#7c2d12';
          ctx.fillRect(fx - 12, 14, 24, 3);
        });
      } else if (p === 'cellar') {
        [24, 52, 434, 462].forEach((bx) => {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(bx, 22, 18, 22);
          ctx.fillStyle = '#451a03';
          ctx.fillRect(bx, 27, 18, 2);
          ctx.fillRect(bx, 37, 18, 2);
        });
        ctx.fillStyle = '#09070e';
        ctx.fillRect(232, 14, 36, 30);
        ctx.fillStyle = '#1e1b2e';
        ctx.fillRect(236, 18, 28, 26);
      } else if (p === 'cave') {
        for (let sx = 12; sx < W; sx += 34) {
          const sh = 10 + ((sx * 7) % 14);
          ctx.fillStyle = '#090d1f';
          ctx.fillRect(sx, 0, 8, sh);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(sx + 2, 0, 4, sh + 4);
        }
        [44, 100, 396, 452].forEach((cx) => {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(cx - 2, 34, 4, 10);
          ctx.fillRect(cx + 3, 38, 3, 6);
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(cx - 1, 35, 2, 4);
        });
      } else if (p === 'catacomb') {
        [36, 98, 248, 400, 462].forEach((ax) => {
          ctx.fillStyle = '#0f131c';
          ctx.fillRect(ax - 10, 14, 20, 28);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(ax - 3, 28, 6, 5);
          ctx.fillStyle = '#0f131c';
          ctx.fillRect(ax - 2, 30, 1, 1);
          ctx.fillRect(ax + 1, 30, 1, 1);
        });
        drawBrazier(68, 26, tF, '#38bdf8');
        drawBrazier(430, 26, tF, '#38bdf8');
      } else if (p === 'graveyard') {
        ctx.fillStyle = '#070b18';
        ctx.fillRect(0, 0, W, 46);
        for (let sx = 16; sx < W; sx += 43) {
          ctx.fillStyle = sx % 2 ? '#e2e8f0' : '#94a3b8';
          ctx.fillRect(sx, (sx * 3) % 24 + 3, 1, 1);
        }
        // Crescent Moon
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(250, 16, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#070b18';
        ctx.beginPath();
        ctx.arc(254, 14, 9, 0, Math.PI * 2);
        ctx.fill();
        // Tombstones & Iron Fence
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 38, W, 2);
        for (let fx = 6; fx < W; fx += 14) ctx.fillRect(fx, 32, 2, 14);
        [40, 88, 406, 456].forEach((tx) => {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(tx - 6, 28, 12, 16);
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx - 4, 31, 8, 2);
        });
      } else if (p === 'ruins' || p === 'briar_woods') {
        ctx.fillStyle = p === 'briar_woods' ? '#09150d' : '#0d1a14';
        ctx.fillRect(0, 0, W, 46);
        const colTrunk = p === 'briar_woods' ? '#451a03' : '#334155';
        const colLeaf = p === 'briar_woods' ? '#15803d' : '#166534';
        [26, 74, 198, 298, 424, 472].forEach((px) => {
          ctx.fillStyle = colTrunk;
          ctx.fillRect(px - 5, 10, 10, 36);
          ctx.fillStyle = colLeaf;
          ctx.fillRect(px - 12, 2, 24, 14);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(px - 1, 20, 2, 8);
        });
      } else if (p === 'camp') {
        for (let sx = 4; sx < W; sx += 16) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(sx, 14, 8, 32);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(sx + 2, 10, 4, 4);
        }
        [52, 444].forEach((bx) => {
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(bx - 8, 16, 16, 22);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(bx - 2, 22, 4, 8);
        });
        drawBrazier(86, 28, tF);
        drawBrazier(410, 28, tF);
      } else if (p === 'magma' || p === 'obsidian') {
        ctx.fillStyle = '#1c0907';
        ctx.fillRect(0, 0, W, 46);
        [44, 104, 396, 456].forEach((lx) => {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(lx - 6, 8, 12, 38);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(lx - 2, 10 + (tF * 3), 4, 32);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(lx - 10, 44, 20, 4);
        });
      } else if (p === 'treasure') {
        [46, 114, 386, 454].forEach((gx) => {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(gx - 14, 34, 28, 12);
          ctx.fillStyle = '#eab308';
          ctx.fillRect(gx - 10, 28, 20, 6);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(gx - 5, 31, 3, 3);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(gx + 3, 35, 3, 3);
        });
        drawBrazier(78, 24, tF);
        drawBrazier(418, 24, tF);
      } else if (p === 'cult' || p === 'library') {
        [34, 86, 412, 464].forEach((px) => {
          if (p === 'library') {
            ctx.fillStyle = '#451a03';
            ctx.fillRect(px - 12, 10, 24, 36);
            ['#ef4444', '#38bdf8', '#facc15', '#4ade80'].forEach((bc, bi) => {
              ctx.fillStyle = bc;
              ctx.fillRect(px - 10 + bi * 5, 14, 3, 9);
              ctx.fillRect(px - 10 + bi * 5, 28, 3, 9);
            });
          } else {
            ctx.fillStyle = '#581c87';
            ctx.fillRect(px - 7, 14, 14, 24);
            ctx.fillStyle = '#c084fc';
            ctx.fillRect(px - 2, 20, 4, 10);
          }
        });
        drawBrazier(60, 26, tF, p === 'library' ? '#f43f5e' : '#c084fc');
        drawBrazier(436, 26, tF, p === 'library' ? '#f43f5e' : '#c084fc');
      } else if (p === 'spectral') {
        [52, 118, 382, 448].forEach((mx) => {
          ctx.fillStyle = '#0f766e';
          ctx.fillRect(mx - 10, 12, 20, 32);
          ctx.fillStyle = '#134e4a';
          ctx.fillRect(mx - 7, 15, 14, 26);
          const wy = 24 + Math.round(Math.sin(clock / 400 + mx) * 4);
          ctx.fillStyle = '#5eead4';
          ctx.fillRect(mx - 2, wy, 4, 4);
        });
      } else if (p === 'storm') {
        ctx.fillStyle = '#091426';
        ctx.fillRect(0, 0, W, 46);
        [54, 444].forEach((tx) => {
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx - 6, 12, 12, 34);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(tx - 8, 12, 16, 4);
          ctx.fillRect(tx - 2, 6, 4, 6);
        });
        if (Math.floor(clock / 180) % 5 === 0) {
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(54, 10);
          ctx.lineTo(140, 20);
          ctx.lineTo(250, 12);
          ctx.lineTo(444, 10);
          ctx.stroke();
        }
      } else if (p === 'clockwork') {
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        [72, 250, 428].forEach((cx, ci) => {
          const r = ci === 1 ? 18 : 13;
          ctx.beginPath();
          ctx.arc(cx, 24, r, 0, Math.PI * 2);
          ctx.stroke();
          const ang = (clock / (ci === 1 ? 900 : -650));
          ctx.beginPath();
          ctx.moveTo(cx, 24);
          ctx.lineTo(cx + Math.cos(ang) * (r - 3), 24 + Math.sin(ang) * (r - 3));
          ctx.stroke();
        });
      } else if (p === 'cathedral') {
        ctx.fillStyle = '#9f1239';
        ctx.beginPath();
        ctx.arc(250, 18, 14, 0, Math.PI * 2);
        ctx.fill();
        [68, 432].forEach((wx) => {
          ctx.fillStyle = '#4c0519';
          ctx.fillRect(wx - 10, 10, 20, 34);
          ctx.fillStyle = '#fb7185';
          ctx.fillRect(wx - 6, 14, 12, 26);
        });
        drawBrazier(106, 26, tF, '#f43f5e');
        drawBrazier(392, 26, tF, '#f43f5e');
      } else if (p === 'swamp') {
        ctx.fillStyle = '#061712';
        ctx.fillRect(0, 0, W, 46);
        [36, 98, 402, 464].forEach((px) => {
          ctx.fillStyle = '#14532d';
          ctx.fillRect(px - 6, 12, 12, 34);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(px - 4, 24, 3, 6);
        });
      } else if (p === 'cosmos') {
        ctx.fillStyle = '#09071f';
        ctx.fillRect(0, 0, W, 46);
        for (let sx = 12; sx < W; sx += 29) {
          ctx.fillStyle = sx % 2 ? '#fde047' : '#a5b4fc';
          ctx.fillRect(sx, (sx * 11) % 34 + 3, 2, 2);
        }
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(250, 24, 72, 14, -0.15, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Default arena / furnace / gallows / fortress / woods twin braziers & arches
        [44, 118, 382, 456].forEach((bx) => {
          ctx.fillStyle = theme.seam;
          ctx.fillRect(bx - 10, 14, 20, 30);
        });
        drawBrazier(78, 25, tF, theme.accent);
        drawBrazier(420, 25, tF, theme.accent);
      }

      // 3. Panoramic 2.5D Perspective Floor (horizon y=46 -> foreground y=128)
      const [c0, c1, c2, c3] = theme.floor;
      const floorBands = [
        [46, 56, c0],
        [56, 70, c1],
        [70, 90, c2],
        [90, 128, c3],
      ];
      for (const [y0, y1, col] of floorBands) {
        ctx.fillStyle = col;
        ctx.fillRect(0, y0, W, y1 - y0);
      }

      const midX = Math.round(W / 2);
      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      for (let i = -13; i <= 13; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.round(midX + i * 18), 46);
        ctx.lineTo(Math.round(midX + i * 58), 128);
        ctx.stroke();
      }
      [54, 65, 80, 100].forEach((hy) => {
        ctx.fillStyle = theme.grid;
        ctx.fillRect(0, hy, W, 1);
      });
    }

    function drawFrame() {
      ctx.save();
      if (anim.shake > 0.2) {
        const sx = Math.round((Math.random() - 0.5) * anim.shake);
        const sy = Math.round((Math.random() - 0.5) * anim.shake);
        ctx.translate(sx, sy);
      }

      const theme = ARENA_THEMES[enemySpriteName] || ARENA_THEMES.boss;
      const tFrame = Math.floor(anim.idleClock / 140) % 3;
      drawArenaBackdrop(theme, tFrame, anim.idleClock);

      // Optional dark flash during Ultra Rare / Legendary finishers
      if (anim.darkT > 0) {
        ctx.fillStyle = `rgba(6, 4, 14, ${Math.min(0.58, anim.darkT * 2)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 3. Hero afterimages
      const spriteFrame = Math.floor(anim.idleClock / 320) % 2;
      const heroImg = PixelSprites.getFrame(heroSpriteName || 'hero', spriteFrame);
      const enemyImg = PixelSprites.getFrame(enemySpriteName, (spriteFrame + 1) % 2);

      for (const g of anim.hero.ghosts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, g.life * 2);
        ctx.fillStyle = g.color;
        ctx.fillRect(Math.round(g.x - 10), Math.round(g.y - 24), 20, 20);
        ctx.restore();
      }

      // 4. Draw Enemy (mid-ground right)
      const ex = Math.round(ENEMY_HOME.x + anim.enemy.x);
      const ey = Math.round(ENEMY_HOME.y + anim.enemy.y - anim.enemy.jump);
      const ew = Math.round(16 * ENEMY_HOME.scale);
      const eh = Math.round(16 * ENEMY_HOME.scale);
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.fillRect(Math.round(ex - ew * 0.4), ENEMY_HOME.y - 1, Math.round(ew * 0.8), 4);
      if (enemyImg) {
        ctx.drawImage(enemyImg, Math.round(ex - ew / 2), ey - eh, ew, eh);
        if (anim.enemy.flash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.fillRect(Math.round(ex - ew / 2), ey - eh, ew, eh);
        }
      }
      if (anim.enemy.auraT > 0 && anim.enemy.aura) {
        ctx.strokeStyle = anim.enemy.aura;
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(ex - ew / 2 - 2), ey - eh - 2, ew + 4, eh + 4);
      }

      // 5. Draw Hero (foreground left)
      const hx = Math.round(HERO_HOME.x + anim.hero.x);
      const hy = Math.round(HERO_HOME.y + anim.hero.y - anim.hero.jump);
      const hw = Math.round(16 * HERO_HOME.scale);
      const hh = Math.round(16 * HERO_HOME.scale);
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.fillRect(Math.round(hx - hw * 0.42), HERO_HOME.y - 1, Math.round(hw * 0.84), 5);
      if (heroImg) {
        ctx.save();
        ctx.translate(hx, hy - hh / 2);
        if (Math.abs(anim.hero.rot) > 0.05) {
          ctx.rotate(anim.hero.rot);
        }
        ctx.drawImage(heroImg, -hw / 2, -hh / 2, hw, hh);
        if (anim.hero.flash > 0) {
          ctx.fillStyle = 'rgba(255, 100, 100, 0.55)';
          ctx.fillRect(-hw / 2, -hh / 2, hw, hh);
        }
        ctx.restore();
      }
      if (anim.hero.auraT > 0 && anim.hero.aura) {
        ctx.strokeStyle = anim.hero.aura;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy - hh / 2, 22, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6. VFX Shapes
      for (const v of anim.vfx) {
        const p = 1 - v.life / v.maxLife;
        if (v.kind === 'spark') {
          ctx.fillStyle = v.color;
          ctx.fillRect(Math.round(v.x), Math.round(v.y), v.size, v.size);
        } else if (v.kind === 'slash') {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(v.x - 16, v.y - 14 + p * 8);
          ctx.lineTo(v.x + 16, v.y + 14);
          ctx.stroke();
          ctx.strokeStyle = v.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(v.x - 18, v.y - 10 + p * 8);
          ctx.lineTo(v.x + 14, v.y + 18);
          ctx.stroke();
        } else if (v.kind === 'fire_pillar') {
          const ph = Math.round(54 * Math.sin(Math.min(1, p * 1.4) * Math.PI));
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(Math.round(v.x - 12), Math.round(v.y - ph), 24, ph);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(Math.round(v.x - 8), Math.round(v.y - ph + 4), 16, Math.max(0, ph - 4));
          ctx.fillStyle = '#facc15';
          ctx.fillRect(Math.round(v.x - 4), Math.round(v.y - ph + 8), 8, Math.max(0, ph - 8));
        } else if (v.kind === 'ice_spikes') {
          const h1 = Math.round(32 * (1 - p * 0.6));
          [
            [-14, h1 * 0.7],
            [-4, h1],
            [6, h1 * 0.85],
            [14, h1 * 0.55],
          ].forEach(([ox, sh]) => {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(Math.round(v.x + ox - 3), Math.round(v.y - sh), 6, Math.round(sh));
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(Math.round(v.x + ox - 1), Math.round(v.y - sh + 2), 2, Math.max(2, Math.round(sh - 4)));
          });
        } else if (v.kind === 'onyx_ring') {
          const rad = 10 + p * 18;
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(v.x, v.y, rad, rad * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 7. Floating Combat Numbers
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      for (const f of anim.floats) {
        ctx.fillStyle = '#09070e';
        ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
      }

      ctx.restore();
    }

    return { tick, drawFrame, triggerAction };
  }

  // Open Battle Modal and manage interactive planning + 2.5D animated autobattler loop
  function openBattleModal({ state, enemy, onComplete, onClose }) {
    const backdrop = document.getElementById('modal-backdrop');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    const closeBtn = document.getElementById('modal-close');

    const starStr = enemy.stars ? ` ${'★'.repeat(enemy.stars)}` : '';
    titleEl.textContent = `${enemy.name.toUpperCase()}${starStr}`;
    backdrop.classList.remove('hidden');
    const modalScroll = document.getElementById('modal-scroll');
    if (modalScroll) modalScroll.scrollTop = 0;

    const baseTypes = CORE_TYPES.filter((t) => Boolean(state.runes[t]));
    const secretTypes = SECRET_KEYS.filter((k) => Boolean(state.secretRunes && state.secretRunes[k]));
    const availableTypes = [...baseTypes, ...secretTypes];
    const defaultBase = baseTypes[0] || availableTypes[0];
    const MAX_PARADIGM_PLAYS_PER_COMBAT = 1;

    const extraBeats = Math.min(10, secretTypes.reduce(
      (sum, k) => {
        const eff = getDisplayRune(k);
        if (!eff || !eff.grantsExtraBeats) return sum;
        const trig = Math.max(1, Math.floor((eff.repeatHits || 1) / (eff.baseRepeatHits || 1)));
        return sum + eff.grantsExtraBeats * trig;
      },
      0
    ));
    const totalBeats = 5 + extraBeats;
    const enemyMoves = enemy.moves.slice(0, 5);
    while (enemyMoves.length < totalBeats) {
      enemyMoves.push({
        label: 'Staggered',
        passive: true,
        atk: 0,
        blk: 0,
        desc: 'Amber Sanctuary: Enemy takes NO action on this extra beat!',
      });
    }

    function getRawRune(t) {
      if (!t) return null;
      if (isSecretType(t)) return (state.secretRunes && state.secretRunes[t]) || null;
      return state.runes[t] || null;
    }

    function getDisplayRune(t) {
      const raw = getRawRune(t);
      if (!raw) return null;
      return getEffectiveRune(raw, t, state.slotBuffs);
    }

    function getRuneIdentity(t) {
      const r = getRawRune(t);
      return r ? r.uid || r.id || t : t;
    }

    function getExtraSlotRuneBaseName(r) {
      return String((r && r.name) || '')
        .replace(/\++$/, '')
        .trim();
    }

    const defaultSeq = [
      defaultBase,
      baseTypes[1] || defaultBase,
      defaultBase,
      baseTypes[2] || defaultBase,
      baseTypes[1] || defaultBase,
    ];
    let sequence = state.lastSequence
      ? state.lastSequence.slice(0, totalBeats).map((t) => (availableTypes.includes(t) ? t : defaultBase))
      : defaultSeq.slice(0, totalBeats);
    while (sequence.length < totalBeats) {
      sequence.push(baseTypes[sequence.length % Math.max(1, baseTypes.length)] || defaultBase);
    }

    let selectedSlot = 0;
    let targetMode = 'main'; // 'main' | 'sub'
    let activeSubEditIdx = null;
    let subAssignments = {};
    if (state.lastSubAssignments && typeof state.lastSubAssignments === 'object') {
      for (const [k, v] of Object.entries(state.lastSubAssignments)) {
        const bIdx = Number(k);
        if (Number.isInteger(bIdx) && bIdx >= 0 && bIdx < totalBeats && availableTypes.includes(v)) {
          subAssignments[bIdx] = v;
        }
      }
    } else if (
      Number.isInteger(state.lastSubBeatIdx) &&
      state.lastSubBeatIdx >= 0 &&
      state.lastSubBeatIdx < totalBeats &&
      state.lastSubSlotType &&
      availableTypes.includes(state.lastSubSlotType)
    ) {
      subAssignments[state.lastSubBeatIdx] = state.lastSubSlotType;
    }

    let running = false;
    let rafId = null;
    let stepTimer = null;
    let lastRaf = performance.now();

    function getSlotGroupKey(t) {
      const r = getRawRune(t);
      if (!r || !r.extraSlot) return null;
      return getExtraSlotRuneBaseName(r) || t;
    }

    function getUnlockedSubSlotCount() {
      const distinctGroups = new Set();
      for (const t of sequence) {
        const g = getSlotGroupKey(t);
        if (g) distinctGroups.add(g);
      }
      return Math.min(totalBeats, distinctGroups.size);
    }

    function countParadigmTotal(t) {
      const r = getRawRune(t);
      if (!r || !isParadigmRune(r)) return 0;
      const targetId = getRuneIdentity(t);
      let count = 0;
      for (const s of sequence) {
        if (s && getRawRune(s) && getRuneIdentity(s) === targetId) count += 1;
      }
      for (const subT of Object.values(subAssignments)) {
        if (subT && getRawRune(subT) && getRuneIdentity(subT) === targetId) count += 1;
      }
      return count;
    }

    function canPlaceRuneInTarget(t, mode, idx) {
      const r = getRawRune(t);
      if (!t || !r) return false;
      if (isParadigmRune(r)) {
        const currentAtTarget = mode === 'sub' ? subAssignments[idx] : sequence[idx];
        if (currentAtTarget && getRuneIdentity(currentAtTarget) === getRuneIdentity(t)) return true;
        return countParadigmTotal(t) < MAX_PARADIGM_PLAYS_PER_COMBAT;
      }
      return true;
    }

    function sanitizePlan() {
      // Enforce max 1 per Paradigm rune (Secrets); core runes can repeat freely across beats
      const mainCounts = {};
      for (let idx = 0; idx < sequence.length; idx++) {
        let t = availableTypes.includes(sequence[idx]) ? sequence[idx] : defaultBase;
        const r = getRawRune(t);
        const id = getRuneIdentity(t);
        if (isParadigmRune(r) && (mainCounts[id] || 0) >= MAX_PARADIGM_PLAYS_PER_COMBAT) {
          t = defaultBase;
        }
        sequence[idx] = t;
        const finalId = getRuneIdentity(t);
        mainCounts[finalId] = (mainCounts[finalId] || 0) + 1;
      }

      // Drop sub-slots on non-slot beats, self-referencing beats, duplicate Paradigm (>1), or >1 slot per +SLOT rune
      const usedGroups = new Set();
      const usedRestrictedIds = new Set(
        sequence.filter((t) => {
          const r = getRawRune(t);
          return isParadigmRune(r);
        }).map((t) => getRuneIdentity(t))
      );
      const nextSubAssignments = {};
      for (const idx of Object.keys(subAssignments)
        .map(Number)
        .sort((a, b) => a - b)) {
        const subT = subAssignments[idx];
        if (!Number.isInteger(idx) || idx < 0 || idx >= totalBeats) continue;
        const hostGroup = getSlotGroupKey(sequence[idx]);
        if (!hostGroup || usedGroups.has(hostGroup)) continue;
        const subR = getRawRune(subT);
        if (!subT || !subR || subT === sequence[idx]) continue;
        if (isParadigmRune(subR)) {
          const pid = getRuneIdentity(subT);
          if (usedRestrictedIds.has(pid)) continue;
          usedRestrictedIds.add(pid);
        }
        usedGroups.add(hostGroup);
        nextSubAssignments[idx] = subT;
      }
      subAssignments = nextSubAssignments;

      const maxSub = getUnlockedSubSlotCount();
      if (maxSub === 0) {
        targetMode = 'main';
        activeSubEditIdx = null;
      } else if (
        activeSubEditIdx !== null &&
        (activeSubEditIdx < 0 || activeSubEditIdx >= totalBeats || !getSlotGroupKey(sequence[activeSubEditIdx]))
      ) {
        targetMode = 'main';
        activeSubEditIdx = null;
      }

      state.lastSubAssignments = { ...subAssignments };
      const firstSub = Object.entries(subAssignments)[0];
      state.lastSubBeatIdx = firstSub ? Number(firstSub[0]) : null;
      state.lastSubSlotType = firstSub ? firstSub[1] : null;
    }

    sanitizePlan();

    function cleanupTimers() {
      if (rafId) cancelAnimationFrame(rafId);
      if (stepTimer) clearTimeout(stepTimer);
      rafId = null;
      stepTimer = null;
    }

    closeBtn.onclick = () => {
      if (running) return;
      activeBattleHook = null;
      cleanupTimers();
      backdrop.classList.add('hidden');
      onClose && onClose();
    };

    // Build static layout ONCE so #battle-canvas runs at 60fps uninterrupted
    bodyEl.innerHTML = `
      <div class="battle-stage-shell">
        <canvas id="battle-canvas" width="500" height="128"></canvas>
        <div class="battle-hud-strip">
          <div class="fighter-hud">
            <div class="fighter-title-row">
              <strong>YOU</strong>
              <span class="blk-pill" id="p-blk-text">${renderActionImgHtml('act_blk')} 0</span>
            </div>
            <div class="bar-wrap">
              <div class="bar-fill" id="p-hp-fill"></div>
              <div class="bar-text" id="p-hp-text"></div>
            </div>
            <div class="fighter-stats">
              <span id="p-gold-text">${renderCoinSpan(0, '+')}</span>
              <span style="color:#c084fc" id="p-doom-text">${renderActionImgHtml('act_doom')} 0</span>
              <span style="color:#fb923c;display:none" id="p-erode-text"></span>
            </div>
          </div>

          <div class="vs-col">
            <img class="vs-swords-icon" src="${PixelSprites.getDataUrl('act_vs', 0)}" alt="VS" />
          </div>

          <div class="fighter-hud right">
            <div class="fighter-title-row">
              <span class="blk-pill" id="e-blk-text">${renderActionImgHtml('act_blk')} 0</span>
              <strong>${enemy.name}</strong>
            </div>
            <div class="bar-wrap">
              <div class="bar-fill" id="e-hp-fill"></div>
              <div class="bar-text" id="e-hp-text"></div>
            </div>
            <div class="fighter-stats">
              <span style="color:#fb923c;display:none" id="e-erode-text"></span>
              <span style="color:#c084fc" id="e-doom-text">${renderActionImgHtml('act_doom')} 0</span>
              <span>${renderCoinSpan(enemy.rewardGold)}</span>
            </div>
          </div>
        </div>
      </div>

      ${enemy.trait && enemy.trait !== 'none' ? `<div class="trait-banner">${enemy.traitDesc}</div>` : ''}

      <div class="timeline-section">
        <div class="timeline-label">Enemy</div>
        <div class="beat-row" id="enemy-beat-row"></div>
      </div>

      <div class="timeline-section">
        <div class="timeline-label">Your Order</div>
        <div class="beat-row" id="player-beat-row"></div>
      </div>

      <div id="palette-mount"></div>
      <div id="banned-mount"></div>
      <div class="combat-log hidden" id="combat-log"></div>
      <div class="combat-actions" id="actions-mount"></div>
    `;

    function renderActionImgHtml(iconName) {
      return `<img class="action-icon" src="${PixelSprites.getDataUrl(iconName, 0)}" alt="" />`;
    }

    const battleCanvas = document.getElementById('battle-canvas');
    const stage = createArenaStage(battleCanvas, enemy.sprite, state.avatarKey || 'hero');

    function animLoop(now) {
      const dt = Math.min(0.05, (now - lastRaf) / 1000);
      lastRaf = now;
      stage.tick(dt);
      stage.drawFrame();
      rafId = requestAnimationFrame(animLoop);
    }
    rafId = requestAnimationFrame(animLoop);

    const GEM_SLOT_HEX = { A: '#611c22', B: '#1a4969', C: '#422263', D: '#215735' };
    const ENEMY_INTENT_HEX = { atk: '#521f22', blk: '#1d3c57', doom: '#3b1e54', heal: '#1d4a2f' };

    function buildSplitBgStyle(colors) {
      if (!colors || colors.length <= 1) return '';
      if (colors.length === 2) {
        return ` style="background: linear-gradient(135deg, ${colors[0]} 0%, ${colors[0]} 50%, ${colors[1]} 50%, ${colors[1]} 100%)"`;
      }
      if (colors.length === 3) {
        return ` style="background: linear-gradient(135deg, ${colors[0]} 0%, ${colors[0]} 33.33%, ${colors[1]} 33.33%, ${colors[1]} 66.66%, ${colors[2]} 66.66%, ${colors[2]} 100%)"`;
      }
      return ` style="background: conic-gradient(${colors[1]} 0deg 90deg, ${colors[3]} 90deg 180deg, ${colors[2]} 180deg 270deg, ${colors[0]} 270deg 360deg)"`;
    }

    function renderEnemyMoveSymbols(m) {
      const chips = [];
      if (m.atk) chips.push(`<span class="seq-stat" style="color:#ef4444">${renderActionImg('act_atk')}${m.atk}</span>`);
      if (m.blk) chips.push(`<span class="seq-stat" style="color:#38bdf8">${renderActionImg('act_blk')}${m.blk}</span>`);
      if (m.healEnemy) chips.push(`<span class="seq-stat" style="color:#4ade80">${renderActionImg('act_heal')}+${m.healEnemy}</span>`);
      if (m.doomPlayer) chips.push(`<span class="seq-stat" style="color:#c084fc">${renderActionImg('act_doom')}+${m.doomPlayer}</span>`);
      if (m.erodePlayer) chips.push(`<span class="seq-stat" style="color:#fb923c">${renderActionImg('act_erode')}+${m.erodePlayer}</span>`);
      if (m.cleanseEnemyDoom) chips.push(`<span class="seq-stat" style="color:#a7f3d0">-${m.cleanseEnemyDoom}${renderActionImg('act_doom')}</span>`);
      if (m.cleanseEnemyErosion) chips.push(`<span class="seq-stat" style="color:#a7f3d0">-${m.cleanseEnemyErosion}${renderActionImg('act_erode')}</span>`);
      return chips.length ? `<div class="seq-stats">${chips.join('')}</div>` : `<span style="color:var(--muted)">—</span>`;
    }

    function syncUI(battleSnap = null) {
      const pHp = battleSnap ? battleSnap.pHp : state.hp;
      const pMaxHp = battleSnap ? battleSnap.pMaxHp : state.maxHp;
      const pBlk = battleSnap ? battleSnap.pBlock : 0;
      const pDoomVal = battleSnap ? battleSnap.pDoom : 0;
      const eHp = battleSnap ? battleSnap.eHp : enemy.hp;
      const eMaxHp = enemy.maxHp;
      const eBlk = battleSnap ? battleSnap.eBlock : (enemy.startBlock || 0);
      const eDoom = battleSnap ? battleSnap.eDoom : 0;
      const pErosionVal = battleSnap ? battleSnap.pErosion : 0;
      const eErosionVal = battleSnap ? battleSnap.eErosion : 0;
      const goldEarned = battleSnap ? battleSnap.goldEarned : 0;
      const activeBeat = battleSnap ? battleSnap.beatIdx : -1;
      const logs = battleSnap ? battleSnap.logs : [];
      const seqKey = sequence.join('');
      const isBanned = enemy.bannedOrders.includes(seqKey);

      document.getElementById('p-hp-fill').style.width = `${Math.max(0, (pHp / pMaxHp) * 100)}%`;
      document.getElementById('p-hp-text').innerHTML = `${renderActionImg('act_heal')} ${pHp}/${pMaxHp}`;
      document.getElementById('p-blk-text').innerHTML = `${renderActionImg('act_blk')} ${pBlk}`;
      document.getElementById('p-gold-text').innerHTML = `${renderCoinSpan(goldEarned, '+')}`;
      document.getElementById('p-doom-text').innerHTML = `${renderActionImg('act_doom')} ${pDoomVal}`;
      const pErodeEl = document.getElementById('p-erode-text');
      if (pErodeEl) {
        pErodeEl.style.display = pErosionVal > 0 ? '' : 'none';
        if (pErosionVal > 0) pErodeEl.innerHTML = `${renderActionImg('act_erode')} -${pErosionVal}`;
      }

      document.getElementById('e-hp-fill').style.width = `${Math.max(0, (eHp / eMaxHp) * 100)}%`;
      document.getElementById('e-hp-text').innerHTML = `${renderActionImg('act_heal')} ${eHp}/${eMaxHp}`;
      document.getElementById('e-blk-text').innerHTML = `${renderActionImg('act_blk')} ${eBlk}`;
      document.getElementById('e-doom-text').innerHTML = `${renderActionImg('act_doom')} ${eDoom}`;
      const eErodeEl = document.getElementById('e-erode-text');
      if (eErodeEl) {
        eErodeEl.style.display = eErosionVal > 0 ? '' : 'none';
        if (eErosionVal > 0) eErodeEl.innerHTML = `${renderActionImg('act_erode')} -${eErosionVal}`;
      }

      const eRow = document.getElementById('enemy-beat-row');
      eRow.style.gridTemplateColumns = totalBeats > 5 ? `repeat(${totalBeats}, minmax(0, 1fr))` : '';
      eRow.innerHTML = enemyMoves
        .map((m, idx) => {
          const intentTypes = [];
          if (m.atk) intentTypes.push('atk');
          if (m.blk) intentTypes.push('blk');
          if (m.doomPlayer || m.erodePlayer) intentTypes.push('doom');
          if (m.healEnemy || m.cleanseEnemyDoom || m.cleanseEnemyErosion) intentTypes.push('heal');
          const intentCls = intentTypes.length > 1 ? 'intent-multi' : intentTypes.length === 1 ? `intent-${intentTypes[0]}` : '';
          const splitStyle = intentTypes.length > 1 ? buildSplitBgStyle(intentTypes.map((k) => ENEMY_INTENT_HEX[k])) : '';
          return `
          <div class="beat-slot enemy-slot ${intentCls} ${m.passive ? 'passive-beat' : ''} ${activeBeat === idx ? 'active-beat' : ''}"${splitStyle} data-tip-title="Enemy Beat ${idx + 1}" data-tip-sub="${escAttr(m.label)}" data-tip-desc="${escAttr(m.desc)}" data-tip-color="#f87171">
            <span class="beat-num">${idx + 1}</span>
            ${m.passive ? `<span style="color:#fbbf24;font-size:10px;font-weight:700">REST</span>` : renderEnemyMoveSymbols(m)}
          </div>
        `;
        })
        .join('');

      const pRow = document.getElementById('player-beat-row');
      pRow.style.gridTemplateColumns = totalBeats > 5 ? `repeat(${totalBeats}, minmax(0, 1fr))` : '';
      sanitizePlan();
      const placedGroups = new Set();
      for (const idxKey of Object.keys(subAssignments)) {
        const gKey = getSlotGroupKey(sequence[Number(idxKey)]);
        if (gKey) placedGroups.add(gKey);
      }
      const editingGroupKey =
        !running && targetMode === 'sub' && activeSubEditIdx !== null
          ? getSlotGroupKey(sequence[activeSubEditIdx])
          : null;

      function getTypeBgStyle(rTypes, fallbackType) {
        if (rTypes.length > 1) {
          return buildSplitBgStyle(
            rTypes.map((k) => GEM_SLOT_HEX[k] || getGemMeta(k).slotHex || '#403731')
          );
        }
        if (isSecretType(fallbackType)) {
          return ` style="background: ${getGemMeta(fallbackType).slotHex || '#3b2454'}"`;
        }
        return '';
      }

      pRow.innerHTML = sequence
        .map((type, idx) => {
          const rune = getDisplayRune(type);
          const rTypes = rune ? getRuneTypes(rune) : [type];
          const gemCls = rTypes.length > 1 ? 'gem-multi' : isSecretType(type) ? 'gem-secret' : `gem-${type}`;
          const splitStyle = getTypeBgStyle(rTypes, type);
          const isSel = !running && targetMode === 'main' && selectedSlot === idx;
          const isSubSel = !running && targetMode === 'sub' && activeSubEditIdx === idx;
          const hostGroup = getSlotGroupKey(type);
          const assignedSubType = hostGroup ? subAssignments[idx] || null : null;
          const subRune = assignedSubType ? getDisplayRune(assignedSubType) : null;
          const subTypes = subRune ? getRuneTypes(subRune) : [];
          const subSplitStyle = subRune ? getTypeBgStyle(subTypes, assignedSubType) : '';
          const canShowEmptySlot = Boolean(hostGroup && !running && (!placedGroups.has(hostGroup) || editingGroupKey === hostGroup));
          const showThisSub = Boolean(subRune) || canShowEmptySlot;
          const subHtml = showThisSub
            ? subRune
              ? `<div class="beat-subslot ${isSubSel ? 'sub-selected' : ''}" data-subslot="${idx}"${subSplitStyle} ${runeTipAttrs(subRune)}>
                   <span>+SLOT</span>
                   ${renderRuneGemImg(subRune)}${renderPlayerRuneSymbols(subRune, { hideExtraSlot: true })}
                 </div>`
              : `<div class="beat-subslot ${isSubSel ? 'sub-selected' : ''}" data-subslot="${idx}">
                   <span>${isSubSel ? '+ Pick' : '+SLOT'}</span>
                 </div>`
            : '';
          return `
            <div class="beat-slot player-slot ${gemCls} ${isSel ? 'selected' : ''} ${activeBeat === idx ? 'active-beat' : ''}" data-slot="${idx}"${splitStyle} ${runeTipAttrs(rune)}>
              <span class="beat-num">${idx + 1}</span>
              ${rune ? renderRuneGemImg(rune) : renderGemImg(type)}
              ${renderPlayerRuneSymbols(rune, { hideExtraSlot: true })}
              ${subHtml}
            </div>
          `;
        })
        .join('');

      const paletteMount = document.getElementById('palette-mount');
      if (!running) {
        const subTargetIdx = targetMode === 'sub' && activeSubEditIdx !== null ? activeSubEditIdx : null;
        const hostTypeForSub = subTargetIdx !== null ? sequence[subTargetIdx] : null;
        const activeIdx = subTargetIdx !== null ? subTargetIdx : selectedSlot;
        const canClearSub = subTargetIdx !== null && Boolean(subAssignments[subTargetIdx]);
        const paletteKeys = [...CORE_TYPES, ...secretTypes];
        paletteMount.innerHTML = `
          <div class="rune-palette">
            ${paletteKeys
              .map((t) => {
                const rune = getDisplayRune(t);
                const rTypes = rune ? getRuneTypes(rune) : [t];
                const gemCls = rTypes.length > 1 ? 'gem-multi' : isSecretType(t) ? 'gem-secret' : `gem-${t}`;
                const splitStyle = getTypeBgStyle(rTypes, t);
                const sameAsHost = hostTypeForSub === t;
                const canFit = rune ? canPlaceRuneInTarget(t, targetMode, activeIdx) : false;
                const overLimit = Boolean(rune && !sameAsHost && !canFit);
                const disabled = !rune || sameAsHost || overLimit;
                return `
                  <button class="pixel-btn rune-pick-btn ${gemCls}" data-pick="${t}"${splitStyle} ${disabled ? 'disabled' : ''} ${runeTipAttrs(rune)}>
                    ${rune ? renderRuneGemImg(rune) : renderGemImg(t)}
                    ${
                      sameAsHost
                        ? `<span style="color:var(--muted);font-size:11px">SAME SLOT</span>`
                        : overLimit
                        ? `<span style="color:#fca5a5;font-size:11px">PARADIGM (MAX 1)</span>`
                        : rune
                        ? renderPlayerRuneSymbols(rune)
                        : `<span style="color:var(--muted)">—</span>`
                    }
                  </button>
                `;
              })
              .join('')}
            ${canClearSub ? `<button class="pixel-btn" id="btn-clear-subslot" style="font-size:11px">CLEAR +SLOT</button>` : ''}
          </div>
        `;
      } else {
        paletteMount.innerHTML = '';
      }

      document.getElementById('banned-mount').innerHTML =
        enemy.bannedOrders.length > 0
          ? `<div class="banned-box"><strong>BANNED DRAW ORDERS:</strong> ${enemy.bannedOrders.join(', ')}</div>`
          : '';

      const logBox = document.getElementById('combat-log');
      if (logs.length > 0) {
        logBox.classList.remove('hidden');
        logBox.innerHTML = logs.map((l) => `<div class="log-line ${l.cls || ''}">${l.text}</div>`).join('');
        logBox.scrollTop = logBox.scrollHeight;
      } else {
        logBox.classList.add('hidden');
      }

      const actionsMount = document.getElementById('actions-mount');
      if (!running) {
        actionsMount.innerHTML = `
          <button class="pixel-btn gold" id="btn-fight" ${isBanned ? 'disabled' : ''}>
            ${isBanned ? 'BANNED ORDER' : 'FIGHT [SPACE]'}
          </button>
        `;
      } else {
        actionsMount.innerHTML = '';
      }

      // Bind interactive events
      if (!running) {
        pRow.querySelectorAll('[data-subslot]').forEach((el) => {
          el.onclick = (ev) => {
            ev.stopPropagation();
            const clickedIdx = Number(el.dataset.subslot);
            const clickedGroup = getSlotGroupKey(sequence[clickedIdx]);
            if (!clickedGroup) return;
            if (targetMode === 'sub' && activeSubEditIdx === clickedIdx && subAssignments[clickedIdx]) {
              targetMode = 'main';
              activeSubEditIdx = null;
            } else {
              if (
                targetMode === 'sub' &&
                activeSubEditIdx !== null &&
                activeSubEditIdx !== clickedIdx &&
                getSlotGroupKey(sequence[activeSubEditIdx]) === clickedGroup &&
                !subAssignments[clickedIdx] &&
                subAssignments[activeSubEditIdx]
              ) {
                delete subAssignments[activeSubEditIdx];
              }
              activeSubEditIdx = clickedIdx;
              targetMode = 'sub';
              sanitizePlan();
            }
            GameAudio.blip();
            syncUI(battleSnap);
          };
        });
        const clearSubBtn = document.getElementById('btn-clear-subslot');
        if (clearSubBtn) {
          clearSubBtn.onclick = () => {
            if (targetMode === 'sub' && activeSubEditIdx !== null && subAssignments[activeSubEditIdx]) {
              delete subAssignments[activeSubEditIdx];
              targetMode = 'main';
              activeSubEditIdx = null;
              sanitizePlan();
              GameAudio.blip();
              syncUI(battleSnap);
            }
          };
        }
        pRow.querySelectorAll('[data-slot]').forEach((el) => {
          el.onclick = () => {
            targetMode = 'main';
            activeSubEditIdx = null;
            selectedSlot = Number(el.dataset.slot);
            GameAudio.blip();
            syncUI(battleSnap);
          };
        });
        paletteMount.querySelectorAll('[data-pick]').forEach((el) => {
          el.onclick = () => {
            const pickedType = el.dataset.pick;
            if (targetMode === 'sub' && activeSubEditIdx !== null && getSlotGroupKey(sequence[activeSubEditIdx])) {
              if (pickedType === sequence[activeSubEditIdx]) return;
              if (!canPlaceRuneInTarget(pickedType, 'sub', activeSubEditIdx)) return;
              subAssignments[activeSubEditIdx] = pickedType;
              targetMode = 'main';
              activeSubEditIdx = null;
              sanitizePlan();
            } else {
              if (!canPlaceRuneInTarget(pickedType, 'main', selectedSlot)) return;
              sequence[selectedSlot] = pickedType;
              sanitizePlan();
              selectedSlot = (selectedSlot + 1) % totalBeats;
            }
            GameAudio.blip();
            syncUI(battleSnap);
          };
        });
        const fightBtn = document.getElementById('btn-fight');
        if (fightBtn) fightBtn.onclick = startBattle;
      }
    }

    function startBattle() {
      if (running) return;
      sanitizePlan();
      const seqKey = sequence.join('');
      if (enemy.bannedOrders.includes(seqKey)) return;

      running = true;
      state.battlesFaced = (state.battlesFaced || 0) + 1;
      const battlesFaced = state.battlesFaced;
      state.lastSequence = [...sequence];
      state.lastSubAssignments = { ...subAssignments };
      const firstSub = Object.entries(subAssignments)[0];
      state.lastSubBeatIdx = firstSub ? Number(firstSub[0]) : null;
      state.lastSubSlotType = firstSub ? firstSub[1] : null;
      GameAudio.blip();

      const battleRunes = {};
      for (const k of availableTypes) {
        const eff = getDisplayRune(k);
        if (eff) battleRunes[k] = { ...eff, _raw: getRawRune(k) };
      }

      const snap = {
        pHp: state.hp,
        pMaxHp: state.maxHp,
        pBlock: getRelicCopies(state.superRelics, 'lapis') * 16,
        pDoom: 0,
        pErosion: 0,
        eHp: enemy.hp,
        eBlock: enemy.startBlock || 0,
        eDoom: 0,
        eErosion: 0,
        goldEarned: 0,
        maxHpGained: 0,
        dTriggers: 0,
        runeGoldTriggers: {},
        intangibleOnceUsed: {},
        transformedD: null,
        transformedSecrets: {},
        usedSecrets: {},
        usedParadigm: {},
        warbrandCycle1Beats: {},
        vitalMaxHpUsed: false,
        collapseUses: 0,
        playerStunnedBeats: 0,
        enemyStunnedBeats: 0,
        playerInvulnBeats: 0,
        playerIntangibleBeats: 0,
        playerEnragedBeats: 0,
        playerEnragedForever: false,
        playerCalmBeats: 0,
        playerCalmForever: false,
        enemyBlockPrevented: false,
        traitsSilenced: false,
        playerDamageHalved: false,
        leechAura: 0,
        cycle: 1,
        beatIdx: 0,
        beatCount: 0,
        prevRuneType: null,
        prevRuneTypes: [],
        typeCounts: { A: 0, B: 0, C: 0 },
        logs: [],
      };

      const maxCycles = 50;
      const speedCfg =
        state.combatSpeed === 'slow'
          ? { base: 700, end: 0.7 }
          : state.combatSpeed === 'fast'
          ? { base: 250, end: 0.35 }
          : { base: 480, end: 0.5 };

      function getBeatTiming(cycleNum, beatIndex) {
        const roundProgress = Math.min(maxCycles, Math.max(0, (cycleNum - 1) + beatIndex / Math.max(1, totalBeats)));
        const beatMs = speedCfg.base * Math.pow(speedCfg.end / speedCfg.base, roundProgress / maxCycles);
        const pitchMul = Math.min(2.2, 1 + roundProgress * 0.024);
        return { beatMs, pitchMul };
      }

      function executeSingleBeat(beatMs, pitchMul, playMedia) {

        const i = snap.beatIdx;
        let activeType = sequence[i];
        let rune = battleRunes[activeType];

        if (activeType === 'D' && snap.transformedD) {
          activeType = snap.transformedD;
          rune = battleRunes[activeType];
        } else if (snap.transformedSecrets[activeType]) {
          activeType = snap.transformedSecrets[activeType];
          rune = battleRunes[activeType];
        }

        const eMove = enemyMoves[i] || { label: 'Rest', passive: true };
        const intendedEAtk = eMove.passive || snap.enemyStunnedBeats > 0 ? 0 : (eMove.atk || 0);

        let pAtk = 0;
        let pLifesteal = 0;
        let pBlk = 0;
        let pTempBlk = 0;
        let pDoom = 0;
        let pErosion = 0;
        let pCleanseErosion = 0;
        let pThorns = 0;
        let pSelfDoom = 0;
        let pCleanseDoom = 0;
        let pWeakenAtk = 0;
        let pPctHp = 0;
        let pBlockToAtk = 0;
        let pPierce = 0;
        let pHeal = 0;
        let pGold = 0;
        let pMaxHp = 0;
        let pDoubleDoom = 0;
        let pLifestealPct = 0;
        let pDetonateDoom = 1;
        let secDoomTicks = 0;
        let pFullHeal = false;
        let pConsumeBlockMul = 0;
        let pCounterEnemyMul = 0;
        let pDoomBurstMul = 0;
        let secretTriggeredThisBeat = false;
        let subTriggeredThisBeat = false;
        let synergyTriggeredThisBeat = false;

        function collectRuneContribution(rObj, slotType, allowBoonCap, isEcho = false) {
          if (!rObj) return;
          const hits = isConfoundingRune(rObj) ? 1 : Math.max(1, rObj.repeatHits || 1);
          for (let h = 0; h < hits; h++) {
            pAtk += rObj.atk || 0;
            pLifesteal += rObj.lifesteal || 0;
            if (rObj.perBattleAtk) pAtk += rObj.perBattleAtk * battlesFaced;
            pBlk += rObj.blk || 0;
            if (rObj.perBattleBlk) pBlk += rObj.perBattleBlk * battlesFaced;
            pTempBlk += rObj.tempBlk || 0;
            const enemyDoomBefore = snap.eDoom + pDoom;
            pDoom += rObj.doom || 0;
            pErosion += rObj.erosion || 0;
            pCleanseErosion += rObj.cleanseErosion || 0;
            if (rObj.doubleEnemyDoom) pDoubleDoom += 1;
            pThorns += rObj.thorns || 0;
            if (rObj.selfDoom) {
              pSelfDoom += rObj.selfDoom;
            }
            pCleanseDoom += rObj.cleanseDoom || 0;
            pWeakenAtk += rObj.weakenAtk || 0;
            pPctHp += rObj.pctHp || 0;
            if (rObj.blockToAtk) pBlockToAtk = Math.max(pBlockToAtk, rObj.blockToAtk);
            if (rObj.pierce) pPierce += rObj.pierce;

            const follows = Array.isArray(rObj.condFollows) ? rObj.condFollows : (rObj.condFollow ? [rObj.condFollow] : []);
            for (const f of follows) {
              if (snap.prevRuneTypes && snap.prevRuneTypes.includes(f.type)) {
                synergyTriggeredThisBeat = true;
                pAtk += f.atk || 0;
                pBlk += f.blk || 0;
                pThorns += f.thorns || 0;
                pDoom += f.doom || 0;
                pErosion += f.erosion || 0;
              }
            }
            if (rObj.atkIfEnemyDoomLt && enemyDoomBefore < rObj.atkIfEnemyDoomLt.threshold) {
              pAtk += rObj.atkIfEnemyDoomLt.atk || 0;
            }
            if (rObj.bonusAtkIfNoSelfDoom && snap.pDoom === 0 && pSelfDoom === 0) {
              pAtk += rObj.bonusAtkIfNoSelfDoom;
            }
            if (rObj.enragedIfEnemyAtkGte && intendedEAtk >= rObj.enragedIfEnemyAtkGte.threshold) {
              snap.playerEnragedBeats += rObj.enragedIfEnemyAtkGte.beats || 3;
            }
            if (rObj.enragedBeats) snap.playerEnragedBeats += rObj.enragedBeats;
            if (rObj.calmBeats) snap.playerCalmBeats += rObj.calmBeats;
            if (rObj.intangibleBeats) snap.playerIntangibleBeats += rObj.intangibleBeats;
            if (rObj.intangibleOnce && (isEcho || !snap.intangibleOnceUsed[slotType])) {
              snap.intangibleOnceUsed[slotType] = true;
              snap.playerIntangibleBeats += rObj.intangibleOnce;
            }
            if (rObj.enragedForever) snap.playerEnragedForever = true;
            if (rObj.calmForever) snap.playerCalmForever = true;

            const condList = Array.isArray(rObj.conds) ? rObj.conds : (rObj.condType ? [rObj] : []);
            const eBlank = !eMove.atk && !eMove.blk && !eMove.healEnemy && !eMove.doomPlayer && !eMove.erodePlayer;
            for (const c of condList) {
              const condMet =
                (c.condType === 'atk' && eMove.atk > 0) ||
                (c.condType === 'blk' && (eMove.blk > 0 || snap.eBlock > 0)) ||
                (c.condType === 'healOrDoom' && (eMove.healEnemy > 0 || eMove.doomPlayer > 0)) ||
                (c.condType === 'blank' && eBlank);
              if (condMet) {
                pAtk += c.condAtk || 0;
                pBlk += c.condBlk || 0;
                pDoom += c.condDoom || 0;
                if (c.condEnragedBeats) snap.playerEnragedBeats += c.condEnragedBeats;
              }
            }

            if (rObj.warbrandStunOnce && !isEcho && snap.cycle === 1 && !snap.warbrandCycle1Beats[i]) {
              snap.warbrandCycle1Beats[i] = true;
              snap.enemyStunnedBeats += 1;
              snap.logs.push({ text: `✦ [${rObj.name}] stunned ${enemy.name} for the next beat!`, cls: 'good' });
            }

            if (rObj.selfStunEveryOther && !isEcho) {
              snap.collapseUses += 1;
              if (snap.collapseUses % 2 === 0) {
                snap.playerStunnedBeats += 1;
                snap.logs.push({ text: `☠ [${rObj.name}] overloads — you are self-stunned next beat!`, cls: 'bad' });
              }
            }

            // Healing/Gold/MaxHP (goldCap prevents endless stall coin-farming)
            const vitalBonusMaxHp = (rObj.vitalMaxHpStarsGte && !isEcho && (enemy.stars || 0) >= rObj.vitalMaxHpStarsGte && !snap.vitalMaxHpUsed) ? 1 : 0;
            const maxHpDelta = (isEcho ? 0 : rObj.maxHp || 0) + vitalBonusMaxHp;
            pHeal += rObj.heal || 0;
            if (rObj.gold) {
              if (rObj.goldCap) {
                const usedG = snap.runeGoldTriggers[slotType] || 0;
                if (usedG < rObj.goldCap) {
                  snap.runeGoldTriggers[slotType] = usedG + 1;
                  pGold += rObj.gold;
                }
              } else {
                pGold += rObj.gold;
              }
            }
            pMaxHp += maxHpDelta;
            if (vitalBonusMaxHp > 0) snap.vitalMaxHpUsed = true;

            // Permanent per-trigger scaling stats (skip during Opal/Labradorite echoes so growth stays accurate)
            if (!isEcho) {
              if (rObj.growAtkPerUse) {
                rObj.atk = (rObj.atk || 0) + rObj.growAtkPerUse;
                if (rObj._raw && rObj._raw !== rObj) rObj._raw.atk = (rObj._raw.atk || 0) + rObj.growAtkPerUse;
              }
              if (rObj.growBlkPerUse) {
                rObj.blk = (rObj.blk || 0) + rObj.growBlkPerUse;
                if (rObj._raw && rObj._raw !== rObj) rObj._raw.blk = (rObj._raw.blk || 0) + rObj.growBlkPerUse;
              }
              if (rObj.growDoomPerUse) {
                rObj.doom = (rObj.doom || 0) + rObj.growDoomPerUse;
                if (rObj._raw && rObj._raw !== rObj) rObj._raw.doom = (rObj._raw.doom || 0) + rObj.growDoomPerUse;
              }
              if (rObj.growHealPerUse) {
                rObj.heal = (rObj.heal || 0) + rObj.growHealPerUse;
                if (rObj._raw && rObj._raw !== rObj) rObj._raw.heal = (rObj._raw.heal || 0) + rObj.growHealPerUse;
              }
            }
          }
        }

        function triggerRuneSlot(slotKey, rObj, allowBoonCap) {
          if (!rObj) return;
          if (isParadigmRune(rObj)) {
            const pKey = (rObj._raw && rObj._raw.uid) || rObj.uid || slotKey;
            if (snap.usedParadigm[pKey] || snap.usedSecrets[slotKey]) {
              snap.logs.push({ text: `✦ [${rObj.name}] Paradigm: already played once this fight.`, cls: 'warn' });
              return;
            }
            snap.usedParadigm[pKey] = true;
            if (isSecretType(slotKey)) snap.usedSecrets[slotKey] = true;
          }
          if (isSecretType(slotKey)) {
            secretTriggeredThisBeat = true;
            const secTriggers = Math.max(1, Math.floor((rObj.repeatHits || 1) / (rObj.baseRepeatHits || 1)));
            const baseSelfDoom = snap.pDoom;
            const baseStolenBlk = snap.eBlock;
            for (let st = 0; st < secTriggers; st++) {
              if (rObj.secDoubleBefore) {
                let echoed = 0;
                for (let prev = 0; prev < i; prev++) {
                  const pmKey = sequence[prev];
                  const pmRune = battleRunes[pmKey];
                  if (pmRune) {
                    collectRuneContribution(pmRune, pmKey, getRuneTypes(pmRune).includes('D') && !snap.transformedD, true);
                    echoed += 1;
                  }
                  const psKey = subAssignments[prev];
                  const psRune = psKey ? battleRunes[psKey] : null;
                  if (psRune && psKey !== pmKey) {
                    collectRuneContribution(psRune, psKey, getRuneTypes(psRune).includes('D') && !snap.transformedD, true);
                  }
                }
                if (st === 0) {
                  snap.logs.push({
                    text: echoed > 0
                      ? `✦ [${rObj.name}] doubled ${echoed} prior beat(s)${secTriggers > 1 ? ` ×${secTriggers}` : ''}!`
                      : `✦ [${rObj.name}] shines (no prior beats to double).`,
                    cls: 'good',
                  });
                }
              }
              if (rObj.secEchoFirstLast || rObj.secEchoFirstLastTimes) {
                const rep = rObj.secEchoFirstLastTimes || 1;
                const b1Idx = 0;
                const b5Idx = Math.min(4, totalBeats - 1);
                const b1k = sequence[b1Idx];
                const b5k = sequence[b5Idx];
                for (let rIdx = 0; rIdx < rep; rIdx++) {
                  if (b1Idx !== i && battleRunes[b1k]) collectRuneContribution(battleRunes[b1k], b1k, false, true);
                  if (b5Idx !== i && battleRunes[b5k]) collectRuneContribution(battleRunes[b5k], b5k, false, true);
                }
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] echoed Beat 1 & Beat 5${rep > 1 ? ` ×${rep}` : ''}${secTriggers > 1 ? ` (×${secTriggers})` : ''}!`, cls: 'good' });
              }
              if (rObj.secAllFourSlots) {
                CORE_TYPES.forEach((k) => {
                  if (battleRunes[k]) collectRuneContribution(battleRunes[k], k, false, true);
                });
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] unleashed all 3 core runes${secTriggers > 1 ? ` ×${secTriggers}` : ''}!`, cls: 'good' });
              }
              if (rObj.secMidFightHone) {
                ['A', 'B'].forEach((k) => {
                  if (state.runes[k] && !isConfoundingRune(state.runes[k])) {
                    applyHoneToRuneObject(state.runes[k], 1, k, true);
                    const eff = getEffectiveRune(state.runes[k], k, state.slotBuffs);
                    if (eff) battleRunes[k] = { ...eff, _raw: state.runes[k] };
                  }
                });
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] permanently +${secTriggers} Honed your Ruby & Sapphire!`, cls: 'good' });
              }
              if (rObj.secEqualEnemyHp) {
                pAtk += Math.max(0, snap.eHp);
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] strikes for ${snap.eHp} (Enemy HP)${secTriggers > 1 ? ` ×${secTriggers}` : ''}!`, cls: 'good' });
              }
              if (rObj.secMaxHpCutPct && snap.eHp > 0) {
                const cut = Math.max(1, Math.ceil((snap.eHp * rObj.secMaxHpCutPct) / 100));
                snap.eHp = Math.max(0, snap.eHp - cut);
                snap.logs.push({ text: `✦ [${rObj.name}] sliced ${cut} true HP!`, cls: 'good' });
              }
              if (rObj.secMissingHpMul) {
                const lost = Math.max(0, snap.pMaxHp - snap.pHp);
                pAtk += lost * rObj.secMissingHpMul;
              }
              if (rObj.secLifestealPct) pLifestealPct += rObj.secLifestealPct;
              if (rObj.secFullHeal) pFullHeal = true;
              if (rObj.secDetonateDoom) {
                secDoomTicks += rObj.secDetonateDoom;
                pDetonateDoom = secDoomTicks;
              }
              if (rObj.secConsumeBlockMul) pConsumeBlockMul += rObj.secConsumeBlockMul;
              if (rObj.secCounterEnemyMul) pCounterEnemyMul += rObj.secCounterEnemyMul;
              if (rObj.secDoomBurstMul) pDoomBurstMul += rObj.secDoomBurstMul;
              if (rObj.secStealBlockMul) {
                snap.eBlock = 0;
                pBlk += baseStolenBlk;
                pAtk += baseStolenBlk * rObj.secStealBlockMul;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] stole ${baseStolenBlk} Enemy Block (${baseStolenBlk * rObj.secStealBlockMul} DMG${secTriggers > 1 ? ` ×${secTriggers}` : ''})!`, cls: 'good' });
              }
              if (rObj.secSelfDoomToEnemyMul) {
                const converted = baseSelfDoom * rObj.secSelfDoomToEnemyMul;
                snap.pDoom = 0;
                pDoom += converted;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] inverted Self-Doom into +${converted * secTriggers} Enemy Doom!`, cls: 'good' });
              }
              if (rObj.secShatterBlock) {
                snap.eBlock = 0;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] shattered Enemy Block to 0!`, cls: 'good' });
              }
              if (rObj.secPreventEnemyBlock) {
                snap.enemyBlockPrevented = true;
                snap.eBlock = 0;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] permanently blocked ${enemy.name} from gaining Block!`, cls: 'good' });
              }
              if (rObj.secTripleDoom) {
                const doomGain = Math.max(rObj.secTripleDoom, (snap.eDoom + pDoom) * 2);
                pDoom += doomGain;
              }
              if (rObj.secStunBeats) {
                snap.enemyStunnedBeats += rObj.secStunBeats;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] stunned ${enemy.name} for ${rObj.secStunBeats * secTriggers} beat(s)!`, cls: 'good' });
              }
              if (rObj.secInvulnBeats) {
                snap.playerInvulnBeats += rObj.secInvulnBeats;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] grants ${rObj.secInvulnBeats * secTriggers} beats of Invulnerability!`, cls: 'good' });
              }
              if (rObj.secSilenceTraits) {
                snap.traitsSilenced = true;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] silenced all ${enemy.name} traits!`, cls: 'good' });
              }
              if (rObj.secHalveDamage) {
                snap.playerDamageHalved = true;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] halves incoming attack DMG this fight!`, cls: 'good' });
              }
              if (rObj.secLeechAura) {
                snap.leechAura += rObj.secLeechAura;
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] awakens a +${rObj.secLeechAura * secTriggers} beat leech aura!`, cls: 'good' });
              }
            }
          }
          collectRuneContribution(rObj, slotKey, allowBoonCap, false);
          if (rObj.secTransformEquippedAfter1 && !snap.transformedSecrets[slotKey]) {
            const choices = CORE_TYPES.filter((k) => Boolean(battleRunes[k]));
            if (choices.length > 0) {
              const chosenKey = choices[Math.floor(Math.random() * choices.length)];
              snap.transformedSecrets[slotKey] = chosenKey;
              snap.logs.push({
                text: `✦ [${rObj.name}] transformed into [${getFullRuneName(battleRunes[chosenKey])}] for future beats!`,
                cls: 'good',
              });
            }
          }
        }

        const playerStunnedThisBeat = snap.playerStunnedBeats > 0;
        if (playerStunnedThisBeat) {
          snap.playerStunnedBeats -= 1;
          snap.logs.push({ text: `⚡ You are STUNNED and skip Beat ${i + 1}!`, cls: 'bad' });
        } else {
          // Emerald green boon cap applies ONLY to heal/gold/maxHp parts — non-green parts always fire!
          triggerRuneSlot(activeType, rune, getRuneTypes(rune).includes('D') && !snap.transformedD);
          const activeSubType = subAssignments[i];
          if (activeSubType && battleRunes[activeSubType] && activeSubType !== sequence[i]) {
            let resolvedSubType = activeSubType;
            let companion = battleRunes[resolvedSubType];
            if (resolvedSubType === 'D' && snap.transformedD && battleRunes[snap.transformedD]) {
              resolvedSubType = snap.transformedD;
              companion = battleRunes[resolvedSubType];
            } else if (snap.transformedSecrets[resolvedSubType]) {
              resolvedSubType = snap.transformedSecrets[resolvedSubType];
              companion = battleRunes[resolvedSubType];
            }
            subTriggeredThisBeat = true;
            triggerRuneSlot(resolvedSubType, companion, getRuneTypes(companion).includes('D') && !snap.transformedD);
            snap.logs.push({ text: `Sub-Slot triggered [${companion.name}]!`, cls: 'good' });
          }
        }

        // Stackable Super-Rune Relic Passives (all 30 gem relics scale by copies owned)
        const relics = state.superRelics || {};
        const rCount = (k) => getRelicCopies(relics, k);
        if (rCount('pearl') && snap.beatCount === 0) {
          const n = rCount('pearl');
          pBlk += 8 * n;
          pHeal += 8 * n;
        }
        if (rCount('citrine') && snap.beatCount === 0) pGold += 2 * rCount('citrine');
        if (rCount('diamond') && i === 0) {
          const n = rCount('diamond');
          pAtk += 8 * n;
          pBlk += 8 * n;
        }
        if (rCount('aventurine') && i === 0) {
          const n = rCount('aventurine');
          pHeal += 6 * n;
          pGold += n;
        }
        if (rCount('tourmaline') && i === 1) {
          const n = rCount('tourmaline');
          pAtk += 10 * n;
          pBlk += 6 * n;
        }
        if (rCount('citrine') && i === 2) pAtk += 4 * rCount('citrine');
        if (rCount('tanzanite') && i === 2) {
          const n = rCount('tanzanite');
          pDoom += 3 * n;
          pCleanseDoom += n;
        }
        if (rCount('morganite') && i === 3) {
          const n = rCount('morganite');
          pHeal += 8 * n;
          pBlk += 8 * n;
        }
        if (rCount('amber') && i === 4) {
          const b1Rune = battleRunes[sequence[0]];
          const n = rCount('amber');
          if (b1Rune && !isConfoundingRune(b1Rune)) {
            pAtk += Math.ceil((b1Rune.atk || 0) * 0.5 * n);
            pBlk += Math.ceil((b1Rune.blk || 0) * 0.5 * n);
            pDoom += Math.ceil((b1Rune.doom || 0) * 0.5 * n);
          }
        }
        if (rCount('turquoise') && i === 4) {
          const n = rCount('turquoise');
          pAtk += 16 * n;
          pBlk += 8 * n;
        }
        if (rCount('larimar') && i === 4) pHeal += 6 * rCount('larimar');
        if (rCount('sunstone') && activeType === 'A') pAtk += 6 * rCount('sunstone');
        if (rCount('moonstone') && activeType === 'B') pBlk += 6 * rCount('moonstone');
        if (rCount('amethyst') && activeType === 'C') pDoom += rCount('amethyst');
        if (rCount('peridot') && pHeal > 0) pHeal += 4 * rCount('peridot');
        if (rCount('topaz') && pAtk > 0) pPierce += 2 * rCount('topaz');
        if (rCount('garnet')) pThorns += 4 * rCount('garnet');
        if (rCount('aquamarine')) pTempBlk += 6 * rCount('aquamarine');
        if (rCount('alexandrite')) {
          const n = rCount('alexandrite');
          if (i % 2 === 1) pAtk += 8 * n;
          else pBlk += 8 * n;
        }
        if (rCount('spinel') && snap.cycle >= 2) pAtk += 12 * rCount('spinel');
        if (rCount('zircon')) pWeakenAtk += 2 * rCount('zircon');
        if (rCount('malachite')) pCleanseDoom += rCount('malachite');
        if (rCount('fluorite') && subTriggeredThisBeat) {
          const n = rCount('fluorite');
          pAtk += 8 * n;
          pBlk += 8 * n;
        }
        if (rCount('kunzite') && synergyTriggeredThisBeat) {
          const n = rCount('kunzite');
          pHeal += 8 * n;
          pAtk += 8 * n;
        }
        if (rCount('heliodor') && snap.eDoom >= 5 && pAtk > 0) pAtk += 12 * rCount('heliodor');
        if (rCount('beryl') && pAtk > 0) pPctHp += 2 * rCount('beryl');
        if (rCount('rhodochrosite') && secretTriggeredThisBeat) {
          const n = rCount('rhodochrosite');
          pAtk += 30 * n;
          pBlk += 30 * n;
        }

        snap.typeCounts[activeType] = (snap.typeCounts[activeType] || 0) + 1;

        let eAtk = eMove.atk || 0;
        let eBlk = eMove.blk || 0;
        let eHeal = eMove.healEnemy || 0;
        let eDoomApplied = eMove.doomPlayer || 0;
        let eErodeApplied = eMove.erodePlayer || 0;
        let eCleanseDoom = eMove.cleanseEnemyDoom || 0;
        let eCleanseErosion = eMove.cleanseEnemyErosion || 0;

        // Enemy & Boss unique traits (skip during Amber peaceful extra beats, Obsidian stun, or Shungite silence!)
        const enemyIncapacitated = Boolean(eMove.passive) || snap.enemyStunnedBeats > 0;
        if (snap.enemyStunnedBeats > 0 && !eMove.passive) {
          snap.enemyStunnedBeats -= 1;
          eAtk = 0;
          eBlk = 0;
          eHeal = 0;
          eDoomApplied = 0;
          eErodeApplied = 0;
          eCleanseDoom = 0;
          eCleanseErosion = 0;
          snap.logs.push({ text: `${enemy.name} is STUNNED and cannot act!`, cls: 'good' });
        }
        if (!enemyIncapacitated && !snap.traitsSilenced) {
          if (enemy.trait === 'mirrorBeat5' && i === 4) {
          const b1 = enemy.moves[0] || {};
          if (b1.atk) eAtk += Math.ceil(b1.atk * 0.5);
          if (b1.blk) eBlk += Math.ceil(b1.blk * 0.5);
          if (b1.healEnemy) eHeal += Math.ceil(b1.healEnemy * 0.5);
          if (b1.doomPlayer) eDoomApplied += Math.ceil(b1.doomPlayer * 0.5);
          if (b1.erodePlayer) eErodeApplied += Math.ceil(b1.erodePlayer * 0.5);
          if (b1.cleanseEnemyErosion) eCleanseErosion += b1.cleanseEnemyErosion;
          snap.logs.push({ text: `${enemy.name}: Time Echo repeats Beat 1!`, cls: 'warn' });
        }
        if (enemy.trait === 'hydraRegen' && i === 0 && snap.cycle >= 2) {
          eHeal += 6;
          snap.logs.push({ text: `${enemy.name}: Regenerates +6 HP!`, cls: 'warn' });
        }
        if (enemy.trait === 'oddBeatFury' && eAtk > 0 && i % 2 === 0) {
          eAtk += 4;
        }
        if (enemy.trait === 'cycleHaste' && eAtk > 0 && snap.cycle >= 2) {
          eAtk += 4;
        }
        if ((enemy.trait === 'antiRepeat' || enemy.trait === 'antiRepeatRage') && snap.prevRuneType === sequence[i]) {
          eBlk += 6;
          snap.logs.push({ text: `${enemy.name}: Anti-Spam! Enemy +6 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'antiRepeatRage' && eAtk > 0 && snap.cycle >= 2) {
          eAtk += (snap.cycle - 1) * 4;
        }
        if (enemy.trait === 'bloodTribute' && eAtk > 0 && snap.cycle >= 2) {
          eAtk += (snap.cycle - 1) * 2;
        }
        if (enemy.trait === 'doomReaper' && eAtk > 0 && snap.pDoom > 0) {
          eAtk += snap.pDoom;
        }
        if (enemy.trait === 'secondTriggerBlock' && snap.typeCounts[activeType] === 2) {
          eBlk += 4;
          snap.logs.push({ text: `${enemy.name}: Tunnel Reflex! +4 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'sapphireTax' && activeType === 'B') {
          eBlk += 6;
          snap.logs.push({ text: `${enemy.name}: Shatter Shield! +6 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'doomArmor' && snap.pDoom > 0) {
          eBlk += 6;
          snap.logs.push({ text: `${enemy.name}: Pact Ward! +6 Block.`, cls: 'warn' });
        }
        if ((enemy.trait === 'emeraldDrain' && activeType === 'A') || (enemy.trait === 'rubyLeech' && activeType === 'A')) {
          eHeal += 6;
          snap.logs.push({ text: `${enemy.name}: Sap Leech! +6 HP.`, cls: 'warn' });
        }
        if (enemy.trait === 'onyxFeed' && activeType === 'C') {
          eDoomApplied += 1;
          snap.logs.push({ text: `${enemy.name}: Dark Echo! +1 Doom.`, cls: 'doom' });
        }
        if (enemy.trait === 'doomResist' && pDoom > 0) {
          pDoom = Math.max(1, Math.floor(pDoom / 2));
        }
        if (enemy.trait === 'batSwoop' && eAtk > 0) {
          eBlk += 4;
          snap.logs.push({ text: `${enemy.name}: Echo Wing! +4 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'prismShift' && i % 2 === 0) {
          eBlk += 6;
          if (eAtk > 0) eAtk += 2;
          snap.logs.push({ text: `${enemy.name}: Astral Matrix! +6 Block & +2 ATK.`, cls: 'warn' });
        }
        if (enemy.trait === 'greedyTax' && activeType === 'B' && snap.pBlock > 0) {
          const stole = Math.min(4, snap.pBlock);
          snap.pBlock -= stole;
          eBlk += stole;
          snap.logs.push({ text: `${enemy.name}: Goldsnap stole ${stole} Block!`, cls: 'warn' });
        }
        } // end !enemyIncapacitated

        if (rCount('azurite') && eBlk > 0) {
          const n = rCount('azurite');
          pBlk += 6 * n;
          pAtk += 6 * n;
        }
        if (pCounterEnemyMul > 0 && eAtk > 0) {
          pAtk += eAtk * pCounterEnemyMul;
        }
        if (pErosion > 0) {
          snap.eErosion += pErosion;
        }
        let actualEErodeCleanse = 0;
        if (eCleanseErosion > 0 && snap.eErosion > 0 && (snap.eHp > 0 || eHeal > 0)) {
          actualEErodeCleanse = Math.min(snap.eErosion, eCleanseErosion);
          snap.eErosion = Math.max(0, snap.eErosion - actualEErodeCleanse);
        }
        if (pCleanseErosion > 0 && snap.pErosion > 0) {
          snap.pErosion = Math.max(0, snap.pErosion - pCleanseErosion);
        }

        const isEnragedThisBeat = snap.playerEnragedForever || snap.playerEnragedBeats > 0;
        if (snap.playerEnragedBeats > 0) snap.playerEnragedBeats -= 1;

        const isCalmThisBeat = snap.playerCalmForever || snap.playerCalmBeats > 0;
        if (snap.playerCalmBeats > 0) snap.playerCalmBeats -= 1;
        if (isCalmThisBeat) {
          pBlk *= 2;
          pTempBlk *= 2;
        }

        if (snap.enemyBlockPrevented) {
          eBlk = 0;
        }
        if (snap.eErosion > 0 && eAtk > 0) {
          eAtk = Math.max(0, eAtk - snap.eErosion);
        }
        if (pWeakenAtk > 0 && eAtk > 0) {
          eAtk = Math.max(0, eAtk - pWeakenAtk);
        }
        if (snap.playerDamageHalved && eAtk > 0) {
          eAtk = Math.floor(eAtk * 0.5);
        }

        if (pSelfDoom > 0) {
          snap.pDoom += pSelfDoom;
        }

        // Consistent Persistent Block for BOTH sides!
        snap.pBlock += pBlk;
        if (!snap.enemyBlockPrevented) {
          snap.eBlock += eBlk;
        }

        if (pConsumeBlockMul > 0) {
          const eaten = Math.max(20, snap.pBlock);
          snap.pBlock = 0;
          pAtk += eaten * pConsumeBlockMul;
        }
        if (pBlockToAtk > 0 && snap.pBlock > 0) {
          pAtk += Math.round(snap.pBlock * pBlockToAtk);
        }
        if (pPctHp > 0 && snap.eHp > 0) {
          pAtk += Math.max(1, Math.ceil((snap.eHp * pPctHp) / 100));
        }
        if (pDoomBurstMul > 0 && snap.eDoom > 0) {
          pAtk += snap.eDoom * pDoomBurstMul;
          pPierce += 999;
        }
        if (rCount('tigereye') && pAtk > 0 && snap.eBlock === 0) {
          pAtk += 10 * rCount('tigereye');
        }
        if (snap.pErosion > 0 && pAtk > 0) {
          pAtk = Math.max(0, pAtk - snap.pErosion);
        }
        if (isEnragedThisBeat && pAtk > 0) {
          pAtk *= 2;
        }

        if (pPierce > 0 && snap.eBlock > 0 && pAtk > 0) {
          pAtk += pPierce;
        }

        const blockedByEnemy = Math.min(snap.eBlock, pAtk);
        snap.eBlock -= blockedByEnemy;
        const dmgToEnemy = pAtk - blockedByEnemy;

        // Temporary (non-carrying) Block shields this beat's attack BEFORE persistent block
        let tempBlkLeft = pTempBlk;
        const isInvulnThisBeat = snap.playerInvulnBeats > 0 || snap.playerIntangibleBeats > 0;
        if (snap.playerInvulnBeats > 0) snap.playerInvulnBeats -= 1;
        if (snap.playerIntangibleBeats > 0) snap.playerIntangibleBeats -= 1;

        let remainingEAtk = isInvulnThisBeat ? 0 : eAtk;
        if (tempBlkLeft > 0 && remainingEAtk > 0) {
          const tempBlocked = Math.min(tempBlkLeft, remainingEAtk);
          tempBlkLeft -= tempBlocked;
          remainingEAtk -= tempBlocked;
        }
        const blockedByPlayer = Math.min(snap.pBlock, remainingEAtk);
        snap.pBlock -= blockedByPlayer;
        const dmgToPlayer = remainingEAtk - blockedByPlayer;

        snap.eHp = Math.max(0, snap.eHp - dmgToEnemy);
        if (pLifesteal > 0 && snap.eHp > 0) {
          const stolen = Math.min(snap.eHp, pLifesteal);
          snap.eHp = Math.max(0, snap.eHp - stolen);
          pHeal += stolen;
        }
        snap.pHp = Math.max(0, snap.pHp - dmgToPlayer);
        if (pLifestealPct > 0 && dmgToEnemy > 0) {
          pHeal += Math.ceil((dmgToEnemy * pLifestealPct) / 100);
        }

        function applyRetaliation(rawDmg) {
          if (isInvulnThisBeat) return;
          let rem = rawDmg;
          if (tempBlkLeft > 0 && rem > 0) {
            const tb = Math.min(tempBlkLeft, rem);
            tempBlkLeft -= tb;
            rem -= tb;
          }
          const blkHit = Math.min(snap.pBlock, rem);
          snap.pBlock -= blkHit;
          const hpHit = rem - blkHit;
          snap.pHp = Math.max(0, snap.pHp - hpHit);
        }

        if (pThorns > 0 && eAtk > 0 && snap.eHp > 0) {
          snap.eHp = Math.max(0, snap.eHp - pThorns);
        }
        if (!snap.traitsSilenced) {
          if (enemy.trait === 'thornsA' && activeType === 'A' && snap.pHp > 0 && snap.eHp > 0) {
            if (!isInvulnThisBeat) snap.pHp = Math.max(0, snap.pHp - 4);
          }
          if (enemy.trait === 'rubyThorns' && activeType === 'A' && snap.pHp > 0 && snap.eHp > 0) {
            applyRetaliation(6);
            snap.logs.push({ text: `${enemy.name}: Jagged Carapace deals 6!`, cls: 'bad' });
          }
          if (enemy.trait === 'beat3Spite' && i === 2 && snap.pHp > 0 && snap.eHp > 0) {
            applyRetaliation(4);
            snap.logs.push({ text: `${enemy.name}: Cinder Trap deals 4!`, cls: 'bad' });
          }
          if (enemy.trait === 'bastionThorns' && blockedByEnemy > 0 && snap.pHp > 0 && snap.eHp > 0) {
            applyRetaliation(4);
            snap.logs.push({ text: `${enemy.name}: Bastion Plate reflects 4!`, cls: 'bad' });
          }
          if (enemy.trait === 'hydraRegen' && activeType === 'A' && (i === 0 || i === 4) && snap.pHp > 0 && snap.eHp > 0) {
            applyRetaliation(4);
            snap.logs.push({ text: `${enemy.name}: Twin Fangs snap back for 4!`, cls: 'bad' });
          }
          if (enemy.trait === 'startBastion' && dmgToEnemy > 0 && snap.eHp > 0 && !snap.enemyBlockPrevented) {
            snap.eBlock += 4;
            snap.logs.push({ text: `${enemy.name}: Living Fortress gains +4 Block!`, cls: 'warn' });
          }
          if (enemy.trait === 'thornAura' && dmgToEnemy > 0 && snap.pHp > 0 && snap.eHp > 0) {
            applyRetaliation(4);
            snap.logs.push({ text: `${enemy.name}: Briar Coat reflects 4!`, cls: 'bad' });
          }
          if (enemy.trait === 'thunderPulse' && !eMove.passive && (i === 1 || i === 3) && snap.pHp > 0 && snap.eHp > 0) {
            applyRetaliation(6);
            snap.logs.push({ text: `${enemy.name}: Storm Core zaps for 6!`, cls: 'bad' });
          }
          if (enemy.trait === 'leechStrike' && dmgToPlayer > 0 && snap.eHp > 0) {
            eHeal += 4;
          }
          if (enemy.trait === 'bloodTribute' && dmgToPlayer > 0 && snap.eHp > 0) {
            eHeal += 6;
          }
        }

        if (pDoom > 0) {
          snap.eDoom += pDoom;
          GameAudio.doom(pitchMul);
        }
        if (pDoubleDoom > 0) {
          snap.eDoom = Math.max(1, snap.eDoom * Math.pow(2, pDoubleDoom));
          GameAudio.doom(pitchMul);
        }
        // Remove Doom triggers AFTER Apply Doom, BEFORE Doom tick damage
        let actualECleanse = 0;
        if (eCleanseDoom > 0 && snap.eHp > 0 && snap.eDoom > 0) {
          actualECleanse = Math.min(snap.eDoom, eCleanseDoom);
          snap.eDoom = Math.max(0, snap.eDoom - actualECleanse);
        }
        for (let dt = 0; dt < pDetonateDoom; dt++) {
          if (snap.eDoom > 0 && snap.eHp > 0) {
            const eDoomBlocked = Math.min(snap.eBlock, snap.eDoom);
            snap.eBlock -= eDoomBlocked;
            snap.eHp = Math.max(0, snap.eHp - (snap.eDoom - eDoomBlocked));
          }
        }

        if (eDoomApplied > 0 && (snap.eHp > 0 || eHeal > 0)) {
          snap.pDoom += eDoomApplied;
          GameAudio.doom(pitchMul * 0.85);
        }
        if (eErodeApplied > 0 && (snap.eHp > 0 || eHeal > 0)) {
          snap.pErosion += eErodeApplied;
        }
        // Player Cleanse Doom triggers AFTER Apply Doom (both Self-Doom and Enemy Doom), BEFORE Doom ticks
        if (pCleanseDoom > 0 && snap.pDoom > 0) {
          snap.pDoom = Math.max(0, snap.pDoom - pCleanseDoom);
        }
        if (snap.pDoom > 0 && snap.pHp > 0 && !isInvulnThisBeat) {
          let remPDoom = snap.pDoom;
          if (tempBlkLeft > 0) {
            const tbDoom = Math.min(tempBlkLeft, remPDoom);
            tempBlkLeft -= tbDoom;
            remPDoom -= tbDoom;
          }
          const pDoomBlocked = Math.min(snap.pBlock, remPDoom);
          snap.pBlock -= pDoomBlocked;
          snap.pHp = Math.max(0, snap.pHp - (remPDoom - pDoomBlocked));
        }

        if (snap.leechAura > 0 && snap.eHp > 0) {
          const drained = Math.min(snap.eHp, snap.leechAura);
          snap.eHp = Math.max(0, snap.eHp - drained);
          pHeal += Math.min(16, drained);
        }

        snap.maxBeatDmg = Math.max(snap.maxBeatDmg || 0, dmgToEnemy);
        snap.maxEnemyDoom = Math.max(snap.maxEnemyDoom || 0, snap.eDoom);
        snap.maxPlayerBlock = Math.max(snap.maxPlayerBlock || 0, snap.pBlock);

        // Healing applies AFTER all beat damage & Doom ticks; healing back to >0 saves from 0 HP!
        let actualEHeal = 0;
        if (eHeal > 0) {
          const before = snap.eHp;
          snap.eHp = Math.min(enemy.maxHp, snap.eHp + eHeal);
          actualEHeal = snap.eHp - before;
        }
        if (pMaxHp > 0) {
          snap.pMaxHp += pMaxHp;
          snap.maxHpGained += pMaxHp;
          snap.pHp = Math.min(snap.pMaxHp, snap.pHp + pMaxHp);
        }
        if (pFullHeal) {
          snap.pHp = snap.pMaxHp;
          GameAudio.heal(pitchMul);
        } else if (pHeal > 0) {
          snap.pHp = Math.min(snap.pMaxHp, snap.pHp + pHeal);
          GameAudio.heal(pitchMul);
        }
        if (pGold > 0) {
          snap.goldEarned += pGold;
        }

        // Audio & 2.5D VFX (sampled cleanly on the rendered frame during high-speed micro-batches)
        if (playMedia) {
          if (rune && rune.rarityIdx >= 4 && activeType === 'A') GameAudio.special(pitchMul);
          else if (dmgToEnemy > 0 || blockedByEnemy > 0) GameAudio.hit(pitchMul);
          else if (pBlk > 0 || eAtk > 0) GameAudio.block(pitchMul);

          stage.triggerAction({
            type: activeType,
            rune,
            dmgToEnemy,
            dmgToPlayer,
            pBlk: pBlk + pTempBlk,
            eAtk,
            eBlk,
            eHeal: actualEHeal,
            eDoomApplied,
            pDoom,
            pHeal,
            beatSec: beatMs / 1000,
          });
        }

        const gemName = getGemMeta(sequence[i]).gem;
        const parts = [`C${snap.cycle} B${i + 1} [${gemName} vs ${eMove.label}]:`];
        if (pAtk > 0) parts.push(`Hit ${dmgToEnemy} (${blockedByEnemy} blk)`);
        if (pBlk > 0) parts.push(`+${pBlk} BLK`);
        if (pTempBlk > 0) parts.push(`+${pTempBlk} TmpBLK`);
        if (eAtk > 0) parts.push(`Took ${dmgToPlayer}`);
        if (actualEHeal > 0) parts.push(`Foe +${actualEHeal} HP`);
        if (actualECleanse > 0) parts.push(`Foe -${actualECleanse}☠`);
        if (actualEErodeCleanse > 0) parts.push(`Foe -${actualEErodeCleanse} Erode`);
        if (eErodeApplied > 0) parts.push(`Your Erode +${eErodeApplied}`);
        if (snap.pDoom > 0) parts.push(`Your Doom ${snap.pDoom}`);
        if (snap.eDoom > 0) parts.push(`Foe Doom ${snap.eDoom}`);
        if (pHeal > 0) parts.push(`+${pHeal} HP`);
        if (pMaxHp > 0) parts.push(`+${pMaxHp} MaxHP`);
        if (pGold > 0) parts.push(`+${pGold} Coins`);

        snap.logs.push({
          text: parts.join(' | '),
          cls: dmgToPlayer > dmgToEnemy ? 'bad' : pDoom > 0 ? 'doom' : dmgToEnemy > 0 ? 'good' : '',
        });

        snap.prevRuneType = sequence[i];
        snap.prevRuneTypes = rune ? getRuneTypes(rune) : [];
        snap.beatCount += 1;
        snap.beatIdx += 1;
        if (snap.beatIdx >= totalBeats) {
          snap.beatIdx = 0;
          snap.cycle += 1;
        }
      }

      function runNextBeat() {
        if (snap.pHp <= 0 || snap.eHp <= 0) {
          finishBattle();
          return;
        }
        if (snap.cycle > maxCycles) {
          finishDraw();
          return;
        }

        const { beatMs } = getBeatTiming(snap.cycle, snap.beatIdx);
        const batchCount = beatMs < 16 ? Math.min(32, Math.max(1, Math.round(16 / Math.max(0.3, beatMs)))) : 1;

        for (let step = 0; step < batchCount; step++) {
          if (snap.pHp <= 0 || snap.eHp <= 0 || snap.cycle > maxCycles) break;
          const cur = getBeatTiming(snap.cycle, snap.beatIdx);
          const isLastInBatch = step === batchCount - 1;
          executeSingleBeat(cur.beatMs, cur.pitchMul, isLastInBatch);
        }

        syncUI(snap);

        if (snap.pHp <= 0 || snap.eHp <= 0) {
          stepTimer = setTimeout(finishBattle, Math.max(200, Math.round(beatMs)));
          return;
        }
        if (snap.cycle > maxCycles) {
          finishDraw();
          return;
        }
        stepTimer = setTimeout(runNextBeat, beatMs < 16 ? 16 : Math.round(beatMs));
      }

      function finishBattle() {
        running = false;
        if (snap.eHp <= 0) {
          const pyriteBonus = getRelicCopies(state.superRelics, 'pyrite') * 2;
          GameAudio.victory();
          snap.logs.push({
            text: `VICTORY! Earned ${enemy.rewardGold} coins (+${snap.goldEarned + pyriteBonus} Bonus).`,
            cls: 'good',
          });
          syncUI(snap);
          setTimeout(() => {
            activeBattleHook = null;
            cleanupTimers();
            backdrop.classList.add('hidden');
            onComplete({
              outcome: 'win',
              newHp: Math.max(1, snap.pHp),
              maxHpGained: snap.maxHpGained,
              goldEarned: enemy.rewardGold + snap.goldEarned + pyriteBonus,
              sameFirstLast: sequence[0] === sequence[Math.min(4, sequence.length - 1)],
              hpRatioRemaining: snap.pMaxHp > 0 ? snap.pHp / snap.pMaxHp : 1,
              maxBeatDmg: snap.maxBeatDmg || 0,
              maxEnemyDoom: snap.maxEnemyDoom || 0,
              maxPlayerBlock: snap.maxPlayerBlock || 0,
              cyclesUsed: snap.cycle || 1,
            });
          }, 700);
        } else {
          GameAudio.draw();
          snap.logs.push({ text: `DEFEAT! You collapsed in the dungeon...`, cls: 'bad' });
          syncUI(snap);
          setTimeout(() => {
            activeBattleHook = null;
            cleanupTimers();
            backdrop.classList.add('hidden');
            onComplete({ outcome: 'loss' });
          }, 850);
        }
      }

      function finishDraw() {
        running = false;
        GameAudio.draw();
        if (!enemy.bannedOrders.includes(seqKey)) {
          enemy.bannedOrders.push(seqKey);
        }
        snap.logs.push({
          text: `DRAW / SOFT-LOCK! Resetting fight & banning [${seqKey}]!`,
          cls: 'warn',
        });
        syncUI(snap);
      }

      runNextBeat();
    }

    activeBattleHook = {
      isRunning: () => running,
      refresh: () => {
        if (!running && document.getElementById('battle-canvas')) {
          syncUI();
        }
      },
    };
    syncUI();
  }

  function refreshActiveBattleUI() {
    if (activeBattleHook) activeBattleHook.refresh();
  }

  function isBattleRunning() {
    return Boolean(activeBattleHook && activeBattleHook.isRunning());
  }

  return {
    RARITIES,
    MAX_STANDARD_RARITY,
    CORE_TYPES,
    GEM_META,
    SUPER_GEMS,
    SUPER_KEYS,
    getRelicCopies,
    SECRET_STONES,
    SECRET_KEYS,
    isSecretType,
    isParadigmRune,
    makeRuneInstance,
    getGemMeta,
    getRuneTypes,
    isRuneDual,
    getFullRuneName,
    getRarityName,
    getRarityCode,
    applyHoneToRuneObject,
    applyUpgradeToRune,
    buildRuneDesc,
    rollUpgradeForRune,
    rollUpgradeSetByStars,
    previewRuneWithUpgrade,
    addReplayMultiplier,
    getSlotReplayMult,
    isConfoundingRune,
    getEffectiveRune,
    getSecretStoneOptions,
    createStarterRunes,
    createStartingCollection,
    getSecretRune,
    getRuneShadeFilter,
    renderGemImg,
    renderRuneGemImg,
    renderSuperGemImg,
    renderPlayerRuneSymbols,
    renderUpgradeGainSymbols,
    renderCoinImg,
    renderCoinSpan,
    runeTipAttrs,
    openBattleModal,
    refreshActiveBattleUI,
    isBattleRunning,
  };
})();
