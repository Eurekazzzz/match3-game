(function() {
  var M3 = window.M3 = window.M3 || {};

  // ── helpers ──────────────────────────────────────────────────────────
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function parseHex(hex) {
    hex = hex.replace('#', '');
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16)
    };
  }

  function lerpColor(hex1, hex2, t) {
    var a = parseHex(hex1), b = parseHex(hex2);
    var r = Math.round(lerp(a.r, b.r, t));
    var g = Math.round(lerp(a.g, b.g, t));
    var bl = Math.round(lerp(a.b, b.b, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function rgb(r, g, b) { return 'rgb(' + r + ',' + g + ',' + b + ')'; }

  // Simple seeded pseudo-random for reproducible terrain
  function seededRandom(seed) {
    var s = seed;
    return function() {
      s = (s * 16807 + 0) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // Smooth noise via cosine interpolation
  function smoothNoise(x, rand) {
    var ix = Math.floor(x);
    var fx = x - ix;
    // cosine interpolation
    var t = (1 - Math.cos(fx * Math.PI)) * 0.5;
    var a = rand(ix);
    var b = rand(ix + 1);
    return lerp(a, b, t);
  }

  // Hash-based value noise source
  function makeNoiseFunc(seed) {
    var cache = {};
    return function(i) {
      if (cache[i] !== undefined) return cache[i];
      var s = i * 374761393 + seed * 668265263;
      s = (s ^ (s >> 13)) * 1274126177;
      s = s ^ (s >> 16);
      var v = (((s & 0x7fffffff) % 10000) / 10000);
      cache[i] = v;
      return v;
    };
  }

  function terrainHeight(x, baseY, amplitude, frequency, noiseFn) {
    var y = baseY;
    y += Math.sin(x * frequency) * amplitude * 0.5;
    y += smoothNoise(x * frequency * 2, noiseFn) * amplitude * 0.3;
    y += smoothNoise(x * frequency * 4 + 100, noiseFn) * amplitude * 0.2;
    return y;
  }

  function createCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // ── Layer generators ─────────────────────────────────────────────────

  function generateSky(w, h) {
    var canvas = createCanvas(w, h);
    var ctx = canvas.getContext('2d');

    // Gradient sky
    for (var y = 0; y < h; y++) {
      var t = y / h;
      ctx.fillStyle = lerpColor('#87CEEB', '#4AA5D4', t);
      ctx.fillRect(0, y, w, 1);
    }

    // Warm golden tint at the top third
    for (var y2 = 0; y2 < h * 0.35; y2++) {
      var a = (1 - y2 / (h * 0.35)) * 0.08;
      ctx.fillStyle = 'rgba(255,240,180,' + a + ')';
      ctx.fillRect(0, y2, w, 1);
    }

    // Sun
    var sunX = Math.floor(w * 0.25);
    var sunY = Math.floor(h * 0.18);
    var sunR = Math.floor(Math.min(w, h) * 0.06);

    // Outer glow rays
    ctx.fillStyle = 'rgba(255,245,180,0.12)';
    for (var ray = 0; ray < 12; ray++) {
      var angle = (ray / 12) * Math.PI * 2;
      for (var d = sunR + 2; d < sunR + 14; d++) {
        var rx = Math.round(sunX + Math.cos(angle) * d);
        var ry = Math.round(sunY + Math.sin(angle) * d);
        var sz = (ray % 2 === 0) ? 2 : 1;
        ctx.fillRect(rx, ry, sz, sz);
      }
    }

    // Middle glow
    ctx.fillStyle = 'rgba(255,240,160,0.18)';
    for (var gx = -sunR - 6; gx <= sunR + 6; gx++) {
      for (var gy = -sunR - 6; gy <= sunR + 6; gy++) {
        var dist = Math.sqrt(gx * gx + gy * gy);
        if (dist < sunR + 6 && dist > sunR - 1) {
          ctx.globalAlpha = Math.max(0, 0.25 - (dist - sunR) * 0.04);
          ctx.fillStyle = 'rgba(255,240,160,1)';
          ctx.fillRect(sunX + gx, sunY + gy, 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1.0;

    // Sun body - bright yellow circle pixel by pixel
    for (var sx = -sunR; sx <= sunR; sx++) {
      for (var sy = -sunR; sy <= sunR; sy++) {
        var d2 = Math.sqrt(sx * sx + sy * sy);
        if (d2 <= sunR) {
          var innerT = d2 / sunR;
          if (innerT < 0.5) {
            ctx.fillStyle = '#FFFDE8';
          } else if (innerT < 0.8) {
            ctx.fillStyle = '#FFE866';
          } else {
            ctx.fillStyle = '#FFD700';
          }
          ctx.fillRect(sunX + sx, sunY + sy, 1, 1);
        }
      }
    }

    // Extended ray lines from sun
    ctx.fillStyle = 'rgba(255,230,130,0.15)';
    for (var ri = 0; ri < 8; ri++) {
      var rAngle = (ri / 8) * Math.PI * 2 + 0.2;
      for (var rd = sunR + 4; rd < sunR + 22; rd += 2) {
        var px = Math.round(sunX + Math.cos(rAngle) * rd);
        var py = Math.round(sunY + Math.sin(rAngle) * rd);
        ctx.fillRect(px, py, 1, 1);
      }
    }

    // Pixel clouds
    var rand = seededRandom(42);
    var numClouds = Math.floor(w / 60) + 3;
    for (var ci = 0; ci < numClouds; ci++) {
      var cx = Math.floor(rand() * w);
      var cy = Math.floor(h * 0.06 + rand() * h * 0.28);
      drawPixelCloud(ctx, cx, cy, 8 + Math.floor(rand() * 12), rand);
    }

    return canvas;
  }

  function drawPixelCloud(ctx, cx, cy, size, rand) {
    // Chunky pixel cloud made of overlapping rectangles
    var blobs = 3 + Math.floor(rand() * 3);
    for (var b = 0; b < blobs; b++) {
      var bx = cx + Math.floor((b - blobs / 2) * size * 0.5);
      var by = cy - Math.floor(rand() * size * 0.3);
      var bw = Math.floor(size * 0.5 + rand() * size * 0.5);
      var bh = Math.floor(size * 0.3 + rand() * size * 0.25);

      // Bright white body
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(bx, by, bw, bh);

      // Highlight top
      ctx.fillStyle = 'rgba(255,255,255,1)';
      ctx.fillRect(bx + 1, by, bw - 2, Math.max(1, Math.floor(bh * 0.3)));

      // Soft shadow bottom
      ctx.fillStyle = 'rgba(200,220,240,0.6)';
      ctx.fillRect(bx + 1, by + bh - 1, bw - 2, 1);
    }
  }

  function generateFarMountains(w, h) {
    var canvas = createCanvas(w, h);
    var ctx = canvas.getContext('2d');
    var noiseFn = makeNoiseFunc(123);

    var baseY = h * 0.45;

    for (var x = 0; x < w; x++) {
      var my = terrainHeight(x, baseY, h * 0.25, 0.008, noiseFn);
      // Second peak overlay
      var my2 = terrainHeight(x + 200, baseY + h * 0.05, h * 0.18, 0.012, noiseFn);
      var topY = Math.min(my, my2);

      for (var y = Math.floor(topY); y < h; y++) {
        var depth = (y - topY) / (h - topY);
        if (depth < 0.08) {
          // Snow cap
          ctx.fillStyle = '#E8E8F0';
        } else if (depth < 0.15) {
          // Transition snow to rock
          ctx.fillStyle = lerpColor('#E8E8F0', '#8899BB', (depth - 0.08) / 0.07);
        } else if (depth < 0.5) {
          // Blue-purple mountain body
          ctx.fillStyle = lerpColor('#8899BB', '#6B7FA8', (depth - 0.15) / 0.35);
        } else {
          // Base fading into haze
          ctx.fillStyle = lerpColor('#6B7FA8', '#7BAAC8', (depth - 0.5) / 0.5);
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Add atmospheric haze at the bottom
    for (var y3 = Math.floor(h * 0.7); y3 < h; y3++) {
      var ha = ((y3 - h * 0.7) / (h * 0.3)) * 0.5;
      ctx.fillStyle = 'rgba(135,206,235,' + ha + ')';
      ctx.fillRect(0, y3, w, 1);
    }

    return canvas;
  }

  function generateMidHills(w, h) {
    var canvas = createCanvas(w, h);
    var ctx = canvas.getContext('2d');
    var noiseFn = makeNoiseFunc(456);
    var noiseFn2 = makeNoiseFunc(789);

    var baseY = h * 0.55;

    for (var x = 0; x < w; x++) {
      var hy = terrainHeight(x, baseY, h * 0.2, 0.006, noiseFn);
      // Gentle rolling addition
      hy += Math.sin(x * 0.015) * h * 0.04;

      for (var y = Math.floor(hy); y < h; y++) {
        var depth = (y - hy) / (h - hy);
        if (depth < 0.05) {
          // Highlight top of hill
          ctx.fillStyle = '#4CA84C';
        } else if (depth < 0.4) {
          ctx.fillStyle = lerpColor('#3a8a3a', '#2a6a2a', (depth - 0.05) / 0.35);
        } else {
          ctx.fillStyle = lerpColor('#2a6a2a', '#1a5a1a', (depth - 0.4) / 0.6);
        }
        ctx.fillRect(x, y, 1, 1);
      }

      // Dark forest patches
      var patchVal = smoothNoise(x * 0.02, noiseFn2);
      if (patchVal > 0.55) {
        var patchH = Math.floor((patchVal - 0.55) * h * 0.3);
        var py = Math.floor(hy);
        ctx.fillStyle = 'rgba(30,70,30,0.5)';
        ctx.fillRect(x, py, 1, patchH);
        // Tiny tree tops on patches
        if (x % 4 === 0 && patchVal > 0.65) {
          ctx.fillStyle = '#1a5a1a';
          ctx.fillRect(x - 1, py - 3, 3, 3);
          ctx.fillRect(x, py - 4, 1, 1);
        }
      }
    }

    return canvas;
  }

  function generateTrees(w, h) {
    var canvas = createCanvas(w, h);
    var ctx = canvas.getContext('2d');
    var noiseFn = makeNoiseFunc(101);
    var rand = seededRandom(202);

    // Ground line
    var groundBase = h * 0.65;

    // Ground fill
    for (var x = 0; x < w; x++) {
      var gy = terrainHeight(x, groundBase, h * 0.06, 0.01, noiseFn);
      for (var y = Math.floor(gy); y < h; y++) {
        var gd = (y - gy) / (h - gy);
        ctx.fillStyle = lerpColor('#3a7a2a', '#2a5a1a', gd);
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Place trees
    var treeCount = Math.floor(w / 14);
    var trees = [];
    for (var i = 0; i < treeCount; i++) {
      trees.push({
        x: Math.floor(rand() * w),
        type: rand() > 0.45 ? 'pine' : 'round',
        size: 0.7 + rand() * 0.6,
        shade: rand()
      });
    }
    // Sort back to front by size (smaller = further)
    trees.sort(function(a, b) { return a.size - b.size; });

    for (var ti = 0; ti < trees.length; ti++) {
      var tree = trees[ti];
      var tx = tree.x;
      var groundY = Math.floor(terrainHeight(tx, groundBase, h * 0.06, 0.01, noiseFn));

      if (tree.type === 'pine') {
        drawPineTree(ctx, tx, groundY, tree.size, tree.shade);
      } else {
        drawRoundTree(ctx, tx, groundY, tree.size, tree.shade);
      }
    }

    return canvas;
  }

  function drawPineTree(ctx, x, groundY, scale, shade) {
    var trunkW = Math.max(1, Math.round(2 * scale));
    var trunkH = Math.round(8 * scale);
    var treeH = Math.round(18 * scale);

    // Trunk
    var trunkColor = shade > 0.5 ? '#6a4a2a' : '#5a3a1a';
    ctx.fillStyle = trunkColor;
    ctx.fillRect(x - Math.floor(trunkW / 2), groundY - trunkH, trunkW, trunkH);

    // Pine layers (3 triangles stacked)
    var layers = 3;
    var layerStartY = groundY - trunkH + 2;
    for (var l = 0; l < layers; l++) {
      var layerY = layerStartY - l * Math.round(4 * scale);
      var layerW = Math.round((6 - l * 1.2) * scale);
      var layerH = Math.round(6 * scale);

      for (var py = 0; py < layerH; py++) {
        var t = py / layerH;
        var rowW = Math.max(1, Math.round(layerW * (1 - t * 0.8)));
        // Color variation per layer
        var green;
        if (l === 0) green = shade > 0.5 ? '#2a8a2a' : '#2a7a2a';
        else if (l === 1) green = shade > 0.5 ? '#3a9a3a' : '#3a8a2a';
        else green = shade > 0.5 ? '#4aaa4a' : '#4a9a3a';

        ctx.fillStyle = green;
        ctx.fillRect(x - Math.floor(rowW / 2), layerY - py, rowW, 1);
      }

      // Highlight pixels on left
      ctx.fillStyle = '#5abb5a';
      ctx.fillRect(x - Math.floor(layerW * 0.3), layerY - Math.floor(layerH * 0.5), 1, 2);
    }

    // Top point
    ctx.fillStyle = '#4aaa4a';
    ctx.fillRect(x, layerStartY - layers * Math.round(4 * scale) - Math.round(2 * scale), 1, Math.round(2 * scale));
  }

  function drawRoundTree(ctx, x, groundY, scale, shade) {
    var trunkW = Math.max(2, Math.round(3 * scale));
    var trunkH = Math.round(7 * scale);
    var canopyR = Math.round(6 * scale);

    // Trunk
    ctx.fillStyle = shade > 0.5 ? '#7a5a3a' : '#6a4a2a';
    ctx.fillRect(x - Math.floor(trunkW / 2), groundY - trunkH, trunkW, trunkH);

    // Round canopy - pixel circle
    var cx = x;
    var cy = groundY - trunkH - canopyR + Math.round(2 * scale);
    for (var px = -canopyR; px <= canopyR; px++) {
      for (var py = -canopyR; py <= canopyR; py++) {
        var dist = Math.sqrt(px * px + py * py);
        if (dist <= canopyR) {
          var dt = dist / canopyR;
          // Shading: lighter on top-left, darker bottom-right
          var lightFactor = (-px - py) / (canopyR * 2) + 0.5;
          lightFactor = clamp(lightFactor, 0, 1);

          var r, g, b;
          if (lightFactor > 0.6) {
            // Highlight
            r = 74; g = 170; b = 74;
          } else if (lightFactor > 0.3) {
            // Mid
            r = 42; g = 138; b = 42;
          } else {
            // Shadow
            r = 30; g = 100; b = 30;
          }
          // Edge darkening
          if (dt > 0.8) {
            r = Math.floor(r * 0.8);
            g = Math.floor(g * 0.8);
            b = Math.floor(b * 0.8);
          }
          ctx.fillStyle = rgb(r, g, b);
          ctx.fillRect(cx + px, cy + py, 1, 1);
        }
      }
    }

    // Highlight spots
    ctx.fillStyle = '#5abb5a';
    ctx.fillRect(cx - Math.floor(canopyR * 0.3), cy - Math.floor(canopyR * 0.4), 2, 1);
    ctx.fillRect(cx - Math.floor(canopyR * 0.5), cy - Math.floor(canopyR * 0.1), 1, 1);
  }

  function generateForegroundGrass(w, h) {
    var canvas = createCanvas(w, h);
    var ctx = canvas.getContext('2d');
    var noiseFn = makeNoiseFunc(303);
    var rand = seededRandom(404);

    var groundBase = h * 0.78;

    // Ground fill
    for (var x = 0; x < w; x++) {
      var gy = terrainHeight(x, groundBase, h * 0.04, 0.015, noiseFn);
      for (var y = Math.floor(gy); y < h; y++) {
        var gd = (y - gy) / (h - gy);
        if (gd < 0.1) {
          ctx.fillStyle = '#4a9a3a';
        } else if (gd < 0.4) {
          ctx.fillStyle = lerpColor('#3a8a2a', '#2a6a1a', (gd - 0.1) / 0.3);
        } else {
          ctx.fillStyle = lerpColor('#2a6a1a', '#1a4a0a', (gd - 0.4) / 0.6);
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Tall grass blades
    for (var gx = 0; gx < w; gx += 1) {
      if (rand() > 0.35) continue;
      var bladeX = gx;
      var baseGY = Math.floor(terrainHeight(bladeX, groundBase, h * 0.04, 0.015, noiseFn));
      var bladeH = 3 + Math.floor(rand() * 6);
      var lean = (rand() - 0.5) * 2; // lean direction

      // Color variations for grass
      var gc = rand();
      var grassColor;
      if (gc < 0.3) grassColor = '#3a9a2a';
      else if (gc < 0.6) grassColor = '#4aaa3a';
      else if (gc < 0.8) grassColor = '#5aba4a';
      else grassColor = '#3a8a3a';

      ctx.fillStyle = grassColor;
      for (var by = 0; by < bladeH; by++) {
        var bx = Math.round(bladeX + lean * (by / bladeH));
        ctx.fillRect(bx, baseGY - by, 1, 1);
      }

      // Lighter tip
      ctx.fillStyle = '#6aca5a';
      var tipX = Math.round(bladeX + lean);
      ctx.fillRect(tipX, baseGY - bladeH, 1, 1);
    }

    // Grass tufts (clusters)
    var tuftCount = Math.floor(w / 8);
    for (var ti = 0; ti < tuftCount; ti++) {
      var tx = Math.floor(rand() * w);
      var tBaseY = Math.floor(terrainHeight(tx, groundBase, h * 0.04, 0.015, noiseFn));
      var tuftSize = 2 + Math.floor(rand() * 3);

      for (var tb = 0; tb < tuftSize; tb++) {
        var tbx = tx + Math.floor((rand() - 0.5) * 4);
        var tbh = 2 + Math.floor(rand() * 4);
        ctx.fillStyle = rand() > 0.5 ? '#4aaa3a' : '#3a9a2a';
        for (var tby = 0; tby < tbh; tby++) {
          ctx.fillRect(tbx, tBaseY - tby, 1, 1);
        }
      }
    }

    // Small flowers scattered
    var flowerCount = Math.floor(w / 6);
    for (var fi = 0; fi < flowerCount; fi++) {
      var fx = Math.floor(rand() * w);
      var fBaseY = Math.floor(terrainHeight(fx, groundBase, h * 0.04, 0.015, noiseFn));
      var fy = fBaseY - 1 - Math.floor(rand() * 4);

      // Stem
      ctx.fillStyle = '#3a8a2a';
      ctx.fillRect(fx, fBaseY, 1, -(fBaseY - fy));

      // Flower head color
      var fc = rand();
      if (fc < 0.3) {
        ctx.fillStyle = '#FFD700'; // yellow
      } else if (fc < 0.55) {
        ctx.fillStyle = '#FF4444'; // red
      } else if (fc < 0.75) {
        ctx.fillStyle = '#6688FF'; // blue
      } else if (fc < 0.9) {
        ctx.fillStyle = '#FF88CC'; // pink
      } else {
        ctx.fillStyle = '#FFFFFF'; // white
      }

      // Flower: center pixel + 4 petals
      ctx.fillRect(fx, fy, 1, 1);
      ctx.fillRect(fx - 1, fy, 1, 1);
      ctx.fillRect(fx + 1, fy, 1, 1);
      ctx.fillRect(fx, fy - 1, 1, 1);
      ctx.fillRect(fx, fy + 1, 1, 1);

      // Center dot
      ctx.fillStyle = '#FFE866';
      ctx.fillRect(fx, fy, 1, 1);
    }

    // Scattered tiny flower dots (simpler)
    for (var di = 0; di < w / 3; di++) {
      var dx = Math.floor(rand() * w);
      var dBaseY = Math.floor(terrainHeight(dx, groundBase, h * 0.04, 0.015, noiseFn));
      var dy = dBaseY - Math.floor(rand() * 2);
      var dc = rand();
      if (dc < 0.3) ctx.fillStyle = '#FFD700';
      else if (dc < 0.6) ctx.fillStyle = '#FF6666';
      else ctx.fillStyle = '#88AAFF';
      ctx.fillRect(dx, dy, 1, 1);
    }

    return canvas;
  }

  // ── Cloud drift layer (animated separately) ──────────────────────────
  function generateCloudLayer(w, h) {
    var canvas = createCanvas(w, h);
    var ctx = canvas.getContext('2d');
    var rand = seededRandom(555);

    var count = Math.floor(w / 50) + 2;
    for (var i = 0; i < count; i++) {
      var cx = Math.floor(rand() * w);
      var cy = Math.floor(h * 0.05 + rand() * h * 0.2);
      var size = 6 + Math.floor(rand() * 10);
      drawPixelCloud(ctx, cx, cy, size, rand);
    }

    return canvas;
  }

  // ── Background class ─────────────────────────────────────────────────

  function Background(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.running = false;
    this.frameId = null;
    this.offset = 0;
    this.time = 0;
    this.layers = [];
    this.cloudLayer = null;

    // Pixel art rendering
    this.canvas.style.imageRendering = 'pixelated';
    this.canvas.style.imageRendering = '-moz-crisp-edges';
    this.canvas.style.imageRendering = 'crisp-edges';

    // Position behind everything
    this.canvas.style.position = 'fixed';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.zIndex = '-1';

    this._initSize();
    this._generateLayers();
    this.start();

    // Bind resize
    var self = this;
    this._resizeHandler = function() { self.resize(); };
    window.addEventListener('resize', this._resizeHandler);
  }

  Background.prototype._initSize = function() {
    this.displayW = window.innerWidth;
    this.displayH = window.innerHeight;
    // Half resolution for chunky pixel art look
    this.renderW = Math.ceil(this.displayW / 2);
    this.renderH = Math.ceil(this.displayH / 2);
    this.canvas.width = this.renderW;
    this.canvas.height = this.renderH;
  };

  Background.prototype._generateLayers = function() {
    var w = this.renderW * 3; // 3x width for seamless loop
    var h = this.renderH;

    this.layers = [
      { canvas: generateSky(w, h),            speed: 0,    bob: false },
      { canvas: generateFarMountains(w, h),    speed: 0.1,  bob: false },
      { canvas: generateMidHills(w, h),        speed: 0.25, bob: true, bobAmp: 0.5, bobFreq: 0.8 },
      { canvas: generateTrees(w, h),           speed: 0.5,  bob: true, bobAmp: 0.8, bobFreq: 0.6 },
      { canvas: generateForegroundGrass(w, h), speed: 0.8,  bob: true, bobAmp: 0.3, bobFreq: 1.2 }
    ];

    this.cloudLayer = {
      canvas: generateCloudLayer(w, h),
      speed: 0.03
    };

    this.layerWidth = w;
  };

  Background.prototype.start = function() {
    if (this.running) return;
    this.running = true;
    var self = this;
    var lastTime = performance.now();

    function frame(now) {
      if (!self.running) return;
      var dt = (now - lastTime) / 1000;
      lastTime = now;
      // Cap delta to avoid huge jumps on tab switch
      if (dt > 0.1) dt = 0.016;

      self.offset += 20 * dt; // Scroll speed in pixels/sec
      self.time += dt;

      self._render();
      self.frameId = requestAnimationFrame(frame);
    }

    this.frameId = requestAnimationFrame(frame);
  };

  Background.prototype.stop = function() {
    this.running = false;
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  };

  Background.prototype.resize = function() {
    this.stop();
    this._initSize();
    this._generateLayers();
    this.start();
  };

  Background.prototype._render = function() {
    var ctx = this.ctx;
    var rw = this.renderW;
    var rh = this.renderH;
    var lw = this.layerWidth;

    // Disable smoothing for pixel art
    ctx.imageSmoothingEnabled = false;
    ctx.mozImageSmoothingEnabled = false;
    ctx.webkitImageSmoothingEnabled = false;
    ctx.msImageSmoothingEnabled = false;

    // Clear
    ctx.clearRect(0, 0, rw, rh);

    // Draw each layer with parallax
    for (var i = 0; i < this.layers.length; i++) {
      var layer = this.layers[i];
      var scrollX = this.offset * layer.speed;
      // Seamless wrap: modulo within layer width minus viewport
      var sx = scrollX % (lw - rw);
      if (sx < 0) sx += (lw - rw);

      var dy = 0;
      if (layer.bob) {
        dy = Math.sin(this.time * layer.bobFreq) * layer.bobAmp;
      }

      ctx.drawImage(
        layer.canvas,
        Math.floor(sx), 0, rw, rh,
        0, Math.floor(dy), rw, rh
      );
    }

    // Cloud drift layer on top of sky but behind mountains
    var cloudSx = (this.offset * this.cloudLayer.speed + this.time * 3) % (lw - rw);
    if (cloudSx < 0) cloudSx += (lw - rw);
    ctx.drawImage(
      this.cloudLayer.canvas,
      Math.floor(cloudSx), 0, rw, rh,
      0, 0, rw, rh
    );

    // Golden sunlight overlay - subtle warm gradient at top
    ctx.fillStyle = 'rgba(255,240,180,0.04)';
    ctx.fillRect(0, 0, rw, Math.floor(rh * 0.3));

    // Light shafts (subtle animated)
    var shaftAlpha = 0.02 + Math.sin(this.time * 0.5) * 0.01;
    ctx.fillStyle = 'rgba(255,255,200,' + shaftAlpha + ')';
    for (var s = 0; s < 3; s++) {
      var sx2 = Math.floor(rw * 0.15 + s * rw * 0.25 + Math.sin(this.time * 0.3 + s) * 10);
      ctx.beginPath();
      ctx.moveTo(sx2, 0);
      ctx.lineTo(sx2 - 15, rh);
      ctx.lineTo(sx2 + 15, rh);
      ctx.closePath();
      ctx.fill();
    }
  };

  Background.prototype.destroy = function() {
    this.stop();
    window.removeEventListener('resize', this._resizeHandler);
  };

  M3.Background = Background;
})();
