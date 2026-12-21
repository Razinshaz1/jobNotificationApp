/* ==========================================================================
   Job Notification Tracker — Client-Side Route Shell & View Renderer
   ==========================================================================
   Scope: Route skeleton, shared navigation, and static UI placeholders only.
   - No dataset, no matching, no filtering, no digest logic, no backend
   - No state management or saving
   - Zero page reloads between routes (History API on HTTP/HTTPS)
   - Graceful hash fallback on file:// protocol
   - Clicking the active link is a strict no-op (zero reload, zero flicker)
   ========================================================================== */

(function () {
  'use strict';

  var APP_NAME = 'Job Notification Tracker';

  var ROUTES = {
    '/': {
      title: APP_NAME,
      render: function () {
        return (
          '<section class="landing-hero">' +
            '<h1 class="landing-hero__title">Stop Missing The Right Jobs.</h1>' +
            '<p class="landing-hero__subtext">Precision-matched job discovery delivered daily at 9AM.</p>' +
            '<div class="landing-hero__actions">' +
              '<a href="/settings" class="btn btn--primary btn--lg" data-route-link>Start Tracking</a>' +
            '</div>' +
          '</section>'
        );
      }
    },
    '/dashboard': {
      title: 'Dashboard — ' + APP_NAME,
      mount: function (outlet) {
        if (window.JobsUI && typeof window.JobsUI.mountDashboard === 'function') {
          window.JobsUI.mountDashboard(outlet);
        }
      }
    },
    '/saved': {
      title: 'Saved — ' + APP_NAME,
      mount: function (outlet) {
        if (window.JobsUI && typeof window.JobsUI.mountSaved === 'function') {
          window.JobsUI.mountSaved(outlet);
        }
      }
    },
    '/digest': {
      title: 'Digest — ' + APP_NAME,
      mount: function (outlet) {
        if (window.DigestUI && typeof window.DigestUI.mountDigest === 'function') {
          window.DigestUI.mountDigest(outlet);
        }
      }
    },
    '/settings': {
      title: 'Settings — ' + APP_NAME,
      mount: function (outlet) {
        if (window.SettingsUI && typeof window.SettingsUI.mountSettings === 'function') {
          window.SettingsUI.mountSettings(outlet);
        }
      }
    },
    '/proof': {
      title: 'Proof — ' + APP_NAME,
      render: function () {
        return (
          '<div class="page-shell">' +
            '<header class="page-header">' +
              '<h1 class="page-header__title">Proof</h1>' +
              '<p class="page-header__subtext">Artifact collection and release verification records will appear here in a later step.</p>' +
            '</header>' +
          '</div>'
        );
      }
    },
    '/jt/07-test': {
      title: 'Test Checklist — ' + APP_NAME,
      mount: function (outlet) {
        if (window.TestChecklist && typeof window.TestChecklist.mountTestChecklist === 'function') {
          window.TestChecklist.mountTestChecklist(outlet);
        }
      }
    },
    '/jt/08-ship': {
      title: 'Ship — ' + APP_NAME,
      mount: function (outlet) {
        if (window.TestChecklist && typeof window.TestChecklist.mountShip === 'function') {
          window.TestChecklist.mountShip(outlet);
        }
      }
    }
  };

  var NOT_FOUND_ROUTE = {
    title: 'Page Not Found — ' + APP_NAME,
    render: function () {
      return (
        '<div class="page-shell">' +
          '<header class="page-header">' +
            '<h1 class="page-header__title">Page Not Found</h1>' +
            '<p class="page-header__subtext">The page you are looking for does not exist.</p>' +
          '</header>' +
        '</div>'
      );
    }
  };

  var useHashRouting = window.location.protocol === 'file:';

  var routeOutlet = document.getElementById('route-outlet');
  var navLinks = document.querySelectorAll('.nav-bar [data-route-link]');
  var navToggle = document.getElementById('nav-toggle');
  var navMenu = document.getElementById('primary-nav');
  var navBar = document.querySelector('.nav-bar');

  var currentPath = null;

  function normalizePath(rawPath) {
    if (!rawPath) return '/';
    var clean = rawPath.split('?')[0].split('#')[0];
    if (!clean.startsWith('/')) {
      clean = '/' + clean;
    }
    if (clean.length > 1 && clean.endsWith('/')) {
      clean = clean.replace(/\/+$/, '');
    }
    return clean || '/';
  }

  function getCurrentPath() {
    if (useHashRouting) {
      var hash = window.location.hash.replace(/^#/, '');
      return normalizePath(hash || '/');
    }
    return normalizePath(window.location.pathname);
  }

  function setMenuOpen(isOpen) {
    if (!navMenu || !navToggle) return;
    navMenu.classList.toggle('is-open', isOpen);
    navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    navToggle.setAttribute(
      'aria-label',
      isOpen ? 'Close navigation menu' : 'Open navigation menu'
    );
  }

  function syncActiveLinks(path) {
    navLinks.forEach(function (link) {
      var targetPath = normalizePath(link.getAttribute('href'));
      var isActive = targetPath === path && link.classList.contains('nav-link');
      link.classList.toggle('is-active', isActive);
      if (targetPath === path) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function renderRoute(path) {
    var normalized = normalizePath(path);
    if (normalized === currentPath) {
      return;
    }

    currentPath = normalized;
    var route = Object.prototype.hasOwnProperty.call(ROUTES, normalized)
      ? ROUTES[normalized]
      : NOT_FOUND_ROUTE;

    if (window.JobsUI && typeof window.JobsUI.closeModal === 'function') {
      window.JobsUI.closeModal();
    }

    if (routeOutlet) {
      if (typeof route.mount === 'function') {
        route.mount(routeOutlet);
      } else {
        routeOutlet.innerHTML = route.render();
      }
    }

    document.title = route.title;
    syncActiveLinks(normalized);
  }

  function navigateTo(rawPath) {
    var targetPath = normalizePath(rawPath);
    setMenuOpen(false);

    /* Clicking the active link must NOT reload, push duplicate history, or flicker */
    if (targetPath === currentPath) {
      return;
    }

    if (useHashRouting) {
      window.location.hash = '#' + targetPath;
      renderRoute(targetPath);
    } else {
      window.history.pushState(null, '', targetPath);
      renderRoute(targetPath);
    }
  }

  /* Event delegation handles both top nav links and in-page CTA links */
  document.addEventListener('click', function (event) {
    var skip = event.target.closest('.skip-link');
    if (skip) {
      event.preventDefault();
      var mainEl = document.getElementById('main-content');
      if (mainEl) {
        mainEl.setAttribute('tabindex', '-1');
        mainEl.focus();
      }
      return;
    }

    var link = event.target.closest('[data-route-link]');
    if (!link) return;

    /* Preserve standard browser behavior for modified/new-tab clicks */
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    navigateTo(link.getAttribute('href'));
  });

  /* Browser Back / Forward navigation */
  if (useHashRouting) {
    window.addEventListener('hashchange', function () {
      renderRoute(getCurrentPath());
    });
  } else {
    window.addEventListener('popstate', function () {
      renderRoute(getCurrentPath());
    });
  }

  /* Mobile hamburger menu interactions */
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      var expanded = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!expanded);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
        setMenuOpen(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (!navMenu.classList.contains('is-open')) return;
      if (navBar && !navBar.contains(event.target)) {
        setMenuOpen(false);
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 768 && navMenu.classList.contains('is-open')) {
        setMenuOpen(false);
      }
    });
  }

  /* Initial route render */
  renderRoute(getCurrentPath());
})();
