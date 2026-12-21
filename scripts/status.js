/* ==========================================================================
   Job Notification Tracker — Persistent Job Status & Notification Module
   ==========================================================================
   - Persists job statuses in localStorage as:
       jobTrackerStatus = { [jobId]: 'Not Applied' | 'Applied' | 'Rejected' | 'Selected' }
   - Persists status change history in localStorage as:
       jobTrackerStatusUpdates = [{ jobId, title, company, status, changedAt }]
   - Missing/cleared/invalid entries safely default to "Not Applied" (zero crashes).
   - Shows non-blocking auto-dismissing toast for Applied, Rejected, Selected.
   ========================================================================== */

(function () {
  'use strict';

  var STATUS_KEY = 'jobTrackerStatus';
  var UPDATES_KEY = 'jobTrackerStatusUpdates';
  var DEFAULT_STATUS = 'Not Applied';
  var VALID_STATUSES = ['Not Applied', 'Applied', 'Rejected', 'Selected'];
  var TOAST_STATUSES = {
    'Applied': true,
    'Rejected': true,
    'Selected': true
  };
  var MAX_UPDATES = 50;

  var toastTimer = null;

  function isValidStatus(value) {
    return VALID_STATUSES.indexOf(value) !== -1;
  }

  function readStatusMap() {
    try {
      var raw = window.localStorage.getItem(STATUS_KEY);
      if (!raw) return Object.create(null);
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return Object.create(null);
      }
      var clean = Object.create(null);
      Object.keys(parsed).forEach(function (jobId) {
        if (isValidStatus(parsed[jobId])) {
          clean[jobId] = parsed[jobId];
        }
      });
      return clean;
    } catch (err) {
      return Object.create(null);
    }
  }

  function writeStatusMap(map) {
    try {
      window.localStorage.setItem(STATUS_KEY, JSON.stringify(map));
    } catch (err) {
      /* Storage unavailable; keep UI responsive */
    }
  }

  function readUpdates() {
    try {
      var raw = window.localStorage.getItem(UPDATES_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (item) {
        return (
          item &&
          typeof item === 'object' &&
          typeof item.jobId === 'string' &&
          typeof item.title === 'string' &&
          typeof item.company === 'string' &&
          isValidStatus(item.status) &&
          typeof item.changedAt === 'string'
        );
      });
    } catch (err) {
      return [];
    }
  }

  function writeUpdates(updates) {
    try {
      window.localStorage.setItem(UPDATES_KEY, JSON.stringify(updates.slice(0, MAX_UPDATES)));
    } catch (err) {
      /* Ignore storage failure */
    }
  }

  function getStatus(jobId) {
    if (!jobId) return DEFAULT_STATUS;
    var map = readStatusMap();
    return isValidStatus(map[jobId]) ? map[jobId] : DEFAULT_STATUS;
  }

  function setStatus(job, nextStatus) {
    var safeStatus = isValidStatus(nextStatus) ? nextStatus : DEFAULT_STATUS;
    if (!job || !job.id) {
      return { changed: false, status: DEFAULT_STATUS, entry: null };
    }

    var map = readStatusMap();
    var previous = isValidStatus(map[job.id]) ? map[job.id] : DEFAULT_STATUS;
    if (previous === safeStatus) {
      return { changed: false, status: safeStatus, entry: null };
    }

    if (safeStatus === DEFAULT_STATUS) {
      delete map[job.id];
    } else {
      map[job.id] = safeStatus;
    }
    writeStatusMap(map);

    var entry = {
      jobId: job.id,
      title: String(job.title || ''),
      company: String(job.company || ''),
      status: safeStatus,
      changedAt: new Date().toISOString()
    };

    if (TOAST_STATUSES[safeStatus]) {
      var updates = readUpdates();
      updates.unshift(entry);
      writeUpdates(updates);
    }

    return { changed: true, status: safeStatus, entry: entry };
  }

  function getBadgeClass(status) {
    if (status === 'Applied') return 'badge--applied';
    if (status === 'Rejected') return 'badge--rejected';
    if (status === 'Selected') return 'badge--success';
    return 'badge--neutral';
  }

  function getButtonStateClass(status) {
    if (status === 'Applied') return 'is-active-applied';
    if (status === 'Rejected') return 'is-active-rejected';
    if (status === 'Selected') return 'is-active-selected';
    return 'is-active-neutral';
  }

  function getToastModifier(status) {
    if (status === 'Applied') return 'toast--applied';
    if (status === 'Rejected') return 'toast--rejected';
    if (status === 'Selected') return 'toast--selected';
    return '';
  }

  function formatChangedDate(isoString) {
    try {
      var d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }) + ', ' + d.toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch (err) {
      return isoString;
    }
  }

  function ensureToastRegion() {
    var region = document.getElementById('toast-region');
    if (region) return region;
    region = document.createElement('div');
    region.id = 'toast-region';
    region.className = 'toast-region';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    document.body.appendChild(region);
    return region;
  }

  function showToast(status) {
    if (!TOAST_STATUSES[status] || typeof document === 'undefined') return;
    var region = ensureToastRegion();
    window.clearTimeout(toastTimer);

    region.innerHTML =
      '<div class="toast ' + getToastModifier(status) + '" role="status">' +
        '<span class="toast__text">Status updated: ' + status + '</span>' +
      '</div>';

    var toastEl = region.firstElementChild;
    /* Trigger clean 180ms opacity transition without blocking UI */
    window.requestAnimationFrame(function () {
      if (toastEl) toastEl.classList.add('is-visible');
    });

    toastTimer = window.setTimeout(function () {
      if (!toastEl) return;
      toastEl.classList.remove('is-visible');
      window.setTimeout(function () {
        if (region.contains(toastEl)) {
          region.innerHTML = '';
        }
      }, 200);
    }, 2800);
  }

  var api = {
    STATUS_KEY: STATUS_KEY,
    UPDATES_KEY: UPDATES_KEY,
    DEFAULT_STATUS: DEFAULT_STATUS,
    VALID_STATUSES: VALID_STATUSES,
    TOAST_STATUSES: TOAST_STATUSES,
    isValidStatus: isValidStatus,
    readStatusMap: readStatusMap,
    readUpdates: readUpdates,
    getStatus: getStatus,
    setStatus: setStatus,
    getBadgeClass: getBadgeClass,
    getButtonStateClass: getButtonStateClass,
    formatChangedDate: formatChangedDate,
    showToast: showToast
  };

  if (typeof window !== 'undefined') {
    window.JobStatus = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
