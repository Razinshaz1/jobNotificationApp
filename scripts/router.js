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
      render: function () {
        return (
          '<div class="page-shell">' +
            '<header class="page-header">' +
              '<h1 class="page-header__title">Dashboard</h1>' +
            '</header>' +
            '<section class="state-empty" aria-label="Dashboard status">' +
              '<p class="state-empty__body">No jobs yet. In the next step, you will load a realistic dataset.</p>' +
            '</section>' +
          '</div>'
        );
      }
    },
    '/saved': {
      title: 'Saved — ' + APP_NAME,
      render: function () {
        return (
          '<div class="page-shell">' +
            '<header class="page-header">' +
              '<h1 class="page-header__title">Saved</h1>' +
            '</header>' +
            '<section class="state-empty" aria-label="Saved jobs status">' +
              '<h2 class="state-empty__title">No saved jobs yet</h2>' +
              '<p class="state-empty__body">Jobs you bookmark from the dashboard will appear here for focused review. No roles have been saved yet.</p>' +
            '</section>' +
          '</div>'
        );
      }
    },
    '/digest': {
      title: 'Digest — ' + APP_NAME,
      render: function () {
        return (
          '<div class="page-shell">' +
            '<header class="page-header">' +
              '<h1 class="page-header__title">Digest</h1>' +
            '</header>' +
            '<section class="state-empty" aria-label="Daily digest status">' +
              '<h2 class="state-empty__title">Daily summary arriving soon</h2>' +
              '<p class="state-empty__body">A calm morning briefing of precision-matched opportunities will be generated here daily at 9AM once digest delivery is enabled.</p>' +
            '</section>' +
          '</div>'
        );
      }
    },
    '/settings': {
      title: 'Settings — ' + APP_NAME,
      render: function () {
        return (
          '<div class="page-shell">' +
            '<header class="page-header">' +
              '<h1 class="page-header__title">Settings</h1>' +
              '<p class="page-header__subtext">Placeholder fields for future tracking preferences. No values are saved in this step.</p>' +
            '</header>' +
            '<section class="card card--spacious" aria-label="Preference placeholders">' +
              '<form class="settings-form" onsubmit="return false;">' +
                '<div class="field">' +
                  '<label class="field__label" for="pref-role-keywords">Role keywords</label>' +
                  '<input' +
                    ' class="input"' +
                    ' id="pref-role-keywords"' +
                    ' type="text"' +
                    ' placeholder="e.g., Frontend Engineer, Product Designer, Backend Developer"' +
                  '>' +
                  '<span class="field__hint">Separate multiple titles or keywords with commas.</span>' +
                '</div>' +

                '<div class="field">' +
                  '<label class="field__label" for="pref-locations">Preferred locations</label>' +
                  '<input' +
                    ' class="input"' +
                    ' id="pref-locations"' +
                    ' type="text"' +
                    ' placeholder="e.g., Bengaluru, Mumbai, London"' +
                  '>' +
                  '<span class="field__hint">List one or more cities or regions.</span>' +
                '</div>' +

                '<fieldset class="mode-group">' +
                  '<legend class="field__label">Mode</legend>' +
                  '<div class="mode-group__options">' +
                    '<label class="mode-option">' +
                      '<input class="mode-option__input" type="radio" name="work-mode" value="remote">' +
                      '<span>Remote</span>' +
                    '</label>' +
                    '<label class="mode-option">' +
                      '<input class="mode-option__input" type="radio" name="work-mode" value="hybrid">' +
                      '<span>Hybrid</span>' +
                    '</label>' +
                    '<label class="mode-option">' +
                      '<input class="mode-option__input" type="radio" name="work-mode" value="onsite">' +
                      '<span>Onsite</span>' +
                    '</label>' +
                  '</div>' +
                '</fieldset>' +

                '<div class="field">' +
                  '<label class="field__label" for="pref-experience">Experience level</label>' +
                  '<div class="select-wrapper">' +
                    '<select class="select" id="pref-experience">' +
                      '<option value="" selected>Select experience level</option>' +
                      '<option value="entry">Entry / Fresher</option>' +
                      '<option value="0-2">0–2 years</option>' +
                      '<option value="2-5">2–5 years</option>' +
                      '<option value="5-plus">5+ years</option>' +
                      '<option value="lead">Lead / Principal</option>' +
                    '</select>' +
                  '</div>' +
                '</div>' +

                '<div class="card__footer">' +
                  '<p class="settings-note">UI placeholder only &mdash; preference saving will be added in a later step.</p>' +
                '</div>' +
              '</form>' +
            '</section>' +
          '</div>'
        );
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

    if (routeOutlet) {
      routeOutlet.innerHTML = route.render();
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
