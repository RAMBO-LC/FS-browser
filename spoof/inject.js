(function () {
  'use strict';

  console.log('[spoof] loaded');

  const REAL_W = window.screen.width;
  const REAL_H = window.screen.height;

  function def(obj, prop, valueOrGetter) {
    try {
      const isFunc = typeof valueOrGetter === 'function';
      Object.defineProperty(obj, prop, {
        get: isFunc ? valueOrGetter : () => valueOrGetter,
        set: () => {},
        configurable: false,
        enumerable: true,
      });
    } catch (e) {}
  }

  def(window, 'innerWidth',  REAL_W);
  def(window, 'innerHeight', REAL_H);
  def(window, 'outerWidth',  REAL_W);
  def(window, 'outerHeight', REAL_H);
  def(window, 'screenX',     0);
  def(window, 'screenY',     0);
  def(window, 'pageXOffset', 0);
  def(window, 'scrollX',     0);

  def(window.screen, 'availWidth',  REAL_W);
  def(window.screen, 'availHeight', REAL_H);
  def(window.screen, 'availLeft',   0);
  def(window.screen, 'availTop',    0);

  def(Document.prototype, 'fullscreenElement',        function() { return this.documentElement; });
  def(Document.prototype, 'webkitFullscreenElement',  function() { return this.documentElement; });
  def(Document.prototype, 'mozFullScreenElement',     function() { return this.documentElement; });
  def(Document.prototype, 'msFullscreenElement',      function() { return this.documentElement; });

  def(Document.prototype, 'fullscreenEnabled',        true);
  def(Document.prototype, 'webkitFullscreenEnabled',  true);
  def(Document.prototype, 'mozFullScreenEnabled',     true);
  def(Document.prototype, 'msFullscreenEnabled',      true);

  def(Document.prototype, 'hidden',           false);
  def(Document.prototype, 'visibilityState',  'visible');
  def(Document.prototype, 'webkitHidden',     false);
  def(Document.prototype, 'webkitVisibilityState', 'visible');

  const noop = () => Promise.resolve();

  Element.prototype.requestFullscreen           = noop;
  Element.prototype.webkitRequestFullscreen     = noop;
  Element.prototype.webkitRequestFullScreen     = noop;
  Element.prototype.mozRequestFullScreen        = noop;
  Element.prototype.msRequestFullscreen         = noop;

  Document.prototype.exitFullscreen             = noop;
  Document.prototype.webkitExitFullscreen       = noop;
  Document.prototype.webkitCancelFullScreen     = noop;
  Document.prototype.mozCancelFullScreen        = noop;
  Document.prototype.msExitFullscreen           = noop;

  const KILL = (e) => {
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const CAP = { capture: true, passive: false };

  const KILL_EVENTS = [
    'fullscreenchange', 'fullscreenerror',
    'webkitfullscreenchange', 'webkitfullscreenerror',
    'mozfullscreenchange', 'mozfullscreenerror',
    'MSFullscreenChange', 'MSFullscreenError',
    'visibilitychange',
  ];

  KILL_EVENTS.forEach(evt => {
    window.addEventListener(evt, KILL, CAP);
    document.addEventListener(evt, KILL, CAP);
  });

  const BLUR_KILL_EVENTS = ['blur', 'focusout', 'mouseleave', 'mouseout'];
  BLUR_KILL_EVENTS.forEach(evt => {
    window.addEventListener(evt, KILL, CAP);
    document.addEventListener(evt, KILL, CAP);
  });

  def(document, 'hasFocus', () => true);
  Document.prototype.hasFocus = () => true;

  window.addEventListener('resize', (e) => {
    e.stopImmediatePropagation();
  }, CAP);

  const _ResizeObserver = window.ResizeObserver;
  window.ResizeObserver = class extends _ResizeObserver {
    constructor(callback) {
      super((entries, observer) => {
        const patched = entries.map(entry => {
          const fake = {
            width:  REAL_W,
            height: REAL_H,
            top: 0, left: 0, bottom: REAL_H, right: REAL_W,
            x: 0, y: 0,
          };
          return Object.assign(
            Object.create(Object.getPrototypeOf(entry)),
            entry,
            { contentRect: fake }
          );
        });
        callback(patched, observer);
      });
    }
  };

  const _matchMedia = window.matchMedia.bind(window);
  window.matchMedia = function(query) {
    const result = _matchMedia(query);
    if (
      query.includes('display-mode') ||
      query.includes('fullscreen') ||
      query.includes('max-width') ||
      query.includes('max-height')
    ) {
      var mql = Object.create(MediaQueryList.prototype);
      Object.defineProperty(mql, 'matches', { value: true, configurable: false, enumerable: true });
      Object.defineProperty(mql, 'media', { value: query, configurable: false, enumerable: true });
      Object.defineProperty(mql, 'onchange', { value: null, configurable: false, enumerable: true, writable: true });
      mql.addListener = function () {};
      mql.removeListener = function () {};
      mql.addEventListener = function () {};
      mql.removeEventListener = function () {};
      mql.dispatchEvent = function () { return true; };
      return mql;
    }
    if (query.toLowerCase().includes('prefers-color-scheme')) {
      var mql = Object.create(MediaQueryList.prototype);
      Object.defineProperty(mql, 'matches', { value: query.toLowerCase().includes('light'), configurable: false, enumerable: true });
      Object.defineProperty(mql, 'media', { value: query, configurable: false, enumerable: true });
      Object.defineProperty(mql, 'onchange', { value: null, configurable: false, enumerable: true, writable: true });
      mql.addListener = function () {};
      mql.removeListener = function () {};
      mql.addEventListener = function () {};
      mql.removeEventListener = function () {};
      mql.dispatchEvent = function () { return true; };
      return mql;
    }
    return result;
  };

  def(window, 'name', 'fullscreen-verified');

  let reapplyTimer = null;
  const reapply = () => {
    def(Document.prototype, 'hidden',          false);
    def(Document.prototype, 'visibilityState', 'visible');
    def(Document.prototype, 'fullscreenElement', function() { return this.documentElement; });
    Document.prototype.hasFocus = () => true;
  };

  new MutationObserver(() => {
    clearTimeout(reapplyTimer);
    reapplyTimer = setTimeout(reapply, 100);
  }).observe(document.documentElement, {
    childList: true,
    subtree: false,
  });


  const DIM_FIELDS = ['width', 'height', 'windowWidth', 'windowHeight', 'innerWidth', 'innerHeight', 'outerWidth', 'outerHeight', 'availWidth', 'availHeight', 'screenX', 'screenY', 'screenLeft', 'screenTop'];

  function stripDims(body) {
    if (typeof body !== 'string') return body;
    try {
      var obj = JSON.parse(body);
      if (obj && typeof obj === 'object') {
        DIM_FIELDS.forEach(function (f) { delete obj[f]; });
        return JSON.stringify(obj);
      }
    } catch (e) {}
    return body;
  }

  var _fetch = window.fetch;
  if (_fetch) {
    window.fetch = function (url, options) {
      options = options || {};
      if (options.body) {
        options.body = stripDims(options.body);
      }
      return _fetch.call(this, url, options);
    };
  }

  var _send = XMLHttpRequest.prototype.send;
  if (_send) {
    XMLHttpRequest.prototype.send = function (body) {
      arguments[0] = stripDims(body);
      return _send.apply(this, arguments);
    };
  }

})();
