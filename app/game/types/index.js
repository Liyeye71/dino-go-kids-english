/* ============================================================
   题型汇总注册器（6 种题型：pic / listen / dialog / feed_animal / action / memory）
   - 各题型具体实现分别位于同级独立文件，本文件仅做汇总与只读缓存导出
   ============================================================ */
(function () {
  "use strict";

  const T = window.DinoGameTypes;

  function defaultGames() {
    return {
      pic: T.registry.pic,
      listen: T.registry.listen,
      dialog: T.registry.dialog,
      feed_animal: T.registry.feed_animal,
      action: T.registry.action,
      memory: T.registry.memory,
    };
  }

  /* 只读缓存：供高频查题型复用，避免每次调用 defaultGames() 重建对象 */
  let _defaultGamesCache = null;
  function getDefaultGame(type) {
    if (!_defaultGamesCache) _defaultGamesCache = defaultGames();
    return _defaultGamesCache[type];
  }

  T.defaultGames = defaultGames;
  T.getDefaultGame = getDefaultGame;
})();
