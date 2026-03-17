/**
 * 关卡配置表 —— 策划可直接修改
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  M3.LEVELS = [
    {
      id: 1, name: '绿野试炼',
      description: '教学关卡 —— 击败史莱姆，熟悉三消战斗',
      background: '#2d5a27',
      waves: [['slime_green'], ['slime_green', 'slime_green']],
      maxTurns: 15,
    },
    {
      id: 2, name: '火焰之路',
      description: '红色史莱姆出没，学会利用火元素',
      background: '#5a2727',
      waves: [['slime_red', 'slime_red'], ['slime_red', 'slime_green']],
      maxTurns: 18,
    },
    {
      id: 3, name: '亡者墓穴',
      description: '骷髅兵开始使用技能，注意防御！',
      background: '#3a3a4a',
      waves: [['skeleton'], ['skeleton', 'slime_red'], ['skeleton', 'skeleton']],
      maxTurns: 22,
    },
    {
      id: 4, name: '兽人要塞',
      description: '兽人战士拥有高血量和破坏技能',
      background: '#4a3a22',
      waves: [['orc_warrior'], ['orc_warrior', 'skeleton'], ['orc_warrior', 'orc_warrior']],
      maxTurns: 25,
    },
    {
      id: 5, name: '暗影之塔',
      description: '暗黑法师会燃烧你的法力！',
      background: '#2a1a3a',
      waves: [['dark_mage', 'skeleton'], ['dark_mage', 'dark_mage']],
      maxTurns: 25,
    },
    {
      id: 6, name: '龙巢',
      description: '幼龙守护着财宝，准备好硬仗',
      background: '#4a2200',
      waves: [['orc_warrior', 'dark_mage'], ['dragon']],
      maxTurns: 30,
    },
    {
      id: 7, name: '巫妖王的王座',
      description: '最终 BOSS —— 巫妖王降临',
      background: '#1a1a2e',
      waves: [['dark_mage', 'skeleton', 'skeleton'], ['dragon', 'dark_mage'], ['lich_king']],
      maxTurns: 35,
    },
  ];

  M3.getLevelById = function(id) {
    return M3.LEVELS.find(function(l) { return l.id === id; }) || null;
  };

  M3.DEFAULT_BOARD = { rows: 8, cols: 8 };
  M3.DEFAULT_GEM_POOL = [0, 1, 2, 3, 4, 5];
})();
