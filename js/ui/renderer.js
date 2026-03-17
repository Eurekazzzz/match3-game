/**
 * Renderer —— Canvas 渲染器（像素风）
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  var CELL_SIZE = 64;
  var CELL_GAP = 4;
  var BOARD_PADDING = 20;
  var GEM_DRAW_SIZE = 48; // 宝石绘制尺寸

  function Renderer(canvas, rows, cols) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rows = rows;
    this.cols = cols;

    this.cellSize = CELL_SIZE;
    this.gap = CELL_GAP;
    this.padding = BOARD_PADDING;

    this.boardWidth = cols * (CELL_SIZE + CELL_GAP) - CELL_GAP;
    this.boardHeight = rows * (CELL_SIZE + CELL_GAP) - CELL_GAP;

    canvas.width = this.boardWidth + BOARD_PADDING * 2;
    canvas.height = this.boardHeight + BOARD_PADDING * 2;

    // 像素风: 禁用抗锯齿
    this.ctx.imageSmoothingEnabled = false;

    this.animOffsets = new Map();
    this.selected = null;

    // 初始化精灵
    if (M3.Sprites) M3.Sprites.init();

    // 背景缓存
    this._bgCanvas = null;
    this._buildBg();
  }

  Object.defineProperty(Renderer.prototype, 'boardX', {
    get: function() { return this.padding; }
  });
  Object.defineProperty(Renderer.prototype, 'boardY', {
    get: function() { return this.padding; }
  });

  Renderer.prototype._buildBg = function() {
    var c = document.createElement('canvas');
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // 半透明深绿底色（让视差背景透出）
    ctx.fillStyle = 'rgba(8, 20, 8, 0.85)';
    ctx.fillRect(0, 0, c.width, c.height);

    // 棋盘外框
    var bx = this.boardX - 4;
    var by = this.boardY - 4;
    var bw = this.boardWidth + 8;
    var bh = this.boardHeight + 8;
    ctx.strokeStyle = '#4a6a3a';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    // 棋盘格子 - 森林主题色
    for (var r = 0; r < this.rows; r++) {
      for (var col = 0; col < this.cols; col++) {
        var center = this.cellCenter(r, col);
        var half = this.cellSize / 2;
        ctx.fillStyle = (r + col) % 2 === 0 ? 'rgba(15, 30, 15, 0.9)' : 'rgba(20, 38, 20, 0.9)';
        ctx.fillRect(center.x - half, center.y - half, this.cellSize, this.cellSize);
        ctx.strokeStyle = 'rgba(50, 80, 40, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(center.x - half + 0.5, center.y - half + 0.5, this.cellSize - 1, this.cellSize - 1);
      }
    }

    this._bgCanvas = c;
  };

  Renderer.prototype.cellCenter = function(r, c) {
    return {
      x: this.boardX + c * (this.cellSize + this.gap) + this.cellSize / 2,
      y: this.boardY + r * (this.cellSize + this.gap) + this.cellSize / 2,
    };
  };

  Renderer.prototype.pixelToCell = function(px, py) {
    var bx = px - this.boardX;
    var by = py - this.boardY;
    var c = Math.floor(bx / (this.cellSize + this.gap));
    var r = Math.floor(by / (this.cellSize + this.gap));
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return null;
    var localX = bx - c * (this.cellSize + this.gap);
    var localY = by - r * (this.cellSize + this.gap);
    if (localX > this.cellSize || localY > this.cellSize) return null;
    return { r: r, c: c };
  };

  Renderer.prototype.draw = function(board) {
    var ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // 绘制缓存的背景
    if (this._bgCanvas) {
      ctx.drawImage(this._bgCanvas, 0, 0);
    } else {
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.fillStyle = '#0a0a15';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // 选中高亮
    if (this.selected) {
      var sel = this.cellCenter(this.selected.r, this.selected.c);
      var half = this.cellSize / 2;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.strokeRect(sel.x - half + 1, sel.y - half + 1, this.cellSize - 2, this.cellSize - 2);
      // 像素风选中光效
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(sel.x - half, sel.y - half, this.cellSize, this.cellSize);
    }

    // 宝石
    for (var r = 0; r < board.rows; r++) {
      for (var c = 0; c < board.cols; c++) {
        var gem = board.get(r, c);
        if (!gem) continue;
        this._drawGem(gem, r, c);
      }
    }
  };

  Renderer.prototype._drawGem = function(gem, r, c) {
    var ctx = this.ctx;
    var center = this.cellCenter(r, c);

    var anim = this.animOffsets.get(gem.id) || { dx: 0, dy: 0, scale: 1, alpha: 1 };
    var px = center.x + anim.dx;
    var py = center.y + anim.dy;
    var scale = anim.scale;
    var alpha = anim.alpha;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;

    var drawSize = GEM_DRAW_SIZE * scale;
    var halfDraw = drawSize / 2;

    // 使用像素精灵
    var sprite = M3.Sprites ? M3.Sprites.getGem(gem.type) : null;
    if (sprite) {
      ctx.drawImage(sprite, px - halfDraw, py - halfDraw, drawSize, drawSize);

      // 特殊宝石叠加层
      if (gem.special) {
        var overlay = M3.Sprites.getSpecial(gem.special);
        if (overlay) {
          ctx.drawImage(overlay, px - halfDraw, py - halfDraw, drawSize, drawSize);
        }
      }
    } else {
      // 降级: 用圆形绘制
      var cfg = M3.GEM_TYPES[gem.type];
      if (!cfg) { ctx.restore(); return; }
      var gemR = GEM_DRAW_SIZE * 0.4 * scale;
      ctx.beginPath();
      ctx.arc(px, py, gemR, 0, Math.PI * 2);
      ctx.fillStyle = cfg.color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - gemR * 0.25, py - gemR * 0.25, gemR * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fill();
    }

    ctx.restore();
  };

  M3.Renderer = Renderer;
})();
