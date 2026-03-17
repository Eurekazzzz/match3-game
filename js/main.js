/**
 * 入口 —— 启动游戏 + 背景 + 帮助面板
 */
(function() {
  function init() {
    // 启动视差背景
    if (window.M3 && M3.Background) {
      var bgCanvas = document.getElementById('bg-canvas');
      if (bgCanvas) {
        var bg = new M3.Background(bgCanvas);
        bg.start();
        window.addEventListener('resize', function() { bg.resize(); });
      }
    }

    // 帮助面板
    var helpBtn = document.getElementById('help-btn');
    var helpOverlay = document.getElementById('help-overlay');
    var helpCloseBtn = document.getElementById('help-close-btn');
    if (helpBtn && helpOverlay) {
      helpBtn.addEventListener('click', function() {
        helpOverlay.classList.toggle('hidden');
        if (M3.Sound) M3.Sound.play('click');
      });
      helpCloseBtn.addEventListener('click', function() {
        helpOverlay.classList.add('hidden');
        if (M3.Sound) M3.Sound.play('click');
      });
      helpOverlay.addEventListener('click', function(e) {
        if (e.target === helpOverlay) helpOverlay.classList.add('hidden');
      });
    }

    // 启动游戏
    try {
      new window.M3.Game();
    } catch (e) {
      console.error('游戏初始化失败:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
