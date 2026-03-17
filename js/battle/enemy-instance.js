/**
 * EnemyInstance —— 战斗中的敌人实例
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  function EnemyInstance(enemyId) {
    var cfg = M3.getEnemyById(enemyId);
    if (!cfg) throw new Error('Unknown enemy: ' + enemyId);

    this.id = cfg.id;
    this.name = cfg.name;
    this.maxHP = cfg.hp;
    this.hp = cfg.hp;
    this.baseAtk = cfg.atk;
    this.baseDef = cfg.def;
    this.color = cfg.color;
    this.skills = cfg.skills.map(function(s) {
      var copy = {};
      for (var k in s) copy[k] = s[k];
      copy.currentCD = 0;
      return copy;
    });
    this.dropMana = cfg.dropMana || {};
    this.mana = { red: 0, blue: 0, green: 0, yellow: 0, purple: 0 };
    this.buffs = [];
  }

  Object.defineProperty(EnemyInstance.prototype, 'atk', {
    get: function() {
      var v = this.baseAtk;
      for (var i = 0; i < this.buffs.length; i++) {
        if (this.buffs[i].stat === 'atk') v *= this.buffs[i].multiplier;
      }
      return Math.round(v);
    }
  });

  Object.defineProperty(EnemyInstance.prototype, 'def', {
    get: function() {
      var v = this.baseDef;
      for (var i = 0; i < this.buffs.length; i++) {
        if (this.buffs[i].stat === 'def') v *= this.buffs[i].multiplier;
      }
      return Math.round(v);
    }
  });

  Object.defineProperty(EnemyInstance.prototype, 'alive', {
    get: function() { return this.hp > 0; }
  });

  EnemyInstance.prototype.takeDamage = function(rawDamage, armorPierce) {
    armorPierce = armorPierce || 0;
    var effectiveDef = this.def * (1 - armorPierce);
    var dmg = Math.max(1, rawDamage - effectiveDef);
    this.hp = Math.max(0, this.hp - dmg);
    return dmg;
  };

  EnemyInstance.prototype.heal = function(amount) {
    this.hp = Math.min(this.maxHP, this.hp + Math.round(amount));
  };

  EnemyInstance.prototype.gainTurnMana = function() {
    for (var key in this.mana) {
      this.mana[key] += 2;
    }
  };

  EnemyInstance.prototype.pickSkill = function() {
    var available = [];
    for (var i = 0; i < this.skills.length; i++) {
      var s = this.skills[i];
      if (s.currentCD > 0) continue;
      var canUse = true;
      var costs = s.manaCost;
      for (var type in costs) {
        if ((this.mana[type] || 0) < costs[type]) { canUse = false; break; }
      }
      if (canUse) {
        var copy = {};
        for (var k in s) copy[k] = s[k];
        copy.index = i;
        available.push(copy);
      }
    }
    available.sort(function(a, b) { return b.priority - a.priority; });
    return available.length > 0 ? available[0] : null;
  };

  EnemyInstance.prototype.useSkill = function(skillIndex) {
    var skill = this.skills[skillIndex];
    var costs = skill.manaCost;
    for (var type in costs) {
      this.mana[type] -= costs[type];
    }
    skill.currentCD = skill.cooldown;
    return skill;
  };

  EnemyInstance.prototype.tickTurn = function() {
    this.buffs = this.buffs
      .map(function(b) { return { stat: b.stat, multiplier: b.multiplier, remaining: b.remaining - 1 }; })
      .filter(function(b) { return b.remaining > 0; });
    for (var i = 0; i < this.skills.length; i++) {
      if (this.skills[i].currentCD > 0) this.skills[i].currentCD--;
    }
  };

  EnemyInstance.prototype.addBuff = function(stat, multiplier, duration) {
    this.buffs.push({ stat: stat, multiplier: multiplier, remaining: duration });
  };

  EnemyInstance.prototype.burnMana = function(amount) {
    for (var key in this.mana) {
      this.mana[key] = Math.max(0, this.mana[key] - amount);
    }
  };

  M3.EnemyInstance = EnemyInstance;
})();
