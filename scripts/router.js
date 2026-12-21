/* ==========================================================================
   Job Notification App — Client-Side Route Shell & Navigation Controller
   ==========================================================================
   Scope: Route skeleton and shared navigation only.
   - Zero page reloads between routes (History API on HTTP/HTTPS)
   - Graceful hash fallback on file:// protocol
   - Clicking the active link is a strict no-op (zero reload, zero flicker)
   - Unknown routes render the calm 404 Page Not Found view
   - Accessible mobile hamburger dropdown panel
   ========================================================================== */

(function () {
  'use strict';

  var PLACEHOLDER_SUBTEXT = 'This section will be built in the next step.';

  var ROUTES = {
    '/': {
      title: 'Home',
      subtext: PLACEHOLDER_SUBTEXT
    },
    '/dashboard': {
      title: 'Dashboard',
      subtext: PLACEHOLDER_SUBTEXT
    },
    '/saved': {
      title: 'Saved',
      subtext: PLACEHOLDER_SUBTEXT
    },
    '/digest': {
      title: 'Digest',
      subtext: PLACEHOLDER_SUBTEXT
    },
    '/settings': {
      title: 'Settings',
      subtext: PLACEHOLDER_SUBTEXT
    },
    '/proof': {
      title: 'Proof',
      subtext: PLACEHOLDER_SUBTEXT
    }
  };

  var NOT_FOUND_ROUTE = {
    title: 'Page Not Found',
    subtext: 'The page you are looking for does not exist.'
  };

  var useHashRouting = window.location.protocol === 'file:';
  var appName = 'Job Notification App';

  var routeHeading = document.getElementById('route-heading');
  var routeSubtext = document.getElementById('route-subtext');
  var navLinks = document.querySelectorAll('[data-route-link]');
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

    if (routeHeading) {
      routeHeading.textContent = route.title;
    }
    if (routeSubtext) {
      routeSubtext.textContent = route.subtext;
    }

    document.title = route.title + ' — ' + appName;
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

  /* Bind route link clicks */
  navLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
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
