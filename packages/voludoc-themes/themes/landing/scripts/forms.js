/* === VoluDoc Landing Static Form Progressive Enhancement === */
(function () {
  function initLandingForms() {
    var forms = document.querySelectorAll('form[data-volu-form]');
    if (!forms.length) return;

    forms.forEach(function (form) {
      if (form.getAttribute('data-volu-form-bound') === '1') return;
      form.setAttribute('data-volu-form-bound', '1');

      form.addEventListener('submit', function (event) {
        var mode = (form.getAttribute('data-volu-form') || 'ajax').toLowerCase();
        var provider = (form.getAttribute('data-provider') || 'generic').toLowerCase();
        var action = (form.getAttribute('action') || '').trim();
        var mailtoAddr = (form.getAttribute('data-mailto') || '').trim();
        var successMsg =
          form.getAttribute('data-success-message') ||
          'Thank you — your submission has been received.';
        var errorMsg =
          form.getAttribute('data-error-message') ||
          'Something went wrong. Please check your details and try again.';
        var statusEl = form.querySelector('[data-form-status]');
        var submitBtn = form.querySelector('button[type="submit"]');

        function showStatus(state, text) {
          if (!statusEl) return;
          statusEl.setAttribute('data-state', state);
          statusEl.textContent = text;
        }

        // Validate HTML5 constraints first
        if (typeof form.checkValidity === 'function' && !form.checkValidity()) {
          event.preventDefault();
          var emailInput = form.querySelector('input[type="email"]');
          if (emailInput && !emailInput.validity.valid) {
            showStatus('error', 'Please enter a valid email address.');
            emailInput.focus();
            return;
          }
          showStatus('error', 'Please fill out all required fields before submitting.');
          if (typeof form.reportValidity === 'function') form.reportValidity();
          return;
        }

        // Silent honeypot spam check
        var hp = form.querySelector('input[name="_gotcha"], input[name="bot-field"]');
        if (hp && hp.value) {
          event.preventDefault();
          showStatus('success', successMsg);
          form.reset();
          return;
        }

        // Native POST mode (e.g. Buttondown/Substack redirect or Netlify native submit when ajax is disabled)
        if (mode === 'post' && action) {
          return;
        }

        event.preventDefault();

        // Zero-backend mailto fallback (or preview mode when no action URL is configured)
        if (mode === 'mailto' || !action) {
          var fdLocal = new FormData(form);
          var lines = [];
          fdLocal.forEach(function (val, key) {
            if (key === '_gotcha' || key === 'bot-field' || key === 'form-name' || key === 'access_key') return;
            var str = String(val || '').trim();
            if (str) lines.push(key.charAt(0).toUpperCase() + key.slice(1) + ': ' + str);
          });

          if (mailtoAddr) {
            var subjectVal = String(fdLocal.get('subject') || form.getAttribute('data-default-subject') || 'Website inquiry');
            var href =
              'mailto:' +
              encodeURIComponent(mailtoAddr) +
              '?subject=' +
              encodeURIComponent(subjectVal) +
              '&body=' +
              encodeURIComponent(lines.join('\n'));
            try {
              window.location.href = href;
            } catch (e) {}
          }
          showStatus('success', successMsg);
          form.reset();
          return;
        }

        // Progressive AJAX submit (Formspree, Web3Forms, Netlify AJAX, Cloudflare Worker, generic endpoint)
        if (submitBtn) submitBtn.disabled = true;
        var formData = new FormData(form);

        var fetchOpts = {
          method: (form.getAttribute('method') || 'POST').toUpperCase(),
          headers: { Accept: 'application/json' },
        };

        if (provider === 'web3forms') {
          var payload = {};
          formData.forEach(function (v, k) {
            payload[k] = v;
          });
          fetchOpts.headers['Content-Type'] = 'application/json';
          fetchOpts.body = JSON.stringify(payload);
        } else if (provider === 'netlify') {
          var params = new URLSearchParams();
          formData.forEach(function (v, k) {
            params.append(k, String(v));
          });
          fetchOpts.headers['Content-Type'] = 'application/x-www-form-urlencoded';
          fetchOpts.body = params.toString();
        } else {
          fetchOpts.body = formData;
        }

        fetch(action, fetchOpts)
          .then(function (res) {
            if (res.ok) {
              showStatus('success', successMsg);
              form.reset();
            } else {
              showStatus('error', errorMsg);
            }
          })
          .catch(function () {
            showStatus('error', errorMsg);
          })
          .finally(function () {
            if (submitBtn) submitBtn.disabled = false;
          });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLandingForms);
  } else {
    initLandingForms();
  }
})();
