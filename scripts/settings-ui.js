/* ==========================================================================
   Job Notification Tracker — /settings Preferences UI
   ==========================================================================
   Saves preferences to localStorage key: jobTrackerPreferences
   Prefills form automatically when preferences exist.
   ========================================================================== */

(function () {
  'use strict';

  var MODES = ['Remote', 'Hybrid', 'Onsite'];
  var EXPERIENCE_OPTIONS = [
    { value: '', label: 'Any experience level' },
    { value: 'Fresher', label: 'Fresher' },
    { value: '0-1', label: '0-1 years' },
    { value: '1-3', label: '1-3 years' },
    { value: '3-5', label: '3-5 years' }
  ];

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLocations() {
    var jobs = Array.isArray(window.JOBS_DATA) ? window.JOBS_DATA : [];
    var seen = Object.create(null);
    var locations = [];
    jobs.forEach(function (job) {
      if (job.location && !seen[job.location]) {
        seen[job.location] = true;
        locations.push(job.location);
      }
    });
    return locations.sort(function (a, b) {
      return a.localeCompare(b);
    });
  }

  function mountSettings(outlet) {
    var matcher = window.JobMatcher;
    var existing = matcher ? matcher.loadPreferences() : null;
    var locations = getLocations();

    var roleKeywordsVal = existing ? existing.roleKeywords.join(', ') : '';
    var skillsVal = existing ? existing.skills.join(', ') : '';
    var selectedLocations = existing ? existing.preferredLocations : [];
    var selectedModes = existing ? existing.preferredMode : [];
    var selectedExperience = existing ? existing.experienceLevel : '';
    var minScoreVal = existing ? existing.minMatchScore : 40;

    var locationOptionsHtml = locations
      .map(function (loc) {
        var isSel = selectedLocations.some(function (s) {
          return s.toLowerCase() === loc.toLowerCase();
        });
        return '<option value="' + escapeHtml(loc) + '"' + (isSel ? ' selected' : '') + '>' + escapeHtml(loc) + '</option>';
      })
      .join('');

    var modeCheckboxesHtml = MODES
      .map(function (mode) {
        var isChecked = selectedModes.some(function (s) {
          return s.toLowerCase() === mode.toLowerCase();
        });
        return (
          '<label class="checkbox mode-check">' +
            '<input type="checkbox" class="checkbox__input" name="preferredMode" value="' + escapeHtml(mode) + '"' + (isChecked ? ' checked' : '') + '>' +
            '<span class="checkbox__label">' + escapeHtml(mode) + '</span>' +
          '</label>'
        );
      })
      .join('');

    var expOptionsHtml = EXPERIENCE_OPTIONS
      .map(function (opt) {
        var isSel = opt.value === selectedExperience ? ' selected' : '';
        return '<option value="' + escapeHtml(opt.value) + '"' + isSel + '>' + escapeHtml(opt.label) + '</option>';
      })
      .join('');

    outlet.innerHTML =
      '<div class="page-shell">' +
        '<header class="page-header">' +
          '<h1 class="page-header__title">Settings</h1>' +
          '<p class="page-header__subtext">Configure your tracking preferences to activate deterministic match scoring across the dashboard.</p>' +
        '</header>' +

        '<section class="card card--spacious" aria-label="Tracking preferences">' +
          '<form class="settings-form" id="preferences-form" novalidate>' +
            '<div class="field">' +
              '<label class="field__label" for="pref-role-keywords">Role keywords</label>' +
              '<input' +
                ' class="input"' +
                ' id="pref-role-keywords"' +
                ' name="roleKeywords"' +
                ' type="text"' +
                ' value="' + escapeHtml(roleKeywordsVal) + '"' +
                ' placeholder="e.g., React, Frontend, SDE Intern, Backend"' +
              '>' +
              '<span class="field__hint">Comma-separated keywords matched against job title (+25) and description (+15).</span>' +
            '</div>' +

            '<div class="field">' +
              '<label class="field__label" for="pref-locations">Preferred locations</label>' +
              '<select class="select select--multi" id="pref-locations" name="preferredLocations" multiple size="6">' +
                locationOptionsHtml +
              '</select>' +
              '<span class="field__hint" id="pref-locations-summary">Hold Ctrl (Cmd on Mac) to select multiple cities.</span>' +
            '</div>' +

            '<fieldset class="mode-group">' +
              '<legend class="field__label">Preferred mode</legend>' +
              '<div class="mode-check-row">' +
                modeCheckboxesHtml +
              '</div>' +
              '<span class="field__hint">Awards +10 when a role matches any selected work mode.</span>' +
            '</fieldset>' +

            '<div class="field">' +
              '<label class="field__label" for="pref-experience">Experience level</label>' +
              '<div class="select-wrapper">' +
                '<select class="select" id="pref-experience" name="experienceLevel">' +
                  expOptionsHtml +
                '</select>' +
              '</div>' +
              '<span class="field__hint">Awards +10 when a role matches your selected experience band.</span>' +
            '</div>' +

            '<div class="field">' +
              '<label class="field__label" for="pref-skills">Skills</label>' +
              '<input' +
                ' class="input"' +
                ' id="pref-skills"' +
                ' name="skills"' +
                ' type="text"' +
                ' value="' + escapeHtml(skillsVal) + '"' +
                ' placeholder="e.g., React, TypeScript, Node.js, SQL"' +
              '>' +
              '<span class="field__hint">Comma-separated skills. Any overlap with a listing awards +15.</span>' +
            '</div>' +

            '<div class="field">' +
              '<div class="range-header">' +
                '<label class="field__label" for="pref-min-score">Minimum match score</label>' +
                '<span class="range-value" id="pref-min-score-value">' + minScoreVal + ' / 100</span>' +
              '</div>' +
              '<input' +
                ' class="range-input"' +
                ' id="pref-min-score"' +
                ' name="minMatchScore"' +
                ' type="range"' +
                ' min="0"' +
                ' max="100"' +
                ' step="1"' +
                ' value="' + minScoreVal + '"' +
              '>' +
              '<span class="field__hint">Used when "Show only jobs above my threshold" is enabled on the dashboard.</span>' +
            '</div>' +

            '<div id="preferences-feedback" aria-live="polite"></div>' +

            '<div class="card__footer">' +
              '<button type="button" class="btn btn--secondary" id="pref-reset-btn">Clear Preferences</button>' +
              '<button type="submit" class="btn btn--primary" id="pref-save-btn">Save Preferences</button>' +
            '</div>' +
          '</form>' +
        '</section>' +
      '</div>';

    var form = document.getElementById('preferences-form');
    var locSelect = document.getElementById('pref-locations');
    var locSummary = document.getElementById('pref-locations-summary');
    var scoreInput = document.getElementById('pref-min-score');
    var scoreValue = document.getElementById('pref-min-score-value');
    var resetBtn = document.getElementById('pref-reset-btn');
    var feedback = document.getElementById('preferences-feedback');

    function updateLocationsSummary() {
      var selected = Array.prototype.filter
        .call(locSelect.options, function (opt) { return opt.selected; })
        .map(function (opt) { return opt.value; });
      if (selected.length === 0) {
        locSummary.textContent = 'Hold Ctrl (Cmd on Mac) to select multiple cities.';
      } else {
        locSummary.textContent = 'Selected (' + selected.length + '): ' + selected.join(', ');
      }
    }

    locSelect.addEventListener('change', updateLocationsSummary);
    updateLocationsSummary();

    scoreInput.addEventListener('input', function () {
      scoreValue.textContent = scoreInput.value + ' / 100';
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!matcher) return;

      var roleKeywords = matcher.parseList(document.getElementById('pref-role-keywords').value);
      var preferredLocations = Array.prototype.filter
        .call(locSelect.options, function (opt) { return opt.selected; })
        .map(function (opt) { return opt.value; });
      var preferredMode = Array.prototype.filter
        .call(form.querySelectorAll('input[name="preferredMode"]'), function (cb) { return cb.checked; })
        .map(function (cb) { return cb.value; });
      var experienceLevel = document.getElementById('pref-experience').value;
      var skills = matcher.parseList(document.getElementById('pref-skills').value);
      var minMatchScore = Number(scoreInput.value);

      matcher.savePreferences({
        roleKeywords: roleKeywords,
        preferredLocations: preferredLocations,
        preferredMode: preferredMode,
        experienceLevel: experienceLevel,
        skills: skills,
        minMatchScore: minMatchScore
      });

      feedback.innerHTML =
        '<div class="callout callout--success" role="status">' +
          '<p class="callout__title">Preferences saved</p>' +
          '<p class="callout__body">Intelligent match scores are now active on your <a href="/dashboard" data-route-link>Dashboard</a>.</p>' +
        '</div>';
    });

    resetBtn.addEventListener('click', function () {
      if (!matcher) return;
      matcher.clearPreferences();
      document.getElementById('pref-role-keywords').value = '';
      Array.prototype.forEach.call(locSelect.options, function (opt) { opt.selected = false; });
      updateLocationsSummary();
      Array.prototype.forEach.call(form.querySelectorAll('input[name="preferredMode"]'), function (cb) { cb.checked = false; });
      document.getElementById('pref-experience').value = '';
      document.getElementById('pref-skills').value = '';
      scoreInput.value = '40';
      scoreValue.textContent = '40 / 100';
      feedback.innerHTML =
        '<div class="callout" role="status">' +
          '<p class="callout__body">Preferences cleared. Match badges are paused until you save new preferences.</p>' +
        '</div>';
    });
  }

  window.SettingsUI = {
    mountSettings: mountSettings
  };
})();
