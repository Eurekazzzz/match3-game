/**
 * Gravity —— 重力下落 & 补充新宝石
 */
(function() {
  var M3 = window.M3 = window.M3 || {};

  M3.applyGravity = function(board) {
    var events = [];

    for (var c = 0; c < board.cols; c++) {
      var writeRow = board.rows - 1;

      for (var r = board.rows - 1; r >= 0; r--) {
        var gem = board.get(r, c);
        if (gem) {
          if (r !== writeRow) {
            events.push({ id: gem.id, fromRow: r, toRow: writeRow, col: c });
            board.set(writeRow, c, gem);
            board.set(r, c, null);
          }
          writeRow--;
        }
      }

      var spawnOffset = 0;
      for (var r2 = writeRow; r2 >= 0; r2--) {
        spawnOffset++;
        var newGem = board.spawn(r2, c);
        events.push({ id: newGem.id, fromRow: -spawnOffset, toRow: r2, col: c });
      }
    }

    return events;
  };
})();
