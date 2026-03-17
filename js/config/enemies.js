/**
 * 敌人配置表 —— 策划可直接修改
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  M3.ENEMIES = {
    slime_green: {
      id: 'slime_green',
      name: '绿色史莱姆',
      hp: 40, atk: 5, def: 2,
      color: '#44cc44',
      skills: [],
      dropMana: { green: 3 },
    },
    slime_red: {
      id: 'slime_red',
      name: '红色史莱姆',
      hp: 50, atk: 7, def: 2,
      color: '#e63946',
      skills: [],
      dropMana: { red: 3 },
    },
    skeleton: {
      id: 'skeleton',
      name: '骷髅兵',
      hp: 70, atk: 10, def: 4,
      color: '#cccccc',
      skills: [
        {
          id: 'bone_throw', name: '投掷骨头',
          description: '造成攻击力 150% 伤害',
          manaCost: { purple: 6 }, cooldown: 2, priority: 1,
          effect: { type: 'damage', multiplier: 1.5, target: 'player' },
        },
      ],
      dropMana: { purple: 4 },
    },
    orc_warrior: {
      id: 'orc_warrior',
      name: '兽人战士',
      hp: 100, atk: 14, def: 6,
      color: '#668844',
      skills: [
        {
          id: 'war_stomp', name: '战争践踏',
          description: '造成攻击力 130% 伤害，并随机破坏棋盘 3 颗宝石',
          manaCost: { red: 8 }, cooldown: 3, priority: 2,
          effect: { type: 'damage_and_destroy', multiplier: 1.3, target: 'player', destroyCount: 3 },
        },
      ],
      dropMana: { red: 5 },
    },
    dark_mage: {
      id: 'dark_mage',
      name: '暗黑法师',
      hp: 65, atk: 16, def: 3,
      color: '#6633aa',
      skills: [
        {
          id: 'shadow_bolt', name: '暗影箭',
          description: '造成攻击力 200% 伤害',
          manaCost: { purple: 10 }, cooldown: 2, priority: 2,
          effect: { type: 'damage', multiplier: 2.0, target: 'player' },
        },
        {
          id: 'mana_burn', name: '法力燃烧',
          description: '减少玩家所有法力 5 点',
          manaCost: { blue: 8 }, cooldown: 4, priority: 3,
          effect: { type: 'mana_burn', amount: 5, target: 'player' },
        },
      ],
      dropMana: { purple: 6, blue: 3 },
    },
    dragon: {
      id: 'dragon',
      name: '幼龙',
      hp: 150, atk: 18, def: 8,
      color: '#cc4400',
      skills: [
        {
          id: 'fire_breath', name: '龙息',
          description: '造成攻击力 220% 火焰伤害',
          manaCost: { red: 14 }, cooldown: 3, priority: 3,
          effect: { type: 'damage', multiplier: 2.2, target: 'player' },
        },
        {
          id: 'scales', name: '龙鳞强化',
          description: '提升自身防御力 80%，持续 2 回合',
          manaCost: { yellow: 10 }, cooldown: 5, priority: 1,
          effect: { type: 'buff', stat: 'def', multiplier: 1.8, duration: 2, target: 'self' },
        },
      ],
      dropMana: { red: 8, yellow: 4 },
    },
    lich_king: {
      id: 'lich_king',
      name: '巫妖王',
      hp: 250, atk: 22, def: 10,
      color: '#4466ff',
      skills: [
        {
          id: 'frost_storm', name: '冰霜风暴',
          description: '造成攻击力 180% 伤害，冻结棋盘 1 回合',
          manaCost: { blue: 16 }, cooldown: 4, priority: 3,
          effect: { type: 'damage_and_freeze', multiplier: 1.8, target: 'player', freezeTurns: 1 },
        },
        {
          id: 'dark_resurrection', name: '黑暗复活',
          description: '恢复 20% 最大生命值',
          manaCost: { purple: 14 }, cooldown: 6, priority: 2,
          effect: { type: 'heal', percentHP: 0.2, target: 'self' },
        },
      ],
      dropMana: { blue: 10, purple: 8 },
    },
  };

  M3.getEnemyById = function(id) {
    var cfg = M3.ENEMIES[id];
    return cfg ? JSON.parse(JSON.stringify(cfg)) : null;
  };
})();
