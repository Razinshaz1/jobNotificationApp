/* ==========================================================================
   Job Notification Tracker — Built-In Test Checklist & Ship Gate Lock
   ==========================================================================
   Routes:
     /jt/07-test  -> 10-item interactive checklist persisted in localStorage
                     under key: jobTrackerTestStatus
     /jt/08-ship  -> Locked until all 10 checklist items are checked.
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'jobTrackerTestStatus';

  var TEST_ITEMS = [
    {
      id: 'prefs-persist',
      label: 'Preferences persist after refresh',
      tip: 'Save preferences on /settings, reload the page, and confirm every field remains prefilled.'
    },
    {
      id: 'match-score',
      label: 'Match score calculates correctly',
      tip: 'Save known keywords, city, mode, experience, and skills; verify a job card score sums exact rule points (capped at 100).'
    },
    {
      id: 'show-only-matches',
      label: '"Show only matches" toggle works',
      tip: 'On /dashboard, enable "Show only jobs above my threshold" and confirm only jobs >= minMatchScore remain.'
    },
    {
      id: 'save-persist',
      label: 'Save job persists after refresh',
      tip: 'Click Save on a job card, refresh the browser, and confirm it still appears on /saved.'
    },
    {
      id: 'apply-new-tab',
      label: 'Apply opens in new tab',
      tip: 'Click Apply on any job card or detail modal and confirm the external link opens in a new browser tab.'
    },
    {
      id: 'status-persist',
      label: 'Status update persists after refresh',
      tip: 'Change a job status to Applied or Selected, refresh the browser, and confirm the badge and active button remain.'
    },
    {
      id: 'status-filter',
      label: 'Status filter works correctly',
      tip: 'Filter /dashboard by Applied (optionally with another dropdown) and verify only matching jobs display.'
    },
    {
      id: 'digest-top-10',
      label: 'Digest generates top 10 by score',
      tip: 'On /digest, generate today\'s digest and verify up to 10 jobs sorted by match score desc, then postedDaysAgo asc.'
    },
    {
      id: 'digest-persist',
      label: 'Digest persists for the day',
      tip: 'Refresh /digest after generating and confirm the exact same saved digest loads from localStorage.'
    },
    {
      id: 'no-console-errors',
      label: 'No console errors on main pages',
      tip: 'Open DevTools Console and visit /, /dashboard, /saved, /digest, /settings, and /proof; confirm zero errors.'
    }
  ];

  var TOTAL_TESTS = TEST_ITEMS.length;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createEmptyStatusMap() {
    var map = Object.create(null);
    TEST_ITEMS.forEach(function (item) {
      map[item.id] = false;
    });
    return map;
  }

  function readStatusMap() {
    var base = createEmptyStatusMap();
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return base;
      }
      TEST_ITEMS.forEach(function (item) {
        base[item.id] = parsed[item.id] === true;
      });
      return base;
    } catch (err) {
      return base;
    }
  }

  function writeStatusMap(map) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (err) {
      /* Storage unavailable; keep UI responsive */
    }
  }

  function resetStatusMap() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      /* Ignore storage failure */
    }
    return createEmptyStatusMap();
  }

  function countPassed(map) {
    var state = map || readStatusMap();
    return TEST_ITEMS.reduce(function (total, item) {
      return total + (state[item.id] === true ? 1 : 0);
    }, 0);
  }

  function areAllPassed(map) {
    return countPassed(map) === TOTAL_TESTS;
  }

  function renderSummaryCallout(passed) {
    if (passed === TOTAL_TESTS) {
      return (
        '<div class="callout callout--success" role="status">' +
          '<p class="callout__title">All tests passed.</p>' +
          '<p class="callout__body">Ship gate is unlocked. You may proceed to /jt/08-ship.</p>' +
        '</div>'
      );
    }
    return (
      '<div class="callout callout--warning" role="status">' +
        '<p class="callout__title">Resolve all issues before shipping.</p>' +
        '<p class="callout__body">' + (TOTAL_TESTS - passed) + ' remaining verification ' +
        ((TOTAL_TESTS - passed) === 1 ? 'item' : 'items') + ' must be checked before /jt/08-ship unlocks.</p>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     /jt/07-test View
     ------------------------------------------------------------------------ */
  function mountTestChecklist(outlet) {
    var state = readStatusMap();
    var initialPassed = countPassed(state);
    var initialPct = Math.round((initialPassed / TOTAL_TESTS) * 100);

    var listHtml = TEST_ITEMS.map(function (item) {
      var checked = state[item.id] === true;
      var tipId = 'jt-tip-' + item.id;
      return (
        '<li class="jt-item">' +
          '<div class="jt-item__row">' +
            '<label class="checkbox jt-item__label">' +
              '<input' +
                ' type="checkbox"' +
                ' class="checkbox__input"' +
                ' data-test-id="' + escapeHtml(item.id) + '"' +
                (checked ? ' checked' : '') +
              '>' +
              '<span class="checkbox__label">' + escapeHtml(item.label) + '</span>' +
            '</label>' +
            '<button' +
              ' type="button"' +
              ' class="jt-tip-btn"' +
              ' data-tip-toggle="' + escapeHtml(tipId) + '"' +
              ' aria-expanded="false"' +
              ' aria-controls="' + escapeHtml(tipId) + '"' +
              ' title="' + escapeHtml(item.tip) + '"' +
            '>How to test</button>' +
          '</div>' +
          '<p class="jt-tip-panel" id="' + escapeHtml(tipId) + '" hidden>' +
            escapeHtml(item.tip) +
          '</p>' +
        '</li>'
      );
    }).join('');

    outlet.innerHTML =
      '<div class="jt-shell">' +
        '<header class="page-header">' +
          '<h1 class="page-header__title">Built-In Test Checklist</h1>' +
          '<p class="page-header__subtext">Verify each core workflow before unlocking the shipping route. State persists locally in your browser.</p>' +
        '</header>' +

        '<section class="jt-summary" aria-label="Test result summary">' +
          '<div class="jt-summary__top">' +
            '<p class="jt-summary__count" id="jt-passed-count" aria-live="polite">Tests Passed: ' + initialPassed + ' / ' + TOTAL_TESTS + '</p>' +
            '<div class="jt-summary__actions">' +
              '<button type="button" class="btn btn--secondary btn--sm" id="jt-reset-btn">Reset Test Status</button>' +
            '</div>' +
          '</div>' +
          '<div class="jt-progress" role="progressbar" id="jt-progress-bar" aria-valuemin="0" aria-valuemax="' + TOTAL_TESTS + '" aria-valuenow="' + initialPassed + '" aria-label="Tests passed progress">' +
            '<div class="jt-progress__fill' + (initialPassed === TOTAL_TESTS ? ' is-complete' : '') + '" id="jt-progress-fill" style="width: ' + initialPct + '%;"></div>' +
          '</div>' +
          '<div id="jt-summary-callout">' + renderSummaryCallout(initialPassed) + '</div>' +
        '</section>' +

        '<section class="jt-list-card" aria-label="Verification items">' +
          '<ul class="jt-list" id="jt-checklist">' + listHtml + '</ul>' +
        '</section>' +

        '<footer class="jt-footer">' +
          '<p class="jt-footer__meta" id="jt-ship-status-note">' +
            (initialPassed === TOTAL_TESTS
              ? 'Ship route unlocked.'
              : 'Ship route (/jt/08-ship) is locked until 10 / 10 tests pass.') +
          '</p>' +
          '<a href="/jt/08-ship" class="btn ' + (initialPassed === TOTAL_TESTS ? 'btn--primary' : 'btn--secondary') + '" id="jt-ship-link" data-route-link>' +
            (initialPassed === TOTAL_TESTS ? 'Proceed to Ship' : 'View Ship Lock') +
          '</a>' +
        '</footer>' +
      '</div>';

    var listEl = document.getElementById('jt-checklist');
    var countEl = document.getElementById('jt-passed-count');
    var progressBar = document.getElementById('jt-progress-bar');
    var progressFill = document.getElementById('jt-progress-fill');
    var calloutEl = document.getElementById('jt-summary-callout');
    var shipNoteEl = document.getElementById('jt-ship-status-note');
    var shipLinkEl = document.getElementById('jt-ship-link');
    var resetBtn = document.getElementById('jt-reset-btn');

    function syncSummary() {
      var passed = countPassed(state);
      var pct = Math.round((passed / TOTAL_TESTS) * 100);
      var complete = passed === TOTAL_TESTS;

      countEl.textContent = 'Tests Passed: ' + passed + ' / ' + TOTAL_TESTS;
      progressBar.setAttribute('aria-valuenow', String(passed));
      progressFill.style.width = pct + '%';
      progressFill.classList.toggle('is-complete', complete);
      calloutEl.innerHTML = renderSummaryCallout(passed);
      shipNoteEl.textContent = complete
        ? 'Ship route unlocked.'
        : 'Ship route (/jt/08-ship) is locked until 10 / 10 tests pass.';
      shipLinkEl.className = 'btn ' + (complete ? 'btn--primary' : 'btn--secondary');
      shipLinkEl.textContent = complete ? 'Proceed to Ship' : 'View Ship Lock';
    }

    listEl.addEventListener('change', function (event) {
      var input = event.target.closest('input[type="checkbox"][data-test-id]');
      if (!input) return;
      var id = input.getAttribute('data-test-id');
      state[id] = input.checked === true;
      writeStatusMap(state);
      syncSummary();
    });

    listEl.addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-tip-toggle]');
      if (!btn) return;
      var panelId = btn.getAttribute('data-tip-toggle');
      var panel = document.getElementById(panelId);
      if (!panel) return;
      var nextOpen = panel.hidden;
      panel.hidden = !nextOpen;
      btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    });

    resetBtn.addEventListener('click', function () {
      state = resetStatusMap();
      var inputs = listEl.querySelectorAll('input[type="checkbox"][data-test-id]');
      inputs.forEach(function (input) {
        input.checked = false;
      });
      syncSummary();
    });
  }

  /* ------------------------------------------------------------------------
     /jt/08-ship View (Locked until all 10 tests are checked)
     ------------------------------------------------------------------------ */
  function mountShip(outlet) {
    var state = readStatusMap();
    var passed = countPassed(state);
    var unlocked = areAllPassed(state);

    if (!unlocked) {
      outlet.innerHTML =
        '<div class="jt-shell">' +
          '<header class="page-header">' +
            '<h1 class="page-header__title">Ship</h1>' +
          '</header>' +
          '<section class="ship-card ship-card--locked" role="alert" aria-label="Ship route locked">' +
            '<span class="badge badge--warning">Locked</span>' +
            '<h2 class="ship-card__title">Complete all tests before shipping.</h2>' +
            '<p class="ship-card__body">Tests Passed: ' + passed + ' / ' + TOTAL_TESTS + '. Navigation to this step remains locked until every item in the Built-In Test Checklist is verified.</p>' +
            '<div class="ship-card__actions">' +
              '<a href="/jt/07-test" class="btn btn--primary" data-route-link>Go to Test Checklist</a>' +
              '<a href="/dashboard" class="btn btn--secondary" data-route-link>Back to Dashboard</a>' +
            '</div>' +
          '</section>' +
        '</div>';
      return;
    }

    outlet.innerHTML =
      '<div class="jt-shell">' +
        '<header class="page-header">' +
          '<h1 class="page-header__title">Ship</h1>' +
        '</header>' +
        '<section class="ship-card ship-card--ready" role="status" aria-label="Ready to ship">' +
          '<span class="badge badge--success">All Tests Passed</span>' +
          '<h2 class="ship-card__title">Ready to ship.</h2>' +
          '<p class="ship-card__body">Tests Passed: ' + TOTAL_TESTS + ' / ' + TOTAL_TESTS + '. All built-in verification checks are complete and persisted.</p>' +
          '<div class="ship-card__actions">' +
            '<a href="/jt/07-test" class="btn btn--secondary" data-route-link>Review Test Checklist</a>' +
            '<a href="/proof" class="btn btn--primary" data-route-link>View Proof</a>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    TEST_ITEMS: TEST_ITEMS,
    TOTAL_TESTS: TOTAL_TESTS,
    readStatusMap: readStatusMap,
    writeStatusMap: writeStatusMap,
    resetStatusMap: resetStatusMap,
    countPassed: countPassed,
    areAllPassed: areAllPassed,
    mountTestChecklist: mountTestChecklist,
    mountShip: mountShip
  };

  if (typeof window !== 'undefined') {
    window.TestChecklist = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
