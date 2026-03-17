/**
 * Hero —— 战斗中的玩家英雄实例
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  function Hero(heroId) {
    var cfg = M3.getHeroById(heroId);
    if (!cfg) throw new Error('Unknown hero: ' + heroId);

    this.id = cfg.id;
    this.name = cfg.name;
    this.maxHP = cfg.baseHP;
    this.hp = cfg.baseHP;
    this.baseAtk = cfg.baseAtk;
    this.baseDef = cfg.baseDef;
    this.skills = cfg.skills.map(function(s) {
      var copy = {};
      for (var k in s) copy[k] = s[k];
      copy.currentCD = 0;
      return copy;
    });
    this.mana = { red: 0, blue: 0, green: 0, yellow: 0, purple: 0 };
    this.buffs = [];
  }

  Object.defineProperty(Hero.prototype, 'atk', {
    get: function() {
      var v = this.baseAtk;
      for (var i = 0; i < this.buffs.length; i++) {
        if (this.buffs[i].stat === 'atk') v *= this.buffs[i].multiplier;
      }
      return Math.round(v);
    }
  });

  Object.defineProperty(Hero.prototype, 'def', {
    get: function() {
      var v = this.baseDef;
      for (var i = 0; i < this.buffs.length; i++) {
        if (this.buffs[i].stat === 'def') v *= this.buffs[i].multiplier;
      }
      return Math.round(v);
    }
  });

  Object.defineProperty(Hero.prototype, 'manaGainMult', {
    get: function() {
      var v = 1;
      for (var i = 0; i < this.buffs.length; i++) {
        if (this.buffs[i].stat === 'manaGain') v *= this.buffs[i].multiplier;
      }
      return v;
    }
  });

  Object.defineProperty(Hero.prototype, 'alive', {
    get: function() { return this.hp > 0; }
  });

  Hero.prototype.addMana = function(type, amount) {
    if (this.mana[type] !== undefined) {
      this.mana[type] += Math.round(amount * this.manaGainMult);
    }
  };

  Hero.prototype.takeDamage = function(rawDamage, armorPierce) {
    armorPierce = armorPierce || 0;
    var effectiveDef = this.def * (1 - armorPierce);
    var dmg = Math.max(1, rawDamage - effectiveDef);
    this.hp = Math.max(0, this.hp - dmg);
    return dmg;
  };

  Hero.prototype.heal = function(amount) {
    this.hp = Math.min(this.maxHP, this.hp + Math.round(amount));
  };

  Hero.prototype.canUseSkill = function(skillIndex) {
    var skill = this.skills[skillIndex];
    if (!skill || skill.currentCD > 0) return false;
    var costs = skill.manaCost;
    for (var type in costs) {
      if ((this.mana[type] || 0) < costs[type]) return false;
    }
    return true;
  };

  Hero.prototype.useSkill = function(skillIndex) {
    var skill = this.skills[skillIndex];
    var costs = skill.manaCost;
    for (var type in costs) {
      this.mana[type] -= costs[type];
    }
    skill.currentCD = skill.cooldown;
    return skill;
  };

  Hero.prototype.tickTurn = function() {
    this.buffs = this.buffs
      .map(function(b) { return { stat: b.stat, multiplier: b.multiplier, remaining: b.remaining - 1 }; })
      .filter(function(b) { return b.remaining > 0; });
    for (var i = 0; i < this.skills.length; i++) {
      if (this.skills[i].currentCD > 0) this.skills[i].currentCD--;
    }
  };

  Hero.prototype.addBuff = function(stat, multiplier, duration) {
    this.buffs.push({ stat: stat, multiplier: multiplier, remaining: duration });
  };

  Hero.prototype.burnMana = function(amount) {
    for (var key in this.mana) {
      this.mana[key] = Math.max(0, this.mana[key] - amount);
    }
  };

  M3.Hero = Hero;
})();
