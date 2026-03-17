/**
 * Board —— 棋盘数据层
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  var _nextId = 0;
  function uid() { return 'g' + (_nextId++); }

  function Board(opts) {
    opts = opts || {};
    this.rows = opts.rows || M3.DEFAULT_BOARD.rows;
    this.cols = opts.cols || M3.DEFAULT_BOARD.cols;
    this.gemPool = opts.gemPool || M3.DEFAULT_GEM_POOL;
    this.grid = [];
    this._fill();
  }

  Board.prototype._fill = function() {
    this.grid = [];
    for (var r = 0; r < this.rows; r++) {
      this.grid[r] = [];
      for (var c = 0; c < this.cols; c++) {
        this.grid[r][c] = this._randomGemNoMatch(r, c);
      }
    }
  };

  Board.prototype._randomGemNoMatch = function(row, col) {
    var pool = this.gemPool.slice();
    if (col >= 2) {
      var a = this.grid[row][col - 1];
      var b = this.grid[row][col - 2];
      if (a && b && a.type === b.type) {
        var idx = pool.indexOf(a.type);
        if (idx !== -1) pool.splice(idx, 1);
      }
    }
    if (row >= 2) {
      var a2 = this.grid[row - 1] ? this.grid[row - 1][col] : null;
      var b2 = this.grid[row - 2] ? this.grid[row - 2][col] : null;
      if (a2 && b2 && a2.type === b2.type) {
        var idx2 = pool.indexOf(a2.type);
        if (idx2 !== -1) pool.splice(idx2, 1);
      }
    }
    var finalPool = pool.length > 0 ? pool : this.gemPool;
    var type = finalPool[Math.floor(Math.random() * finalPool.length)];
    return { type: type, special: null, row: row, col: col, id: uid() };
  };

  Board.prototype.get = function(r, c) {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return null;
    return this.grid[r][c];
  };

  Board.prototype.set = function(r, c, gem) {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return;
    this.grid[r][c] = gem;
    if (gem) { gem.row = r; gem.col = c; }
  };

  Board.prototype.swap = function(r1, c1, r2, c2) {
    var a = this.get(r1, c1);
    var b = this.get(r2, c2);
    this.set(r1, c1, b);
    this.set(r2, c2, a);
  };

  Board.prototype.isAdjacent = function(r1, c1, r2, c2) {
    return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
  };

  Board.prototype.remove = function(r, c) {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return;
    this.grid[r][c] = null;
  };

  Board.prototype.spawn = function(r, c) {
    var type = this.gemPool[Math.floor(Math.random() * this.gemPool.length)];
    var gem = { type: type, special: null, row: r, col: c, id: uid() };
    this.grid[r][c] = gem;
    return gem;
  };

  Board.prototype.setSpecial = function(r, c, specialId) {
    var gem = this.get(r, c);
    if (gem) gem.special = specialId;
  };

  Board.prototype.shuffle = function() {
    var gems = [];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        if (this.grid[r][c]) gems.push(this.grid[r][c]);
      }
    }
    for (var i = gems.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = gems[i]; gems[i] = gems[j]; gems[j] = tmp;
    }
    var idx = 0;
    for (var r2 = 0; r2 < this.rows; r2++) {
      for (var c2 = 0; c2 < this.cols; c2++) {
        if (this.grid[r2][c2]) {
          this.set(r2, c2, gems[idx++]);
        }
      }
    }
  };

  Board.prototype.convertRandom = function(count, toType) {
    var candidates = [];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var g = this.grid[r][c];
        if (g && g.type !== toType) candidates.push(g);
      }
    }
    for (var i = candidates.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = candidates[i]; candidates[i] = candidates[j]; candidates[j] = tmp;
    }
    var converted = [];
    for (var k = 0; k < Math.min(count, candidates.length); k++) {
      candidates[k].type = toType;
      candidates[k].special = null;
      converted.push({ row: candidates[k].row, col: candidates[k].col });
    }
    return converted;
  };

  Board.prototype.destroyRandom = function(count) {
    var candidates = [];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        if (this.grid[r][c]) candidates.push({ r: r, c: c });
      }
    }
    for (var i = candidates.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = candidates[i]; candidates[i] = candidates[j]; candidates[j] = tmp;
    }
    var destroyed = [];
    for (var k = 0; k < Math.min(count, candidates.length); k++) {
      this.remove(candidates[k].r, candidates[k].c);
      destroyed.push(candidates[k]);
    }
    return destroyed;
  };

  Board.prototype.findAllOfType = function(type) {
    var result = [];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var g = this.grid[r][c];
        if (g && g.type === type) result.push({ r: r, c: c });
      }
    }
    return result;
  };

  M3.Board = Board;
})();
