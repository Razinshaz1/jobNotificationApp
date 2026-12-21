/* ==========================================================================
   Job Notification Tracker — Job Rendering, Match Badges, Filter & Modal
   ==========================================================================
   Scope: Local dataset rendering, AND filter combination, Latest / Match Score
   / Salary sorting, localStorage save persistence, and job detail modal.
   No digest logic, no backend.
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'jnt_saved_jobs';
  var JOBS = Array.isArray(window.JOBS_DATA) ? window.JOBS_DATA : [];
  var JOBS_BY_ID = Object.create(null);

  JOBS.forEach(function (job) {
    JOBS_BY_ID[job.id] = job;
  });

  /* Cached scoring records (computed once per preferences snapshot) */
  var currentPrefs = null;
  var scoredById = Object.create(null);
  var cachedEntries = [];

  var filterState = {
    keyword: '',
    location: '',
    mode: '',
    experience: '',
    source: '',
    status: '',
    sort: 'latest',
    aboveThresholdOnly: false
  };

  var modalLastTrigger = null;
  var modalCurrentJobId = null;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPosted(days) {
    if (days === 0) return 'Today';
    if (days === 1) return '1 day ago';
    return days + ' days ago';
  }

  function refreshScoreCache() {
    var matcher = window.JobMatcher;
    currentPrefs = matcher ? matcher.loadPreferences() : null;
    scoredById = Object.create(null);

    cachedEntries = JOBS.map(function (job) {
      var score = currentPrefs && matcher
        ? matcher.computeMatchScore(job, currentPrefs)
        : 0;
      var salaryValue = matcher
        ? matcher.extractAnnualSalary(job.salaryRange)
        : 0;
      var entry = {
        job: job,
        score: score,
        salaryValue: salaryValue,
        titleLower: job.title.toLowerCase(),
        companyLower: job.company.toLowerCase()
      };
      scoredById[job.id] = entry;
      return entry;
    });
  }

  function renderMatchBadge(score) {
    if (!currentPrefs || !window.JobMatcher) return '';
    var band = window.JobMatcher.getScoreBand(score);
    return (
      '<span class="badge ' + band + '" title="Deterministic match score">' +
        score + '% match' +
      '</span>'
    );
  }

  function readSavedIds() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (id) {
        return typeof id === 'string' && Object.prototype.hasOwnProperty.call(JOBS_BY_ID, id);
      });
    } catch (err) {
      return [];
    }
  }

  function writeSavedIds(ids) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch (err) {
      /* Storage unavailable; keep UI functional */
    }
  }

  function isJobSaved(id) {
    return readSavedIds().indexOf(id) !== -1;
  }

  function toggleSaveJob(id) {
    var ids = readSavedIds();
    var idx = ids.indexOf(id);
    var saved;
    if (idx === -1) {
      ids.unshift(id);
      saved = true;
    } else {
      ids.splice(idx, 1);
      saved = false;
    }
    writeSavedIds(ids);
    return saved;
  }

  function getUniqueSorted(field) {
    var seen = Object.create(null);
    var result = [];
    JOBS.forEach(function (job) {
      var val = job[field];
      if (val && !seen[val]) {
        seen[val] = true;
        result.push(val);
      }
    });
    return result.sort(function (a, b) {
      return a.localeCompare(b);
    });
  }

  function getJobStatus(jobId) {
    return window.JobStatus ? window.JobStatus.getStatus(jobId) : 'Not Applied';
  }

  function renderStatusBadge(status) {
    var cls = window.JobStatus ? window.JobStatus.getBadgeClass(status) : 'badge--neutral';
    return '<span class="badge ' + cls + '" data-status-badge>' + escapeHtml(status) + '</span>';
  }

  function renderStatusGroup(jobId, activeStatus) {
    var statuses = window.JobStatus
      ? window.JobStatus.VALID_STATUSES
      : ['Not Applied', 'Applied', 'Rejected', 'Selected'];

    return (
      '<div class="status-group" role="group" aria-label="Application status">' +
        statuses.map(function (st) {
          var isActive = st === activeStatus;
          var activeCls = isActive && window.JobStatus
            ? ' ' + window.JobStatus.getButtonStateClass(st)
            : '';
          return (
            '<button' +
              ' type="button"' +
              ' class="status-btn' + activeCls + '"' +
              ' data-action="status"' +
              ' data-job-id="' + escapeHtml(jobId) + '"' +
              ' data-status="' + escapeHtml(st) + '"' +
              ' aria-pressed="' + (isActive ? 'true' : 'false') + '"' +
            '>' +
              escapeHtml(st) +
            '</button>'
          );
        }).join('') +
      '</div>'
    );
  }

  function filterAndSortEntries() {
    var kw = filterState.keyword.trim().toLowerCase();
    var minScore = currentPrefs ? currentPrefs.minMatchScore : 0;
    var applyThreshold = Boolean(currentPrefs && filterState.aboveThresholdOnly);

    var filtered = cachedEntries.filter(function (entry) {
      var job = entry.job;
      if (kw && entry.titleLower.indexOf(kw) === -1 && entry.companyLower.indexOf(kw) === -1) {
        return false;
      }
      if (filterState.location && job.location !== filterState.location) return false;
      if (filterState.mode && job.mode !== filterState.mode) return false;
      if (filterState.experience && job.experience !== filterState.experience) return false;
      if (filterState.source && job.source !== filterState.source) return false;
      if (filterState.status && getJobStatus(job.id) !== filterState.status) return false;
      if (applyThreshold && entry.score < minScore) return false;
      return true;
    });

    filtered.sort(function (a, b) {
      if (filterState.sort === 'match') {
        if (b.score !== a.score) return b.score - a.score;
        if (a.job.postedDaysAgo !== b.job.postedDaysAgo) {
          return a.job.postedDaysAgo - b.job.postedDaysAgo;
        }
        return a.job.company.localeCompare(b.job.company);
      }
      if (filterState.sort === 'salary') {
        if (b.salaryValue !== a.salaryValue) return b.salaryValue - a.salaryValue;
        return a.job.postedDaysAgo - b.job.postedDaysAgo;
      }
      if (filterState.sort === 'oldest') {
        if (b.job.postedDaysAgo !== a.job.postedDaysAgo) {
          return b.job.postedDaysAgo - a.job.postedDaysAgo;
        }
        return a.job.company.localeCompare(b.job.company);
      }
      if (filterState.sort === 'company') {
        var cmp = a.job.company.localeCompare(b.job.company);
        if (cmp !== 0) return cmp;
        return a.job.postedDaysAgo - b.job.postedDaysAgo;
      }
      /* Default: Latest first */
      if (a.job.postedDaysAgo !== b.job.postedDaysAgo) {
        return a.job.postedDaysAgo - b.job.postedDaysAgo;
      }
      return a.job.company.localeCompare(b.job.company);
    });

    return filtered;
  }

  function renderJobCard(entry) {
    var job = entry.job;
    var saved = isJobSaved(job.id);
    var status = getJobStatus(job.id);
    var saveLabel = saved ? 'Saved' : 'Save';
    var saveClass = saved ? 'btn btn--secondary btn--sm btn--saved' : 'btn btn--secondary btn--sm';

    return (
      '<article class="job-card" data-job-id="' + escapeHtml(job.id) + '">' +
        '<header class="job-card__header">' +
          '<div class="job-card__heading">' +
            '<h2 class="job-card__title">' + escapeHtml(job.title) + '</h2>' +
            '<p class="job-card__company">' + escapeHtml(job.company) + '</p>' +
          '</div>' +
          '<div class="job-card__badges">' +
            renderStatusBadge(status) +
            renderMatchBadge(entry.score) +
            '<span class="badge badge--neutral">' + escapeHtml(job.source) + '</span>' +
          '</div>' +
        '</header>' +

        '<ul class="job-card__meta" aria-label="Role details">' +
          '<li class="job-card__meta-item">' +
            '<span class="job-card__meta-label">Location</span>' +
            '<span class="job-card__meta-value">' + escapeHtml(job.location) + ' &middot; ' + escapeHtml(job.mode) + '</span>' +
          '</li>' +
          '<li class="job-card__meta-item">' +
            '<span class="job-card__meta-label">Experience</span>' +
            '<span class="job-card__meta-value">' + escapeHtml(job.experience) + '</span>' +
          '</li>' +
          '<li class="job-card__meta-item">' +
            '<span class="job-card__meta-label">Salary</span>' +
            '<span class="job-card__meta-value">' + escapeHtml(job.salaryRange) + '</span>' +
          '</li>' +
        '</ul>' +

        '<div class="job-card__status-row">' +
          '<span class="job-card__meta-label">Status</span>' +
          renderStatusGroup(job.id, status) +
        '</div>' +

        '<footer class="job-card__footer">' +
          '<span class="job-card__posted">' + escapeHtml(formatPosted(job.postedDaysAgo)) + '</span>' +
          '<div class="job-card__actions">' +
            '<button type="button" class="btn btn--secondary btn--sm" data-action="view" data-job-id="' + escapeHtml(job.id) + '">View</button>' +
            '<button type="button" class="' + saveClass + '" data-action="save" data-job-id="' + escapeHtml(job.id) + '" aria-pressed="' + (saved ? 'true' : 'false') + '">' + saveLabel + '</button>' +
            '<a href="' + escapeHtml(job.applyUrl) + '" class="btn btn--primary btn--sm" target="_blank" rel="noopener noreferrer">Apply</a>' +
          '</div>' +
        '</footer>' +
      '</article>'
    );
  }

  function buildSelectOptions(values, selectedValue, placeholder) {
    var html = '<option value="">' + escapeHtml(placeholder) + '</option>';
    values.forEach(function (val) {
      var sel = val === selectedValue ? ' selected' : '';
      html += '<option value="' + escapeHtml(val) + '"' + sel + '>' + escapeHtml(val) + '</option>';
    });
    return html;
  }

  function hasActiveFilters() {
    return Boolean(
      filterState.keyword.trim() ||
      filterState.location ||
      filterState.mode ||
      filterState.experience ||
      filterState.source ||
      filterState.status ||
      filterState.aboveThresholdOnly ||
      filterState.sort !== 'latest'
    );
  }

  /* ------------------------------------------------------------------------
     Modal Management (singleton created lazily on body)
     ------------------------------------------------------------------------ */
  function ensureModal() {
    var existing = document.getElementById('job-modal-backdrop');
    if (existing) return existing;

    var backdrop = document.createElement('div');
    backdrop.id = 'job-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.hidden = true;
    backdrop.innerHTML =
      '<div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-job-title">' +
        '<header class="modal-dialog__header">' +
          '<div class="modal-dialog__heading">' +
            '<h2 class="modal-dialog__title" id="modal-job-title"></h2>' +
            '<p class="modal-dialog__company" id="modal-job-company"></p>' +
          '</div>' +
          '<button type="button" class="btn btn--secondary btn--sm" id="modal-close-btn" aria-label="Close job details">Close</button>' +
        '</header>' +
        '<div class="modal-dialog__meta" id="modal-job-meta"></div>' +
        '<section class="modal-dialog__section">' +
          '<h3 class="modal-dialog__section-label">Role Description</h3>' +
          '<p class="modal-dialog__description" id="modal-job-description"></p>' +
        '</section>' +
        '<section class="modal-dialog__section">' +
          '<h3 class="modal-dialog__section-label">Skills</h3>' +
          '<ul class="skill-list" id="modal-job-skills"></ul>' +
        '</section>' +
        '<section class="modal-dialog__section">' +
          '<h3 class="modal-dialog__section-label">Application Status</h3>' +
          '<div id="modal-job-status-group"></div>' +
        '</section>' +
        '<footer class="modal-dialog__footer">' +
          '<span class="job-card__posted" id="modal-job-posted"></span>' +
          '<div class="job-card__actions">' +
            '<button type="button" class="btn btn--secondary" id="modal-save-btn">Save</button>' +
            '<a href="#" class="btn btn--primary" id="modal-apply-btn" target="_blank" rel="noopener noreferrer">Apply</a>' +
          '</div>' +
        '</footer>' +
      '</div>';

    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', function (event) {
      if (event.target === backdrop) closeModal();
    });

    document.getElementById('modal-close-btn').addEventListener('click', closeModal);

    document.getElementById('modal-save-btn').addEventListener('click', function () {
      if (!modalCurrentJobId) return;
      var saved = toggleSaveJob(modalCurrentJobId);
      syncModalSaveButton(saved);
      syncCardSaveState(modalCurrentJobId, saved);
    });

    document.getElementById('modal-job-status-group').addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-action="status"][data-status]');
      if (!btn || !modalCurrentJobId) return;
      handleStatusChange(modalCurrentJobId, btn.getAttribute('data-status'));
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !backdrop.hidden) {
        closeModal();
      }
    });

    return backdrop;
  }

  function syncModalSaveButton(saved) {
    var btn = document.getElementById('modal-save-btn');
    if (!btn) return;
    btn.textContent = saved ? 'Saved' : 'Save';
    btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
    btn.classList.toggle('btn--saved', saved);
  }

  function openModal(jobId, triggerEl) {
    var entry = scoredById[jobId];
    if (!entry) return;
    var job = entry.job;

    var backdrop = ensureModal();
    modalLastTrigger = triggerEl || document.activeElement;
    modalCurrentJobId = jobId;

    document.getElementById('modal-job-title').textContent = job.title;
    document.getElementById('modal-job-company').textContent = job.company;
    document.getElementById('modal-job-description').textContent = job.description;
    document.getElementById('modal-job-posted').textContent = 'Posted ' + formatPosted(job.postedDaysAgo);

    document.getElementById('modal-job-meta').innerHTML =
      '<div class="modal-dialog__meta-item">' +
        '<span class="job-card__meta-label">Location</span>' +
        '<span class="job-card__meta-value">' + escapeHtml(job.location) + ' &middot; ' + escapeHtml(job.mode) + '</span>' +
      '</div>' +
      '<div class="modal-dialog__meta-item">' +
        '<span class="job-card__meta-label">Experience</span>' +
        '<span class="job-card__meta-value">' + escapeHtml(job.experience) + '</span>' +
      '</div>' +
      '<div class="modal-dialog__meta-item">' +
        '<span class="job-card__meta-label">Salary</span>' +
        '<span class="job-card__meta-value">' + escapeHtml(job.salaryRange) + '</span>' +
      '</div>' +
      renderStatusBadge(getJobStatus(job.id)) +
      renderMatchBadge(entry.score) +
      '<span class="badge badge--neutral">' + escapeHtml(job.source) + '</span>';

    document.getElementById('modal-job-status-group').innerHTML =
      renderStatusGroup(job.id, getJobStatus(job.id));

    document.getElementById('modal-job-skills').innerHTML = job.skills
      .map(function (skill) {
        return '<li class="skill-tag">' + escapeHtml(skill) + '</li>';
      })
      .join('');

    document.getElementById('modal-apply-btn').setAttribute('href', job.applyUrl);
    syncModalSaveButton(isJobSaved(job.id));

    backdrop.hidden = false;
    document.body.classList.add('modal-open');
    document.getElementById('modal-close-btn').focus();
  }

  function closeModal() {
    var backdrop = document.getElementById('job-modal-backdrop');
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    document.body.classList.remove('modal-open');
    modalCurrentJobId = null;
    if (modalLastTrigger && typeof modalLastTrigger.focus === 'function') {
      modalLastTrigger.focus();
    }
    modalLastTrigger = null;
  }

  /* Synchronize save button state in place without full list re-render */
  function syncCardSaveState(jobId, saved) {
    var savedView = document.getElementById('saved-jobs-grid');
    if (savedView && !saved) {
      var card = savedView.querySelector('.job-card[data-job-id="' + jobId + '"]');
      if (card) card.remove();
      var remaining = readSavedIds();
      updateSavedCount(remaining.length);
      if (remaining.length === 0) {
        renderSavedEmptyState();
      }
      return;
    }

    var buttons = document.querySelectorAll('.job-card button[data-action="save"][data-job-id="' + jobId + '"]');
    buttons.forEach(function (btn) {
      btn.textContent = saved ? 'Saved' : 'Save';
      btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      btn.classList.toggle('btn--saved', saved);
    });
  }

  function syncCardStatusState(jobId, status) {
    var statusApi = window.JobStatus;
    var badgeCls = statusApi ? statusApi.getBadgeClass(status) : 'badge--neutral';

    var cards = document.querySelectorAll('.job-card[data-job-id="' + jobId + '"]');
    cards.forEach(function (card) {
      var badge = card.querySelector('[data-status-badge]');
      if (badge) {
        badge.className = 'badge ' + badgeCls;
        badge.textContent = status;
      }
      var btns = card.querySelectorAll('button[data-action="status"]');
      btns.forEach(function (btn) {
        var btnStatus = btn.getAttribute('data-status');
        var isActive = btnStatus === status;
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        btn.className = 'status-btn' + (isActive && statusApi ? ' ' + statusApi.getButtonStateClass(btnStatus) : '');
      });
    });

    if (modalCurrentJobId === jobId) {
      var modalMetaBadge = document.querySelector('#modal-job-meta [data-status-badge]');
      if (modalMetaBadge) {
        modalMetaBadge.className = 'badge ' + badgeCls;
        modalMetaBadge.textContent = status;
      }
      var modalGroup = document.getElementById('modal-job-status-group');
      if (modalGroup) {
        modalGroup.innerHTML = renderStatusGroup(jobId, status);
      }
    }
  }

  function handleStatusChange(jobId, nextStatus) {
    var job = JOBS_BY_ID[jobId];
    if (!job || !window.JobStatus) return;

    var result = window.JobStatus.setStatus(job, nextStatus);
    if (!result.changed) return;

    var dashboardResults = document.getElementById('dashboard-jobs-results');
    if (dashboardResults && filterState.status) {
      updateDashboardResults();
      if (modalCurrentJobId === jobId) {
        syncCardStatusState(jobId, result.status);
      }
    } else {
      syncCardStatusState(jobId, result.status);
    }

    if (window.JobStatus.TOAST_STATUSES[result.status]) {
      window.JobStatus.showToast(result.status);
    }
  }

  function bindCardActions(container) {
    if (!container) return;
    container.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-action][data-job-id]');
      if (!button) return;
      var action = button.getAttribute('data-action');
      var jobId = button.getAttribute('data-job-id');

      if (action === 'view') {
        openModal(jobId, button);
      } else if (action === 'save') {
        var saved = toggleSaveJob(jobId);
        syncCardSaveState(jobId, saved);
        if (modalCurrentJobId === jobId) {
          syncModalSaveButton(saved);
        }
      } else if (action === 'status') {
        handleStatusChange(jobId, button.getAttribute('data-status'));
      }
    });
  }

  /* ------------------------------------------------------------------------
     /dashboard View
     ------------------------------------------------------------------------ */
  function updateDashboardResults() {
    var container = document.getElementById('dashboard-jobs-results');
    var countEl = document.getElementById('dashboard-jobs-count');
    var statusEl = document.getElementById('filter-bar-status');
    var resetBtn = document.getElementById('filter-reset-btn');
    if (!container) return;

    var results = filterAndSortEntries();
    var countText = results.length === 1 ? '1 job' : results.length + ' jobs';

    if (countEl) countEl.textContent = countText;
    if (statusEl) {
      statusEl.textContent = 'Showing ' + results.length + ' of ' + JOBS.length + ' roles';
    }
    if (resetBtn) {
      resetBtn.hidden = !hasActiveFilters();
    }

    if (results.length === 0) {
      container.innerHTML =
        '<section class="state-empty" aria-label="No matching roles">' +
          '<h2 class="state-empty__title">No roles match your criteria. Adjust filters or lower threshold.</h2>' +
          '<p class="state-empty__body">Broaden your keyword, clear one of the dropdown filters, or adjust your minimum match score in Settings.</p>' +
        '</section>';
      return;
    }

    container.innerHTML =
      '<div class="jobs-grid">' +
        results.map(renderJobCard).join('') +
      '</div>';
  }

  function mountDashboard(outlet) {
    refreshScoreCache();

    var locations = getUniqueSorted('location');
    var modes = ['Remote', 'Hybrid', 'Onsite'];
    var experiences = ['Fresher', '0-1', '1-3', '3-5'];
    var sources = ['LinkedIn', 'Naukri', 'Indeed'];
    var statuses = window.JobStatus
      ? window.JobStatus.VALID_STATUSES
      : ['Not Applied', 'Applied', 'Rejected', 'Selected'];
    var prefsSet = Boolean(currentPrefs);
    var threshold = prefsSet ? currentPrefs.minMatchScore : 40;

    var bannerHtml = prefsSet
      ? ''
      : '<div class="callout match-banner" role="status">' +
          '<div class="match-banner__content">' +
            '<p class="callout__title">Set your preferences to activate intelligent matching.</p>' +
            '<p class="callout__body">Add role keywords, preferred cities, work mode, experience level, and skills to score every listing deterministically.</p>' +
          '</div>' +
          '<a href="/settings" class="btn btn--secondary btn--sm" data-route-link>Configure Preferences</a>' +
        '</div>';

    outlet.innerHTML =
      '<div class="page-shell page-shell--wide">' +
        '<header class="page-header">' +
          '<div class="page-header__row">' +
            '<h1 class="page-header__title">Dashboard</h1>' +
            '<span class="page-header__count" id="dashboard-jobs-count">' + JOBS.length + ' jobs</span>' +
          '</div>' +
          '<p class="page-header__subtext">Browse current roles across Indian tech companies and startups. Save roles to review later or open the listing directly.</p>' +
        '</header>' +

        bannerHtml +

        '<section class="filter-bar" aria-label="Filter jobs">' +
          '<div class="filter-bar__grid">' +
            '<div class="field filter-bar__search">' +
              '<label class="field__label" for="filter-keyword">Search</label>' +
              '<input class="input" id="filter-keyword" type="search" placeholder="Title or company" value="' + escapeHtml(filterState.keyword) + '">' +
            '</div>' +

            '<div class="field">' +
              '<label class="field__label" for="filter-location">Location</label>' +
              '<div class="select-wrapper">' +
                '<select class="select" id="filter-location">' +
                  buildSelectOptions(locations, filterState.location, 'All locations') +
                '</select>' +
              '</div>' +
            '</div>' +

            '<div class="field">' +
              '<label class="field__label" for="filter-mode">Mode</label>' +
              '<div class="select-wrapper">' +
                '<select class="select" id="filter-mode">' +
                  buildSelectOptions(modes, filterState.mode, 'All modes') +
                '</select>' +
              '</div>' +
            '</div>' +

            '<div class="field">' +
              '<label class="field__label" for="filter-experience">Experience</label>' +
              '<div class="select-wrapper">' +
                '<select class="select" id="filter-experience">' +
                  buildSelectOptions(experiences, filterState.experience, 'All levels') +
                '</select>' +
              '</div>' +
            '</div>' +

            '<div class="field">' +
              '<label class="field__label" for="filter-source">Source</label>' +
              '<div class="select-wrapper">' +
                '<select class="select" id="filter-source">' +
                  buildSelectOptions(sources, filterState.source, 'All sources') +
                '</select>' +
              '</div>' +
            '</div>' +

            '<div class="field">' +
              '<label class="field__label" for="filter-status">Status</label>' +
              '<div class="select-wrapper">' +
                '<select class="select" id="filter-status">' +
                  buildSelectOptions(statuses, filterState.status, 'All') +
                '</select>' +
              '</div>' +
            '</div>' +

            '<div class="field">' +
              '<label class="field__label" for="filter-sort">Sort</label>' +
              '<div class="select-wrapper">' +
                '<select class="select" id="filter-sort">' +
                  '<option value="latest"' + (filterState.sort === 'latest' ? ' selected' : '') + '>Latest</option>' +
                  '<option value="match"' + (filterState.sort === 'match' ? ' selected' : '') + '>Match Score</option>' +
                  '<option value="salary"' + (filterState.sort === 'salary' ? ' selected' : '') + '>Salary</option>' +
                  '<option value="oldest"' + (filterState.sort === 'oldest' ? ' selected' : '') + '>Oldest</option>' +
                  '<option value="company"' + (filterState.sort === 'company' ? ' selected' : '') + '>Company (A–Z)</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="filter-bar__footer">' +
            '<div class="toggle-row">' +
              '<label class="checkbox' + (prefsSet ? '' : ' checkbox--disabled') + '">' +
                '<input' +
                  ' type="checkbox"' +
                  ' class="checkbox__input"' +
                  ' id="filter-threshold-toggle"' +
                  (prefsSet && filterState.aboveThresholdOnly ? ' checked' : '') +
                  (prefsSet ? '' : ' disabled') +
                '>' +
                '<span class="checkbox__label">Show only jobs above my threshold</span>' +
              '</label>' +
              (prefsSet
                ? '<span class="toggle-row__meta">(&ge; ' + threshold + '%)</span>'
                : '') +
            '</div>' +
            '<div class="toggle-row">' +
              '<p class="filter-bar__status" id="filter-bar-status"></p>' +
              '<button type="button" class="btn btn--ghost btn--sm" id="filter-reset-btn"' + (hasActiveFilters() ? '' : ' hidden') + '>Clear filters</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<div id="dashboard-jobs-results"></div>' +
      '</div>';

    var kwInput = document.getElementById('filter-keyword');
    var locSelect = document.getElementById('filter-location');
    var modeSelect = document.getElementById('filter-mode');
    var expSelect = document.getElementById('filter-experience');
    var srcSelect = document.getElementById('filter-source');
    var statusSelect = document.getElementById('filter-status');
    var sortSelect = document.getElementById('filter-sort');
    var thresholdToggle = document.getElementById('filter-threshold-toggle');
    var resetBtn = document.getElementById('filter-reset-btn');
    var resultsEl = document.getElementById('dashboard-jobs-results');

    kwInput.addEventListener('input', function () {
      filterState.keyword = kwInput.value;
      updateDashboardResults();
    });
    locSelect.addEventListener('change', function () {
      filterState.location = locSelect.value;
      updateDashboardResults();
    });
    modeSelect.addEventListener('change', function () {
      filterState.mode = modeSelect.value;
      updateDashboardResults();
    });
    expSelect.addEventListener('change', function () {
      filterState.experience = expSelect.value;
      updateDashboardResults();
    });
    srcSelect.addEventListener('change', function () {
      filterState.source = srcSelect.value;
      updateDashboardResults();
    });
    statusSelect.addEventListener('change', function () {
      filterState.status = statusSelect.value;
      updateDashboardResults();
    });
    sortSelect.addEventListener('change', function () {
      filterState.sort = sortSelect.value;
      updateDashboardResults();
    });
    thresholdToggle.addEventListener('change', function () {
      filterState.aboveThresholdOnly = thresholdToggle.checked;
      updateDashboardResults();
    });
    resetBtn.addEventListener('click', function () {
      filterState.keyword = '';
      filterState.location = '';
      filterState.mode = '';
      filterState.experience = '';
      filterState.source = '';
      filterState.status = '';
      filterState.sort = 'latest';
      filterState.aboveThresholdOnly = false;
      kwInput.value = '';
      locSelect.value = '';
      modeSelect.value = '';
      expSelect.value = '';
      srcSelect.value = '';
      statusSelect.value = '';
      sortSelect.value = 'latest';
      thresholdToggle.checked = false;
      updateDashboardResults();
    });

    bindCardActions(resultsEl);
    updateDashboardResults();
  }

  /* ------------------------------------------------------------------------
     /saved View
     ------------------------------------------------------------------------ */
  function updateSavedCount(count) {
    var countEl = document.getElementById('saved-jobs-count');
    if (countEl) {
      countEl.textContent = count === 1 ? '1 saved' : count + ' saved';
    }
  }

  function renderSavedEmptyState() {
    var container = document.getElementById('saved-jobs-container');
    if (!container) return;
    container.innerHTML =
      '<section class="state-empty" aria-label="Saved jobs status">' +
        '<h2 class="state-empty__title">No saved jobs yet</h2>' +
        '<p class="state-empty__body">Jobs you save from the dashboard will appear here for focused review and persist across reloads.</p>' +
        '<a href="/dashboard" class="btn btn--secondary" data-route-link>Browse Dashboard</a>' +
      '</section>';
  }

  function mountSaved(outlet) {
    refreshScoreCache();

    var savedIds = readSavedIds();
    var savedEntries = savedIds
      .map(function (id) { return scoredById[id]; })
      .filter(Boolean);

    outlet.innerHTML =
      '<div class="page-shell page-shell--wide">' +
        '<header class="page-header">' +
          '<div class="page-header__row">' +
            '<h1 class="page-header__title">Saved</h1>' +
            '<span class="page-header__count" id="saved-jobs-count">' +
              (savedEntries.length === 1 ? '1 saved' : savedEntries.length + ' saved') +
            '</span>' +
          '</div>' +
          '<p class="page-header__subtext">Your bookmarked roles, stored locally in this browser for quick review.</p>' +
        '</header>' +
        '<div id="saved-jobs-container"></div>' +
      '</div>';

    var container = document.getElementById('saved-jobs-container');
    if (savedEntries.length === 0) {
      renderSavedEmptyState();
      return;
    }

    container.innerHTML =
      '<div class="jobs-grid" id="saved-jobs-grid">' +
        savedEntries.map(renderJobCard).join('') +
      '</div>';

    bindCardActions(container);
  }

  window.JobsUI = {
    mountDashboard: mountDashboard,
    mountSaved: mountSaved,
    closeModal: closeModal
  };
})();
