/**
 * Battle —— 战斗流程控制器（分步 API，支持动画）
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  var BattleState = {
    PLAYER_INPUT: 'player_input',
    ANIMATING: 'animating',
    ENEMY_TURN: 'enemy_turn',
    WIN: 'win',
    LOSE: 'lose',
  };
  M3.BattleState = BattleState;

  function Battle(heroId, levelId, onEvent) {
    this.onEvent = onEvent || function() {};

    var levelCfg = M3.getLevelById(levelId);
    if (!levelCfg) throw new Error('Unknown level: ' + levelId);
    this.levelCfg = levelCfg;

    this.hero = new M3.Hero(heroId);

    this.waveIndex = 0;
    this.enemies = [];
    this._spawnWave();

    var bs = levelCfg.boardSize || M3.DEFAULT_BOARD;
    var pool = levelCfg.gemPool || M3.DEFAULT_GEM_POOL;
    this.board = new M3.Board({ rows: bs.rows, cols: bs.cols, gemPool: pool });

    this.state = BattleState.PLAYER_INPUT;
    this.maxTurns = levelCfg.maxTurns || 30;
    this.combo = 0;
    this.turn = 1;
    this.frozen = 0;
  }

  /* ============ 波次管理 ============ */

  Battle.prototype._spawnWave = function() {
    var wave = this.levelCfg.waves[this.waveIndex];
    if (!wave) return;
    this.enemies = wave.map(function(id) { return new M3.EnemyInstance(id); });
    this.onEvent('wave_start', { wave: this.waveIndex + 1, enemies: this.enemies });
  };

  /* ============ 分步 API ============ */

  /**
   * 步骤1: 尝试交换，返回结果但不处理连锁
   * @returns {{ valid:boolean, matches?:Array, frozen?:boolean }}
   */
  Battle.prototype.beginSwap = function(r1, c1, r2, c2) {
    if (this.state !== BattleState.PLAYER_INPUT) return { valid: false };
    if (!this.board.isAdjacent(r1, c1, r2, c2)) return { valid: false };

    if (this.frozen > 0) {
      this.frozen--;
      this.onEvent('frozen', { remaining: this.frozen });
      return { valid: true, frozen: true, matches: [] };
    }

    this.board.swap(r1, c1, r2, c2);
    var matches = M3.findMatches(this.board);
    if (matches.length === 0) {
      this.board.swap(r1, c1, r2, c2);
      this.onEvent('invalid_swap', { r1: r1, c1: c1, r2: r2, c2: c2 });
      return { valid: false };
    }

    this.state = BattleState.ANIMATING;
    this.onEvent('swap', { r1: r1, c1: c1, r2: r2, c2: c2 });
    this.combo = 0;
    return { valid: true, matches: matches };
  };

  /**
   * 步骤2: 处理一轮匹配，返回要消除的格子（但不实际消除）
   * @returns {{ cellKeys:string[], gemIds:string[], mana:Object, skullDamage:number }}
   */
  Battle.prototype.resolveMatches = function(matches) {
    this.combo++;

    // 收集所有匹配格子
    var allCells = {};
    var specialTriggers = [];

    for (var mi = 0; mi < matches.length; mi++) {
      var m = matches[mi];
      for (var ci = 0; ci < m.cells.length; ci++) {
        var cell = m.cells[ci];
        var key = cell.r + ',' + cell.c;
        if (!allCells[key]) {
          allCells[key] = true;
          var gem = this.board.get(cell.r, cell.c);
          if (gem && gem.special) {
            specialTriggers.push({ r: cell.r, c: cell.c, special: gem.special, type: gem.type });
          }
        }
      }
    }

    // 触发特殊宝石
    for (var si = 0; si < specialTriggers.length; si++) {
      this._triggerSpecial(specialTriggers[si], allCells);
    }

    // 结算奖励
    var totalMana = {};
    var skullDamage = 0;

    for (var mi2 = 0; mi2 < matches.length; mi2++) {
      var m2 = matches[mi2];
      var gemCfg = M3.GEM_TYPES[m2.gemType];
      var manaType = gemCfg ? gemCfg.manaType : null;
      if (manaType === 'skull') {
        skullDamage += m2.cells.length * M3.SKULL_DAMAGE_PER_GEM;
      } else if (manaType) {
        totalMana[manaType] = (totalMana[manaType] || 0) + m2.manaBonus + m2.cells.length;
      }
      // 创建特殊宝石
      if (m2.reward) {
        var last = m2.cells[m2.cells.length - 1];
        this.onEvent('special_created', { row: last.r, col: last.c, special: m2.reward, gemType: m2.gemType });
        delete allCells[last.r + ',' + last.c];
        this.board.setSpecial(last.r, last.c, m2.reward);
      }
    }

    // 结算法力与伤害（立即生效）
    for (var mtype in totalMana) {
      this.hero.addMana(mtype, totalMana[mtype]);
    }
    if (skullDamage > 0) {
      var skullTarget = null;
      for (var i = 0; i < this.enemies.length; i++) {
        if (this.enemies[i].alive) { skullTarget = this.enemies[i]; break; }
      }
      if (skullTarget) {
        var dmg = skullTarget.takeDamage(skullDamage);
        this.onEvent('skull_damage', { target: skullTarget.name, damage: dmg });
      }
    }

    this.onEvent('match_resolved', {
      matches: matches, combo: this.combo,
      mana: totalMana, skullDamage: skullDamage,
    });

    this._checkEnemyDeath();

    // 收集要消除的宝石ID（用于动画）
    var cellKeys = [];
    var gemIds = [];
    for (var key2 in allCells) {
      cellKeys.push(key2);
      var parts = key2.split(',');
      var g = this.board.get(Number(parts[0]), Number(parts[1]));
      if (g) gemIds.push(g.id);
    }

    return {
      cellKeys: cellKeys,
      gemIds: gemIds,
      mana: totalMana,
      skullDamage: skullDamage,
      combo: this.combo,
    };
  };

  /**
   * 步骤3: 实际从棋盘上移除宝石
   */
  Battle.prototype.removeGems = function(cellKeys) {
    for (var i = 0; i < cellKeys.length; i++) {
      var parts = cellKeys[i].split(',');
      this.board.remove(Number(parts[0]), Number(parts[1]));
    }
  };

  /**
   * 步骤4: 重力下落
   */
  Battle.prototype.doGravity = function() {
    var falls = M3.applyGravity(this.board);
    this.onEvent('gravity', { falls: falls });
    return falls;
  };

  /**
   * 步骤5: 查找新匹配
   */
  Battle.prototype.findMatches = function() {
    return M3.findMatches(this.board);
  };

  /**
   * 步骤6: 连锁结束后 — 检查可用操作、洗牌
   * @returns {{ shuffled:boolean }}
   */
  Battle.prototype.afterChain = function() {
    var shuffled = false;
    var shuffleAttempts = 0;
    while (!M3.hasValidMoves(this.board) && shuffleAttempts < 10) {
      this.board.shuffle();
      this.onEvent('board_shuffle', {});
      shuffled = true;
      shuffleAttempts++;
    }
    return { shuffled: shuffled };
  };

  /**
   * 步骤7: 结束玩家回合，执行敌人回合
   * @returns {{ alive:boolean }}
   */
  Battle.prototype.doEnemyTurn = function() {
    if (this.state === BattleState.WIN || this.state === BattleState.LOSE) {
      return { alive: this.hero.alive };
    }

    this.state = BattleState.ENEMY_TURN;

    for (var i = 0; i < this.enemies.length; i++) {
      var enemy = this.enemies[i];
      if (!enemy.alive) continue;

      enemy.gainTurnMana();

      var skill = enemy.pickSkill();
      if (skill) {
        enemy.useSkill(skill.index);
        this._resolveEffect(skill.effect, enemy, this.hero);
        this.onEvent('enemy_skill', { enemy: enemy, skill: skill });
      } else {
        var dmg = this.hero.takeDamage(enemy.atk);
        this.onEvent('enemy_attack', { enemy: enemy, damage: dmg });
      }

      enemy.tickTurn();
    }

    if (!this.hero.alive) {
      this.state = BattleState.LOSE;
      this.onEvent('battle_lose', {});
      return { alive: false };
    }

    this.hero.tickTurn();
    this.turn++;

    if (this.turn > this.maxTurns) {
      this.state = BattleState.LOSE;
      this.onEvent('battle_lose', {});
      return { alive: false };
    }

    this.state = BattleState.PLAYER_INPUT;
    this.onEvent('turn_start', { turn: this.turn });
    return { alive: true };
  };

  /* ============ 技能（保持同步） ============ */

  Battle.prototype.tryUseSkill = function(skillIndex) {
    if (this.state !== BattleState.PLAYER_INPUT) return false;
    if (!this.hero.canUseSkill(skillIndex)) return false;

    var skill = this.hero.useSkill(skillIndex);
    var target = null;
    for (var i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].alive) { target = this.enemies[i]; break; }
    }
    if (!target) target = this.enemies[0];
    this._resolveEffect(skill.effect, this.hero, target);
    this.onEvent('skill_used', { skill: skill, hero: this.hero });
    this._checkEnemyDeath();
    return true;
  };

  /* ============ 特殊宝石触发 ============ */

  Battle.prototype._triggerSpecial = function(trigger, allCells) {
    var r = trigger.r, c = trigger.c, special = trigger.special, type = trigger.type;

    switch (special) {
      case 'striped_h':
        for (var col = 0; col < this.board.cols; col++) {
          allCells[r + ',' + col] = true;
        }
        break;
      case 'striped_v':
        for (var row = 0; row < this.board.rows; row++) {
          allCells[row + ',' + c] = true;
        }
        break;
      case 'bomb':
        for (var dr = -1; dr <= 1; dr++) {
          for (var dc = -1; dc <= 1; dc++) {
            var nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < this.board.rows && nc >= 0 && nc < this.board.cols) {
              allCells[nr + ',' + nc] = true;
            }
          }
        }
        break;
      case 'color_bomb':
        var positions = this.board.findAllOfType(type);
        for (var pi = 0; pi < positions.length; pi++) {
          allCells[positions[pi].r + ',' + positions[pi].c] = true;
        }
        break;
    }
    this.onEvent('special_triggered', { special: special, r: r, c: c });
  };

  /* ============ 效果解析 ============ */

  Battle.prototype._resolveEffect = function(effect, caster, target) {
    if (!effect) return;

    switch (effect.type) {
      case 'damage': {
        var raw = caster.atk * (effect.multiplier || 1);
        var dmg = target.takeDamage(raw, effect.armorPierce || 0);
        if (effect.lifesteal) caster.heal(dmg * effect.lifesteal);
        this.onEvent('effect_damage', { target: target.name, damage: dmg });
        break;
      }
      case 'heal': {
        var amount = (effect.percentHP || 0) * caster.maxHP;
        caster.heal(amount);
        this.onEvent('effect_heal', { target: caster.name, amount: Math.round(amount) });
        break;
      }
      case 'buff': {
        var t = effect.target === 'self' ? caster : target;
        t.addBuff(effect.stat, effect.multiplier, effect.duration);
        this.onEvent('effect_buff', { target: t.name, stat: effect.stat, duration: effect.duration });
        break;
      }
      case 'debuff': {
        var t2 = effect.target === 'self' ? caster : target;
        t2.addBuff(effect.stat, effect.multiplier, effect.duration);
        this.onEvent('effect_debuff', { target: t2.name, stat: effect.stat, duration: effect.duration });
        break;
      }
      case 'damage_and_convert': {
        var raw2 = caster.atk * (effect.multiplier || 1);
        target.takeDamage(raw2);
        this.board.convertRandom(effect.convertCount, effect.convertTo);
        this.onEvent('effect_convert', { count: effect.convertCount, toType: effect.convertTo });
        this._repairBoard();
        break;
      }
      case 'damage_and_destroy': {
        var raw3 = caster.atk * (effect.multiplier || 1);
        target.takeDamage(raw3);
        this.board.destroyRandom(effect.destroyCount);
        this.onEvent('effect_destroy', { count: effect.destroyCount });
        this._repairBoard();
        break;
      }
      case 'damage_and_freeze': {
        var raw4 = caster.atk * (effect.multiplier || 1);
        target.takeDamage(raw4);
        this.frozen = effect.freezeTurns || 1;
        this.onEvent('effect_freeze', { turns: this.frozen });
        break;
      }
      case 'board_shuffle': {
        this.board.shuffle();
        this.onEvent('board_shuffle', {});
        this._repairBoard();
        break;
      }
      case 'convert': {
        this.board.convertRandom(effect.convertCount, effect.convertTo);
        this.onEvent('effect_convert', { count: effect.convertCount, toType: effect.convertTo });
        this._repairBoard();
        break;
      }
      case 'mana_burn': {
        if (target.burnMana) target.burnMana(effect.amount);
        this.onEvent('effect_mana_burn', { target: target.name, amount: effect.amount });
        break;
      }
    }
  };

  /* ============ 辅助 ============ */

  Battle.prototype._repairBoard = function() {
    var safety = 50;
    while (safety-- > 0) {
      var falls = M3.applyGravity(this.board);
      if (falls.length > 0) this.onEvent('gravity', { falls: falls });

      var matches = M3.findMatches(this.board);
      if (matches.length === 0) break;

      for (var mi = 0; mi < matches.length; mi++) {
        var m = matches[mi];
        var gemCfg = M3.GEM_TYPES[m.gemType];
        var manaType = gemCfg ? gemCfg.manaType : null;
        if (manaType === 'skull') {
          var skullTarget = null;
          for (var i = 0; i < this.enemies.length; i++) {
            if (this.enemies[i].alive) { skullTarget = this.enemies[i]; break; }
          }
          if (skullTarget) {
            var dmg = skullTarget.takeDamage(m.cells.length * M3.SKULL_DAMAGE_PER_GEM);
            this.onEvent('skull_damage', { target: skullTarget.name, damage: dmg });
          }
        } else if (manaType) {
          this.hero.addMana(manaType, m.manaBonus + m.cells.length);
        }
        for (var ci = 0; ci < m.cells.length; ci++) {
          this.board.remove(m.cells[ci].r, m.cells[ci].c);
        }
      }
      this.onEvent('match_resolved', { matches: matches, combo: 0, mana: {}, skullDamage: 0 });
      this._checkEnemyDeath();
    }
  };

  Battle.prototype._checkEnemyDeath = function() {
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive && e.hp <= 0 && !e._deathHandled) {
        e._deathHandled = true;
        for (var type in e.dropMana) {
          this.hero.addMana(type, e.dropMana[type]);
        }
        this.onEvent('enemy_died', { enemy: e });
      }
    }

    var allDead = true;
    for (var j = 0; j < this.enemies.length; j++) {
      if (this.enemies[j].alive) { allDead = false; break; }
    }
    if (allDead) {
      this.waveIndex++;
      if (this.waveIndex < this.levelCfg.waves.length) {
        this._spawnWave();
      } else {
        this.state = BattleState.WIN;
        this.onEvent('battle_win', {});
      }
    }
  };

  M3.Battle = Battle;
})();
