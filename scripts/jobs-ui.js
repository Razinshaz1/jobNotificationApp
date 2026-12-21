/* ==========================================================================
   Job Notification Tracker — Job Rendering, Basic Filtering, Save & Modal
   ==========================================================================
   Scope: Rendering local dataset, basic filtering/sorting, localStorage save
   persistence, and job detail modal only.
   No preference matching, no scoring, no digest logic, no backend.
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'jnt_saved_jobs';
  var JOBS = Array.isArray(window.JOBS_DATA) ? window.JOBS_DATA : [];
  var JOBS_BY_ID = Object.create(null);

  JOBS.forEach(function (job) {
    JOBS_BY_ID[job.id] = job;
  });

  var filterState = {
    keyword: '',
    location: '',
    mode: '',
    experience: '',
    source: '',
    sort: 'latest'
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
      /* Storage unavailable; keep silent without breaking UI */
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

  function filterAndSortJobs() {
    var kw = filterState.keyword.trim().toLowerCase();

    var filtered = JOBS.filter(function (job) {
      if (kw) {
        var inTitle = job.title.toLowerCase().indexOf(kw) !== -1;
        var inCompany = job.company.toLowerCase().indexOf(kw) !== -1;
        if (!inTitle && !inCompany) return false;
      }
      if (filterState.location && job.location !== filterState.location) return false;
      if (filterState.mode && job.mode !== filterState.mode) return false;
      if (filterState.experience && job.experience !== filterState.experience) return false;
      if (filterState.source && job.source !== filterState.source) return false;
      return true;
    });

    filtered.sort(function (a, b) {
      if (filterState.sort === 'oldest') {
        if (b.postedDaysAgo !== a.postedDaysAgo) return b.postedDaysAgo - a.postedDaysAgo;
        return a.company.localeCompare(b.company);
      }
      if (filterState.sort === 'company') {
        var cmp = a.company.localeCompare(b.company);
        if (cmp !== 0) return cmp;
        return a.postedDaysAgo - b.postedDaysAgo;
      }
      /* Default: Latest first */
      if (a.postedDaysAgo !== b.postedDaysAgo) return a.postedDaysAgo - b.postedDaysAgo;
      return a.company.localeCompare(b.company);
    });

    return filtered;
  }

  function renderJobCard(job) {
    var saved = isJobSaved(job.id);
    var saveLabel = saved ? 'Saved' : 'Save';
    var saveClass = saved ? 'btn btn--secondary btn--sm btn--saved' : 'btn btn--secondary btn--sm';

    return (
      '<article class="job-card" data-job-id="' + escapeHtml(job.id) + '">' +
        '<header class="job-card__header">' +
          '<div class="job-card__heading">' +
            '<h2 class="job-card__title">' + escapeHtml(job.title) + '</h2>' +
            '<p class="job-card__company">' + escapeHtml(job.company) + '</p>' +
          '</div>' +
          '<span class="badge badge--neutral">' + escapeHtml(job.source) + '</span>' +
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
    var job = JOBS_BY_ID[jobId];
    if (!job) return;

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
      '<span class="badge badge--neutral">' + escapeHtml(job.source) + '</span>';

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

  /* Synchronize DOM save buttons (and remove unsaved card if on /saved) */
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

  /* Delegate card View / Save button clicks */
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

    var results = filterAndSortJobs();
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
        '<section class="state-empty" aria-label="No search results">' +
          '<h2 class="state-empty__title">No jobs match your search.</h2>' +
          '<p class="state-empty__body">Try adjusting your keyword or clearing one of the active filters to view available roles.</p>' +
        '</section>';
      return;
    }

    container.innerHTML =
      '<div class="jobs-grid">' +
        results.map(renderJobCard).join('') +
      '</div>';
  }

  function mountDashboard(outlet) {
    var locations = getUniqueSorted('location');
    var modes = ['Remote', 'Hybrid', 'Onsite'];
    var experiences = ['Fresher', '0-1', '1-3', '3-5'];
    var sources = ['LinkedIn', 'Naukri', 'Indeed'];

    outlet.innerHTML =
      '<div class="page-shell page-shell--wide">' +
        '<header class="page-header">' +
          '<div class="page-header__row">' +
            '<h1 class="page-header__title">Dashboard</h1>' +
            '<span class="page-header__count" id="dashboard-jobs-count">' + JOBS.length + ' jobs</span>' +
          '</div>' +
          '<p class="page-header__subtext">Browse current roles across Indian tech companies and startups. Save roles to review later or open the listing directly.</p>' +
        '</header>' +

        '<section class="filter-bar" aria-label="Filter jobs">' +
          '<div class="filter-bar__grid">' +
            '<div class="field">' +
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
              '<label class="field__label" for="filter-sort">Sort</label>' +
              '<div class="select-wrapper">' +
                '<select class="select" id="filter-sort">' +
                  '<option value="latest"' + (filterState.sort === 'latest' ? ' selected' : '') + '>Latest</option>' +
                  '<option value="oldest"' + (filterState.sort === 'oldest' ? ' selected' : '') + '>Oldest</option>' +
                  '<option value="company"' + (filterState.sort === 'company' ? ' selected' : '') + '>Company (A–Z)</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="filter-bar__footer">' +
            '<p class="filter-bar__status" id="filter-bar-status"></p>' +
            '<button type="button" class="btn btn--ghost btn--sm" id="filter-reset-btn"' + (hasActiveFilters() ? '' : ' hidden') + '>Clear filters</button>' +
          '</div>' +
        '</section>' +

        '<div id="dashboard-jobs-results"></div>' +
      '</div>';

    var kwInput = document.getElementById('filter-keyword');
    var locSelect = document.getElementById('filter-location');
    var modeSelect = document.getElementById('filter-mode');
    var expSelect = document.getElementById('filter-experience');
    var srcSelect = document.getElementById('filter-source');
    var sortSelect = document.getElementById('filter-sort');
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
    sortSelect.addEventListener('change', function () {
      filterState.sort = sortSelect.value;
      updateDashboardResults();
    });
    resetBtn.addEventListener('click', function () {
      filterState.keyword = '';
      filterState.location = '';
      filterState.mode = '';
      filterState.experience = '';
      filterState.source = '';
      filterState.sort = 'latest';
      kwInput.value = '';
      locSelect.value = '';
      modeSelect.value = '';
      expSelect.value = '';
      srcSelect.value = '';
      sortSelect.value = 'latest';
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
    var savedIds = readSavedIds();
    var savedJobs = savedIds
      .map(function (id) { return JOBS_BY_ID[id]; })
      .filter(Boolean);

    outlet.innerHTML =
      '<div class="page-shell page-shell--wide">' +
        '<header class="page-header">' +
          '<div class="page-header__row">' +
            '<h1 class="page-header__title">Saved</h1>' +
            '<span class="page-header__count" id="saved-jobs-count">' +
              (savedJobs.length === 1 ? '1 saved' : savedJobs.length + ' saved') +
            '</span>' +
          '</div>' +
          '<p class="page-header__subtext">Your bookmarked roles, stored locally in this browser for quick review.</p>' +
        '</header>' +
        '<div id="saved-jobs-container"></div>' +
      '</div>';

    var container = document.getElementById('saved-jobs-container');
    if (savedJobs.length === 0) {
      renderSavedEmptyState();
      return;
    }

    container.innerHTML =
      '<div class="jobs-grid" id="saved-jobs-grid">' +
        savedJobs.map(renderJobCard).join('') +
      '</div>';

    bindCardActions(container);
  }

  window.JobsUI = {
    mountDashboard: mountDashboard,
    mountSaved: mountSaved,
    closeModal: closeModal
  };
})();
