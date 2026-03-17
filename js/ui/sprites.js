(function() {
  var M3 = window.M3 = window.M3 || {};

  // ---------------------------------------------------------------------------
  // Color palettes per gem type
  // Index: 0 = outline, 1 = deep shadow, 2 = shadow, 3 = main, 4 = highlight, 5 = bright
  // ---------------------------------------------------------------------------
  var PALETTES = {
    0: [ // Fire - red
      '#4a0d13', '#8b1a22', '#c22733', '#e63946', '#ff6b6b', '#ffb3b3'
    ],
    1: [ // Ice - blue
      '#1a2f3d', '#2d5471', '#3a6d8e', '#457b9d', '#70b8ff', '#b8dbff'
    ],
    2: [ // Nature - green
      '#0f3b35', '#1a6b5f', '#228577', '#2a9d8f', '#52e0c4', '#a3f0e0'
    ],
    3: [ // Light - yellow
      '#5c4a1a', '#9a7d2e', '#c4a84e', '#e9c46a', '#fff3a0', '#fffbd5'
    ],
    4: [ // Shadow - purple
      '#2d1460', '#5a2da0', '#7b44c9', '#9b5de5', '#c49bff', '#e2ccff'
    ],
    5: [ // Skull - gray
      '#3a3e42', '#6c757d', '#8d949b', '#adb5bd', '#dee2e6', '#f8f9fa'
    ]
  };

  // ---------------------------------------------------------------------------
  // 16x16 pixel art patterns for each gem type
  // . = transparent, digits 0-5 map to palette indices above
  // ---------------------------------------------------------------------------

  // Fire gem - flame / pointed upward shape
  var PATTERN_FIRE = [
    '......0400......',
    '.....04540......',
    '.....04540......',
    '....0455540.....',
    '....0453540.....',
    '...04553540.....',
    '...04533340.....',
    '..045533340.....',
    '..045333320.....',
    '..043333320.....',
    '.0433333220.....',
    '.0433332200.....',
    '.0433322100.....',
    '.0033221100.....',
    '..003211000.....',
    '...0000000......'
  ];

  // Ice gem - hexagonal crystal
  var PATTERN_ICE = [
    '......0000......',
    '....005540......',
    '...05555540.....',
    '..0555555540....',
    '.05554555340....',
    '.05545553340....',
    '0554555333340...',
    '0554553333340...',
    '0554333333210...',
    '0553333332210...',
    '.05333332210....',
    '.05333322110....',
    '..0333221100....',
    '...03322100.....',
    '....002100......',
    '......0000......'
  ];

  // Nature gem - round emerald
  var PATTERN_NATURE = [
    '................',
    '.....000000.....',
    '...005555540....',
    '..05555554430...',
    '.0555554443330..',
    '.0555544333330..',
    '05555543333320..',
    '05554433333220..',
    '05544333332200..',
    '05443333322100..',
    '.0443333221100..',
    '.0433332211000..',
    '..03332211000...',
    '...032211000....',
    '.....000000.....',
    '................'
  ];

  // Light gem - star / diamond shape
  var PATTERN_LIGHT = [
    '......0500......',
    '......0540......',
    '.....055540.....',
    '....0555340.....',
    '...055533340....',
    '..05553333340...',
    '.0555333333340..',
    '0554333332211000',
    '.0543333221100..',
    '..04333221100...',
    '...043322110....',
    '....0332210.....',
    '.....03210......',
    '......020.......',
    '......010.......',
    '......000.......'
  ];

  // Shadow gem - angular dark crystal
  var PATTERN_SHADOW = [
    '................',
    '...000000000....',
    '..055555554430..',
    '.05555555443300.',
    '.05555544333300.',
    '0555554433332200',
    '0555544333322100',
    '0555443333221100',
    '0554433332211000',
    '0544333322110000',
    '0543333221100..0',
    '.04333221100..0.',
    '.0433322110..0..',
    '..033221100.0...',
    '...0321100.0....',
    '....000000......'
  ];

  // Skull gem - skull face
  var PATTERN_SKULL = [
    '................',
    '....00000000....',
    '...0555555540...',
    '..055555555430..',
    '.0555555554330..',
    '.0550055005330..',
    '.0500050003330..',
    '.0500050003320..',
    '.0550055003320..',
    '.0555555533210..',
    '..053305530210..',
    '..053505350210..',
    '..053305330210..',
    '...0333333200...',
    '....00000000....',
    '................'
  ];

  var GEM_PATTERNS = [
    PATTERN_FIRE,
    PATTERN_ICE,
    PATTERN_NATURE,
    PATTERN_LIGHT,
    PATTERN_SHADOW,
    PATTERN_SKULL
  ];

  // ---------------------------------------------------------------------------
  // Special overlay patterns (16x16)
  // Uses a fixed palette: 0=black, W=white, G=gold, .=transparent
  // ---------------------------------------------------------------------------

  var SPECIAL_PALETTE = {
    '0': 'rgba(0,0,0,0.7)',
    'W': 'rgba(255,255,255,0.9)',
    'w': 'rgba(255,255,255,0.5)',
    'G': 'rgba(255,215,0,0.9)',
    'g': 'rgba(255,215,0,0.5)',
    'R': 'rgba(255,80,80,0.8)',
    'r': 'rgba(255,80,80,0.4)'
  };

  // Striped horizontal overlay
  var PATTERN_STRIPED_H = [
    '................',
    '................',
    '................',
    '................',
    'WWWWWWWWWWWWWWww',
    '................',
    '................',
    'wwWWWWWWWWWWWWWW',
    '................',
    '................',
    'WWWWWWWWWWWWWWww',
    '................',
    '................',
    '................',
    '................',
    '................'
  ];

  // Striped vertical overlay
  var PATTERN_STRIPED_V = [
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....',
    '....W..w..W.....'
  ];

  // Bomb overlay - concentric ring
  var PATTERN_BOMB = [
    '................',
    '......GGG.......',
    '.....G...G......',
    '....G.....G.....',
    '...G..ggg..G....',
    '..G..g...g..G...',
    '..G.g.....g.G...',
    '..G.g..G..g.G...',
    '..G.g.....g.G...',
    '..G..g...g..G...',
    '...G..ggg..G....',
    '....G.....G.....',
    '.....G...G......',
    '......GGG.......',
    '................',
    '................'
  ];

  // Color bomb overlay - rainbow star
  var PATTERN_COLOR_BOMB = [
    '.......RR.......',
    '......RWWR......',
    '......RWWR......',
    '..RR..RWWR..RR..',
    '...RRRRWWRRRR...',
    '....RWWWWWWR....',
    '.....WWWWWW.....',
    'RRRRWWWGGWWWRRRR',
    'RRRRWWWGGWWWRRRR',
    '.....WWWWWW.....',
    '....RWWWWWWR....',
    '...RRRRWWRRRR...',
    '..RR..RWWR..RR..',
    '......RWWR......',
    '......RWWR......',
    '.......RR.......'
  ];

  // ---------------------------------------------------------------------------
  // Background tile pattern (16x16) - stone tile look
  // Uses a simple gray palette
  // ---------------------------------------------------------------------------
  var BG_PALETTE = ['#2b2d30', '#343638', '#3c3f42', '#45484c', '#4e5256'];

  var PATTERN_BG = [
    '3333333303333333',
    '3443334303344333',
    '3443334303344333',
    '3333333303333333',
    '0000000000000000',
    '3333033333330333',
    '3344033334430333',
    '3344033334430333',
    '3333033333330333',
    '0000000000000000',
    '3333333303333333',
    '3443334303344333',
    '3443334303344333',
    '3333333303333333',
    '0000000000000000',
    '3333033333330333'
  ];

  // ---------------------------------------------------------------------------
  // Storage for generated canvases
  // ---------------------------------------------------------------------------
  var gemCanvases = {};
  var specialCanvases = {};
  var particleCache = {};
  var bgTileCanvas = null;
  var heroCanvases = {};

  // ---------------------------------------------------------------------------
  // Helper: create a small offscreen canvas and return it along with context
  // ---------------------------------------------------------------------------
  function createCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // ---------------------------------------------------------------------------
  // Render a pattern onto a 16x16 canvas using the given palette array
  // ---------------------------------------------------------------------------
  function renderPattern(pattern, palette) {
    var canvas = createCanvas(16, 16);
    var ctx = canvas.getContext('2d');
    for (var y = 0; y < 16; y++) {
      var row = pattern[y];
      for (var x = 0; x < row.length; x++) {
        var ch = row[x];
        if (ch === '.') continue;
        var idx = parseInt(ch, 10);
        if (isNaN(idx) || idx < 0 || idx >= palette.length) continue;
        ctx.fillStyle = palette[idx];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return canvas;
  }

  // ---------------------------------------------------------------------------
  // Render a special overlay using the SPECIAL_PALETTE character map
  // ---------------------------------------------------------------------------
  function renderSpecialPattern(pattern) {
    var canvas = createCanvas(16, 16);
    var ctx = canvas.getContext('2d');
    for (var y = 0; y < 16; y++) {
      var row = pattern[y];
      for (var x = 0; x < row.length; x++) {
        var ch = row[x];
        if (ch === '.') continue;
        var color = SPECIAL_PALETTE[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return canvas;
  }

  // ---------------------------------------------------------------------------
  // Generate a small particle canvas (4x4 with soft glow)
  // ---------------------------------------------------------------------------
  function generateParticle(color) {
    var canvas = createCanvas(4, 4);
    var ctx = canvas.getContext('2d');

    // Parse the color to get rgba for the dimmer outer pixels
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(0, 0, 4, 4);

    ctx.globalAlpha = 0.6;
    ctx.fillRect(1, 0, 2, 4);
    ctx.fillRect(0, 1, 4, 2);

    ctx.globalAlpha = 1.0;
    ctx.fillRect(1, 1, 2, 2);

    return canvas;
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------
  M3.Sprites = {
    bgTile: null,

    /**
     * Generate all sprite canvases. Call once after DOM is ready.
     */
    init: function() {
      // Generate gem canvases for each type
      for (var t = 0; t < 6; t++) {
        gemCanvases[t] = renderPattern(GEM_PATTERNS[t], PALETTES[t]);
      }

      // Generate special overlays
      specialCanvases['striped_h'] = renderSpecialPattern(PATTERN_STRIPED_H);
      specialCanvases['striped_v'] = renderSpecialPattern(PATTERN_STRIPED_V);
      specialCanvases['bomb'] = renderSpecialPattern(PATTERN_BOMB);
      specialCanvases['color_bomb'] = renderSpecialPattern(PATTERN_COLOR_BOMB);

      // Generate background tile
      bgTileCanvas = renderPattern(PATTERN_BG, BG_PALETTE);
      M3.Sprites.bgTile = bgTileCanvas;

      // Pre-generate common particle colors
      var particleColors = [
        '#e63946', '#ff6b6b',   // fire
        '#457b9d', '#70b8ff',   // ice
        '#2a9d8f', '#52e0c4',   // nature
        '#e9c46a', '#fff3a0',   // light
        '#9b5de5', '#c49bff',   // shadow
        '#adb5bd', '#dee2e6',   // skull
        '#ffffff'               // generic white
      ];
      for (var i = 0; i < particleColors.length; i++) {
        particleCache[particleColors[i]] = generateParticle(particleColors[i]);
      }
    },

    /**
     * Get the 16x16 canvas for a gem type (0-5).
     */
    getGem: function(type) {
      return gemCanvases[type] || null;
    },

    /**
     * Get the 16x16 overlay canvas for a special gem type.
     * @param {string} specialType - one of 'striped_h', 'striped_v', 'bomb', 'color_bomb'
     */
    getSpecial: function(specialType) {
      return specialCanvases[specialType] || null;
    },

    /**
     * Get a 4x4 particle canvas for the given CSS color string.
     * Results are cached so repeated calls are cheap.
     */
    getParticle: function(color) {
      if (!particleCache[color]) {
        particleCache[color] = generateParticle(color);
      }
      return particleCache[color];
    },

    /**
     * Render and cache a 16x16 hero portrait canvas for the given heroId.
     * Uses the hero's portrait pattern and portraitPalette from M3.HEROES config.
     */
    renderHeroPortrait: function(heroId) {
      if (heroCanvases[heroId]) return heroCanvases[heroId];
      var hero = M3.getHeroById(heroId);
      if (!hero || !hero.portrait || !hero.portraitPalette) return null;
      heroCanvases[heroId] = renderPattern(hero.portrait, hero.portraitPalette);
      return heroCanvases[heroId];
    }
  };

})();
