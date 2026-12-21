/* ==========================================================================
   Job Notification Tracker — Preferences Storage & Deterministic Match Engine
   ==========================================================================
   Scoring specification (max 100):
     +25 if any roleKeyword appears in job.title (case-insensitive)
     +15 if any roleKeyword appears in job.description (case-insensitive)
     +15 if job.location matches preferredLocations
     +10 if job.mode matches preferredMode
     +10 if job.experience matches experienceLevel
     +15 if overlap between job.skills and user.skills (any match)
      +5 if postedDaysAgo <= 2
      +5 if source is LinkedIn
   Cap score at 100.
   ========================================================================== */

(function () {
  'use strict';

  var PREFS_KEY = 'jobTrackerPreferences';

  function parseList(value) {
    if (Array.isArray(value)) {
      return value
        .map(function (item) { return String(item || '').trim(); })
        .filter(Boolean);
    }
    if (typeof value === 'string') {
      return value
        .split(',')
        .map(function (item) { return item.trim(); })
        .filter(Boolean);
    }
    return [];
  }

  function uniqueLowerList(items) {
    var seen = Object.create(null);
    var out = [];
    items.forEach(function (item) {
      var low = item.toLowerCase();
      if (low && !seen[low]) {
        seen[low] = true;
        out.push(low);
      }
    });
    return out;
  }

  function clampScore(value) {
    var num = Number(value);
    if (!Number.isFinite(num)) return 40;
    return Math.max(0, Math.min(100, Math.round(num)));
  }

  function normalizePreferences(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return {
      roleKeywords: parseList(raw.roleKeywords),
      preferredLocations: parseList(raw.preferredLocations),
      preferredMode: parseList(raw.preferredMode),
      experienceLevel: typeof raw.experienceLevel === 'string' ? raw.experienceLevel.trim() : '',
      skills: parseList(raw.skills),
      minMatchScore: clampScore(raw.minMatchScore === undefined ? 40 : raw.minMatchScore)
    };
  }

  function loadPreferences() {
    try {
      var raw = window.localStorage.getItem(PREFS_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return normalizePreferences(parsed);
    } catch (err) {
      return null;
    }
  }

  function savePreferences(prefs) {
    var normalized = normalizePreferences(prefs);
    if (!normalized) return null;
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(normalized));
    } catch (err) {
      /* Storage unavailable; keep normalized copy returned */
    }
    return normalized;
  }

  function clearPreferences() {
    try {
      window.localStorage.removeItem(PREFS_KEY);
    } catch (err) {
      /* Ignore storage failure */
    }
  }

  function computeMatchScore(job, prefs) {
    if (!job || !prefs) return 0;

    var score = 0;

    var roleKeywords = uniqueLowerList(parseList(prefs.roleKeywords));
    var userSkills = uniqueLowerList(parseList(prefs.skills));
    var preferredLocations = uniqueLowerList(parseList(prefs.preferredLocations));
    var preferredMode = uniqueLowerList(parseList(prefs.preferredMode));
    var experienceLevel = typeof prefs.experienceLevel === 'string'
      ? prefs.experienceLevel.trim().toLowerCase()
      : '';

    var titleLower = String(job.title || '').toLowerCase();
    var descLower = String(job.description || '').toLowerCase();
    var locationLower = String(job.location || '').toLowerCase();
    var modeLower = String(job.mode || '').toLowerCase();
    var expLower = String(job.experience || '').toLowerCase();
    var jobSkills = Array.isArray(job.skills)
      ? uniqueLowerList(job.skills.map(String))
      : [];

    /* +25 if any roleKeyword appears in job.title */
    if (roleKeywords.length > 0 && roleKeywords.some(function (kw) {
      return titleLower.indexOf(kw) !== -1;
    })) {
      score += 25;
    }

    /* +15 if any roleKeyword appears in job.description */
    if (roleKeywords.length > 0 && roleKeywords.some(function (kw) {
      return descLower.indexOf(kw) !== -1;
    })) {
      score += 15;
    }

    /* +15 if job.location matches preferredLocations */
    if (preferredLocations.length > 0 && preferredLocations.indexOf(locationLower) !== -1) {
      score += 15;
    }

    /* +10 if job.mode matches preferredMode */
    if (preferredMode.length > 0 && preferredMode.indexOf(modeLower) !== -1) {
      score += 10;
    }

    /* +10 if job.experience matches experienceLevel */
    if (experienceLevel && expLower === experienceLevel) {
      score += 10;
    }

    /* +15 if overlap between job.skills and user.skills (any match) */
    if (userSkills.length > 0 && jobSkills.length > 0) {
      var userSkillSet = Object.create(null);
      userSkills.forEach(function (s) { userSkillSet[s] = true; });
      if (jobSkills.some(function (s) { return Boolean(userSkillSet[s]); })) {
        score += 15;
      }
    }

    /* +5 if postedDaysAgo <= 2 */
    if (typeof job.postedDaysAgo === 'number' && job.postedDaysAgo <= 2) {
      score += 5;
    }

    /* +5 if source is LinkedIn */
    if (job.source === 'LinkedIn') {
      score += 5;
    }

    return Math.min(100, score);
  }

  function getScoreBand(score) {
    if (score >= 80) return 'badge--success';
    if (score >= 60) return 'badge--warning';
    if (score >= 40) return 'badge--neutral';
    return 'badge--subtle';
  }

  /* Extract comparable annual INR midpoint for deterministic salary sorting */
  function extractAnnualSalary(salaryRange) {
    var text = String(salaryRange || '').replace(/,/g, '').trim();
    if (!text) return 0;

    var numbers = text.match(/\d+(?:\.\d+)?/g);
    if (!numbers || numbers.length === 0) return 0;

    var first = parseFloat(numbers[0]);
    var second = numbers.length > 1 ? parseFloat(numbers[1]) : first;
    var midpoint = (first + second) / 2;

    if (/lpa/i.test(text)) {
      return midpoint * 100000;
    }
    if (/month/i.test(text)) {
      var isK = /k\b/i.test(text);
      return midpoint * (isK ? 1000 : 1) * 12;
    }
    return midpoint;
  }

  var api = {
    PREFS_KEY: PREFS_KEY,
    parseList: parseList,
    normalizePreferences: normalizePreferences,
    loadPreferences: loadPreferences,
    savePreferences: savePreferences,
    clearPreferences: clearPreferences,
    computeMatchScore: computeMatchScore,
    getScoreBand: getScoreBand,
    extractAnnualSalary: extractAnnualSalary
  };

  if (typeof window !== 'undefined') {
    window.JobMatcher = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
