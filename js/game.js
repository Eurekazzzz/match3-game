/**
 * Game —— 游戏总控制器（带动画的异步流程）
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  var MANA_DISPLAY_MAP = {
    red:    { label: '红', color: '#e63946' },
    blue:   { label: '蓝', color: '#457b9d' },
    green:  { label: '绿', color: '#2a9d8f' },
    yellow: { label: '黄', color: '#e9c46a' },
    purple: { label: '紫', color: '#9b5de5' }
  };

  var GEM_COLORS = ['#e63946', '#457b9d', '#2a9d8f', '#e9c46a', '#9b5de5', '#adb5bd'];

  function Game() {
    this.dom = {
      canvas:       document.getElementById('board-canvas'),
      heroSelectGrid: document.getElementById('hero-select-grid'),
      levelSelect:  document.getElementById('level-select'),
      startBtn:     document.getElementById('start-btn'),
      battleUI:     document.getElementById('battle-ui'),
      menuUI:       document.getElementById('menu-ui'),
      resultUI:     document.getElementById('result-ui'),
      resultTitle:  document.getElementById('result-title'),
      resultScore:  document.getElementById('result-score'),
      restartBtn:   document.getElementById('restart-btn'),
      heroName:     document.getElementById('hero-name'),
      heroHP:       document.getElementById('hero-hp'),
      heroHPBar:    document.getElementById('hero-hp-bar'),
      manaDisplay:  document.getElementById('mana-display'),
      skillList:    document.getElementById('skill-list'),
      enemyPanel:   document.getElementById('enemy-panel'),
      comboDisplay: document.getElementById('combo-display'),
      turnDisplay:  document.getElementById('turn-display'),
      logPanel:     document.getElementById('log-panel'),
    };

    this.battle = null;
    this.renderer = null;
    this.animator = null;
    this.input = null;
    this._rafId = 0;
    this._animating = false;
    this._selectedHeroId = M3.HEROES.length > 0 ? M3.HEROES[0].id : '';

    this._populateSelects();
    this._bindEvents();
  }

  /* ---------- 初始化 ---------- */

  Game.prototype._populateSelects = function() {
    var self = this;
    var grid = this.dom.heroSelectGrid;
    grid.innerHTML = '';

    for (var i = 0; i < M3.HEROES.length; i++) {
      (function(hero) {
        var card = document.createElement('div');
        card.className = 'hero-card';
        if (hero.id === self._selectedHeroId) card.classList.add('selected');
        card.dataset.heroId = hero.id;

        // Portrait canvas
        var portraitCanvas = M3.Sprites.renderHeroPortrait(hero.id);
        if (portraitCanvas) {
          var clone = document.createElement('canvas');
          clone.width = portraitCanvas.width;
          clone.height = portraitCanvas.height;
          clone.getContext('2d').drawImage(portraitCanvas, 0, 0);
          card.appendChild(clone);
        }

        // Name
        var nameEl = document.createElement('div');
        nameEl.className = 'hero-card-name';
        nameEl.textContent = hero.name;
        card.appendChild(nameEl);

        // Tooltip
        var tooltip = document.createElement('div');
        tooltip.className = 'hero-tooltip';

        var ttName = document.createElement('div');
        ttName.className = 'tt-name';
        ttName.textContent = hero.name;
        tooltip.appendChild(ttName);

        var ttDesc = document.createElement('div');
        ttDesc.className = 'tt-desc';
        ttDesc.textContent = hero.description;
        tooltip.appendChild(ttDesc);

        // Primary gem colors
        if (hero.primaryGems && hero.primaryGems.length > 0) {
          var ttGems = document.createElement('div');
          ttGems.className = 'tt-gems';
          for (var g = 0; g < hero.primaryGems.length; g++) {
            var gemDiv = document.createElement('div');
            gemDiv.className = 'tt-gem';
            gemDiv.style.background = GEM_COLORS[hero.primaryGems[g]] || '#888';
            ttGems.appendChild(gemDiv);
          }
          tooltip.appendChild(ttGems);
        }

        // Skills
        if (hero.skills && hero.skills.length > 0) {
          var ttSkills = document.createElement('div');
          ttSkills.className = 'tt-skills';
          for (var s = 0; s < hero.skills.length; s++) {
            var skill = hero.skills[s];
            var ttSkill = document.createElement('div');
            ttSkill.className = 'tt-skill';

            var skillNameSpan = document.createElement('span');
            skillNameSpan.className = 'tt-skill-name';
            skillNameSpan.textContent = skill.name;
            ttSkill.appendChild(skillNameSpan);

            // Mana cost
            if (skill.manaCost) {
              var costSpan = document.createElement('span');
              costSpan.className = 'tt-mana-cost';
              costSpan.innerHTML = ' ';
              var manaKeys = Object.keys(skill.manaCost);
              for (var m = 0; m < manaKeys.length; m++) {
                var mType = manaKeys[m];
                var mVal = skill.manaCost[mType];
                var info = MANA_DISPLAY_MAP[mType];
                if (info) {
                  costSpan.innerHTML += '<span style="color:' + info.color + '">' + info.label + mVal + '</span> ';
                }
              }
              ttSkill.appendChild(costSpan);
            }

            ttSkills.appendChild(ttSkill);
          }
          tooltip.appendChild(ttSkills);
        }

        // Lore
        if (hero.lore) {
          var ttLore = document.createElement('div');
          ttLore.className = 'tt-lore';
          ttLore.textContent = hero.lore;
          tooltip.appendChild(ttLore);
        }

        card.appendChild(tooltip);

        // Click to select
        card.addEventListener('click', function() {
          var cards = grid.querySelectorAll('.hero-card');
          for (var c = 0; c < cards.length; c++) {
            cards[c].classList.remove('selected');
          }
          card.classList.add('selected');
          self._selectedHeroId = hero.id;
        });

        grid.appendChild(card);
      })(M3.HEROES[i]);
    }

    for (var j = 0; j < M3.LEVELS.length; j++) {
      var l = M3.LEVELS[j];
      var opt2 = document.createElement('option');
      opt2.value = l.id;
      opt2.textContent = '第 ' + l.id + ' 关：' + l.name + '（' + l.maxTurns + '回合）';
      this.dom.levelSelect.appendChild(opt2);
    }
  };

  Game.prototype._bindEvents = function() {
    var self = this;
    this.dom.startBtn.addEventListener('click', function() { self._startBattle(); });
    this.dom.restartBtn.addEventListener('click', function() { self._showMenu(); });
  };

  /* ---------- 战斗生命周期 ---------- */

  Game.prototype._startBattle = function() {
    var heroId = this._selectedHeroId;
    var levelId = Number(this.dom.levelSelect.value);

    var self = this;
    this.battle = new M3.Battle(heroId, levelId, function(type, data) { self._onBattleEvent(type, data); });

    if (this.input) this.input.dispose();

    var board = this.battle.board;
    this.renderer = new M3.Renderer(this.dom.canvas, board.rows, board.cols);
    this.animator = new M3.Animator(this.renderer);
    this.input = new M3.InputManager(this.dom.canvas, this.renderer, function(r1, c1, r2, c2) {
      self._handleSwap(r1, c1, r2, c2);
    });

    this.dom.menuUI.classList.add('hidden');
    this.dom.resultUI.classList.add('hidden');
    this.dom.battleUI.classList.remove('hidden');

    this._buildSkillButtons();
    this.dom.logPanel.innerHTML = '';
    this.dom.comboDisplay.textContent = '';
    this.dom.turnDisplay.textContent = '剩余回合: ' + this.battle.maxTurns;
    this._animating = false;

    this._startRenderLoop();
    this._updateHUD();
    this._log('战斗开始！选择了 ' + this.battle.hero.name);

    if (M3.Sound) M3.Sound.play('click');
  };

  Game.prototype._showMenu = function() {
    cancelAnimationFrame(this._rafId);
    if (this.input) { this.input.dispose(); this.input = null; }
    this.battle = null;
    this._animating = false;
    this.dom.battleUI.classList.add('hidden');
    this.dom.resultUI.classList.add('hidden');
    this.dom.menuUI.classList.remove('hidden');
  };

  /* ---------- 渲染循环 ---------- */

  Game.prototype._startRenderLoop = function() {
    var self = this;
    var loop = function() {
      if (!self.battle) return;
      self.renderer.draw(self.battle.board);
      self._rafId = requestAnimationFrame(loop);
    };
    loop();
  };

  /* ---------- 交换处理（带动画） ---------- */

  Game.prototype._handleSwap = function(r1, c1, r2, c2) {
    if (this._animating) return;
    if (!this.battle || this.battle.state !== M3.BattleState.PLAYER_INPUT) return;

    var self = this;
    var board = this.battle.board;
    var gemA = board.get(r1, c1);
    var gemB = board.get(r2, c2);
    if (!gemA || !gemB) return;

    this._animating = true;
    if (this.input) this.input.enabled = false;

    // 动画: 交换宝石
    var cs = this.renderer.cellSize;
    var gap = this.renderer.gap;

    this.animator.animateSwap(gemA, gemB, cs, gap)
      .then(function() {
        // 数据层交换 + 检查匹配
        var result = self.battle.beginSwap(r1, c1, r2, c2);

        if (!result.valid) {
          // 无效: 视觉上已经交换了，需要换回来
          if (M3.Sound) M3.Sound.play('invalid');
          var gA = board.get(r1, c1);
          var gB = board.get(r2, c2);
          if (gA && gB) {
            return self.animator.animateSwap(gA, gB, cs, gap).then(function() { return null; });
          }
          return null;
        }

        if (result.frozen) {
          // 冻结: 消耗回合
          self.battle.doEnemyTurn();
          self._updateHUD();
          return null;
        }

        if (M3.Sound) M3.Sound.play('swap');
        return result.matches;
      })
      .then(function processChain(matches) {
        if (!matches || matches.length === 0 || !self.battle) {
          // 连锁结束
          if (self.battle && self.battle.state === M3.BattleState.ANIMATING) {
            // 检查洗牌
            var chainResult = self.battle.afterChain();

            // 洗牌后可能产生匹配
            if (chainResult.shuffled) {
              var postMatches = self.battle.findMatches();
              if (postMatches.length > 0) {
                return processChain(postMatches);
              }
            }

            // 敌人回合
            if (self.battle.state !== M3.BattleState.WIN && self.battle.state !== M3.BattleState.LOSE) {
              self.battle.doEnemyTurn();
            }
          }
          self._updateHUD();
          self._animating = false;
          if (self.input && self.battle) {
            self.input.enabled = self.battle.state === M3.BattleState.PLAYER_INPUT;
          }
          return;
        }

        // 处理匹配
        var resolved = self.battle.resolveMatches(matches);
        self._updateHUD();

        if (resolved.combo > 1 && M3.Sound) M3.Sound.play('combo', { combo: resolved.combo });
        else if (M3.Sound) M3.Sound.play('match');

        // 动画: 消除（缩放+淡出）
        return self.animator.animatePop(resolved.gemIds)
          .then(function() {
            // 实际移除宝石
            self.battle.removeGems(resolved.cellKeys);

            // 重力下落
            var falls = self.battle.doGravity();

            if (M3.Sound && falls.length > 0) M3.Sound.play('fall');

            // 动画: 下落
            return self.animator.animateFall(falls, self.renderer.cellSize, self.renderer.gap);
          })
          .then(function() {
            // 查找新匹配（连锁）
            var newMatches = self.battle.findMatches();
            return processChain(newMatches);
          });
      });
  };

  /* ---------- 技能 ---------- */

  Game.prototype._buildSkillButtons = function() {
    this.dom.skillList.innerHTML = '';
    var self = this;
    for (var i = 0; i < this.battle.hero.skills.length; i++) {
      (function(idx) {
        var skill = self.battle.hero.skills[idx];
        var btn = document.createElement('button');
        btn.className = 'skill-btn';
        btn.dataset.index = idx;

        // Skill name
        var nameEl = document.createElement('div');
        nameEl.className = 'skill-name';
        nameEl.textContent = skill.name;
        btn.appendChild(nameEl);

        // Mana cost row
        if (skill.manaCost) {
          var costRow = document.createElement('div');
          costRow.className = 'skill-cost';
          var keys = Object.keys(skill.manaCost);
          for (var m = 0; m < keys.length; m++) {
            var mType = keys[m];
            var mVal = skill.manaCost[mType];
            var info = MANA_DISPLAY_MAP[mType];
            if (info) {
              var item = document.createElement('span');
              item.className = 'skill-cost-item';
              item.dataset.manaType = mType;
              item.dataset.manaNeeded = mVal;
              item.innerHTML = '<span class="mana-dot" style="background:' + info.color + '"></span>' +
                '<span class="mana-val">0/' + mVal + '</span>';
              costRow.appendChild(item);
            }
          }
          btn.appendChild(costRow);
        }

        // Cooldown display
        var cdEl = document.createElement('div');
        cdEl.className = 'skill-cd';
        btn.appendChild(cdEl);

        // Description
        var descEl = document.createElement('div');
        descEl.className = 'skill-desc';
        descEl.textContent = skill.description;
        btn.appendChild(descEl);

        btn.addEventListener('click', function() {
          if (self._animating) return;
          self.battle.tryUseSkill(idx);
          self._updateHUD();
          if (M3.Sound) M3.Sound.play('skill');
        });
        self.dom.skillList.appendChild(btn);
      })(i);
    }
  };

  /* ---------- 战斗事件回调 ---------- */

  Game.prototype._onBattleEvent = function(type, data) {
    switch (type) {
      case 'wave_start':
        this._log('--- 第 ' + data.wave + ' 波敌人 ---');
        this._updateHUD();
        break;
      case 'swap':
        break;
      case 'invalid_swap':
        this._log('无效交换');
        break;
      case 'match_resolved':
        if (data.combo > 1) {
          this._log(data.combo + ' 连击！');
          this.dom.comboDisplay.textContent = data.combo + 'x 连击';
          this.dom.comboDisplay.classList.add('flash');
          var combo = this.dom.comboDisplay;
          setTimeout(function() { combo.classList.remove('flash'); }, 500);
        } else {
          this.dom.comboDisplay.textContent = '';
        }
        break;
      case 'skull_damage':
        this._log('骷髅石对 ' + data.target + ' 造成 ' + data.damage + ' 伤害');
        break;
      case 'special_created':
        this._log('生成特殊宝石：' + data.special);
        if (M3.Sound) M3.Sound.play('special');
        break;
      case 'special_triggered':
        this._log('触发特殊效果：' + data.special + '！');
        if (M3.Sound) M3.Sound.play('explosion');
        break;
      case 'board_shuffle':
        this._log('棋盘洗牌！');
        break;
      case 'enemy_attack':
        this._log(data.enemy.name + ' 攻击，造成 ' + data.damage + ' 伤害');
        if (M3.Sound) M3.Sound.play('player_hit');
        this._updateHUD();
        break;
      case 'enemy_skill':
        this._log(data.enemy.name + ' 使用 ' + data.skill.name + '！');
        if (M3.Sound) M3.Sound.play('enemy_hit');
        this._updateHUD();
        break;
      case 'enemy_died':
        this._log(data.enemy.name + ' 被击败！');
        this._updateHUD();
        break;
      case 'skill_used':
        this._log('使用技能：' + data.skill.name);
        break;
      case 'effect_damage':
        this._log('对 ' + data.target + ' 造成 ' + data.damage + ' 伤害');
        break;
      case 'effect_heal':
        this._log(data.target + ' 恢复 ' + data.amount + ' 生命');
        break;
      case 'effect_buff':
      case 'effect_debuff':
        this._log(data.target + ' ' + data.stat + ' 变化，持续 ' + data.duration + ' 回合');
        break;
      case 'effect_freeze':
        this._log('棋盘冻结 ' + data.turns + ' 回合！');
        break;
      case 'effect_mana_burn':
        this._log(data.target + ' 法力被燃烧 ' + data.amount + ' 点');
        break;
      case 'frozen':
        this._log('冻结中！剩余 ' + data.remaining + ' 回合');
        break;
      case 'turn_start':
        this.dom.turnDisplay.textContent = '剩余回合: ' + (this.battle.maxTurns - data.turn + 1);
        break;
      case 'battle_win':
        this._showResult(true);
        if (M3.Sound) M3.Sound.play('win');
        break;
      case 'battle_lose':
        this._showResult(false);
        if (M3.Sound) M3.Sound.play('lose');
        break;
    }
  };

  /* ---------- HUD ---------- */

  Game.prototype._updateHUD = function() {
    if (!this.battle) return;
    var hero = this.battle.hero;

    this.dom.heroName.textContent = hero.name;
    this.dom.heroHP.textContent = Math.ceil(hero.hp) + ' / ' + hero.maxHP;
    this.dom.heroHPBar.style.width = (hero.hp / hero.maxHP * 100) + '%';
    this.dom.turnDisplay.textContent = '剩余回合: ' + (this.battle.maxTurns - this.battle.turn + 1);

    this.dom.manaDisplay.innerHTML = '';
    var manaKeys = Object.keys(hero.mana);
    for (var i = 0; i < manaKeys.length; i++) {
      var type = manaKeys[i];
      var val = hero.mana[type];
      var gem = null;
      for (var g = 0; g < M3.GEM_TYPES.length; g++) {
        if (M3.GEM_TYPES[g].manaType === type) { gem = M3.GEM_TYPES[g]; break; }
      }
      if (!gem || type === 'skull') continue;
      var span = document.createElement('span');
      span.className = 'mana-item';
      span.style.color = gem.color;
      span.textContent = gem.name.charAt(0) + val;
      this.dom.manaDisplay.appendChild(span);
    }

    var isPlayerTurn = this.battle.state === M3.BattleState.PLAYER_INPUT;
    var btns = this.dom.skillList.querySelectorAll('.skill-btn');
    for (var b = 0; b < btns.length; b++) {
      var idx = Number(btns[b].dataset.index);
      var canUse = isPlayerTurn && !this._animating && hero.canUseSkill(idx);
      btns[b].disabled = !canUse;
      var skill = hero.skills[idx];

      // Update cooldown display
      var cdEl = btns[b].querySelector('.skill-cd');
      if (cdEl) {
        if (skill.currentCD > 0) {
          cdEl.textContent = '冷却: ' + skill.currentCD + '回合';
          cdEl.style.display = '';
          btns[b].classList.add('on-cd');
        } else {
          cdEl.textContent = '';
          cdEl.style.display = 'none';
          btns[b].classList.remove('on-cd');
        }
      }

      // Update each mana cost item with current/needed
      var costItems = btns[b].querySelectorAll('.skill-cost-item');
      for (var ci = 0; ci < costItems.length; ci++) {
        var mType = costItems[ci].dataset.manaType;
        var needed = Number(costItems[ci].dataset.manaNeeded);
        var have = hero.mana[mType] || 0;
        var valEl = costItems[ci].querySelector('.mana-val');
        if (valEl) {
          valEl.textContent = have + '/' + needed;
        }
        if (have >= needed) {
          costItems[ci].classList.add('enough');
          costItems[ci].classList.remove('not-enough');
        } else {
          costItems[ci].classList.add('not-enough');
          costItems[ci].classList.remove('enough');
        }
      }
    }

    this.dom.enemyPanel.innerHTML = '';
    for (var e = 0; e < this.battle.enemies.length; e++) {
      var enemy = this.battle.enemies[e];
      var div = document.createElement('div');
      div.className = 'enemy-card' + (enemy.alive ? '' : ' dead');
      div.innerHTML =
        '<div class="enemy-name" style="color:' + enemy.color + '">' + enemy.name + '</div>' +
        '<div class="enemy-hp-bar-bg">' +
          '<div class="enemy-hp-bar-fill" style="width:' + (enemy.hp / enemy.maxHP * 100) + '%;background:' + enemy.color + '"></div>' +
        '</div>' +
        '<div class="enemy-hp-text">' + Math.ceil(enemy.hp) + ' / ' + enemy.maxHP + '</div>';
      this.dom.enemyPanel.appendChild(div);
    }

    if (this.input) {
      this.input.enabled = isPlayerTurn && !this._animating;
    }
  };

  Game.prototype._log = function(msg) {
    var el = this.dom.logPanel;
    var line = document.createElement('div');
    line.className = 'log-line';
    line.textContent = msg;
    el.appendChild(line);
    el.scrollTop = el.scrollHeight;
    while (el.children.length > 50) el.removeChild(el.firstChild);
  };

  Game.prototype._showResult = function(win) {
    cancelAnimationFrame(this._rafId);
    this.dom.battleUI.classList.add('hidden');
    this.dom.resultUI.classList.remove('hidden');

    if (win) {
      this.dom.resultTitle.textContent = '胜利！';
      this.dom.resultTitle.style.color = '#44cc44';
      this.dom.resultScore.innerHTML = '在回合限制内击败了所有敌人！<br>使用回合: ' + (this.battle.turn - 1) + ' / ' + this.battle.maxTurns;
    } else {
      var heroDead = !this.battle.hero.alive;
      this.dom.resultTitle.textContent = heroDead ? '英雄阵亡...' : '回合耗尽...';
      this.dom.resultTitle.style.color = '#e63946';
      this.dom.resultScore.textContent = '使用回合: ' + (this.battle.turn - 1) + ' / ' + this.battle.maxTurns;
    }
  };

  M3.Game = Game;
})();
