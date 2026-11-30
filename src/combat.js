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

  // Super-Rare Gemstone presets ready for upcoming Special Quest / Rare Event runes
  const SUPER_GEMS = {
    amber: { gem: 'Amber', color: '#fb923c', sprite: 'gem_amber', role: 'Echo / Trigger' },
    diamond: { gem: 'Diamond', color: '#f8fafc', sprite: 'gem_diamond', role: 'Wild Legend' },
    turquoise: { gem: 'Turquoise', color: '#2dd4bf', sprite: 'gem_turquoise', role: 'Bonus 6th Beat' },
    pearl: { gem: 'Pearl', color: '#f1f5f9', sprite: 'gem_pearl', role: 'Pure Mirror' },
  };

  // Expanded Gemstone Rune Catalog across all mechanics & rarities
  const RUNE_CATALOG = {
    A: {
      Starter: [{ name: 'Shard', atk: 8, desc: 'Deal 8 DMG' }],
      Common: [
        { name: 'Cleaver', atk: 13, desc: 'Deal 13 DMG' },
        { name: 'Piercer', atk: 11, pierce: 5, desc: 'Deal 11 DMG (+5 vs Block)' },
        { name: 'Kindle', atk: 10, bonusIfPrevA: 5, desc: 'Deal 10 DMG (+5 after Ruby)' },
        { name: 'Counterspark', atk: 8, condType: 'atk', condAtk: 8, desc: 'Deal 8 DMG (+8 if Foe attacks)' },
      ],
      Uncommon: [
        { name: 'Sunlit', atk: 18, desc: 'Deal 18 DMG' },
        { name: 'Momentum', atk: 15, bonusIfPrevA: 8, desc: 'Deal 15 DMG (+8 if after Ruby)' },
        { name: 'Pact Blade', atk: 24, selfDoom: 1, desc: 'Deal 24 DMG, gain +1 Self-Doom' },
        { name: 'Shieldbreaker', atk: 13, condType: 'blk', condAtk: 12, desc: 'Deal 13 DMG (+12 if Foe blocks)' },
        { name: 'Quickblade', atk: 10, extraSlot: true, desc: 'Deal 10 DMG + 1 Bonus Sub-Slot' },
      ],
      Rare: [
        { name: 'Bloodfire', atk: 26, desc: 'Deal 26 DMG' },
        { name: 'Shatter', atk: 21, pierce: 9, desc: 'Deal 21 DMG (+9 vs Block)' },
        { name: 'Bloodletter', atk: 14, pctHp: 18, desc: 'Deal 14 DMG + 18% Foe HP' },
        { name: 'Sanctifier', atk: 19, cleanseDoom: 2, desc: 'Deal 19 DMG & cleanse 2 Doom' },
        { name: 'Warbrand', atk: 19, weakenAtk: 5, desc: 'Deal 19 DMG, Foe -5 ATK this beat' },
        { name: 'Veteran Edge', atk: 12, perBattleAtk: 4, desc: 'Deal 12 + 4x Battles Faced DMG' },
        { name: 'Ember Growth', atk: 14, growAtkPerUse: 4, desc: 'Deal 14 DMG; permanently +4 ATK each trigger' },
      ],
      'Ultra Rare': [
        { name: 'Pyreheart', atk: 36, fx: 'flip_fire', desc: 'Deal 36 DMG (Blazing Flip)' },
        { name: 'Frostburn', atk: 30, pierce: 12, fx: 'flip_ice', desc: 'Deal 30 (+12 vs Block, Ice Leap)' },
        { name: 'Crimson Pact', atk: 45, selfDoom: 2, fx: 'flip_fire', desc: 'Deal 45 DMG, +2 Self-Doom' },
        { name: 'Guillotine', atk: 18, pctHp: 25, fx: 'flip_fire', desc: 'Deal 18 DMG + 25% Foe HP' },
        { name: 'Warlord Fang', atk: 16, perBattleAtk: 6, fx: 'flip_fire', desc: 'Deal 16 + 6x Battles Faced DMG' },
        { name: 'Bloodspiral', atk: 20, growAtkPerUse: 7, fx: 'flip_fire', desc: 'Deal 20 DMG; permanently +7 ATK each trigger' },
        { name: 'Twinfang', atk: 19, repeatHits: 2, fx: 'flip_fire', desc: 'Deal 19 DMG TWICE per beat' },
      ],
      Legendary: [
        { name: 'Starfire', atk: 52, fx: 'meteor_fire', desc: 'Deal 52 DMG (Solar Meteor)' },
        { name: 'Glacierflame', atk: 44, pierce: 16, fx: 'flip_ice', desc: 'Deal 44 (+16 vs Block, Cryo Nova)' },
        { name: 'Worldsplitter', atk: 26, pctHp: 30, weakenAtk: 6, fx: 'meteor_fire', desc: '26 DMG + 30% Foe HP, -6 Foe ATK' },
        { name: 'Apocalypse', atk: 66, selfDoom: 2, fx: 'meteor_fire', desc: 'Deal 66 DMG, +2 Self-Doom' },
        { name: 'Chronos Blade', atk: 20, perBattleAtk: 8, fx: 'meteor_fire', desc: 'Deal 20 + 8x Battles Faced DMG' },
      ],
    },
    B: {
      Starter: [{ name: 'Chip', blk: 5, desc: 'Gain 5 Block (carries over)' }],
      Common: [
        { name: 'Faceted', blk: 8, desc: 'Gain 8 Block' },
        { name: 'Barbed', blk: 6, thorns: 2, desc: 'Gain 6 Block, reflect 2' },
        { name: 'Flash Ward', tempBlk: 10, desc: '10 Temp Block (this beat only)' },
        { name: 'Ironward', blk: 5, condType: 'atk', condBlk: 5, desc: 'Gain 5 Block (+5 if Foe attacks)' },
      ],
      Uncommon: [
        { name: 'Cobalt', blk: 11, desc: 'Gain 11 Block' },
        { name: 'Mirror', blk: 9, thorns: 3, desc: 'Gain 9 Block, reflect 3' },
        { name: 'Parry Stone', blk: 7, weakenAtk: 4, desc: 'Gain 7 Block, Foe -4 ATK this beat' },
        { name: 'Spire Shield', tempBlk: 14, desc: '14 Temp Block (this beat only)' },
        { name: 'Twinward', blk: 5, extraSlot: true, desc: 'Gain 5 Block + 1 Bonus Sub-Slot' },
      ],
      Rare: [
        { name: 'Bastion', blk: 15, desc: 'Gain 15 Block' },
        { name: 'Frostward', blk: 12, thorns: 5, fx: 'ice_shield', desc: 'Gain 12 Block, reflect 5' },
        { name: 'Pure Aegis', blk: 11, cleanseDoom: 2, desc: 'Gain 11 Block & cleanse 2 Doom' },
        { name: 'Riposte', blk: 8, condType: 'atk', condBlk: 10, desc: '8 Block (+10 if Foe attacks)' },
        { name: 'Bashwall', blk: 9, blockToAtk: 0.65, desc: '9 Block & deal 65% Block as DMG' },
        { name: 'Seasoned Wall', blk: 6, perBattleBlk: 2, desc: 'Gain 6 + 2x Battles Faced Block' },
        { name: 'Living Bastion', blk: 8, growBlkPerUse: 2, desc: 'Gain 8 Block; permanently +2 Blk each trigger' },
      ],
      'Ultra Rare': [
        { name: 'Citadel', blk: 21, fx: 'ice_dome', desc: 'Gain 21 Block (Glacial Dome)' },
        { name: 'Glacier', blk: 17, thorns: 6, fx: 'ice_dome', desc: 'Gain 17 Block, reflect 6' },
        { name: 'Mirage Wall', tempBlk: 24, weakenAtk: 5, fx: 'ice_dome', desc: '24 Temp Block, -5 Foe ATK' },
        { name: 'Bitter Ward', blk: 25, selfDoom: 1, fx: 'ice_dome', desc: 'Gain 25 Block, +1 Self-Doom' },
        { name: 'Titan Bulwark', blk: 10, growBlkPerUse: 4, fx: 'ice_dome', desc: 'Gain 10 Block; permanently +4 Blk each trigger' },
      ],
      Legendary: [
        { name: 'Aegis', blk: 30, fx: 'ice_fortress', desc: 'Gain 30 Block (Cryo Citadel)' },
        { name: 'Throne', blk: 25, thorns: 8, fx: 'ice_fortress', desc: 'Gain 25 Block, reflect 8' },
        { name: 'Omnishield', blk: 18, blockToAtk: 1.25, cleanseDoom: 3, fx: 'ice_fortress', desc: '18 Blk, Slam 125% Blk DMG, -3 Doom' },
      ],
    },
    C: {
      Starter: [{ name: 'Dust', doom: 1, desc: '+1 Doom (ticks each beat)' }],
      Common: [
        { name: 'Gloom', doom: 2, atk: 5, selfDoom: 1, desc: '+2 Foe Doom, 5 DMG, +1 Self-Doom' },
        { name: 'Venom', doom: 1, atk: 5, desc: '5 DMG & +1 Doom' },
        { name: 'Hexnull', doom: 1, atk: 4, cleanseDoom: 1, desc: '4 DMG, +1 Doom, cleanse 1 Self-Doom' },
        { name: 'Dampener', doom: 1, weakenAtk: 3, desc: '+1 Doom & Foe -3 ATK this beat' },
      ],
      Uncommon: [
        { name: 'Blight', doom: 2, atk: 6, desc: '6 DMG & +2 Doom' },
        { name: 'Verdict', doom: 2, atk: 4, desc: '4 DMG & +2 Doom' },
        { name: 'Bane Pact', doom: 3, selfDoom: 1, desc: '+3 Foe Doom, +1 Self-Doom' },
        { name: 'Interrupt', doom: 1, condType: 'healOrDoom', condAtk: 12, desc: '+1 Doom (+12 DMG if Foe heals/dooms)' },
        { name: 'Flux Orb', doom: 1, extraSlot: true, desc: '+1 Doom + 1 Bonus Sub-Slot' },
      ],
      Rare: [
        { name: 'Ruin', doom: 3, desc: '+3 Doom (ticks each beat)' },
        { name: 'Fang', doom: 2, atk: 11, desc: '11 DMG & +2 Doom' },
        { types: ['C', 'D'], name: 'Leech Orb', doom: 2, heal: 3, cap: 8, desc: '+2 Doom & Heal 3 (Heal cap 8)' },
        { name: 'Ruin Pulse', doom: 2, pctHp: 16, desc: '+2 Doom & 16% Foe HP DMG' },
        { name: 'Spitebrand', doom: 2, atk: 8, perBattleAtk: 3, desc: '+2 Doom & 8 + 3x Battles Faced DMG' },
      ],
      'Ultra Rare': [
        { name: 'Abyss', doom: 4, fx: 'void_nova', desc: '+4 Doom (Arcane Storm)' },
        { name: 'Reaper', doom: 3, atk: 14, fx: 'void_nova', desc: '14 DMG & +3 Doom' },
        { name: 'Soul Tax', doom: 3, cleanseDoom: 2, weakenAtk: 5, fx: 'void_nova', desc: '+3 Doom, -2 Self-Doom, -5 Foe ATK' },
        { name: 'Oblivion', doom: 5, selfDoom: 2, fx: 'void_nova', desc: '+5 Foe Doom, +2 Self-Doom' },
        { name: 'Eternity Hex', doom: 3, growDoomPerUse: 1, fx: 'void_nova', desc: '+3 Doom; permanently +1 Doom each trigger' },
      ],
      Legendary: [
        { name: 'Entropy', doom: 5, fx: 'void_nova', desc: '+5 Doom (Final Collapse)' },
        { name: 'Collapse', doom: 4, atk: 18, fx: 'void_nova', desc: '18 DMG & +4 Doom' },
        { name: 'Singularity', doom: 4, pctHp: 22, extraSlot: true, fx: 'void_nova', desc: '+4 Doom, 22% Foe HP + Sub-Slot' },
      ],
    },
    D: {
      Starter: [{ name: 'Pebble', heal: 2, cap: 10, desc: 'Heal 2 HP (cap 10/fight)' }],
      Common: [
        { name: 'Gilded', heal: 1, gold: 1, cap: 10, desc: 'Heal 1, +1 Coin (cap 10)' },
        { name: 'Mending', heal: 3, cap: 10, desc: 'Heal 3 HP (cap 10/fight)' },
        { name: 'Bloom', heal: 4, cap: 8, desc: 'Heal 4 HP (cap 8/fight)' },
        { name: 'Purge Herb', heal: 2, cleanseDoom: 1, cap: 10, desc: 'Heal 2, cleanse 1 Doom (cap 10)' },
      ],
      Uncommon: [
        { name: 'Vault', heal: 2, gold: 2, cap: 8, desc: 'Heal 2, +2 Coins (cap 8)' },
        { name: 'Vital', heal: 4, cap: 10, desc: 'Heal 4 HP (cap 10/fight)' },
        { types: ['D', 'A'], name: 'Briar', heal: 2, atk: 9, cap: 10, desc: 'Heal 2 (cap 10) & 9 DMG' },
        { name: 'Sprout', heal: 2, extraSlot: true, cap: 8, desc: 'Heal 2 + Bonus Sub-Slot (cap 8)' },
      ],
      Rare: [
        { name: 'Alchemist', heal: 3, gold: 2, cap: 5, transformOnCap: true, desc: 'Heal 3, +2 Coins (morphs after 5!)' },
        { name: 'Phoenix', heal: 6, cap: 8, desc: 'Heal 6 HP (cap 8/fight)' },
        { name: 'Panacea', heal: 4, cleanseDoom: 2, weakenAtk: 3, cap: 8, desc: 'Heal 4, -2 Doom, -3 Foe ATK (cap 8)' },
        { types: ['D', 'A'], name: 'Bloodmoss', heal: 4, atk: 16, cap: 8, desc: 'Heal 4 (cap 8) & 16 DMG' },
      ],
      'Ultra Rare': [
        { name: 'Royal', heal: 4, gold: 3, cap: 5, transformOnCap: true, fx: 'boon_flip', desc: 'Heal 4, +3 Coins (morphs after 5!)' },
        { name: 'Heart', heal: 6, tempBlk: 8, cleanseDoom: 1, cap: 8, fx: 'boon_flip', desc: 'Heal 6, +8 Temp Blk, -1 Doom (cap 8)' },
        { types: ['D', 'B'], name: 'Verdant Pact', heal: 7, blk: 6, selfDoom: 1, cap: 8, fx: 'boon_flip', desc: 'Heal 7 (cap 8), +6 Blk, +1 Self-Doom' },
      ],
      Legendary: [
        { name: 'Crown', heal: 6, gold: 4, cap: 5, transformOnCap: true, fx: 'boon_nova', desc: 'Heal 6, +4 Coins (morphs after 5!)' },
        { name: 'Immortal', heal: 10, blk: 6, cap: 8, fx: 'boon_nova', desc: 'Heal 10 & +6 Block (cap 8)' },
        { name: 'Yggdrasil', heal: 8, cleanseDoom: 3, extraSlot: true, cap: 8, fx: 'boon_nova', desc: 'Heal 8, -3 Doom + Sub-Slot (cap 8)' },
      ],
    },
  };

  // Multi-type Runes (can be equipped in EITHER matching slot; never Common, more frequent at Rare/UR/Legendary)
  const DUAL_RUNE_POOL = {
    Uncommon: [
      { types: ['A', 'B'], name: 'Runeforge', atk: 11, blk: 7, desc: '11 DMG & 7 Block' },
      { types: ['C', 'D'], name: 'Duskpetal', doom: 2, heal: 2, cap: 10, desc: '+2 Doom & Heal 2 (Heal cap 10)' },
      { types: ['A', 'D'], name: 'Siphon Edge', atk: 12, heal: 3, cap: 10, desc: '12 DMG & Heal 3 (Heal cap 10)' },
      { types: ['B', 'D'], name: 'Soothing Gem', blk: 7, heal: 3, cap: 10, desc: '7 Blk & Heal 3 (Heal cap 10)' },
    ],
    Rare: [
      { types: ['A', 'B'], name: 'Spellblade', atk: 17, blk: 9, desc: '17 DMG & 9 Block' },
      { types: ['B', 'C'], name: 'Shadowsteel', blk: 10, doom: 2, desc: '10 Blk & +2 Doom' },
      { types: ['A', 'C'], name: 'Soulthorn', atk: 16, doom: 2, desc: '16 DMG & +2 Doom' },
      { types: ['A', 'D'], name: 'Verdant Edge', atk: 18, heal: 4, cap: 8, desc: '18 DMG & Heal 4 (Heal cap 8)' },
      { types: ['B', 'D'], name: 'Mossguard', blk: 10, heal: 4, cap: 8, desc: '10 Blk & Heal 4 (Heal cap 8)' },
    ],
    'Ultra Rare': [
      { types: ['A', 'B'], name: 'Aegisflare', atk: 25, blk: 13, fx: 'flip_fire', desc: '25 DMG & 13 Blk' },
      { types: ['A', 'C'], name: 'Crimson Dusk', atk: 24, doom: 3, fx: 'flip_fire', desc: '24 DMG & +3 Doom' },
      { types: ['A', 'D'], name: 'Sunbloom', atk: 25, heal: 5, cap: 8, fx: 'boon_flip', desc: '25 DMG & Heal 5 (Heal cap 8)' },
      { types: ['B', 'C'], name: 'Voidwall', blk: 14, doom: 3, fx: 'ice_dome', desc: '14 Blk & +3 Doom' },
      { types: ['B', 'D'], name: 'Lifeguard', blk: 14, heal: 5, cleanseDoom: 2, cap: 8, fx: 'ice_dome', desc: '14 Blk, Heal 5, -2 Doom (Heal cap 8)' },
      { types: ['C', 'D'], name: 'Blightbloom', doom: 3, heal: 5, gold: 2, cap: 8, fx: 'void_nova', desc: '+3 Doom, Heal 5, +2 Coins (Heal cap 8)' },
    ],
    Legendary: [
      { types: ['A', 'B'], name: 'Prismatic Edge', atk: 34, blk: 18, extraSlot: true, fx: 'meteor_fire', desc: '34 DMG, 18 Blk + Sub-Slot' },
      { types: ['A', 'C'], name: 'Astral Fang', atk: 32, doom: 4, pctHp: 20, fx: 'void_nova', desc: '32 DMG, +4 Doom, +20% Foe HP' },
      { types: ['A', 'D'], name: 'Dawnblade', atk: 34, heal: 7, cap: 8, fx: 'meteor_fire', desc: '34 DMG & Heal 7 (Heal cap 8)' },
      { types: ['A', 'D'], name: 'Eternity Flame', atk: 20, heal: 4, growAtkPerUse: 8, cap: 8, fx: 'meteor_fire', desc: '20 DMG, Heal 4 (cap 8); permanently +8 ATK each trigger' },
      { types: ['B', 'C'], name: 'Voidspire', blk: 18, doom: 4, cleanseDoom: 2, fx: 'ice_fortress', desc: '18 Blk, +4 Doom, -2 Self-Doom' },
      { types: ['B', 'D'], name: 'Everguard', blk: 18, heal: 6, cleanseDoom: 2, cap: 6, fx: 'ice_fortress', desc: '18 Blk, Heal 6, -2 Doom (Heal cap 6)' },
      { types: ['C', 'D'], name: 'Twilight Crown', doom: 4, heal: 7, cleanseDoom: 3, cap: 8, fx: 'boon_nova', desc: '+4 Doom, Heal 7, -3 Self-Doom (Heal cap 8)' },
    ],
  };

  const DUAL_CHANCE_BY_RARITY = [0, 0, 0.14, 0.34, 0.46, 0.58];

  // Exceptionally rare Triple & Quad-type stones for Ultra Rare & Legendary tiers
  const TRIPLE_QUAD_POOL = {
    'Ultra Rare': [
      { types: ['A', 'B', 'D'], name: 'Trinity Edge', atk: 20, blk: 11, heal: 4, cap: 8, fx: 'flip_fire', desc: '20 DMG, 11 Blk, Heal 4 (cap 8)' },
      { types: ['A', 'B', 'C'], name: 'Void Prism', atk: 22, blk: 11, doom: 3, fx: 'void_nova', desc: '22 DMG, 11 Blk & +3 Doom' },
      { types: ['B', 'C', 'D'], name: 'Blightheart', blk: 12, doom: 3, heal: 5, cap: 8, fx: 'ice_dome', desc: '12 Blk, +3 Doom, Heal 5 (cap 8)' },
    ],
    Legendary: [
      { types: ['A', 'B', 'D'], name: 'Celestial Edge', atk: 28, blk: 15, heal: 6, cap: 8, fx: 'meteor_fire', desc: '28 DMG, 15 Blk, Heal 6 (cap 8)' },
      { types: ['A', 'C', 'D'], name: 'Eclipsed Crown', atk: 28, doom: 4, heal: 6, cap: 8, fx: 'void_nova', desc: '28 DMG, +4 Doom, Heal 6 (cap 8)' },
      { types: ['A', 'B', 'C', 'D'], name: 'Omnigem', atk: 26, blk: 14, doom: 4, heal: 5, extraSlot: true, cap: 8, fx: 'meteor_fire', desc: '26 DMG, 14 Blk, +4 Doom, Heal 5 + Sub-Slot (cap 8)' },
      { types: ['A', 'B', 'C', 'D'], name: 'Prismheart', atk: 30, blk: 16, doom: 4, heal: 6, cleanseDoom: 3, cap: 8, fx: 'boon_nova', desc: '30 DMG, 16 Blk, +4 Doom, Heal 6, -3 Doom (cap 8)' },
    ],
  };

  // Absurd endgame Secret Runes (Rarity 6): forged only by combining all 6 rarities + 40 Gold in the Research Lab
  const SECRET_RUNE_POOL = {
    A: [
      { name: 'Solar Cataclysm', atk: 75, repeatHits: 2, fx: 'meteor_fire', desc: 'Deal 75 DMG TWICE per beat (150 DMG)!' },
      { name: 'Endless Fury', atk: 28, growAtkPerUse: 20, extraSlot: true, fx: 'meteor_fire', desc: '28 DMG + Sub-Slot; permanently +20 ATK each trigger!' },
      { name: 'Executioner Prime', atk: 50, pctHp: 50, pierce: 35, fx: 'meteor_fire', desc: '50 DMG + 50% Foe HP (+35 vs Block)!' },
      { name: 'Apocalypse Engine', atk: 42, perBattleAtk: 12, repeatHits: 2, fx: 'meteor_fire', desc: 'Deal 42 + 12x Battles Faced DMG TWICE per beat!' },
    ],
    B: [
      { name: 'Invincible Spire', blk: 55, thorns: 20, fx: 'ice_fortress', desc: 'Gain 55 Block & reflect 20 Thorns!' },
      { name: 'Titanium Fortress', blk: 35, blockToAtk: 1.5, extraSlot: true, fx: 'ice_fortress', desc: '35 Block, Slam 150% Block as DMG + Sub-Slot!' },
      { name: 'Mirror Bastion', blk: 30, growBlkPerUse: 10, weakenAtk: 12, fx: 'ice_fortress', desc: '30 Block, -12 Foe ATK; permanently +10 Blk per trigger!' },
      { name: 'Chrono Aegis', blk: 25, repeatHits: 3, cleanseDoom: 5, fx: 'ice_fortress', desc: '25 Blk & -5 Self-Doom THREE TIMES per beat!' },
    ],
    C: [
      { name: 'Omega Plague', doom: 10, doubleEnemyDoom: true, fx: 'void_nova', desc: '+10 Foe Doom & DOUBLES all Foe Doom every trigger!' },
      { name: 'Soul Eclipse', doom: 8, pctHp: 30, repeatHits: 2, fx: 'void_nova', desc: '+8 Doom & 30% Foe HP TWICE per beat!' },
      { name: 'Void Singularity', doom: 7, growDoomPerUse: 3, weakenAtk: 15, extraSlot: true, fx: 'void_nova', desc: '+7 Doom, -15 Foe ATK + Sub-Slot; +3 Doom per trigger!' },
      { name: 'Oblivion Spiral', doom: 6, perBattleAtk: 8, cleanseDoom: 10, fx: 'void_nova', desc: '+6 Doom, 8x Battles Faced DMG & -10 Self-Doom!' },
    ],
    D: [
      { name: 'Philosopher Core', heal: 18, gold: 12, cleanseDoom: 4, cap: 10, fx: 'boon_nova', desc: 'Heal 18, +12 Coins & -4 Doom per trigger (cap 10)!' },
      { name: 'Fountain Eternal', heal: 25, cleanseDoom: 8, repeatHits: 2, cap: 12, fx: 'boon_nova', desc: 'Heal 25 & -8 Doom TWICE per beat (cap 12 triggers)!' },
      { name: 'Worldheart Seed', heal: 12, maxHp: 4, extraSlot: true, growHealPerUse: 3, cap: 8, fx: 'boon_nova', desc: 'Heal 12, +4 MaxHP + Sub-Slot; +3 Heal per trigger (cap 8)!' },
      { types: ['D', 'A'], name: 'Midas Crown', heal: 10, gold: 18, atk: 36, cap: 8, fx: 'boon_nova', desc: '36 DMG, Heal 10 & +18 Coins per trigger (cap 8)!' },
    ],
    MULTI: [
      { types: ['A', 'B', 'C', 'D'], name: 'Godstone', atk: 48, blk: 30, doom: 8, heal: 12, gold: 5, extraSlot: true, repeatHits: 2, cap: 10, fx: 'meteor_fire', desc: '48 DMG, 30 Blk, +8 Doom, Heal 12, +5 Coins + Sub-Slot — triggers TWICE!' },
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
    return GEM_META[type] || GEM_META.A;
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

  function getSecretRune(type, excludeNames = null) {
    const typePool = (SECRET_RUNE_POOL[type] || []).slice();
    const multiPool = (SECRET_RUNE_POOL.MULTI || []).filter((m) => m.types.includes(type));
    const isAllowed = (item) => !excludeNames || !excludeNames.has(item.name);

    const unownedMulti = multiPool.filter(isAllowed);
    if (unownedMulti.length > 0 && Math.random() < 0.2) {
      return instantiateCatalogEntry(type, 6, unownedMulti[Math.floor(Math.random() * unownedMulti.length)]);
    }
    const unownedType = typePool.filter(isAllowed);
    if (unownedType.length > 0) {
      return instantiateCatalogEntry(type, 6, unownedType[Math.floor(Math.random() * unownedType.length)]);
    }
    const fallbackAll = [...typePool, ...multiPool];
    const unownedAny = fallbackAll.filter(isAllowed);
    const pool = unownedAny.length > 0 ? unownedAny : fallbackAll;
    return instantiateCatalogEntry(type, 6, pool[Math.floor(Math.random() * pool.length)]);
  }

  function renderGemImg(type, lg = false, extraStyle = '') {
    const src = PixelSprites.getGemDataUrl(type);
    const styleAttr = extraStyle ? ` style="${extraStyle}"` : '';
    return `<img class="gem-icon ${lg ? 'lg' : ''}" src="${src}" alt="${getGemMeta(type).gem}"${styleAttr} />`;
  }

  function renderRuneGemImg(rune, lg = false, extraStyle = '') {
    if (!rune) return '';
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
    const src = PixelSprites.getGemDataUrl(key);
    return `<img class="gem-icon ${lg ? 'lg' : ''}" src="${src}" alt="${meta.gem}" />`;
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
    if (rune.pctHp) chips.push(`<span class="seq-stat" style="color:#fb7185">${renderActionImg('act_atk')}${rune.pctHp}%</span>`);
    if (rune.pierce) chips.push(`<span class="cond-chip">🛡+${rune.pierce}</span>`);
    if (rune.bonusIfPrevA) chips.push(`<span class="cond-chip">after♦+${rune.bonusIfPrevA}</span>`);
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
    if (rune.weakenAtk) chips.push(`<span class="seq-stat" style="color:#fde047">-${rune.weakenAtk}⚔</span>`);
    if (rune.cleanseDoom) chips.push(`<span class="seq-stat" style="color:#a7f3d0">-${rune.cleanseDoom}${renderActionImg('act_doom')}</span>`);
    if (rune.heal) chips.push(`<span class="seq-stat" style="color:#4ade80">${renderActionImg('act_heal')}+${rune.heal}</span>`);
    if (rune.gold) chips.push(`<span class="seq-stat" style="color:#facc15">+${renderCoinImg()}${rune.gold}</span>`);
    if (rune.maxHp) chips.push(`<span class="seq-stat" style="color:#4ade80">▲+${rune.maxHp}</span>`);
    if (rune.selfDoom) chips.push(`<span class="seq-stat" style="color:#f472b6">Self+${rune.selfDoom}☠</span>`);
    if (rune.perBattleAtk) chips.push(`<span class="cond-chip">+${rune.perBattleAtk}×⚔</span>`);
    if (rune.perBattleBlk) chips.push(`<span class="cond-chip">+${rune.perBattleBlk}×🛡</span>`);
    if (rune.growAtkPerUse) chips.push(`<span class="cond-chip">↗+${rune.growAtkPerUse}⚔</span>`);
    if (rune.growBlkPerUse) chips.push(`<span class="cond-chip">↗+${rune.growBlkPerUse}🛡</span>`);
    if (rune.growDoomPerUse) chips.push(`<span class="cond-chip">↗+${rune.growDoomPerUse}☠</span>`);
    if (rune.growHealPerUse) chips.push(`<span class="cond-chip">↗+${rune.growHealPerUse}❤</span>`);
    if (rune.doubleEnemyDoom) chips.push(`<span class="cond-chip" style="color:#e879f9;border-color:#e879f9">2×☠!</span>`);
    if ((rune.repeatHits || 1) >= 2) chips.push(`<span class="cond-chip" style="color:#facc15;border-color:#facc15">⚡×${rune.repeatHits}</span>`);
    if (rune.extraSlot && !opts.hideExtraSlot) chips.push(`<span class="seq-stat" style="color:#facc15">+SLOT</span>`);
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

  function runeTipAttrs(rune) {
    if (!rune) return '';
    const types = getRuneTypes(rune);
    const meta = getGemMeta(types[0]);
    const rar = getRarityName(rune.rarityIdx);
    const typeLabel = types.length > 1
      ? `${rar} Dual (${types.map((t) => getGemMeta(t).gem).join(' / ')})`
      : `${rar} ${meta.gem} (${meta.role})`;
    let desc = rune.desc || '';
    if ((rune.repeatHits || 1) >= 2) {
      desc = `${desc} | Enchanted: Triggers ${rune.repeatHits}x per beat!`;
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
    };

    function spawnBurst(x, y, colors, count, speedScale = 1) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (24 + Math.random() * 58) * speedScale;
        anim.vfx.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          life: 0.3 + Math.random() * 0.25,
          maxLife: 0.55,
          size: Math.random() < 0.35 ? 3 : 2,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    function addFloat(side, text, color, offsetY = 0) {
      const base = side === 'hero' ? HERO_HOME : ENEMY_HOME;
      anim.floats.push({
        x: base.x + (Math.random() * 14 - 7),
        y: base.y - 26 + offsetY,
        vy: -26,
        text,
        color,
        life: 0.78,
        maxLife: 0.78,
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
      const durScale = Math.max(0.42, Math.min(1, beatSec / 0.45));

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

      // Spring-return hero & enemy cleanly
      const spring = Math.min(1, dt * 11);
      anim.hero.x += (0 - anim.hero.x) * spring;
      anim.hero.y += (0 - anim.hero.y) * spring;
      anim.hero.jump += (0 - anim.hero.jump) * spring;
      anim.hero.rot += (0 - anim.hero.rot) * Math.min(1, dt * 13);
      anim.hero.flash = Math.max(0, anim.hero.flash - dt);
      anim.hero.auraT = Math.max(0, anim.hero.auraT - dt);

      anim.enemy.x += (0 - anim.enemy.x) * spring;
      anim.enemy.y += (0 - anim.enemy.y) * spring;
      anim.enemy.jump += (0 - anim.enemy.jump) * spring;
      anim.enemy.flash = Math.max(0, anim.enemy.flash - dt);
      anim.enemy.auraT = Math.max(0, anim.enemy.auraT - dt);

      anim.shake = Math.max(0, anim.shake - dt * 20);
      anim.darkT = Math.max(0, anim.darkT - dt);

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

    const availableTypes = ['A', 'B', 'C', 'D'].filter((t) => Boolean(state.runes[t]));
    const MAX_RUNE_PLAYS_PER_COMBAT = 3;

    function getRuneIdentity(t) {
      const r = state.runes[t];
      return r ? r.uid || r.id || t : t;
    }

    function getExtraSlotRuneBaseName(r) {
      return String((r && r.name) || '')
        .replace(/\++$/, '')
        .trim();
    }

    let sequence = state.lastSequence
      ? state.lastSequence.map((t) => (availableTypes.includes(t) ? t : availableTypes[0]))
      : [
          availableTypes[0],
          availableTypes[1] || availableTypes[0],
          availableTypes[0],
          availableTypes[2] || availableTypes[0],
          availableTypes[1] || availableTypes[0],
        ];

    let selectedSlot = 0;
    let targetMode = 'main'; // 'main' | 'sub'
    let activeSubEditIdx = null;
    let subAssignments = {};
    if (state.lastSubAssignments && typeof state.lastSubAssignments === 'object') {
      for (const [k, v] of Object.entries(state.lastSubAssignments)) {
        const bIdx = Number(k);
        if (Number.isInteger(bIdx) && bIdx >= 0 && bIdx < 5 && availableTypes.includes(v)) {
          subAssignments[bIdx] = v;
        }
      }
    } else if (
      Number.isInteger(state.lastSubBeatIdx) &&
      state.lastSubBeatIdx >= 0 &&
      state.lastSubBeatIdx < 5 &&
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
      const r = state.runes[t];
      if (!r || !r.extraSlot) return null;
      return getExtraSlotRuneBaseName(r) || t;
    }

    function getUnlockedSubSlotCount() {
      const distinctGroups = new Set();
      for (const t of sequence) {
        const g = getSlotGroupKey(t);
        if (g) distinctGroups.add(g);
      }
      return Math.min(5, distinctGroups.size);
    }

    function countRuneInPlan(t) {
      if (!t || !state.runes[t]) return 0;
      const targetId = getRuneIdentity(t);
      let count = 0;
      for (const s of sequence) {
        if (s && state.runes[s] && getRuneIdentity(s) === targetId) count += 1;
      }
      for (const subT of Object.values(subAssignments)) {
        if (subT && state.runes[subT] && getRuneIdentity(subT) === targetId) count += 1;
      }
      return count;
    }

    function canPlaceRuneInTarget(t, mode, idx) {
      if (!t || !state.runes[t]) return false;
      const targetId = getRuneIdentity(t);
      const currentAtTarget = mode === 'sub' ? subAssignments[idx] : sequence[idx];
      if (currentAtTarget && state.runes[currentAtTarget] && getRuneIdentity(currentAtTarget) === targetId) {
        return true;
      }
      return countRuneInPlan(t) < MAX_RUNE_PLAYS_PER_COMBAT;
    }

    function sanitizePlan() {
      // Enforce max 3 plays of any individual rune across main sequence first
      const mainCounts = {};
      for (let idx = 0; idx < sequence.length; idx++) {
        let t = availableTypes.includes(sequence[idx]) ? sequence[idx] : availableTypes[0];
        const id = getRuneIdentity(t);
        if ((mainCounts[id] || 0) >= MAX_RUNE_PLAYS_PER_COMBAT) {
          const fallback = availableTypes.find(
            (cand) => (mainCounts[getRuneIdentity(cand)] || 0) < MAX_RUNE_PLAYS_PER_COMBAT
          );
          if (fallback) t = fallback;
        }
        sequence[idx] = t;
        const finalId = getRuneIdentity(t);
        mainCounts[finalId] = (mainCounts[finalId] || 0) + 1;
      }

      // Drop sub-slots on non-slot beats, self-referencing beats, over-limit copies, or >1 slot per +SLOT rune name
      const totalCounts = { ...mainCounts };
      const usedGroups = new Set();
      const nextSubAssignments = {};
      for (const idx of Object.keys(subAssignments)
        .map(Number)
        .sort((a, b) => a - b)) {
        const subT = subAssignments[idx];
        if (!Number.isInteger(idx) || idx < 0 || idx >= 5) continue;
        const hostGroup = getSlotGroupKey(sequence[idx]);
        if (!hostGroup || usedGroups.has(hostGroup)) continue;
        if (!subT || !state.runes[subT] || subT === sequence[idx]) continue;
        const subId = getRuneIdentity(subT);
        if ((totalCounts[subId] || 0) >= MAX_RUNE_PLAYS_PER_COMBAT) continue;
        totalCounts[subId] = (totalCounts[subId] || 0) + 1;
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
        (activeSubEditIdx < 0 || activeSubEditIdx >= 5 || !getSlotGroupKey(sequence[activeSubEditIdx]))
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

      document.getElementById('e-hp-fill').style.width = `${Math.max(0, (eHp / eMaxHp) * 100)}%`;
      document.getElementById('e-hp-text').innerHTML = `${renderActionImg('act_heal')} ${eHp}/${eMaxHp}`;
      document.getElementById('e-blk-text').innerHTML = `${renderActionImg('act_blk')} ${eBlk}`;
      document.getElementById('e-doom-text').innerHTML = `${renderActionImg('act_doom')} ${eDoom}`;

      document.getElementById('enemy-beat-row').innerHTML = enemy.moves
        .map((m, idx) => {
          const intentTypes = [];
          if (m.atk) intentTypes.push('atk');
          if (m.blk) intentTypes.push('blk');
          if (m.doomPlayer) intentTypes.push('doom');
          if (m.healEnemy || m.cleanseEnemyDoom) intentTypes.push('heal');
          const intentCls = intentTypes.length > 1 ? 'intent-multi' : intentTypes.length === 1 ? `intent-${intentTypes[0]}` : '';
          const splitStyle = intentTypes.length > 1 ? buildSplitBgStyle(intentTypes.map((k) => ENEMY_INTENT_HEX[k])) : '';
          return `
          <div class="beat-slot enemy-slot ${intentCls} ${activeBeat === idx ? 'active-beat' : ''}"${splitStyle} data-tip-title="Enemy Beat ${idx + 1}" data-tip-sub="${escAttr(m.label)}" data-tip-desc="${escAttr(m.desc)}" data-tip-color="#f87171">
            <span class="beat-num">${idx + 1}</span>
            ${renderEnemyMoveSymbols(m)}
          </div>
        `;
        })
        .join('');

      const pRow = document.getElementById('player-beat-row');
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

      pRow.innerHTML = sequence
        .map((type, idx) => {
          const rune = state.runes[type];
          const rTypes = rune ? getRuneTypes(rune) : [type];
          const gemCls = rTypes.length > 1 ? 'gem-multi' : `gem-${type}`;
          const splitStyle = rTypes.length > 1 ? buildSplitBgStyle(rTypes.map((k) => GEM_SLOT_HEX[k])) : '';
          const isSel = !running && targetMode === 'main' && selectedSlot === idx;
          const isSubSel = !running && targetMode === 'sub' && activeSubEditIdx === idx;
          const hostGroup = getSlotGroupKey(type);
          const assignedSubType = hostGroup ? subAssignments[idx] || null : null;
          const subRune = assignedSubType ? state.runes[assignedSubType] : null;
          const subTypes = subRune ? getRuneTypes(subRune) : [];
          const subSplitStyle = subTypes.length > 1 ? buildSplitBgStyle(subTypes.map((k) => GEM_SLOT_HEX[k])) : '';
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
        paletteMount.innerHTML = `
          <div class="rune-palette">
            ${['A', 'B', 'C', 'D']
              .map((t) => {
                const rune = state.runes[t];
                const rTypes = rune ? getRuneTypes(rune) : [t];
                const gemCls = rTypes.length > 1 ? 'gem-multi' : `gem-${t}`;
                const splitStyle = rTypes.length > 1 ? buildSplitBgStyle(rTypes.map((k) => GEM_SLOT_HEX[k])) : '';
                const sameAsHost = hostTypeForSub === t;
                const usedCount = rune ? countRuneInPlan(t) : 0;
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
                        ? `<span style="color:#fca5a5;font-size:11px">${usedCount}/${MAX_RUNE_PLAYS_PER_COMBAT} MAX</span>`
                        : rune
                        ? `${renderPlayerRuneSymbols(rune)}<span style="color:#fde68a;font-size:10px;opacity:0.85">${usedCount}/${MAX_RUNE_PLAYS_PER_COMBAT}</span>`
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
              selectedSlot = (selectedSlot + 1) % 5;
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

      const snap = {
        pHp: state.hp,
        pMaxHp: state.maxHp,
        pBlock: 0,
        pDoom: 0,
        eHp: enemy.hp,
        eBlock: enemy.startBlock || 0,
        eDoom: 0,
        goldEarned: 0,
        maxHpGained: 0,
        dTriggers: 0,
        transformedD: null,
        cycle: 1,
        beatIdx: 0,
        beatCount: 0,
        prevRuneType: null,
        typeCounts: { A: 0, B: 0, C: 0, D: 0 },
        logs: [],
      };

      const maxCycles = 9; // 45 beats max before Draw / Soft-lock
      const speedCfg =
        state.combatSpeed === 'slow'
          ? { base: 700, min: 160 }
          : state.combatSpeed === 'fast'
          ? { base: 250, min: 65 }
          : { base: 480, min: 105 };

      function runNextBeat() {
        if (snap.pHp <= 0 || snap.eHp <= 0) {
          finishBattle();
          return;
        }
        if (snap.cycle > maxCycles) {
          finishDraw();
          return;
        }

        // Balatro-style accelerating delay + rising pitch
        const beatMs = Math.max(speedCfg.min, Math.round(speedCfg.base * Math.pow(0.9, snap.beatCount)));
        const pitchMul = Math.min(1.65, 1 + snap.beatCount * 0.024);

        const i = snap.beatIdx;
        let activeType = sequence[i];
        let rune = state.runes[activeType];

        if (activeType === 'D' && snap.transformedD) {
          activeType = snap.transformedD;
          rune = state.runes[activeType];
        }

        const eMove = enemy.moves[i];

        let pAtk = 0;
        let pBlk = 0;
        let pTempBlk = 0;
        let pDoom = 0;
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

        function collectRuneContribution(rObj, slotType, allowBoonCap) {
          if (!rObj) return;
          const hits = Math.max(1, rObj.repeatHits || 1);
          for (let h = 0; h < hits; h++) {
            pAtk += rObj.atk || 0;
            if (rObj.perBattleAtk) pAtk += rObj.perBattleAtk * battlesFaced;
            pBlk += rObj.blk || 0;
            if (rObj.perBattleBlk) pBlk += rObj.perBattleBlk * battlesFaced;
            pTempBlk += rObj.tempBlk || 0;
            pDoom += rObj.doom || 0;
            if (rObj.doubleEnemyDoom) pDoubleDoom += 1;
            pThorns += rObj.thorns || 0;
            pSelfDoom += rObj.selfDoom || 0;
            pCleanseDoom += rObj.cleanseDoom || 0;
            pWeakenAtk += rObj.weakenAtk || 0;
            pPctHp += rObj.pctHp || 0;
            if (rObj.blockToAtk) pBlockToAtk = Math.max(pBlockToAtk, rObj.blockToAtk);
            if (rObj.pierce) pPierce += rObj.pierce;

            if (rObj.bonusIfPrevA && snap.prevRuneType === 'A') {
              pAtk += rObj.bonusIfPrevA;
            }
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

            // Healing/Gold/MaxHP (apply cap cleanly when rune belongs to Emerald boon or carries cap)
            if (rObj.heal || rObj.gold || rObj.maxHp) {
              if (allowBoonCap && rObj.cap) {
                const cap = rObj.cap || 10;
                if (snap.dTriggers < cap) {
                  snap.dTriggers += 1;
                  pHeal += rObj.heal || 0;
                  pGold += rObj.gold || 0;
                  pMaxHp += rObj.maxHp || 0;
                  if (rObj.transformOnCap && snap.dTriggers >= cap) {
                    const others = availableTypes.filter((t) => t !== 'D');
                    if (others.length > 0) {
                      snap.transformedD = others[Math.floor(Math.random() * others.length)];
                      snap.logs.push({
                        text: `Emerald hit 5 triggers & transformed into [${getFullRuneName(state.runes[snap.transformedD])}]!`,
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
                pMaxHp += rObj.maxHp || 0;
              }
            }

            // Permanent per-trigger scaling stats
            if (rObj.growAtkPerUse) rObj.atk = (rObj.atk || 0) + rObj.growAtkPerUse;
            if (rObj.growBlkPerUse) rObj.blk = (rObj.blk || 0) + rObj.growBlkPerUse;
            if (rObj.growDoomPerUse) rObj.doom = (rObj.doom || 0) + rObj.growDoomPerUse;
            if (rObj.growHealPerUse) rObj.heal = (rObj.heal || 0) + rObj.growHealPerUse;
          }
        }

        // Emerald green boon cap applies ONLY to heal/gold/maxHp parts — non-green parts always fire!
        collectRuneContribution(rune, activeType, getRuneTypes(rune).includes('D') && !snap.transformedD);
        const activeSubType = subAssignments[i];
        if (activeSubType && state.runes[activeSubType] && activeSubType !== sequence[i]) {
          let resolvedSubType = activeSubType;
          let companion = state.runes[resolvedSubType];
          if (resolvedSubType === 'D' && snap.transformedD && state.runes[snap.transformedD]) {
            resolvedSubType = snap.transformedD;
            companion = state.runes[resolvedSubType];
          }
          collectRuneContribution(companion, resolvedSubType, getRuneTypes(companion).includes('D') && !snap.transformedD);
          snap.logs.push({ text: `Sub-Slot triggered [${companion.name}]!`, cls: 'good' });
        }

        // Super-Rune Relic passive triggers
        const relics = state.superRelics || {};
        if (relics.pearl && snap.beatCount === 0) {
          pBlk += 4;
          pHeal += 4;
        }
        if (relics.diamond && i === 0) {
          pAtk += 4;
          pBlk += 4;
        }
        if (relics.amber && i === 4) {
          const b1Rune = state.runes[sequence[0]];
          if (b1Rune) {
            pAtk += Math.ceil((b1Rune.atk || 0) * 0.5);
            pBlk += Math.ceil((b1Rune.blk || 0) * 0.5);
            pDoom += Math.ceil((b1Rune.doom || 0) * 0.5);
          }
        }
        if (relics.turquoise && i === 4) {
          pAtk += 8;
          pBlk += 4;
        }

        snap.typeCounts[activeType] = (snap.typeCounts[activeType] || 0) + 1;

        let eAtk = eMove.atk || 0;
        let eBlk = eMove.blk || 0;
        let eHeal = eMove.healEnemy || 0;
        let eDoomApplied = eMove.doomPlayer || 0;
        let eCleanseDoom = eMove.cleanseEnemyDoom || 0;

        // Enemy & Boss unique traits
        if (enemy.trait === 'mirrorBeat5' && i === 4) {
          const b1 = enemy.moves[0] || {};
          if (b1.atk) eAtk += Math.ceil(b1.atk * 0.5);
          if (b1.blk) eBlk += Math.ceil(b1.blk * 0.5);
          if (b1.healEnemy) eHeal += Math.ceil(b1.healEnemy * 0.5);
          if (b1.doomPlayer) eDoomApplied += Math.ceil(b1.doomPlayer * 0.5);
          snap.logs.push({ text: `${enemy.name}: Time Echo repeats Beat 1!`, cls: 'warn' });
        }
        if (enemy.trait === 'hydraRegen' && i === 0 && snap.cycle >= 2) {
          eHeal += 3;
          snap.logs.push({ text: `${enemy.name}: Regenerates +3 HP!`, cls: 'warn' });
        }
        if (enemy.trait === 'oddBeatFury' && eAtk > 0 && i % 2 === 0) {
          eAtk += 2;
        }
        if (enemy.trait === 'cycleHaste' && eAtk > 0 && snap.cycle >= 2) {
          eAtk += 2;
        }
        if ((enemy.trait === 'antiRepeat' || enemy.trait === 'antiRepeatRage') && snap.prevRuneType === sequence[i]) {
          eBlk += 3;
          snap.logs.push({ text: `${enemy.name}: Anti-Spam! Enemy +3 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'antiRepeatRage' && eAtk > 0 && snap.cycle >= 2) {
          eAtk += (snap.cycle - 1) * 2;
        }
        if (enemy.trait === 'bloodTribute' && eAtk > 0 && snap.cycle >= 2) {
          eAtk += snap.cycle - 1;
        }
        if (enemy.trait === 'doomReaper' && eAtk > 0 && snap.pDoom > 0) {
          eAtk += snap.pDoom;
        }
        if (enemy.trait === 'secondTriggerBlock' && snap.typeCounts[activeType] === 2) {
          eBlk += 2;
          snap.logs.push({ text: `${enemy.name}: Tunnel Reflex! +2 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'sapphireTax' && activeType === 'B') {
          eBlk += 3;
          snap.logs.push({ text: `${enemy.name}: Shatter Shield! +3 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'doomArmor' && snap.pDoom > 0) {
          eBlk += 3;
          snap.logs.push({ text: `${enemy.name}: Pact Ward! +3 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'emeraldDrain' && activeType === 'D') {
          eHeal += 3;
          snap.logs.push({ text: `${enemy.name}: Sap Leech! +3 HP.`, cls: 'warn' });
        }
        if (enemy.trait === 'onyxFeed' && activeType === 'C') {
          eDoomApplied += 1;
          snap.logs.push({ text: `${enemy.name}: Dark Echo! +1 Doom.`, cls: 'doom' });
        }
        if (enemy.trait === 'doomResist' && pDoom > 0) {
          pDoom = Math.max(1, Math.floor(pDoom / 2));
        }
        if (enemy.trait === 'batSwoop' && eAtk > 0) {
          eBlk += 2;
          snap.logs.push({ text: `${enemy.name}: Echo Wing! +2 Block.`, cls: 'warn' });
        }
        if (enemy.trait === 'prismShift' && i % 2 === 0) {
          eBlk += 3;
          if (eAtk > 0) eAtk += 1;
          snap.logs.push({ text: `${enemy.name}: Astral Matrix! +3 Block & +1 ATK.`, cls: 'warn' });
        }
        if (enemy.trait === 'greedyTax' && activeType === 'D' && snap.pBlock > 0) {
          const stole = Math.min(2, snap.pBlock);
          snap.pBlock -= stole;
          eBlk += stole;
          snap.logs.push({ text: `${enemy.name}: Goldsnap stole ${stole} Block!`, cls: 'warn' });
        }

        if (pWeakenAtk > 0 && eAtk > 0) {
          eAtk = Math.max(0, eAtk - pWeakenAtk);
        }

        if (pSelfDoom > 0) {
          snap.pDoom += pSelfDoom;
        }

        // Consistent Persistent Block for BOTH sides!
        snap.pBlock += pBlk;
        snap.eBlock += eBlk;

        if (pBlockToAtk > 0 && snap.pBlock > 0) {
          pAtk += Math.round(snap.pBlock * pBlockToAtk);
        }
        if (pPctHp > 0 && snap.eHp > 0) {
          pAtk += Math.max(1, Math.ceil((snap.eHp * pPctHp) / 100));
        }

        if (pPierce > 0 && snap.eBlock > 0 && pAtk > 0) {
          pAtk += pPierce;
        }

        const blockedByEnemy = Math.min(snap.eBlock, pAtk);
        snap.eBlock -= blockedByEnemy;
        const dmgToEnemy = pAtk - blockedByEnemy;

        // Temporary (non-carrying) Block shields this beat's attack BEFORE persistent block
        let tempBlkLeft = pTempBlk;
        let remainingEAtk = eAtk;
        if (tempBlkLeft > 0 && remainingEAtk > 0) {
          const tempBlocked = Math.min(tempBlkLeft, remainingEAtk);
          tempBlkLeft -= tempBlocked;
          remainingEAtk -= tempBlocked;
        }
        const blockedByPlayer = Math.min(snap.pBlock, remainingEAtk);
        snap.pBlock -= blockedByPlayer;
        const dmgToPlayer = remainingEAtk - blockedByPlayer;

        snap.eHp = Math.max(0, snap.eHp - dmgToEnemy);
        snap.pHp = Math.max(0, snap.pHp - dmgToPlayer);

        function applyRetaliation(rawDmg) {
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
        if (enemy.trait === 'thornsA' && activeType === 'A' && snap.pHp > 0 && snap.eHp > 0) {
          snap.pHp = Math.max(0, snap.pHp - 2);
        }
        if (enemy.trait === 'rubyThorns' && activeType === 'A' && snap.pHp > 0 && snap.eHp > 0) {
          applyRetaliation(3);
          snap.logs.push({ text: `${enemy.name}: Jagged Carapace deals 3!`, cls: 'bad' });
        }
        if (enemy.trait === 'beat3Spite' && i === 2 && snap.pHp > 0 && snap.eHp > 0) {
          applyRetaliation(2);
          snap.logs.push({ text: `${enemy.name}: Cinder Trap deals 2!`, cls: 'bad' });
        }
        if (enemy.trait === 'bastionThorns' && blockedByEnemy > 0 && snap.pHp > 0 && snap.eHp > 0) {
          applyRetaliation(2);
          snap.logs.push({ text: `${enemy.name}: Bastion Plate reflects 2!`, cls: 'bad' });
        }
        if (enemy.trait === 'hydraRegen' && activeType === 'A' && (i === 0 || i === 4) && snap.pHp > 0 && snap.eHp > 0) {
          applyRetaliation(2);
          snap.logs.push({ text: `${enemy.name}: Twin Fangs snap back for 2!`, cls: 'bad' });
        }
        if (enemy.trait === 'startBastion' && dmgToEnemy > 0 && snap.eHp > 0) {
          snap.eBlock += 2;
          snap.logs.push({ text: `${enemy.name}: Living Fortress gains +2 Block!`, cls: 'warn' });
        }
        if (enemy.trait === 'thornAura' && dmgToEnemy > 0 && snap.pHp > 0 && snap.eHp > 0) {
          applyRetaliation(2);
          snap.logs.push({ text: `${enemy.name}: Briar Coat reflects 2!`, cls: 'bad' });
        }
        if (enemy.trait === 'thunderPulse' && (i === 1 || i === 3) && snap.pHp > 0 && snap.eHp > 0) {
          applyRetaliation(3);
          snap.logs.push({ text: `${enemy.name}: Storm Core zaps for 3!`, cls: 'bad' });
        }
        if (enemy.trait === 'leechStrike' && dmgToPlayer > 0 && snap.eHp > 0) {
          eHeal += 2;
        }
        if (enemy.trait === 'bloodTribute' && dmgToPlayer > 0 && snap.eHp > 0) {
          eHeal += 3;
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
        if (snap.eDoom > 0 && snap.eHp > 0) {
          const eDoomBlocked = Math.min(snap.eBlock, snap.eDoom);
          snap.eBlock -= eDoomBlocked;
          snap.eHp = Math.max(0, snap.eHp - (snap.eDoom - eDoomBlocked));
        }

        if (eDoomApplied > 0 && (snap.eHp > 0 || eHeal > 0)) {
          snap.pDoom += eDoomApplied;
          GameAudio.doom(pitchMul * 0.85);
        }
        // Player Cleanse Doom triggers AFTER Apply Doom (both Self-Doom and Enemy Doom), BEFORE Doom ticks
        if (pCleanseDoom > 0 && snap.pDoom > 0) {
          snap.pDoom = Math.max(0, snap.pDoom - pCleanseDoom);
        }
        if (snap.pDoom > 0 && snap.pHp > 0) {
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
        if (pHeal > 0) {
          snap.pHp = Math.min(snap.pMaxHp, snap.pHp + pHeal);
          GameAudio.heal(pitchMul);
        }
        if (pGold > 0) {
          snap.goldEarned += pGold;
        }

        // Audio cues with Balatro pitch ramp!
        if (rune && rune.rarityIdx >= 4 && activeType === 'A') GameAudio.special(pitchMul);
        else if (dmgToEnemy > 0 || blockedByEnemy > 0) GameAudio.hit(pitchMul);
        else if (pBlk > 0 || eAtk > 0) GameAudio.block(pitchMul);

        // Trigger 2.5D Pixel Arena VFX & Choreography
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
        syncUI(snap);

        if (snap.pHp <= 0 || snap.eHp <= 0) {
          stepTimer = setTimeout(finishBattle, Math.max(240, beatMs));
          return;
        }

        snap.beatCount += 1;
        snap.beatIdx += 1;
        if (snap.beatIdx >= 5) {
          snap.beatIdx = 0;
          snap.cycle += 1;
        }
        stepTimer = setTimeout(runNextBeat, beatMs);
      }

      function finishBattle() {
        running = false;
        if (snap.eHp <= 0) {
          GameAudio.victory();
          snap.logs.push({
            text: `VICTORY! Earned ${enemy.rewardGold} coins (+${snap.goldEarned} Emerald).`,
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
              goldEarned: enemy.rewardGold + snap.goldEarned,
              sameFirstLast: sequence[0] === sequence[4],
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
    SUPER_GEMS,
    makeRuneInstance,
    getGemMeta,
    getRuneTypes,
    isRuneDual,
    getFullRuneName,
    getRarityName,
    getRarityCode,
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
