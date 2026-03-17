/**
 * Matcher —— 匹配检测引擎
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  function _classifyRun(run, gemType, direction) {
    var shape;
    if (run.length >= 5) {
      shape = 'match5';
    } else if (run.length === 4) {
      shape = direction === 'h' ? 'match4h' : 'match4v';
    } else {
      shape = 'match3';
    }
    var reward = M3.MATCH_REWARDS[shape] || M3.MATCH_REWARDS.match3;
    return {
      shape: shape,
      cells: run,
      gemType: gemType,
      reward: reward.special,
      manaBonus: reward.manaBonus,
    };
  }

  M3.findMatches = function(board) {
    var rows = board.rows;
    var cols = board.cols;
    var hRuns = [];
    var vRuns = [];

    // 水平
    for (var r = 0; r < rows; r++) {
      var start = 0;
      while (start < cols) {
        var g = board.get(r, start);
        if (!g) { start++; continue; }
        var end = start + 1;
        while (end < cols) {
          var g2 = board.get(r, end);
          if (!g2 || g2.type !== g.type) break;
          end++;
        }
        if (end - start >= 3) {
          var run = [];
          for (var c = start; c < end; c++) run.push({ r: r, c: c });
          hRuns.push(run);
        }
        start = end;
      }
    }

    // 垂直
    for (var c2 = 0; c2 < cols; c2++) {
      var start2 = 0;
      while (start2 < rows) {
        var g3 = board.get(start2, c2);
        if (!g3) { start2++; continue; }
        var end2 = start2 + 1;
        while (end2 < rows) {
          var g4 = board.get(end2, c2);
          if (!g4 || g4.type !== g3.type) break;
          end2++;
        }
        if (end2 - start2 >= 3) {
          var run2 = [];
          for (var r2 = start2; r2 < end2; r2++) run2.push({ r: r2, c: c2 });
          vRuns.push(run2);
        }
        start2 = end2;
      }
    }

    // 检测交叉（T / L 形）
    var used = {};
    var results = [];

    for (var hi = 0; hi < hRuns.length; hi++) {
      for (var vi = 0; vi < vRuns.length; vi++) {
        if (used['h' + hi] || used['v' + vi]) continue;

        var hSet = {};
        for (var k = 0; k < hRuns[hi].length; k++) {
          hSet[hRuns[hi][k].r + ',' + hRuns[hi][k].c] = true;
        }
        var cross = vRuns[vi].filter(function(p) { return hSet[p.r + ',' + p.c]; });

        if (cross.length > 0) {
          var hGem = board.get(hRuns[hi][0].r, hRuns[hi][0].c);
          var vGem = board.get(vRuns[vi][0].r, vRuns[vi][0].c);
          var hType = hGem ? hGem.type : null;
          var vType = vGem ? vGem.type : null;
          if (hType != null && hType === vType) {
            used['h' + hi] = true;
            used['v' + vi] = true;

            var cellMap = {};
            for (var a = 0; a < hRuns[hi].length; a++) {
              var p1 = hRuns[hi][a];
              cellMap[p1.r + ',' + p1.c] = p1;
            }
            for (var b = 0; b < vRuns[vi].length; b++) {
              var p2 = vRuns[vi][b];
              cellMap[p2.r + ',' + p2.c] = p2;
            }
            var cells = [];
            for (var key in cellMap) cells.push(cellMap[key]);

            var shape;
            if (hRuns[hi].length >= 5 || vRuns[vi].length >= 5) {
              shape = 'match5';
            } else if (hRuns[hi].length >= 3 && vRuns[vi].length >= 3) {
              var cp = cross[0];
              var hIdx = -1, vIdx2 = -1;
              for (var x = 0; x < hRuns[hi].length; x++) {
                if (hRuns[hi][x].r === cp.r && hRuns[hi][x].c === cp.c) { hIdx = x; break; }
              }
              for (var y = 0; y < vRuns[vi].length; y++) {
                if (vRuns[vi][y].r === cp.r && vRuns[vi][y].c === cp.c) { vIdx2 = y; break; }
              }
              var hEnd = hIdx === 0 || hIdx === hRuns[hi].length - 1;
              var vEnd = vIdx2 === 0 || vIdx2 === vRuns[vi].length - 1;
              shape = (hEnd && vEnd) ? 'L' : 'T';
            } else {
              shape = 'T';
            }

            var reward = M3.MATCH_REWARDS[shape] || M3.MATCH_REWARDS.match3;
            results.push({
              shape: shape,
              cells: cells,
              gemType: hType,
              reward: reward.special,
              manaBonus: reward.manaBonus,
                    });
          }
        }
      }
    }

    // 剩余未合并的 run
    for (var hi2 = 0; hi2 < hRuns.length; hi2++) {
      if (used['h' + hi2]) continue;
      var run3 = hRuns[hi2];
      var gem3 = board.get(run3[0].r, run3[0].c);
      var gt = gem3 ? gem3.type : null;
      if (gt == null) continue;
      results.push(_classifyRun(run3, gt, 'h'));
    }

    for (var vi2 = 0; vi2 < vRuns.length; vi2++) {
      if (used['v' + vi2]) continue;
      var run4 = vRuns[vi2];
      var gem4 = board.get(run4[0].r, run4[0].c);
      var gt2 = gem4 ? gem4.type : null;
      if (gt2 == null) continue;
      results.push(_classifyRun(run4, gt2, 'v'));
    }

    return results;
  };

  M3.hasValidMoves = function(board) {
    var rows = board.rows;
    var cols = board.cols;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (c + 1 < cols) {
          board.swap(r, c, r, c + 1);
          var m = M3.findMatches(board);
          board.swap(r, c, r, c + 1);
          if (m.length > 0) return true;
        }
        if (r + 1 < rows) {
          board.swap(r, c, r + 1, c);
          var m2 = M3.findMatches(board);
          board.swap(r, c, r + 1, c);
          if (m2.length > 0) return true;
        }
      }
    }
    return false;
  };
})();
