/**
 * SRI BALAJI GEARS — SHARED THEME CONTROLLER (3-MODE: SYSTEM / LIGHT / DARK)
 * Defaults first-time visitors to 'system', applies resolved theme before first paint,
 * persists manual or system choice in localStorage, and listens for OS theme changes
 * only when System Default is active.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'sbg-theme';
  var VALID_MODES = { system: true, light: true, dark: true };
  var THEME_COLORS = {
    dark: '#071321',
    light: '#F5F5F2'
  };

  var mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var osListenerAttached = false;

  function getSavedMode() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && VALID_MODES[saved]) {
        return saved;
      }
    } catch (e) {
      /* Ignore storage access errors */
    }
    return 'system';
  }

  function getSystemTheme() {
    if (mediaQuery && mediaQuery.matches) {
      return 'dark';
    }
    return 'light';
  }

  function resolveTheme(mode) {
    if (mode === 'light' || mode === 'dark') {
      return mode;
    }
    return getSystemTheme();
  }

  function updateMetaThemeColor(resolvedTheme) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_COLORS[resolvedTheme] || THEME_COLORS.dark);
    }
  }

  function syncUI(mode, resolvedTheme) {
    document.documentElement.setAttribute('data-theme-mode', mode);

    /* Sync desktop selector trigger label & state */
    document.querySelectorAll('[data-theme-menu-trigger]').forEach(function (trigger) {
      var modeLabel = mode === 'system' ? 'System' : (mode === 'light' ? 'Light' : 'Dark');
      trigger.setAttribute('aria-label', 'Theme: ' + modeLabel + ' (' + resolvedTheme + '). Switch Theme');
      var textEl = trigger.querySelector('.theme-current-text');
      if (textEl) {
        textEl.textContent = modeLabel;
      }
    });

    /* Sync all mode option buttons (desktop menu items + mobile segmented buttons) */
    document.querySelectorAll('[data-theme-option]').forEach(function (opt) {
      var optMode = opt.getAttribute('data-theme-option');
      var isSelected = optMode === mode;
      opt.classList.toggle('is-active', isSelected);
      if (opt.getAttribute('role') === 'menuitemradio') {
        opt.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      } else {
        opt.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      }
    });
  }

  function handleSystemChange() {
    if (getSavedMode() !== 'system') return;
    document.documentElement.classList.add('theme-transitioning');
    applyMode('system', false);
    window.setTimeout(function () {
      document.documentElement.classList.remove('theme-transitioning');
    }, 320);
  }

  function updateSystemListener(mode) {
    if (!mediaQuery) return;
    if (mode === 'system' && !osListenerAttached) {
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleSystemChange);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(handleSystemChange);
      }
      osListenerAttached = true;
    } else if (mode !== 'system' && osListenerAttached) {
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleSystemChange);
      } else if (typeof mediaQuery.removeListener === 'function') {
        mediaQuery.removeListener(handleSystemChange);
      }
      osListenerAttached = false;
    }
  }

  function applyMode(mode, persist) {
    var normalizedMode = VALID_MODES[mode] ? mode : 'system';
    var resolved = resolveTheme(normalizedMode);

    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-theme-mode', normalizedMode);
    document.documentElement.style.colorScheme = resolved;
    updateMetaThemeColor(resolved);

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, normalizedMode);
      } catch (e) {
        /* Ignore storage errors */
      }
    }

    updateSystemListener(normalizedMode);
    syncUI(normalizedMode, resolved);
  }

  function setMode(mode) {
    document.documentElement.classList.add('theme-transitioning');
    applyMode(mode, true);
    window.setTimeout(function () {
      document.documentElement.classList.remove('theme-transitioning');
    }, 320);
  }

  function closeAllMenus() {
    document.querySelectorAll('.theme-selector.open').forEach(function (wrap) {
      wrap.classList.remove('open');
      var trigger = wrap.querySelector('[data-theme-menu-trigger]');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });
  }

  /* Apply immediately before page content renders to prevent flash */
  var initialMode = getSavedMode();
  applyMode(initialMode, false);

  function bindControls() {
    var currentMode = getSavedMode();
    syncUI(currentMode, resolveTheme(currentMode));
    updateMetaThemeColor(resolveTheme(currentMode));

    /* Desktop dropdown trigger */
    document.querySelectorAll('[data-theme-menu-trigger]').forEach(function (trigger) {
      if (trigger.dataset.themeBound === 'true') return;
      trigger.dataset.themeBound = 'true';

      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var wrap = trigger.closest('.theme-selector');
        if (!wrap) return;
        var willOpen = !wrap.classList.contains('open');
        closeAllMenus();
        if (willOpen) {
          wrap.classList.add('open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });

    /* Theme option clicks (desktop menu + mobile segmented control) */
    document.querySelectorAll('[data-theme-option]').forEach(function (opt) {
      if (opt.dataset.themeBound === 'true') return;
      opt.dataset.themeBound = 'true';

      opt.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var chosenMode = opt.getAttribute('data-theme-option');
        setMode(chosenMode);
        closeAllMenus();
      });
    });

    /* Close menu on outside click or Escape */
    if (!document.documentElement.dataset.themeDocBound) {
      document.documentElement.dataset.themeDocBound = 'true';
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.theme-selector')) {
          closeAllMenus();
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          closeAllMenus();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindControls);
  } else {
    bindControls();
  }

  /* Sync across tabs */
  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY) {
      var nextMode = e.newValue && VALID_MODES[e.newValue] ? e.newValue : 'system';
      applyMode(nextMode, false);
    }
  });

  window.SBGTheme = {
    getMode: getSavedMode,
    getTheme: function () {
      return document.documentElement.getAttribute('data-theme') || getSystemTheme();
    },
    setMode: setMode,
    setTheme: setMode
  };
})();
