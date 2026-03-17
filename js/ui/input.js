/**
 * Input —— 用户输入管理
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  function InputManager(canvas, renderer, onSwap) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.onSwap = onSwap;
    this.selected = null;
    this.enabled = true;
    this._dragging = false;
    this._dragStart = null;

    var self = this;
    this._onDownBound = function(e) { self._onDown(e); };
    this._onMoveBound = function(e) { self._onMove(e); };
    this._onUpBound = function(e) { self._onUp(e); };
    canvas.addEventListener('pointerdown', this._onDownBound);
    canvas.addEventListener('pointermove', this._onMoveBound);
    canvas.addEventListener('pointerup', this._onUpBound);
  }

  InputManager.prototype.dispose = function() {
    this.canvas.removeEventListener('pointerdown', this._onDownBound);
    this.canvas.removeEventListener('pointermove', this._onMoveBound);
    this.canvas.removeEventListener('pointerup', this._onUpBound);
  };

  InputManager.prototype._getCell = function(e) {
    var rect = this.canvas.getBoundingClientRect();
    var scaleX = this.canvas.width / rect.width;
    var scaleY = this.canvas.height / rect.height;
    var px = (e.clientX - rect.left) * scaleX;
    var py = (e.clientY - rect.top) * scaleY;
    return this.renderer.pixelToCell(px, py);
  };

  InputManager.prototype._onDown = function(e) {
    if (!this.enabled) return;
    var cell = this._getCell(e);
    if (!cell) return;

    this._dragging = true;
    this._dragStart = cell;

    if (this.selected) {
      var s = this.selected;
      if (Math.abs(s.r - cell.r) + Math.abs(s.c - cell.c) === 1) {
        this.onSwap(s.r, s.c, cell.r, cell.c);
        this.selected = null;
        this.renderer.selected = null;
        this._dragging = false;
        return;
      }
    }

    this.selected = cell;
    this.renderer.selected = cell;
  };

  InputManager.prototype._onMove = function(e) {
    if (!this._dragging || !this._dragStart || !this.enabled) return;
    var cell = this._getCell(e);
    if (!cell) return;

    var s = this._dragStart;
    if (s.r === cell.r && s.c === cell.c) return;

    var dr = cell.r - s.r;
    var dc = cell.c - s.c;
    var tr, tc;
    if (Math.abs(dr) >= Math.abs(dc)) {
      tr = s.r + (dr > 0 ? 1 : -1);
      tc = s.c;
    } else {
      tr = s.r;
      tc = s.c + (dc > 0 ? 1 : -1);
    }

    this._dragging = false;
    this.selected = null;
    this.renderer.selected = null;
    this.onSwap(s.r, s.c, tr, tc);
  };

  InputManager.prototype._onUp = function() {
    this._dragging = false;
    this._dragStart = null;
  };

  M3.InputManager = InputManager;
})();
