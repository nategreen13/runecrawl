// Gemstone Rune Catalog + 2.5D Pixel Battle Stage + Balatro Tempo Autobattler
window.CombatEngine = (function () {
  const RARITIES = ['Starter', 'Common', 'Uncommon', 'Rare', 'Ultra Rare', 'Legendary', 'Secret'];
  const MAX_STANDARD_RARITY = 5; // Legendary (6 = Secret, forged in Lab via Secret Synthesis)

  const GEM_META = {
    A: { key: 'A', gem: 'Ruby', color: '#ef4444', sprite: 'gem_ruby', role: 'Attack' },
    B: { key: 'B', gem: 'Sapphire', color: '#38bdf8', sprite: 'gem_sapphire', role: 'Block' },
    C: { key: 'C', gem: 'Onyx', color: '#c084fc', sprite: 'gem_onyx', role: 'Inevitability' },
    D: { key: 'D', gem: 'Emerald', color: '#4ade80', sprite: 'gem_emerald', role: 'Boon' },
  };

  const ELEMENT_META = {
    fire:  { key: 'fire',  name: 'Fire',  color: '#ef4444', sprite: 'elem_fire',  runeMatch: 'A' },
    water: { key: 'water', name: 'Water', color: '#38bdf8', sprite: 'elem_water', runeMatch: 'B' },
    earth: { key: 'earth', name: 'Earth', color: '#4ade80', sprite: 'elem_earth', runeMatch: 'D' },
    dark:  { key: 'dark',  name: 'Dark',  color: '#c084fc', sprite: 'elem_dark',  runeMatch: 'C' },
  };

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
      color: '#86efac', slotHex: '#1b573b', sprite: 'D', tint: 'hue-rotate(22deg) saturate(110%) brightness(118%)',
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
      desc: 'Paradigm: Unleashes ALL 4 of your equipped Ruby, Sapphire, Onyx & Emerald runes simultaneously!',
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
    peridot:       { gem: 'Peridot',       color: '#a3e635', sprite: 'gem_emerald',    tint: 'hue-rotate(-30deg) brightness(115%)',       role: 'Emerald Bloom',   desc: 'Every Emerald main beat heals +4 HP per copy.' },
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
    kunzite:       { gem: 'Kunzite',       color: '#f0abfc', sprite: 'gem_diamond',    tint: 'hue-rotate(285deg) saturate(140%)',         role: 'Multi-Prism',     desc: 'Playing a Dual/Triple/Quad stone grants +10 HP & +6 ATK per copy.' },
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

  // Expanded Gemstone Rune Catalog across all mechanics & rarities
  const RUNE_CATALOG = {
    A: {
      Starter: [{ name: 'Shard', atk: 16, desc: 'Deal 16 DMG' }],
      Common: [
        { name: 'Cleaver', atk: 26, lifesteal: 3, desc: 'Deal 26 DMG, Lifesteal 3' },
        { name: 'Piercer', atk: 22, pierce: 5, desc: 'Deal 22 DMG (+5 vs Block)' },
        { name: 'Kindle', atk: 20, condElem: ['water'], condAtk: 20, desc: 'Deal 20 DMG (+20 against Water types)' },
        { name: 'Counterspark', atk: 20, condElem: ['fire', 'dark'], condBlk: 5, desc: 'Deal 20 DMG (+5 Block against Fire and Dark)' },
      ],
      Uncommon: [
        { name: 'Sunlit', atk: 36, lifesteal: 5, desc: 'Deal 36 DMG, Lifesteal 5' },
        { name: 'Momentum', atk: 30, condElem: ['water'], condAtk: 20, desc: 'Deal 30 DMG (+20 against Water types)' },
        { name: 'Pact Blade', atk: 48, selfDoom: 1, desc: 'Deal 48 DMG, gain +1 Self-Doom' },
        { name: 'Shieldbreaker', atk: 26, condElem: ['water'], condAtk: 24, desc: 'Deal 26 DMG (+24 against Water)' },
        { name: 'Quickblade', atk: 20, extraSlot: true, desc: 'Deal 20 DMG + 1 Bonus Sub-Slot' },
      ],
      Rare: [
        { name: 'Bloodfire', atk: 55, lifesteal: 5, desc: 'Deal 55 DMG, Lifesteal 5' },
        { name: 'Shatter', atk: 42, condElem: ['fire', 'dark'], condBlk: 9, desc: 'Deal 42 DMG (+9 Block against Fire and Dark)' },
        { name: 'Bloodletter', atk: 28, lifesteal: 15, desc: 'Deal 28 DMG, Lifesteal 15' },
        { name: 'Sanctifier', atk: 38, cleanseDoom: 2, bonusAtkIfNoSelfDoom: 10, desc: 'Deal 38 DMG & cleanse 2 Doom. If you have no Doom to cleanse, deal 48 DMG instead.' },
        { name: 'Warbrand', atk: 38, warbrandStunOnce: true, desc: 'Deal 38 DMG, Foe stunned next beat (Cycle 1 only; does not repeat each cycle).' },
        { name: 'Veteran Edge', atk: 24, perBattleAtk: 4, desc: 'Deal 24 + 4x Battles Faced DMG' },
        { name: 'Ember Growth', atk: 28, growAtkPerUse: 2, desc: 'Deal 28 DMG; permanently +2 ATK each trigger' },
      ],
      'Ultra Rare': [
        { name: 'Pyreheart', atk: 50, enragedIfEnemyAtkGte: { threshold: 20, beats: 3 }, fx: 'flip_fire', desc: 'Deal 50 DMG, become Enraged for 3 beats if being attacked for 20 or more' },
        { name: 'Frostburn', atk: 60, frostburnCondBlk: 12, fx: 'flip_ice', desc: 'Deal 60 DMG (+12 Block if following a Sapphire or against a Water type enemy)' },
        { name: 'Crimson Pact', atk: 90, selfDoom: 2, fx: 'flip_fire', desc: 'Deal 90 DMG, +2 Self-Doom' },
        { name: 'Guillotine', atk: 75, fx: 'flip_fire', desc: 'Deal 75 DMG' },
        { name: 'Warlord Fang', atk: 32, perBattleAtk: 12, fx: 'flip_fire', desc: 'Deal 32 + 12x Battles Faced DMG' },
        { name: 'Bloodspiral', atk: 40, growAtkPerUse: 4, fx: 'flip_fire', desc: 'Deal 40 DMG; permanently +4 ATK each trigger' },
        { name: 'Twinfang', atk: 30, lifesteal: 30, fx: 'flip_fire', desc: 'Deal 30 DMG, Lifesteal 30' },
      ],
      Legendary: [
        { name: 'Starfire', atk: 104, fx: 'meteor_fire', desc: 'Deal 104 DMG' },
        { name: 'Glacierflame', atk: 88, condElem: ['water'], condEnragedBeats: 2, fx: 'flip_ice', desc: 'Deal 88 DMG (Enraged against Water for 2 beats)' },
        { name: 'Worldsplitter', enragedBeats: 3, pctHp: 30, weakenAtk: 10, fx: 'meteor_fire', desc: 'Enraged for 3 beats + 30% Foe HP, -10 Foe ATK' },
        { name: 'Apocalypse', atk: 145, selfDoom: 2, fx: 'meteor_fire', desc: 'Deal 145 DMG, +2 Self-Doom' },
        { name: 'Chronos Blade', atk: 40, perBattleAtk: 16, fx: 'meteor_fire', desc: 'Deal 40 + 16x Battles Faced DMG' },
      ],
    },
    B: {
      Starter: [{ name: 'Chip', blk: 10, desc: 'Gain 10 Block' }],
      Common: [
        { name: 'Faceted', blk: 16, desc: 'Gain 16 Block' },
        { name: 'Barbed', blk: 12, thorns: 3, desc: 'Gain 12 Block, reflect 3' },
        { name: 'Flash Ward', tempBlk: 20, desc: '20 Temp Block' },
        { name: 'Ironward', blk: 10, condElem: ['fire', 'dark'], condBlk: 18, desc: 'Gain 10 Block (+18 Block vs Fire or Dark)' },
      ],
      Uncommon: [
        { name: 'Cobalt', blk: 22, desc: 'Gain 22 Block' },
        { name: 'Mirror', blk: 18, thorns: 5, desc: 'Gain 18 Block, reflect 5' },
        { name: 'Parry Stone', blk: 14, condElem: ['fire', 'dark'], condThorns: 9, desc: 'Gain 14 Block (reflect 9 against Fire and Dark)' },
        { name: 'Spire Shield', tempBlk: 28, desc: '28 Temp Block (this beat only)' },
        { name: 'Twinward', blk: 10, extraSlot: true, desc: 'Gain 10 Block + 1 Bonus Sub-Slot' },
      ],
      Rare: [
        { name: 'Bastion', blk: 30, desc: '30 Block' },
        { name: 'Frostward', intangibleBeats: 1, confounding: true, paradigm: true, fx: 'ice_shield', desc: 'Intangible this beat (Confounding) (Paradigm)' },
        { name: 'Pure Aegis', blk: 22, cleanseDoom: 2, desc: 'Gain 22 Block & cleanse 2 Doom' },
        { name: 'Riposte', blk: 16, condElem: ['fire', 'dark'], condBlk: 20, desc: '16 Block (+20 vs Fire and Dark)' },
        { name: 'Bashwall', blk: 18, blockToAtk: 0.65, desc: '18 Block & deal 65% Block as DMG' },
        { name: 'Seasoned Wall', blk: 12, perBattleBlk: 4, desc: 'Gain 12 + 4x Battles Faced Block' },
        { name: 'Living Bastion', blk: 16, growBlkPerUse: 1, desc: 'Gain 16 Block; permanently +1 Blk each trigger' },
      ],
      'Ultra Rare': [
        { name: 'Citadel', blk: 42, calmBeats: 2, fx: 'ice_dome', desc: 'Gain 42 Block, become Calm for 2 beats' },
        { name: 'Glacier', blk: 34, thorns: 10, fx: 'ice_dome', desc: 'Gain 34 Block, reflect 10' },
        { name: 'Mirage Wall', tempBlk: 80, fx: 'ice_dome', desc: '80 Temp Block' },
        { name: 'Bitter Ward', blk: 50, selfDoom: 1, fx: 'ice_dome', desc: 'Gain 50 Block, +1 Self-Doom' },
        { name: 'Titan Bulwark', blk: 20, growBlkPerUse: 2, fx: 'ice_dome', desc: 'Gain 20 Block; permanently +2 Blk each trigger' },
      ],
      Legendary: [
        { name: 'Aegis', blk: 60, calmBeats: 2, fx: 'ice_fortress', desc: 'Gain 60 Block, become Calm for 2 beats' },
        { name: 'Throne', blk: 50, thorns: 20, fx: 'ice_fortress', desc: 'Gain 50 Block, reflect 20' },
        { name: 'Omnishield', blk: 36, blockToAtk: 1.25, cleanseDoom: 3, fx: 'ice_fortress', desc: '36 Blk, Slam 125% Blk DMG, -3 Doom' },
      ],
    },
    C: {
      Starter: [{ name: 'Dust', doom: 1, desc: '+1 Doom' }],
      Common: [
        { name: 'Gloom', doom: 2, erosion: 1, selfDoom: 1, desc: '+2 Foe Doom, +1 Erosion, +1 Self-Doom' },
        { name: 'Venom', erosion: 2, desc: '+2 Erosion' },
        { name: 'Hexnull', doom: 1, cleanseDoom: 1, cleanseErosion: 1, desc: '+1 Doom, cleanse 1 Self-Erosion and Self-Doom' },
        { name: 'Dampener', doom: 1, erosion: 1, desc: '+1 Doom, +1 Erosion' },
      ],
      Uncommon: [
        { name: 'Blight', doom: 2, atk: 12, desc: '12 DMG & +2 Doom' },
        { name: 'Verdict', doom: 2, condElem: ['earth'], condErosion: 2, desc: '+2 Doom (+2 Erosion vs Earth)' },
        { name: 'Bane Pact', doom: 3, selfDoom: 1, noSelfDoomVsElem: ['earth'], desc: '+3 Foe Doom, +1 Self-Doom (no Self-Doom vs Earth)' },
        { name: 'Interrupt', doom: 1, condElem: ['earth', 'dark'], condAtk: 24, desc: '+1 Doom (+24 DMG vs Earth and Dark)' },
        { name: 'Flux Orb', doom: 1, extraSlot: true, desc: '+1 Doom + 1 Bonus Sub-Slot' },
        { name: 'Melting Sanity', erosion: 1, extraSlot: true, desc: '+1 Erosion + 1 Bonus Sub-Slot' },
      ],
      Rare: [
        { name: 'Ruin', doom: 3, desc: '+3 Doom' },
        { name: 'Fang', doom: 2, atk: 22, desc: '22 DMG & +2 Doom' },
        { types: ['C', 'D'], name: 'Leech Orb', doom: 2, heal: 6, cap: 10, desc: '+2 Doom & Heal 6 (Heal cap 10)' },
        { name: 'Ruin Pulse', doom: 2, erosion: 2, desc: '+2 Doom & +2 Erosion' },
      ],
      'Ultra Rare': [
        { name: 'Abyss', doom: 4, fx: 'void_nova', desc: '+4 Doom' },
        { name: 'Reaper', erosion: 3, doom: 3, fx: 'void_nova', desc: '+3 Erosion & +3 Doom' },
        { name: 'Erode', erosion: 5, fx: 'void_nova', desc: '+5 Erosion' },
        { name: 'Soul Tax', doom: 2, cleanseDoom: 2, erosion: 2, cleanseErosion: 2, fx: 'void_nova', desc: '+2 Doom, -2 Self-Doom, +2 Erosion, -2 Self-Erosion' },
        { name: 'Oblivion', doom: 5, selfDoom: 2, fx: 'void_nova', desc: '+5 Foe Doom, +2 Self-Doom' },
        { name: 'Entropy', doom: 6, fx: 'void_nova', desc: '+6 Doom' },
      ],
      Legendary: [
        { name: 'Eternity Hex', doom: 1, growDoomPerUse: 1, fx: 'void_nova', desc: '+1 Doom; permanently +1 Doom each trigger' },
        { name: 'Collapse', erosion: 6, doom: 6, selfStunEveryOther: true, fx: 'void_nova', desc: '+6 Erosion, +6 Doom (self-stuns every other trigger)' },
        { name: 'Singularity', doom: 4, pctHp: 22, extraSlot: true, fx: 'void_nova', desc: '+4 Doom, 22% Foe HP + Sub-Slot' },
      ],
    },
    D: {
      Starter: [{ name: 'Pebble', heal: 4, cap: 10, desc: 'Heal 4 HP (cap 10/fight)' }],
      Common: [
        { name: 'Gilded', heal: 2, gold: 1, cap: 10, desc: 'Heal 2, +1 Coin (cap 10)' },
        { name: 'Mending', heal: 6, cap: 10, desc: 'Heal 6 HP (cap 10/fight)' },
        { name: 'Bloom', heal: 8, cleanseDoom: 1, cap: 10, desc: 'Heal 8 HP, cleanse 1 Doom (cap 10/fight)' },
        { name: 'Purge Herb', heal: 4, cleanseDoom: 1, cap: 10, desc: 'Heal 4, cleanse 1 Doom (cap 10)' },
      ],
      Uncommon: [
        { name: 'Vault', heal: 4, gold: 2, cap: 8, desc: 'Heal 4, +2 Coins (cap 8)' },
        { name: 'Vital', heal: 8, vitalMaxHpVsDark: 1, cap: 10, desc: 'Heal 8 HP, gain +1 Max HP once/fight against Dark type (cap 10/fight)' },
        { types: ['D', 'A'], name: 'Briar', heal: 4, atk: 18, cap: 10, desc: 'Heal 4 (cap 10) & 18 DMG' },
        { name: 'Sprout', heal: 4, extraSlot: true, cap: 10, desc: 'Heal 4 + Bonus Sub-Slot (cap 10)' },
      ],
      Rare: [
        { name: 'Alchemist', heal: 6, gold: 2, cap: 5, transformOnCap: true, desc: 'Heal 6, +2 Coins (morphs after 5!)' },
        { name: 'Phoenix', heal: 12, cap: 10, desc: 'Heal 12 HP (cap 10/fight)' },
        { name: 'Panacea', heal: 8, cleanseDoom: 2, weakenAtk: 3, cap: 10, desc: 'Heal 8, -2 Doom, -3 Foe ATK (cap 10)' },
        { types: ['D', 'A'], name: 'Bloodmoss', heal: 8, atk: 32, cap: 10, desc: 'Heal 8 (cap 10) & 32 DMG' },
      ],
      'Ultra Rare': [
        { name: 'Royal', heal: 8, gold: 3, cap: 5, transformOnCap: true, fx: 'boon_flip', desc: 'Heal 8, +3 Coins (morphs after 5!)' },
        { name: 'Heart', heal: 12, tempBlk: 16, cleanseDoom: 1, cap: 10, fx: 'boon_flip', desc: 'Heal 12, +16 Temp Blk, -1 Doom (cap 10)' },
        { types: ['D', 'B'], name: 'Verdant Pact', heal: 14, blk: 12, selfDoom: 1, cap: 10, fx: 'boon_flip', desc: 'Heal 14 (cap 10), +12 Blk, +1 Self-Doom' },
      ],
      Legendary: [
        { name: 'Crown', heal: 12, gold: 4, cap: 5, transformOnCap: true, fx: 'boon_nova', desc: 'Heal 12, +4 Coins (morphs after 5!)' },
        { name: 'Immortal', heal: 20, blk: 12, cap: 10, fx: 'boon_nova', desc: 'Heal 20 & +12 Block (cap 10)' },
        { name: 'Yggdrasil', heal: 16, cleanseDoom: 3, extraSlot: true, cap: 10, fx: 'boon_nova', desc: 'Heal 16, -3 Doom + Sub-Slot (cap 10)' },
      ],
    },
  };

  // Multi-type Runes (can be equipped in EITHER matching slot; never Common, more frequent at Rare/UR/Legendary)
  const DUAL_RUNE_POOL = {
    Uncommon: [
      { types: ['A', 'B'], name: 'Runeforge', atk: 22, blk: 10, desc: '22 DMG & 10 Block' },
      { types: ['C', 'D'], name: 'Duskpetal', doom: 2, heal: 4, cap: 10, desc: '+2 Doom & Heal 4 (Heal cap 10)' },
      { types: ['A', 'D'], name: 'Siphon Edge', atk: 24, heal: 6, cap: 10, desc: '24 DMG & Heal 6 (Heal cap 10)' },
      { types: ['B', 'D'], name: 'Soothing Gem', blk: 12, heal: 6, cap: 10, desc: '12 Blk & Heal 6 (Heal cap 10)' },
    ],
    Rare: [
      { types: ['A', 'B'], name: 'Spellblade', atk: 34, blk: 14, desc: '34 DMG & 14 Block' },
      { types: ['B', 'C'], name: 'Shadowsteel', blk: 16, doom: 2, desc: '16 Blk & +2 Doom' },
      { types: ['A', 'C'], name: 'Soulthorn', atk: 32, erosion: 2, desc: '32 DMG & +2 Erosion' },
      { types: ['A', 'D'], name: 'Verdant Edge', atk: 36, heal: 8, cap: 10, desc: '36 DMG & Heal 8 (Heal cap 10)' },
      { types: ['B', 'D'], name: 'Mossguard', blk: 16, heal: 8, gold: 2, cap: 10, desc: '16 Blk, Heal 8 & +2 Coins (cap 10)' },
    ],
    'Ultra Rare': [
      { types: ['A', 'B'], name: 'Aegisflare', atk: 50, blk: 22, fx: 'flip_fire', desc: '50 DMG & 22 Blk' },
      { types: ['A', 'C'], name: 'Crimson Dusk', atk: 42, doom: 3, fx: 'flip_fire', desc: '42 DMG & +3 Doom' },
      { types: ['A', 'D'], name: 'Sunbloom', atk: 50, heal: 10, cap: 10, fx: 'boon_flip', desc: '50 DMG & Heal 10 (Heal cap 10)' },
      { types: ['B', 'C'], name: 'Voidwall', blk: 24, erosion: 3, fx: 'ice_dome', desc: '24 Blk & +3 Erosion' },
      { types: ['B', 'D'], name: 'Lifeguard', blk: 25, heal: 10, cleanseDoom: 2, cap: 10, fx: 'ice_dome', desc: '25 Blk, Heal 10, -2 Doom (Heal cap 10)' },
      { types: ['C', 'D'], name: 'Blightbloom', doom: 3, heal: 10, gold: 2, cap: 10, fx: 'void_nova', desc: '+3 Doom, Heal 10, +2 Coins (cap 10)' },
    ],
    Legendary: [
      { types: ['A', 'B'], name: 'Prismatic Edge', atk: 68, blk: 32, extraSlot: true, fx: 'meteor_fire', desc: '68 DMG, 32 Blk + Sub-Slot' },
      { types: ['A', 'C'], name: 'Astral Fang', atk: 64, doom: 4, pctHp: 20, fx: 'void_nova', desc: '64 DMG, +4 Doom, +20% Foe HP' },
      { types: ['A', 'D'], name: 'Dawnblade', atk: 68, heal: 14, cap: 10, fx: 'meteor_fire', desc: '68 DMG & Heal 14 (Heal cap 10)' },
      { types: ['A', 'D'], name: 'Eternity Flame', atk: 40, heal: 8, growAtkPerUse: 8, cap: 10, fx: 'meteor_fire', desc: '40 DMG, Heal 8 (cap 10); permanently +8 ATK each trigger' },
      { types: ['B', 'C'], name: 'Voidspire', blk: 30, doom: 4, cleanseDoom: 1, fx: 'ice_fortress', desc: '30 Blk, +4 Doom, -1 Self-Doom' },
      { types: ['B', 'D'], name: 'Everguard', blk: 30, heal: 12, cleanseDoom: 1, cap: 10, fx: 'ice_fortress', desc: '30 Blk, Heal 12, -1 Doom (Heal cap 10)' },
      { types: ['C', 'D'], name: 'Twilight Crown', doom: 4, heal: 14, cleanseDoom: 2, cap: 10, fx: 'boon_nova', desc: '+4 Doom, Heal 14, -2 Self-Doom (Heal cap 10)' },
    ],
  };

  const DUAL_CHANCE_BY_RARITY = [0, 0, 0.14, 0.34, 0.46, 0.58];

  // Exceptionally rare Triple & Quad-type stones for Ultra Rare & Legendary tiers
  const TRIPLE_QUAD_POOL = {
    'Ultra Rare': [
      { types: ['A', 'B', 'C'], name: 'Void Prism', atk: 44, blk: 20, doom: 2, doubleTriggersVsElem: 'earth', fx: 'void_nova', desc: '44 DMG, 20 Blk & +2 Doom (triggers twice against Earth enemies)' },
      { types: ['B', 'C', 'D'], name: 'Blightheart', blk: 22, doom: 2, heal: 10, cap: 10, doubleTriggersVsElem: 'fire', fx: 'ice_dome', desc: '22 Blk, +2 Doom, Heal 10 (cap 10) (triggers twice against Fire enemies)' },
    ],
    Legendary: [
      { types: ['A', 'B', 'D'], name: 'Celestial Edge', atk: 56, blk: 26, heal: 10, cap: 10, doubleTriggersVsElem: 'dark', fx: 'meteor_fire', desc: '56 DMG, 26 Blk, Heal 10 (cap 10) (triggers twice against Dark enemies)' },
      { types: ['A', 'C', 'D'], name: 'Eclipsed Crown', atk: 56, doom: 3, heal: 12, cap: 10, doubleTriggersVsElem: 'water', fx: 'void_nova', desc: '56 DMG, +3 Doom, Heal 12 (cap 10) (triggers twice against Water enemies)' },
      { types: ['A', 'B', 'C', 'D'], name: 'Omnigem', atk: 50, blk: 50, doom: 5, heal: 10, extraSlot: true, paradigm: true, cap: 10, fx: 'meteor_fire', desc: '50 DMG, 50 Blk, +5 Doom, Heal 10 + Sub-Slot (cap 10) (Paradigm)' },
    ],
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
      if (r.condThorns) { r.condThorns += 1; buffed = true; }
      if (r.condErosion) { r.condErosion += 1; buffed = true; }
      if (r.frostburnCondBlk) { r.frostburnCondBlk += 1; buffed = true; }
      if (r.bonusAtkIfNoSelfDoom) { r.bonusAtkIfNoSelfDoom += 1; buffed = true; }
      if (r.bonusIfPrevA) { r.bonusIfPrevA += 1; buffed = true; }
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
        else if (t === 'D') r.heal = (r.heal || 0) + 1;
        else if (r.isSecret || isSecretType(t)) { r.atk = (r.atk || 0) + 1; r.blk = (r.blk || 0) + 1; }
      }
    }
    if (mutateName) {
      if (!String(r.name || '').endsWith('+')) r.name = `${r.name}+`;
      if (r.honedCount > 0) {
        const cleanDesc = String(r.desc || '').replace(/\s*\(Honed \+\d+\)$/, '');
        r.desc = `${cleanDesc} (Honed +${r.honedCount})`;
      }
    }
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
    const eff = { ...rune, _raw: rune };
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
    const types = getRuneTypes(rune);
    if (types.length > 1) {
      return `${types.map((t) => getGemMeta(t).gem).join('/')} ${rune.name}`;
    }
    return `${getGemMeta(rune.type).gem} ${rune.name}`;
  }

  function getRarityName(idx) {
    return RARITIES[idx] || 'Starter';
  }

  function getRarityCode(idx) {
    return ['S', 'C', 'U', 'R', 'UR', 'L', 'SEC'][idx] || 'S';
  }

  function createStarterRunes() {
    return {
      A: makeRuneInstance({ type: 'A', rarityIdx: 0, ...RUNE_CATALOG.A.Starter[0] }),
      B: makeRuneInstance({ type: 'B', rarityIdx: 0, ...RUNE_CATALOG.B.Starter[0] }),
      C: makeRuneInstance({ type: 'C', rarityIdx: 0, ...RUNE_CATALOG.C.Starter[0] }),
      D: makeRuneInstance({ type: 'D', rarityIdx: 0, ...RUNE_CATALOG.D.Starter[0] }),
    };
  }

  function createStartingCollection() {
    const equipped = createStarterRunes();
    const library = [equipped.A, equipped.B, equipped.C, equipped.D];
    return { equipped, library };
  }

  function instantiateCatalogEntry(type, rarityIdx, item) {
    const resolvedType = item.types
      ? (item.types.includes(type) ? type : item.types[0])
      : type;
    return makeRuneInstance({
      type: resolvedType,
      rarityIdx,
      ...item,
    });
  }

  function rollTripleOrQuad(type, rarityName, rarIdx, excludeNames = null) {
    const tqPool = (TRIPLE_QUAD_POOL[rarityName] || []).filter(
      (x) => x.types.includes(type) && (!excludeNames || !excludeNames.has(x.name))
    );
    if (!tqPool.length) return null;
    const triples = tqPool.filter((x) => x.types.length === 3);
    const quads = tqPool.filter((x) => x.types.length === 4);
    const roll = Math.random();
    if (rarIdx === 5 && quads.length > 0 && roll < 0.025) {
      return quads[Math.floor(Math.random() * quads.length)];
    }
    if (triples.length > 0 && roll < (rarIdx === 5 ? 0.08 : 0.05)) {
      return triples[Math.floor(Math.random() * triples.length)];
    }
    return null;
  }

  function getAllMultiRunesAtRarity(rarityName, includeTriples = false) {
    const out = [];
    const seen = new Set();
    const pushIfNew = (item) => {
      if (!item || !Array.isArray(item.types) || item.types.length < 2) return;
      if (!includeTriples && item.types.length !== 2) return;
      if (seen.has(item.name)) return;
      seen.add(item.name);
      out.push(item);
    };
    (DUAL_RUNE_POOL[rarityName] || []).forEach(pushIfNew);
    for (const s of ['A', 'B', 'C', 'D']) {
      ((RUNE_CATALOG[s] && RUNE_CATALOG[s][rarityName]) || []).forEach(pushIfNew);
    }
    if (includeTriples) {
      (TRIPLE_QUAD_POOL[rarityName] || []).forEach(pushIfNew);
    }
    return out;
  }

  function getNextRarityOptions(typeOrRune, currentRarityIdx, minRarityIdx = 0, excludeNames = null) {
    const isObj = typeOrRune && typeof typeOrRune === 'object';
    const inputTypes = isObj ? getRuneTypes(typeOrRune) : [typeOrRune];
    const type = inputTypes[0];
    const nextIdx = Math.min(MAX_STANDARD_RARITY, Math.max(minRarityIdx, currentRarityIdx + 1));
    const rarityName = RARITIES[nextIdx];
    const isAllowed = (name) => !excludeNames || !excludeNames.has(name);

    // If a dual/multi color rune was given, offer 1 dual sharing color 1 and 1 dual sharing color 2
    if (inputTypes.length >= 2) {
      const onlyDuals = inputTypes.length === 2;
      const dualCandidates = getAllMultiRunesAtRarity(rarityName, !onlyDuals);
      const fallbackMulti = onlyDuals ? getAllMultiRunesAtRarity(rarityName, true) : dualCandidates;
      const usedNames = new Set();
      if (isObj && typeOrRune.name) usedNames.add(String(typeOrRune.name).replace(/\++$/, ''));
      const picks = [];

      const pickForColor = (colorKey) => {
        let pool = dualCandidates.filter((d) => d.types.includes(colorKey) && !usedNames.has(d.name) && isAllowed(d.name));
        if (!pool.length) pool = fallbackMulti.filter((d) => d.types.includes(colorKey) && !usedNames.has(d.name) && isAllowed(d.name));
        if (!pool.length) pool = dualCandidates.filter((d) => d.types.includes(colorKey) && !usedNames.has(d.name));
        if (!pool.length) pool = fallbackMulti.filter((d) => d.types.includes(colorKey) && !usedNames.has(d.name));
        if (!pool.length) pool = (DUAL_RUNE_POOL[rarityName] || []).filter((d) => !usedNames.has(d.name));
        if (pool.length) {
          const item = pool[Math.floor(Math.random() * pool.length)];
          usedNames.add(item.name);
          return instantiateCatalogEntry(colorKey, nextIdx, item);
        }
        return null;
      };

      const opt1 = pickForColor(inputTypes[0]);
      if (opt1) picks.push(opt1);
      const opt2 = pickForColor(inputTypes[1]);
      if (opt2) picks.push(opt2);
      if (picks.length > 0) return picks;
    }

    const basePool = (RUNE_CATALOG[type][rarityName] || []).slice();
    const dualPool = (DUAL_RUNE_POOL[rarityName] || []).filter((d) => d.types.includes(type));
    const dualChance = DUAL_CHANCE_BY_RARITY[nextIdx] || 0;

    const picks = [];
    const usedNames = new Set();
    for (let k = 0; k < 2; k++) {
      const blocked = new Set([...(excludeNames || []), ...usedNames]);
      let chosen = rollTripleOrQuad(type, rarityName, nextIdx, blocked);
      if (chosen && blocked.has(chosen.name)) chosen = null;
      if (!chosen && dualPool.length > 0 && Math.random() < dualChance) {
        const availDual = dualPool.filter((d) => !blocked.has(d.name));
        if (availDual.length > 0) {
          chosen = availDual[Math.floor(Math.random() * availDual.length)];
        }
      }
      if (!chosen) {
        const unownedBase = basePool.filter((b) => !blocked.has(b.name));
        const unownedDual = dualPool.filter((d) => !blocked.has(d.name));
        const fallbackBase = basePool.filter((b) => !usedNames.has(b.name));
        const pool = unownedBase.length > 0 ? unownedBase : unownedDual.length > 0 ? unownedDual : fallbackBase.length > 0 ? fallbackBase : basePool;
        chosen = pool[Math.floor(Math.random() * pool.length)];
      }
      if (chosen) {
        usedNames.add(chosen.name);
        picks.push(instantiateCatalogEntry(type, nextIdx, chosen));
      }
    }
    return picks;
  }

  function getRandomRuneAtRarity(type, rarityIdx, excludeNames = null, strictUnowned = false) {
    const clamped = Math.max(0, Math.min(MAX_STANDARD_RARITY, rarityIdx));
    const rarityName = RARITIES[clamped];
    const notExcluded = (item) => !excludeNames || !excludeNames.has(item.name);

    const tq = rollTripleOrQuad(type, rarityName, clamped, excludeNames);
    if (tq) return instantiateCatalogEntry(type, clamped, tq);

    const dualPool = (DUAL_RUNE_POOL[rarityName] || []).filter((d) => d.types.includes(type) && notExcluded(d));
    const dualChance = DUAL_CHANCE_BY_RARITY[clamped] || 0;
    if (dualPool.length > 0 && Math.random() < dualChance) {
      const item = dualPool[Math.floor(Math.random() * dualPool.length)];
      return instantiateCatalogEntry(type, clamped, item);
    }

    const basePoolAll = RUNE_CATALOG[type][rarityName] || RUNE_CATALOG[type].Common;
    const basePool = basePoolAll.filter(notExcluded);
    if (basePool.length > 0) {
      return instantiateCatalogEntry(type, clamped, basePool[Math.floor(Math.random() * basePool.length)]);
    }
    if (dualPool.length > 0) {
      return instantiateCatalogEntry(type, clamped, dualPool[Math.floor(Math.random() * dualPool.length)]);
    }
    if (strictUnowned) return null;
    const item = basePoolAll[Math.floor(Math.random() * basePoolAll.length)];
    return instantiateCatalogEntry(type, clamped, item);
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
    if (rune.bonusIfPrevA) chips.push(`<span class="cond-chip">after♦+${rune.bonusIfPrevA}</span>`);
    if (rune.condElem) {
      const elTxt = rune.condElem.map((e) => e[0].toUpperCase() + e.slice(1)).join('/');
      const effTxt = rune.condAtk ? `+${rune.condAtk}⚔` : rune.condBlk ? `+${rune.condBlk}🛡` : rune.condThorns ? `+${rune.condThorns}⚡` : rune.condErosion ? `+${rune.condErosion}${renderActionImg('act_erode')}` : rune.condEnragedBeats ? `ENR ${rune.condEnragedBeats}` : 'BONUS';
      chips.push(`<span class="cond-chip">vs ${elTxt}:${effTxt}</span>`);
    }
    if (rune.condType) {
      const condPrefix = rune.condType === 'atk' ? '⚔' : rune.condType === 'blk' ? '🛡' : rune.condType === 'blank' ? '—' : '✦';
      const val = rune.condAtk ? `+${rune.condAtk}` : `+${rune.condBlk}🛡`;
      chips.push(`<span class="cond-chip">${condPrefix}${val}</span>`);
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
    if (rune.vitalMaxHpVsDark) chips.push(`<span class="cond-chip" style="color:#4ade80">vsDark ▲+${rune.vitalMaxHpVsDark}</span>`);
    if (rune.selfDoom) chips.push(`<span class="seq-stat" style="color:#f472b6">Self+${rune.selfDoom}☠</span>`);
    if (rune.perBattleAtk) chips.push(`<span class="cond-chip">+${rune.perBattleAtk}×⚔</span>`);
    if (rune.perBattleBlk) chips.push(`<span class="cond-chip">+${rune.perBattleBlk}×🛡</span>`);
    if (rune.growAtkPerUse) chips.push(`<span class="cond-chip">↗+${rune.growAtkPerUse}⚔</span>`);
    if (rune.growBlkPerUse) chips.push(`<span class="cond-chip">↗+${rune.growBlkPerUse}🛡</span>`);
    if (rune.growDoomPerUse) chips.push(`<span class="cond-chip">↗+${rune.growDoomPerUse}☠</span>`);
    if (rune.growHealPerUse) chips.push(`<span class="cond-chip">↗+${rune.growHealPerUse}❤</span>`);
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
    if (rune.secAllFourSlots) chips.push(`<span class="cond-chip" style="color:#facc15;border-color:#facc15">ALL 4</span>`);
    if (rune.secMidFightHone) chips.push(`<span class="cond-chip" style="color:#fcd34d;border-color:#fcd34d">+HONE A/B</span>`);
    if (rune.secStunBeats && !rune.secShatterBlock) chips.push(`<span class="cond-chip" style="color:#fde047;border-color:#fde047">STUN ${rune.secStunBeats}</span>`);
    if (rune.warbrandStunOnce) chips.push(`<span class="cond-chip" style="color:#fde047;border-color:#fde047">STUN C1</span>`);
    if (rune.doubleTriggersVsElem) chips.push(`<span class="cond-chip" style="color:#facc15;border-color:#facc15">2× vs ${rune.doubleTriggersVsElem.toUpperCase()}</span>`);
    if (isConfoundingRune(rune)) chips.push(`<span class="cond-chip" style="color:#cbd5e1;border-color:#cbd5e1">CONFOUNDING</span>`);
    if (isParadigmRune(rune)) chips.push(`<span class="cond-chip" style="color:#fde68a;border-color:#fde68a">PARADIGM</span>`);
    if ((rune.repeatHits || 1) >= 2) chips.push(`<span class="cond-chip" style="color:#facc15;border-color:#facc15">⚡×${rune.repeatHits}</span>`);
    if (rune.extraSlot && !opts.hideExtraSlot) chips.push(`<span class="seq-stat" style="color:#facc15">+SLOT</span>`);
    return `<div class="seq-stats">${chips.join('')}</div>`;
  }

  function getEnemyElements(enemy) {
    if (!enemy) return [];
    if (Array.isArray(enemy.elements) && enemy.elements.length > 0) {
      return enemy.elements.filter((k) => Boolean(ELEMENT_META[k]));
    }
    if (enemy.element && ELEMENT_META[enemy.element]) return [enemy.element];
    return [];
  }

  function renderElementIcons(enemy, extraClass = '') {
    const els = getEnemyElements(enemy);
    if (!els.length) return '';
    return els
      .map((k) => {
        const m = ELEMENT_META[k];
        const src = PixelSprites.getDataUrl(m.sprite, 0);
        return `<img class="elem-icon ${extraClass}" src="${src}" alt="${m.name}" />`;
      })
      .join('');
  }

  function renderElementLabels(enemy) {
    const els = getEnemyElements(enemy);
    if (!els.length) return '';
    return els
      .map((k) => {
        const m = ELEMENT_META[k];
        const src = PixelSprites.getDataUrl(m.sprite, 0);
        return `<span class="elem-pill" style="color:${m.color};border-color:${m.color}"><img class="elem-icon" src="${src}" alt="${m.name}" /><span>${m.name}</span></span>`;
      })
      .join('');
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

  function runeTipAttrs(rune) {
    if (!rune) return '';
    const types = getRuneTypes(rune);
    const meta = getGemMeta(types[0]);
    const rar = getRarityName(rune.rarityIdx);
    const typeLabel = types.length > 1
      ? `${rar} Dual (${types.map((t) => getGemMeta(t).gem).join(' / ')})`
      : meta.isSecret
      ? `${rar} Secret Stone`
      : `${rar} ${meta.gem} (${meta.role})`;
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
    const elemIconsHtml = renderElementIcons(enemy);
    titleEl.innerHTML = `<span class="modal-title-elems">${elemIconsHtml}<span>${escAttr(enemy.name.toUpperCase())}${starStr}</span></span>`;
    backdrop.classList.remove('hidden');
    const modalScroll = document.getElementById('modal-scroll');
    if (modalScroll) modalScroll.scrollTop = 0;

    const baseTypes = ['A', 'B', 'C', 'D'].filter((t) => Boolean(state.runes[t]));
    const secretTypes = SECRET_KEYS.filter((k) => Boolean(state.secretRunes && state.secretRunes[k]));
    const availableTypes = [...baseTypes, ...secretTypes];
    const defaultBase = baseTypes[0] || availableTypes[0];
    const MAX_RUNE_PLAYS_PER_COMBAT = 3;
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

    function countRuneInPlan(t) {
      if (!t || !getRawRune(t)) return 0;
      const targetId = getRuneIdentity(t);
      let count = 0;
      for (const s of sequence) {
        if (s && getRawRune(s) && getRuneIdentity(s) === targetId) count += 1;
      }
      return count;
    }

    function countRestrictedTotal(t) {
      const r = getRawRune(t);
      if (!r || (!isParadigmRune(r) && !isConfoundingRune(r))) return 0;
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
      if (isParadigmRune(r) || isConfoundingRune(r)) {
        const currentAtTarget = mode === 'sub' ? subAssignments[idx] : sequence[idx];
        if (currentAtTarget && getRuneIdentity(currentAtTarget) === getRuneIdentity(t)) return true;
        return countRestrictedTotal(t) < MAX_PARADIGM_PLAYS_PER_COMBAT;
      }
      if (mode === 'sub') return true;
      const targetId = getRuneIdentity(t);
      const currentAtTarget = sequence[idx];
      if (currentAtTarget && getRawRune(currentAtTarget) && getRuneIdentity(currentAtTarget) === targetId) {
        return true;
      }
      return countRuneInPlan(t) < MAX_RUNE_PLAYS_PER_COMBAT;
    }

    function sanitizePlan() {
      // Enforce max 1 per Paradigm/Confounding rune & max 3 per normal rune in main sequence
      const mainCounts = {};
      for (let idx = 0; idx < sequence.length; idx++) {
        let t = availableTypes.includes(sequence[idx]) ? sequence[idx] : defaultBase;
        const r = getRawRune(t);
        const cap = (isParadigmRune(r) || isConfoundingRune(r)) ? MAX_PARADIGM_PLAYS_PER_COMBAT : MAX_RUNE_PLAYS_PER_COMBAT;
        const id = getRuneIdentity(t);
        if ((mainCounts[id] || 0) >= cap) {
          const fallback =
            baseTypes.find((cand) => {
              const candR = getRawRune(cand);
              const candCap = (isParadigmRune(candR) || isConfoundingRune(candR)) ? MAX_PARADIGM_PLAYS_PER_COMBAT : MAX_RUNE_PLAYS_PER_COMBAT;
              return (mainCounts[getRuneIdentity(cand)] || 0) < candCap;
            }) ||
            defaultBase;
          if (fallback) t = fallback;
        }
        sequence[idx] = t;
        const finalId = getRuneIdentity(t);
        mainCounts[finalId] = (mainCounts[finalId] || 0) + 1;
      }

      // Drop sub-slots on non-slot beats, self-referencing beats, duplicate Paradigm/Confounding (>1), or >1 slot per +SLOT rune name
      const usedGroups = new Set();
      const usedRestrictedIds = new Set(
        sequence.filter((t) => {
          const r = getRawRune(t);
          return isParadigmRune(r) || isConfoundingRune(r);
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
        if (isParadigmRune(subR) || isConfoundingRune(subR)) {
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
              ${
                state.loanedRune
                  ? `<span style="color:#fbbf24;font-size:10px">(Loaned ${state.loanedRune.name})</span>`
                  : ''
              }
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
              ${renderElementLabels(enemy)}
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
      if (m.cleanseEnemyDoom) chips.push(`<span class="seq-stat" style="color:#a7f3d0">-${m.cleanseEnemyDoom}${renderActionImg('act_doom')}</span>`);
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
          if (m.doomPlayer) intentTypes.push('doom');
          if (m.healEnemy || m.cleanseEnemyDoom) intentTypes.push('heal');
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
        const paletteKeys = ['A', 'B', 'C', 'D', ...secretTypes];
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
                        ? `<span style="color:#fca5a5;font-size:11px">${isParadigmRune(rune) ? 'PARADIGM (MAX 1)' : isConfoundingRune(rune) ? 'CONFOUNDING (MAX 1)' : 'MAX 3'}</span>`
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
        typeCounts: { A: 0, B: 0, C: 0, D: 0 },
        logs: [],
      };
      const enemyElems = getEnemyElements(enemy);
      const enemyHasElem = (list) =>
        Array.isArray(list) ? list.some((e) => enemyElems.includes(e)) : enemyElems.includes(list);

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

        function collectRuneContribution(rObj, slotType, allowBoonCap, isEcho = false) {
          if (!rObj) return;
          const elemHitMul = rObj.doubleTriggersVsElem && enemyHasElem(rObj.doubleTriggersVsElem) ? 2 : 1;
          const hits = Math.max(1, rObj.repeatHits || 1) * elemHitMul;
          for (let h = 0; h < hits; h++) {
            pAtk += rObj.atk || 0;
            pLifesteal += rObj.lifesteal || 0;
            if (rObj.perBattleAtk) pAtk += rObj.perBattleAtk * battlesFaced;
            pBlk += rObj.blk || 0;
            if (rObj.perBattleBlk) pBlk += rObj.perBattleBlk * battlesFaced;
            pTempBlk += rObj.tempBlk || 0;
            pDoom += rObj.doom || 0;
            pErosion += rObj.erosion || 0;
            pCleanseErosion += rObj.cleanseErosion || 0;
            if (rObj.doubleEnemyDoom) pDoubleDoom += 1;
            pThorns += rObj.thorns || 0;
            if (rObj.selfDoom && !(rObj.noSelfDoomVsElem && enemyHasElem(rObj.noSelfDoomVsElem))) {
              pSelfDoom += rObj.selfDoom;
            }
            pCleanseDoom += rObj.cleanseDoom || 0;
            pWeakenAtk += rObj.weakenAtk || 0;
            pPctHp += rObj.pctHp || 0;
            if (rObj.blockToAtk) pBlockToAtk = Math.max(pBlockToAtk, rObj.blockToAtk);
            if (rObj.pierce) pPierce += rObj.pierce;

            if (rObj.bonusIfPrevA && snap.prevRuneType === 'A') {
              pAtk += rObj.bonusIfPrevA;
            }
            if (rObj.bonusAtkIfNoSelfDoom && snap.pDoom === 0 && pSelfDoom === 0) {
              pAtk += rObj.bonusAtkIfNoSelfDoom;
            }
            if (rObj.frostburnCondBlk && (snap.prevRuneType === 'B' || enemyHasElem('water'))) {
              pBlk += rObj.frostburnCondBlk;
            }
            if (rObj.condElem && enemyHasElem(rObj.condElem)) {
              pAtk += rObj.condAtk || 0;
              pBlk += rObj.condBlk || 0;
              pThorns += rObj.condThorns || 0;
              pErosion += rObj.condErosion || 0;
              if (rObj.condEnragedBeats) snap.playerEnragedBeats += rObj.condEnragedBeats;
            }
            if (rObj.enragedIfEnemyAtkGte && intendedEAtk >= rObj.enragedIfEnemyAtkGte.threshold) {
              snap.playerEnragedBeats += rObj.enragedIfEnemyAtkGte.beats || 3;
            }
            if (rObj.enragedBeats) snap.playerEnragedBeats += rObj.enragedBeats;
            if (rObj.calmBeats) snap.playerCalmBeats += rObj.calmBeats;
            if (rObj.intangibleBeats) snap.playerIntangibleBeats += rObj.intangibleBeats;
            if (rObj.enragedForever) snap.playerEnragedForever = true;
            if (rObj.calmForever) snap.playerCalmForever = true;

            if (rObj.condType) {
              const eBlank = !eMove.atk && !eMove.blk && !eMove.healEnemy && !eMove.doomPlayer;
              const condMet =
                (rObj.condType === 'atk' && eMove.atk > 0) ||
                (rObj.condType === 'blk' && eMove.blk > 0) ||
                (rObj.condType === 'healOrDoom' && (eMove.healEnemy > 0 || eMove.doomPlayer > 0)) ||
                (rObj.condType === 'blank' && eBlank);
              if (condMet) {
                pAtk += rObj.condAtk || 0;
                pBlk += rObj.condBlk || 0;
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

            // Healing/Gold/MaxHP (apply cap cleanly when rune belongs to Emerald boon or carries cap)
            const vitalBonusMaxHp = (rObj.vitalMaxHpVsDark && !isEcho && enemyHasElem('dark') && !snap.vitalMaxHpUsed) ? rObj.vitalMaxHpVsDark : 0;
            const maxHpDelta = (isEcho ? 0 : rObj.maxHp || 0) + vitalBonusMaxHp;
            if (rObj.heal || rObj.gold || maxHpDelta) {
              if (allowBoonCap && rObj.cap) {
                const cap = rObj.cap || 10;
                if (snap.dTriggers < cap) {
                  snap.dTriggers += 1;
                  pHeal += rObj.heal || 0;
                  pGold += rObj.gold || 0;
                  pMaxHp += maxHpDelta;
                  if (vitalBonusMaxHp > 0) snap.vitalMaxHpUsed = true;
                  if (rObj.transformOnCap && snap.dTriggers >= cap) {
                    const others = availableTypes.filter((t) => t !== 'D');
                    if (others.length > 0) {
                      snap.transformedD = others[Math.floor(Math.random() * others.length)];
                      snap.logs.push({
                        text: `Emerald hit 5 triggers & transformed into [${getFullRuneName(battleRunes[snap.transformedD])}]!`,
                        cls: 'warn',
                      });
                    }
                  }
                } else {
                  snap.logs.push({ text: `Emerald [D] is exhausted for this fight!`, cls: 'warn' });
                }
              } else {
                pHeal += rObj.heal || 0;
                pGold += rObj.gold || 0;
                pMaxHp += maxHpDelta;
                if (vitalBonusMaxHp > 0) snap.vitalMaxHpUsed = true;
              }
            }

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
                ['A', 'B', 'C', 'D'].forEach((k) => {
                  if (battleRunes[k]) collectRuneContribution(battleRunes[k], k, k === 'D' && !snap.transformedD, true);
                });
                if (st === 0) snap.logs.push({ text: `✦ [${rObj.name}] unleashed all 4 elemental slots${secTriggers > 1 ? ` ×${secTriggers}` : ''}!`, cls: 'good' });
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
            const choices = ['A', 'B', 'C', 'D'].filter((k) => Boolean(battleRunes[k]));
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
        if (rCount('peridot') && activeType === 'D') pHeal += 4 * rCount('peridot');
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
        if (rCount('kunzite') && rune && isRuneDual(rune)) {
          const n = rCount('kunzite');
          pHeal += 10 * n;
          pAtk += 6 * n;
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
        let eCleanseDoom = eMove.cleanseEnemyDoom || 0;

        // Enemy & Boss unique traits (skip during Amber peaceful extra beats, Obsidian stun, or Shungite silence!)
        const enemyIncapacitated = Boolean(eMove.passive) || snap.enemyStunnedBeats > 0;
        if (snap.enemyStunnedBeats > 0 && !eMove.passive) {
          snap.enemyStunnedBeats -= 1;
          eAtk = 0;
          eBlk = 0;
          eHeal = 0;
          eDoomApplied = 0;
          eCleanseDoom = 0;
          snap.logs.push({ text: `${enemy.name} is STUNNED and cannot act!`, cls: 'good' });
        }
        if (!enemyIncapacitated && !snap.traitsSilenced) {
          if (enemy.trait === 'mirrorBeat5' && i === 4) {
          const b1 = enemy.moves[0] || {};
          if (b1.atk) eAtk += Math.ceil(b1.atk * 0.5);
          if (b1.blk) eBlk += Math.ceil(b1.blk * 0.5);
          if (b1.healEnemy) eHeal += Math.ceil(b1.healEnemy * 0.5);
          if (b1.doomPlayer) eDoomApplied += Math.ceil(b1.doomPlayer * 0.5);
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
        if (enemy.trait === 'emeraldDrain' && activeType === 'D') {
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
        if (enemy.trait === 'greedyTax' && activeType === 'D' && snap.pBlock > 0) {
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
          text: `DRAW / SOFT-LOCK! Mid-fight Emerald gains wiped & [${seqKey}] is BANNED!`,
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
    GEM_META,
    ELEMENT_META,
    getEnemyElements,
    renderElementIcons,
    renderElementLabels,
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
    addReplayMultiplier,
    getSlotReplayMult,
    isConfoundingRune,
    getEffectiveRune,
    getSecretStoneOptions,
    createStarterRunes,
    createStartingCollection,
    getNextRarityOptions,
    getRandomRuneAtRarity,
    getSecretRune,
    getRuneShadeFilter,
    renderGemImg,
    renderRuneGemImg,
    renderSuperGemImg,
    renderPlayerRuneSymbols,
    renderCoinImg,
    renderCoinSpan,
    runeTipAttrs,
    openBattleModal,
    refreshActiveBattleUI,
    isBattleRunning,
  };
})();
