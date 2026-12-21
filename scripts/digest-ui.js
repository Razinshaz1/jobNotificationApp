/* ==========================================================================
   Job Notification Tracker — Daily 9AM Digest Engine
   ==========================================================================
   - Persists one digest per local calendar day in localStorage:
     jobTrackerDigest_{YYYY-MM-DD}
   - If today's digest already exists, loads existing instead of regenerating.
   - Top 10 jobs sorted by:
       1) matchScore descending
       2) postedDaysAgo ascending
   - Copy Digest to Clipboard (plain text) & Create Email Draft (mailto:)
   ========================================================================== */

(function () {
  'use strict';

  var DIGEST_PREFIX = 'jobTrackerDigest_';
  var EMAIL_SUBJECT = 'My 9AM Job Digest';
  var HEADER_TITLE = 'Top 10 Jobs For You — 9AM Digest';
  var FOOTER_TEXT = 'This digest was generated based on your preferences.';
  var DEMO_NOTE = 'Demo Mode: Daily 9AM trigger simulated manually.';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLocalDateKey(dateObj) {
    var d = dateObj || new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function formatDisplayDate(dateObj) {
    var d = dateObj || new Date();
    try {
      return d.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (err) {
      return getLocalDateKey(d);
    }
  }

  function getStorageKey(dateKey) {
    return DIGEST_PREFIX + (dateKey || getLocalDateKey());
  }

  function loadDigest(dateKey) {
    var key = getStorageKey(dateKey);
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items)) return null;
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function saveDigest(digest) {
    if (!digest || !digest.dateKey) return;
    try {
      window.localStorage.setItem(getStorageKey(digest.dateKey), JSON.stringify(digest));
    } catch (err) {
      /* Ignore storage quota/availability errors */
    }
  }

  function buildDigest(jobs, prefs, matcher, dateObj) {
    var now = dateObj || new Date();
    var dateKey = getLocalDateKey(now);
    var threshold = prefs ? prefs.minMatchScore : 0;

    var scored = jobs.map(function (job) {
      return {
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        experience: job.experience,
        matchScore: matcher.computeMatchScore(job, prefs),
        postedDaysAgo: job.postedDaysAgo,
        applyUrl: job.applyUrl
      };
    });

    var matching = scored.filter(function (item) {
      return item.matchScore >= threshold;
    });

    matching.sort(function (a, b) {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      if (a.postedDaysAgo !== b.postedDaysAgo) return a.postedDaysAgo - b.postedDaysAgo;
      return a.company.localeCompare(b.company);
    });

    return {
      dateKey: dateKey,
      displayDate: formatDisplayDate(now),
      generatedAt: now.toISOString(),
      minMatchScore: threshold,
      items: matching.slice(0, 10)
    };
  }

  function formatDigestPlainText(digest) {
    var lines = [
      HEADER_TITLE,
      digest.displayDate,
      '',
      '----------------------------------------'
    ];

    digest.items.forEach(function (item, idx) {
      lines.push(
        (idx + 1) + '. ' + item.title + ' — ' + item.company,
        '   Location: ' + item.location + ' | Experience: ' + item.experience + ' | Match Score: ' + item.matchScore + '%',
        '   Apply: ' + item.applyUrl,
        ''
      );
    });

    lines.push('----------------------------------------');
    lines.push(FOOTER_TEXT);
    lines.push(DEMO_NOTE);
    return lines.join('\n');
  }

  function buildMailtoHref(digest) {
    var body = formatDigestPlainText(digest);
    return 'mailto:?subject=' + encodeURIComponent(EMAIL_SUBJECT) + '&body=' + encodeURIComponent(body);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'absolute';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function copyText(text, onDone) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () { onDone(true); },
        function () { onDone(fallbackCopy(text)); }
      );
    } else {
      onDone(fallbackCopy(text));
    }
  }

  function renderDigestCard(digest, matcher, loadedFromStorage) {
    var itemsHtml = digest.items
      .map(function (item, idx) {
        var band = matcher ? matcher.getScoreBand(item.matchScore) : 'badge--neutral';
        var rank = String(idx + 1).padStart(2, '0');
        return (
          '<li class="digest-item">' +
            '<div class="digest-item__main">' +
              '<div class="digest-item__top">' +
                '<span class="digest-item__rank">' + rank + '</span>' +
                '<h3 class="digest-item__title">' + escapeHtml(item.title) + '</h3>' +
              '</div>' +
              '<p class="digest-item__company">' + escapeHtml(item.company) + '</p>' +
              '<div class="digest-item__details">' +
                '<span>' + escapeHtml(item.location) + '</span>' +
                '<span>&middot;</span>' +
                '<span>' + escapeHtml(item.experience) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="digest-item__aside">' +
              '<span class="badge ' + band + '">' + item.matchScore + '% match</span>' +
              '<a href="' + escapeHtml(item.applyUrl) + '" class="btn btn--primary btn--sm" target="_blank" rel="noopener noreferrer">Apply</a>' +
            '</div>' +
          '</li>'
        );
      })
      .join('');

    return (
      '<div class="digest-actions">' +
        '<button type="button" class="btn btn--secondary" id="digest-copy-btn">Copy Digest to Clipboard</button>' +
        '<a href="' + escapeHtml(buildMailtoHref(digest)) + '" class="btn btn--secondary" id="digest-email-btn">Create Email Draft</a>' +
        '<span class="digest-feedback" id="digest-copy-feedback" role="status" aria-live="polite"></span>' +
      '</div>' +

      '<article class="digest-card" aria-label="Daily 9AM job digest">' +
        '<header class="digest-card__header">' +
          '<h2 class="digest-card__title">' + escapeHtml(HEADER_TITLE) + '</h2>' +
          '<p class="digest-card__date">' + escapeHtml(digest.displayDate) + '</p>' +
          (loadedFromStorage
            ? '<p class="digest-card__meta-note">Loaded from today’s saved digest (' + escapeHtml(digest.dateKey) + ').</p>'
            : '') +
        '</header>' +

        '<ol class="digest-list">' +
          itemsHtml +
        '</ol>' +

        '<footer class="digest-card__footer">' +
          '<p class="digest-card__footer-text">' + escapeHtml(FOOTER_TEXT) + '</p>' +
          '<p class="digest-demo-note">' + escapeHtml(DEMO_NOTE) + '</p>' +
        '</footer>' +
      '</article>'
    );
  }

  function bindDigestActions(digest) {
    var copyBtn = document.getElementById('digest-copy-btn');
    var feedback = document.getElementById('digest-copy-feedback');
    if (!copyBtn) return;

    var timer = null;
    copyBtn.addEventListener('click', function () {
      var text = formatDigestPlainText(digest);
      copyText(text, function (ok) {
        if (feedback) {
          feedback.textContent = ok
            ? 'Copied digest to clipboard.'
            : 'Unable to copy automatically.';
        }
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          if (feedback) feedback.textContent = '';
        }, 2500);
      });
    });
  }

  function renderRecentStatusUpdates() {
    var statusApi = window.JobStatus;
    var updates = statusApi ? statusApi.readUpdates() : [];
    var contentHtml;

    if (updates.length === 0) {
      contentHtml =
        '<p class="updates-empty">No status updates recorded yet. Change a job status on the Dashboard or Saved page to see activity here.</p>';
    } else {
      contentHtml =
        '<ul class="updates-list">' +
          updates.slice(0, 20).map(function (item) {
            var badgeCls = statusApi ? statusApi.getBadgeClass(item.status) : 'badge--neutral';
            var dateText = statusApi ? statusApi.formatChangedDate(item.changedAt) : item.changedAt;
            return (
              '<li class="updates-item">' +
                '<div class="updates-item__main">' +
                  '<h3 class="updates-item__title">' + escapeHtml(item.title) + '</h3>' +
                  '<p class="updates-item__company">' + escapeHtml(item.company) + '</p>' +
                '</div>' +
                '<div class="updates-item__aside">' +
                  '<span class="badge ' + badgeCls + '">' + escapeHtml(item.status) + '</span>' +
                  '<span class="updates-item__date">' + escapeHtml(dateText) + '</span>' +
                '</div>' +
              '</li>'
            );
          }).join('') +
        '</ul>';
    }

    return (
      '<section class="updates-card" aria-label="Recent status updates">' +
        '<header class="updates-card__header">' +
          '<h2 class="updates-card__title">Recent Status Updates</h2>' +
        '</header>' +
        contentHtml +
      '</section>'
    );
  }

  function mountDigest(outlet) {
    var matcher = window.JobMatcher;
    var jobs = Array.isArray(window.JOBS_DATA) ? window.JOBS_DATA : [];
    var prefs = matcher ? matcher.loadPreferences() : null;
    var todayKey = getLocalDateKey();
    var existing = loadDigest(todayKey);

    outlet.innerHTML =
      '<div class="digest-shell">' +
        '<header class="page-header">' +
          '<h1 class="page-header__title">Digest</h1>' +
          '<p class="page-header__subtext">Your daily summary of the highest-matching roles based on your saved preferences.</p>' +
          '<p class="digest-demo-note">' + escapeHtml(DEMO_NOTE) + '</p>' +
        '</header>' +
        '<div id="digest-body"></div>' +
        renderRecentStatusUpdates() +
      '</div>';

    var bodyEl = document.getElementById('digest-body');

    /* Edge Case 1: Preferences not set */
    if (!prefs) {
      bodyEl.innerHTML =
        '<section class="state-empty" role="status" aria-label="Preferences required">' +
          '<h2 class="state-empty__title">Set preferences to generate a personalized digest.</h2>' +
          '<p class="state-empty__body">Configure your role keywords, preferred locations, work mode, experience level, and skills to build today’s 9AM summary.</p>' +
          '<a href="/settings" class="btn btn--primary" data-route-link>Go to Settings</a>' +
        '</section>';
      return;
    }

    /* Render persisted digest immediately if it already exists for today */
    if (existing && existing.items.length > 0) {
      bodyEl.innerHTML =
        '<div class="digest-controls">' +
          '<button type="button" class="btn btn--secondary" id="digest-generate-btn">Generate Today\'s 9AM Digest (Simulated)</button>' +
          '<div id="digest-output" class="digest-output">' +
            renderDigestCard(existing, matcher, true) +
          '</div>' +
        '</div>';

      bindDigestActions(existing);
      document.getElementById('digest-generate-btn').addEventListener('click', function () {
        /* Strictly load existing digest instead of regenerating */
        var persisted = loadDigest(todayKey) || existing;
        var outEl = document.getElementById('digest-output');
        outEl.innerHTML = renderDigestCard(persisted, matcher, true);
        bindDigestActions(persisted);
      });
      return;
    }

    /* No digest generated for today yet */
    bodyEl.innerHTML =
      '<div class="digest-controls">' +
        '<button type="button" class="btn btn--primary" id="digest-generate-btn">Generate Today\'s 9AM Digest (Simulated)</button>' +
        '<div id="digest-output" class="digest-output"></div>' +
      '</div>';

    var genBtn = document.getElementById('digest-generate-btn');
    var outputEl = document.getElementById('digest-output');

    genBtn.addEventListener('click', function () {
      /* If a digest was already persisted for today, load it instead of regenerating */
      var persisted = loadDigest(todayKey);
      if (persisted && persisted.items.length > 0) {
        outputEl.innerHTML = renderDigestCard(persisted, matcher, true);
        bindDigestActions(persisted);
        genBtn.className = 'btn btn--secondary';
        return;
      }

      var generated = buildDigest(jobs, prefs, matcher, new Date());

      /* Edge Case 2: No matching roles */
      if (generated.items.length === 0) {
        outputEl.innerHTML =
          '<section class="state-empty" role="status" aria-label="No matching roles">' +
            '<h2 class="state-empty__title">No matching roles today. Check again tomorrow.</h2>' +
            '<p class="state-empty__body">No current listings met your minimum match score of ' + generated.minMatchScore + '%. You can adjust your threshold or preferences in Settings.</p>' +
            '<a href="/settings" class="btn btn--secondary" data-route-link>Adjust Preferences</a>' +
          '</section>';
        return;
      }

      saveDigest(generated);
      outputEl.innerHTML = renderDigestCard(generated, matcher, false);
      bindDigestActions(generated);
      genBtn.className = 'btn btn--secondary';
    });
  }

  var api = {
    getLocalDateKey: getLocalDateKey,
    buildDigest: buildDigest,
    formatDigestPlainText: formatDigestPlainText,
    buildMailtoHref: buildMailtoHref,
    mountDigest: mountDigest
  };

  if (typeof window !== 'undefined') {
    window.DigestUI = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
