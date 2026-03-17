/**
 * Animator —— 宝石动画管理器
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  var SWAP_DURATION = 200;
  var FALL_DURATION = 300;
  var POP_DURATION = 200;

  function easeOutQuad(t) {
    return t * (2 - t);
  }

  function Animator(renderer) {
    this.renderer = renderer;
    this.active = [];
    this._rafId = 0;
    this._lastTime = 0;
    this._running = false;
  }

  Object.defineProperty(Animator.prototype, 'busy', {
    get: function() { return this.active.length > 0; }
  });

  Animator.prototype._ensureRunning = function() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    var self = this;
    requestAnimationFrame(function(t) { self._tick(t); });
  };

  Animator.prototype._tick = function(now) {
    if (!this._running) return;
    var dt = now - this._lastTime;
    this._lastTime = now;

    for (var i = 0; i < this.active.length; i++) {
      var anim = this.active[i];
      anim.elapsed += dt;
      var t = Math.min(1, anim.elapsed / anim.duration);
      var eased = easeOutQuad(t);
      anim.apply(eased, this.renderer.animOffsets);
    }

    var done = [];
    var remaining = [];
    for (var j = 0; j < this.active.length; j++) {
      if (this.active[j].elapsed >= this.active[j].duration) {
        done.push(this.active[j]);
      } else {
        remaining.push(this.active[j]);
      }
    }
    this.active = remaining;

    for (var k = 0; k < done.length; k++) {
      done[k].cleanup(this.renderer.animOffsets);
      if (done[k].onDone) done[k].onDone();
    }

    if (this.active.length > 0) {
      var self = this;
      this._rafId = requestAnimationFrame(function(t2) { self._tick(t2); });
    } else {
      this._running = false;
    }
  };

  Animator.prototype.animateSwap = function(gemA, gemB, cellSize, gap) {
    var self = this;
    return new Promise(function(resolve) {
      var step = cellSize + gap;
      var dxA = (gemB.col - gemA.col) * step;
      var dyA = (gemB.row - gemA.row) * step;

      self.active.push({
        elapsed: 0,
        duration: SWAP_DURATION,
        apply: function(t, offsets) {
          offsets.set(gemA.id, { dx: dxA * t, dy: dyA * t, scale: 1, alpha: 1 });
          offsets.set(gemB.id, { dx: -dxA * t, dy: -dyA * t, scale: 1, alpha: 1 });
        },
        cleanup: function(offsets) {
          offsets.delete(gemA.id);
          offsets.delete(gemB.id);
        },
        onDone: resolve,
      });

      self._ensureRunning();
    });
  };

  Animator.prototype.animatePop = function(gemIds) {
    var self = this;
    return new Promise(function(resolve) {
      var count = gemIds.length;
      if (count === 0) { resolve(); return; }

      for (var i = 0; i < gemIds.length; i++) {
        (function(id) {
          self.active.push({
            elapsed: 0,
            duration: POP_DURATION,
            apply: function(t, offsets) {
              offsets.set(id, { dx: 0, dy: 0, scale: 1 + t * 0.3, alpha: 1 - t });
            },
            cleanup: function(offsets) {
              offsets.delete(id);
            },
            onDone: function() {
              count--;
              if (count === 0) resolve();
            },
          });
        })(gemIds[i]);
      }

      self._ensureRunning();
    });
  };

  Animator.prototype.animateFall = function(falls, cellSize, gap) {
    var self = this;
    return new Promise(function(resolve) {
      var count = falls.length;
      if (count === 0) { resolve(); return; }

      var step = cellSize + gap;

      for (var i = 0; i < falls.length; i++) {
        (function(f) {
          var dist = (f.toRow - f.fromRow) * step;

          self.active.push({
            elapsed: 0,
            duration: FALL_DURATION,
            apply: function(t, offsets) {
              offsets.set(f.id, { dx: 0, dy: -dist * (1 - t), scale: 1, alpha: 1 });
            },
            cleanup: function(offsets) {
              offsets.delete(f.id);
            },
            onDone: function() {
              count--;
              if (count === 0) resolve();
            },
          });
        })(falls[i]);
      }

      self._ensureRunning();
    });
  };

  M3.Animator = Animator;
})();
