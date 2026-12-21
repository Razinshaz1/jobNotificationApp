/* ==========================================================================
   Job Notification App — Design System Interactive Helpers
   Scope: Design system mechanics only (no product features).
   - Copyable prompt box with accessible confirmation
   - Top Bar status badge preview toggle
   - Proof Footer checklist counter
   ========================================================================== */

(function () {
  'use strict';

  /* 1. Copyable Prompt Box */
  const copyButtons = document.querySelectorAll('[data-copy-target]');
  const copyStatus = document.getElementById('copy-status');

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'absolute';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  copyButtons.forEach(function (button) {
    const originalLabel = button.textContent.trim();
    let resetTimer = null;

    button.addEventListener('click', function () {
      const targetId = button.getAttribute('data-copy-target');
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      const text = targetEl.textContent.trim();

      const confirmCopied = function (succeeded) {
        const message = succeeded ? 'Copied' : 'Copy unavailable';
        button.textContent = message;
        if (copyStatus) {
          copyStatus.textContent = succeeded
            ? 'Design rules copied to clipboard.'
            : 'Unable to copy automatically. Select the text inside the prompt box to copy manually.';
        }
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(function () {
          button.textContent = originalLabel;
        }, 1800);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () { confirmCopied(true); },
          function () { confirmCopied(fallbackCopy(text)); }
        );
      } else {
        confirmCopied(fallbackCopy(text));
      }
    });
  });

  /* 2. Top Bar Status Preview Switcher */
  const statusButtons = document.querySelectorAll('[data-status-label]');
  const globalBadge = document.getElementById('global-status-badge');
  const globalBadgeText = document.getElementById('global-status-text');
  const stepLabel = document.getElementById('step-label');
  const progressFill = document.getElementById('progress-fill');
  const progressTrack = progressFill ? progressFill.parentElement : null;

  statusButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      const label = button.getAttribute('data-status-label');
      const variant = button.getAttribute('data-status-variant');
      const step = Number(button.getAttribute('data-step'));

      statusButtons.forEach(function (btn) {
        btn.classList.toggle('is-active', btn === button);
      });

      if (globalBadge && globalBadgeText) {
        globalBadge.className = 'badge ' + variant;
        globalBadgeText.textContent = label;
      }

      if (stepLabel && progressFill && progressTrack) {
        const displayStep = step === 0 ? 1 : step;
        const pct = step === 0 ? 0 : Math.round((step / 4) * 100);
        stepLabel.textContent = 'Step ' + displayStep + ' / 4';
        progressFill.style.width = pct + '%';
        progressTrack.setAttribute('aria-valuenow', String(displayStep));
      }
    });
  });

  /* 3. Proof Footer Checklist Counter */
  const proofInputs = document.querySelectorAll('#proof-checklist input[type="checkbox"]');
  const proofSummary = document.getElementById('proof-summary');

  function updateProofSummary() {
    if (!proofSummary) return;
    const total = proofInputs.length;
    const checked = Array.prototype.filter.call(proofInputs, function (input) {
      return input.checked;
    }).length;
    proofSummary.textContent = checked + ' / ' + total + ' verified';
  }

  proofInputs.forEach(function (input) {
    input.addEventListener('change', updateProofSummary);
  });

  updateProofSummary();
})();
