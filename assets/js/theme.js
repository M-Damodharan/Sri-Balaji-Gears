/**
 * SRI BALAJI GEARS — SHARED THEME CONTROLLER
 * Applies saved theme before first paint to prevent FOUC, persists choice in localStorage,
 * and binds accessible desktop & mobile theme toggles.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'sbg-theme';
  var THEME_COLORS = {
    dark: '#071321',
    light: '#F5F5F2'
  };

  function getSavedTheme() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch (e) {
      /* Ignore storage access errors in restricted contexts */
    }
    return null;
  }

  function resolveInitialTheme() {
    var saved = getSavedTheme();
    if (saved) return saved;
    /* Default to Dark Mode for first-time visitors; respect dark system preference if present */
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'dark';
  }

  function updateMetaThemeColor(theme) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_COLORS[theme] || THEME_COLORS.dark);
    }
  }

  function syncToggleButtons(theme) {
    var isLight = theme === 'light';
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    buttons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      btn.setAttribute('aria-label', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
      var labelEl = btn.querySelector('.theme-toggle-label');
      if (labelEl) {
        labelEl.textContent = isLight ? 'Light Mode' : 'Dark Mode';
      }
    });
  }

  function applyTheme(theme, persist) {
    var normalized = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', normalized);
    document.documentElement.style.colorScheme = normalized;
    updateMetaThemeColor(normalized);

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, normalized);
      } catch (e) {
        /* Ignore storage errors */
      }
    }

    syncToggleButtons(normalized);
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    var next = current === 'light' ? 'dark' : 'light';
    document.documentElement.classList.add('theme-transitioning');
    applyTheme(next, true);
    window.setTimeout(function () {
      document.documentElement.classList.remove('theme-transitioning');
    }, 320);
  }

  /* Apply immediately before page content renders */
  applyTheme(resolveInitialTheme(), false);

  function bindControls() {
    var current = document.documentElement.getAttribute('data-theme') || 'dark';
    syncToggleButtons(current);
    updateMetaThemeColor(current);

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      if (btn.dataset.themeBound === 'true') return;
      btn.dataset.themeBound = 'true';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        toggleTheme();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindControls);
  } else {
    bindControls();
  }

  /* Sync across multiple open tabs */
  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
      applyTheme(e.newValue, false);
    }
  });

  window.SBGTheme = {
    getTheme: function () {
      return document.documentElement.getAttribute('data-theme') || 'dark';
    },
    setTheme: function (theme) {
      applyTheme(theme, true);
    },
    toggle: toggleTheme
  };
})();
