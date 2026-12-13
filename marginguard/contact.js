'use strict';
/* The founder panel is a closed <details>; links to #contact or #contact-panel open it. */
(() => {
  const open = () => {
    if (location.hash !== '#contact' && location.hash !== '#contact-panel') return;
    const panel = document.getElementById('contact-panel');
    if (panel && panel.tagName === 'DETAILS') { panel.open = true; panel.scrollIntoView(); }
  };
  open();
  window.addEventListener('hashchange', open);
})();

(() => {
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = document.getElementById('contact-status');
  const button = form.querySelector('button[type="submit"]');
  const ENDPOINT = 'https://app.tirthalkothari.com/api/public/sales-request';
  // A fallback address can be set with data-email on the form (see the comment in index.html). None is published yet.
  const EMAIL = form.dataset.email || '';
  let started = 0;

  const begin = () => { if (!started) started = Date.now(); };
  form.addEventListener('focusin', begin);
  form.addEventListener('input', begin);

  function say(message, tone) {
    status.textContent = message;
    status.dataset.tone = tone || '';
  }

  // Screen readers hear which field needs fixing: it is marked invalid and points at the message.
  function markInvalid(name) {
    const field = form.querySelector(`[name="${name}"]`);
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'contact-status');
    field.focus();
  }
  form.addEventListener('input', event => {
    if (event.target.getAttribute('aria-invalid') !== 'true') return;
    event.target.removeAttribute('aria-invalid');
    event.target.removeAttribute('aria-describedby');
  });

  function fallback(data) {
    if (!EMAIL) {
      say('The request couldn’t be sent just now. Please try again in a few minutes.', 'error');
      return;
    }
    const body = `Name: ${data.name}\nCompany: ${data.company}\nRole: ${data.role}\nTeam size: ${data.team_size}\nInterested in: ${data.topic}\n\n${data.message}`;
    const link = document.createElement('a');
    link.href = `mailto:${EMAIL}?subject=${encodeURIComponent('MarginGuard request')}&body=${encodeURIComponent(body)}`;
    link.textContent = 'send it by email instead';
    link.className = 'text-link';
    status.textContent = 'The request couldn’t be sent just now. You can ';
    status.append(link, '.');
    status.dataset.tone = 'error';
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const key of Object.keys(data)) data[key] = String(data[key]).trim();
    const missing = ['name', 'email', 'company'].filter(k => !data[k]);
    if (missing.length) {
      say('Please add your name, work email and company.', 'error');
      missing.forEach(name => form.querySelector(`[name="${name}"]`).setAttribute('aria-invalid', 'true'));
      markInvalid(missing[0]);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      say('Please check the email address.', 'error');
      markInvalid('email');
      return;
    }
    data.elapsed_ms = started ? Date.now() - started : 0;
    button.disabled = true;
    say('Sending…');
    try {
      const response = await fetch(form.dataset.endpoint || ENDPOINT, {
        method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store',
        headers: {'Content-Type': 'text/plain;charset=UTF-8'},
        body: JSON.stringify(data),
      });
      if (response.ok) {
        form.reset();
        form.querySelectorAll('.field-row, label, .form-foot').forEach(el => { el.hidden = true; });
        say('Thanks. Your request has been received, and you’ll get a reply by email.', 'success');
        status.tabIndex = -1;
        status.focus();
        if (typeof gtag === 'function') gtag('event', 'generate_lead', {form: 'contact_sales'});
        return;
      }
      if (response.status === 422) say('Please check the form: name, a valid work email and company are needed.', 'error');
      else if (response.status === 429) fallback(data);
      else fallback(data);
    } catch (error) {
      fallback(data);
    } finally {
      button.disabled = false;
    }
  });
})();
