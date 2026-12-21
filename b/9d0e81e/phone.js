// The Day After: what a phone browser needs around the Godot canvas. Copied into build/web by tools/export_web.sh
// and loaded from index.html's <head>. A desktop browser with a mouse is left as it was: everything below either
// needs a touch or is harmless without one.
(function () {
  'use strict';

  // 1. the page never zooms, scrolls, pulls to refresh, selects text or opens a long-press menu
  var meta = document.querySelector('meta[name="viewport"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'viewport';
    document.head.appendChild(meta);
  }
  meta.content = 'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover';

  var css = document.createElement('style');
  css.textContent = [
    'html, body { position: fixed; inset: 0; margin: 0; overflow: hidden; background: #000;',
    '  overscroll-behavior: none; touch-action: none; -webkit-user-select: none; user-select: none;',
    '  -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }',
    'canvas { touch-action: none; outline: none; }',
    '#tda-rotate { display: none; position: fixed; inset: 0; z-index: 1000; background: #0c1114; color: #e9e0c9;',
    '  font: 22px/1.5 Georgia, serif; text-align: center; align-items: center; justify-content: center;',
    '  flex-direction: column; padding: 24px; }',
    '#tda-rotate b { display: block; font-size: 56px; line-height: 1; margin-bottom: 18px; color: #f2b450;',
    '  font-weight: normal; }',
    '@media (orientation: portrait) and (pointer: coarse) { #tda-rotate { display: flex; } }'
  ].join('\n');
  document.head.appendChild(css);

  function ready(fn) {
    if (document.body) { fn(); } else { document.addEventListener('DOMContentLoaded', fn); }
  }

  // 2. held upright: ask for the phone to be turned (the game is 16:9, letterboxed by the engine)
  ready(function () {
    var r = document.createElement('div');
    r.id = 'tda-rotate';
    r.innerHTML = '<b>&#8635;</b>Turn your phone on its side.<br>The Day After plays in landscape.';
    document.body.appendChild(r);
  });

  var stop = function (e) { e.preventDefault(); };
  document.addEventListener('contextmenu', stop);
  document.addEventListener('gesturestart', stop);            // iOS pinch
  document.addEventListener('gesturechange', stop);
  document.addEventListener('dblclick', stop);
  document.addEventListener('selectstart', stop);
  document.addEventListener('touchmove', function (e) {       // pull to refresh, rubber band scrolling
    if (e.cancelable) { e.preventDefault(); }
  }, { passive: false });

  // 3. the first tap: full screen, locked to landscape where the browser allows it (Android Chrome does; an
  //    iPhone has neither and simply ignores it), and the screen kept awake. Never on a mouse click.
  var wake = null;
  function keepAwake() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') { return; }
    try {
      navigator.wakeLock.request('screen').then(function (w) { wake = w; }).catch(function () {});
    } catch (e) { /* not allowed here */ }
  }
  document.addEventListener('visibilitychange', function () {
    if (wake !== null && document.visibilityState === 'visible') { keepAwake(); }
  });

  function goFull() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || document.fullscreenElement || document.webkitFullscreenElement) { return Promise.resolve(); }
    try {
      var p = req.call(el, { navigationUI: 'hide' });
      return (p && p.then) ? p.catch(function () {}) : Promise.resolve();
    } catch (e) {
      return Promise.resolve();
    }
  }
  function lockLandscape() {
    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(function () {});
      }
    } catch (e) { /* no such thing on this browser */ }
  }
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var tries = 0;
  window.addEventListener('touchend', function () {
    if (!coarse || tries >= 2) { return; }                    // a phone or a tablet, its first tap (and one retry)
    tries += 1;
    goFull().then(lockLandscape);
    if (tries === 1) { keepAwake(); }
  }, { passive: true });

  // The save needs nothing here: Godot keeps user:// in IndexedDB and syncs it itself when a written file is
  // closed (scripts/save_game.gd); checked by reloading the page in a phone-sized Chrome, 2026-12-17.
})();
