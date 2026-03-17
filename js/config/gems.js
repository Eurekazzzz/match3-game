/**
 * 宝石配置表 —— 策划可直接修改
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  M3.GEM_TYPES = [
    { type: 0, name: '烈焰石', color: '#e63946', glow: '#ff6b6b', manaType: 'red' },
    { type: 1, name: '寒冰石', color: '#457b9d', glow: '#70b8ff', manaType: 'blue' },
    { type: 2, name: '自然石', color: '#2a9d8f', glow: '#52e0c4', manaType: 'green' },
    { type: 3, name: '光明石', color: '#e9c46a', glow: '#fff3a0', manaType: 'yellow' },
    { type: 4, name: '暗影石', color: '#9b5de5', glow: '#c49bff', manaType: 'purple' },
    { type: 5, name: '骷髅石', color: '#adb5bd', glow: '#dee2e6', manaType: 'skull' },
  ];

  M3.GEM_COUNT = M3.GEM_TYPES.length;

  M3.SPECIAL_GEMS = {
    striped_h: {
      id: 'striped_h',
      name: '横向闪电',
      description: '消除时清除整行',
      visual: 'horizontal_lines',
    },
    striped_v: {
      id: 'striped_v',
      name: '纵向闪电',
      description: '消除时清除整列',
      visual: 'vertical_lines',
    },
    bomb: {
      id: 'bomb',
      name: '炸弹宝石',
      description: '消除时清除周围 3×3 区域',
      visual: 'bomb_icon',
    },
    color_bomb: {
      id: 'color_bomb',
      name: '全色炸弹',
      description: '消除时清除棋盘上所有同色宝石',
      visual: 'rainbow_glow',
    },
  };

  M3.MATCH_REWARDS = {
    match3:  { special: null,         manaBonus: 1 },
    match4h: { special: 'striped_h',  manaBonus: 2 },
    match4v: { special: 'striped_v',  manaBonus: 2 },
    match5:  { special: 'color_bomb', manaBonus: 4 },
    T:       { special: 'bomb',       manaBonus: 3 },
    L:       { special: 'bomb',       manaBonus: 3 },
  };

  M3.SKULL_DAMAGE_PER_GEM = 3;
})();
