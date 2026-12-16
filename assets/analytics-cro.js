/*
 * MyKohi Conversion Rate Optimization & Analytics Tracking
 * Tracks phone clicks, email clicks, consultation bookings, CTA clicks,
 * form starts, form submissions, and form abandonment via GTM dataLayer,
 * and injects a sticky mobile consultation & assessment bar on public pages.
 */
(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];

  function pushEvent(eventName, params) {
    try {
      var payload = Object.assign({
        event: eventName,
        page_path: window.location.pathname,
        page_title: document.title
      }, params || {});
      window.dataLayer.push(payload);
    } catch (e) { }
  }

  // Track click events (phone, email, consultation booking, explicit CTAs)
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a, button') : null;
    if (!link) return;

    var href = (link.getAttribute('href') || '').trim();
    var locationTag = link.getAttribute('data-cta-location') ||
      (link.closest('nav') ? 'header' :
      link.closest('footer') ? 'footer' :
      link.closest('#mk-mobile-cta') ? 'sticky_mobile' : 'body');

    if (href.indexOf('tel:') === 0) {
      pushEvent('phone_click', {
        phone_number: href.replace(/^tel:/, ''),
        link_location: locationTag
      });
    } else if (href.indexOf('mailto:') === 0) {
      pushEvent('email_click', {
        email_address: href.replace(/^mailto:/, ''),
        link_location: locationTag
      });
    } else if (href.indexOf('calendar.google.com') !== -1 || link.hasAttribute('data-booking-cta')) {
      pushEvent('consultation_booking_click', {
        cta_text: (link.textContent || '').trim().slice(0, 80),
        link_location: locationTag
      });
    }

    if (link.hasAttribute('data-cta')) {
      pushEvent('cta_click', {
        cta_name: link.getAttribute('data-cta'),
        cta_text: (link.textContent || '').trim().slice(0, 80),
        link_location: locationTag,
        destination: href || 'button'
      });
    }
  });

  // Track form starts, submissions, and abandonment (without capturing PII or PHI)
  var activeForms = new Map();

  function getFormMeta(form) {
    return {
      form_id: form.id || 'unnamed-form',
      form_type: form.getAttribute('data-form-type') || (form.id === 'contact-form' ? 'contact' : 'lead_capture')
    };
  }

  function countCompletedFields(form) {
    var inputs = form.querySelectorAll('input:not([type="hidden"]):not([type="submit"]), textarea, select');
    var filled = 0;
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      if (el.type === 'checkbox' || el.type === 'radio') {
        if (el.checked) filled++;
      } else if (el.value && el.value.trim()) {
        filled++;
      }
    }
    return filled;
  }

  document.addEventListener('focusin', function (e) {
    var form = e.target && e.target.closest ? e.target.closest('form') : null;
    if (!form || form.id === 'login-form') return;
    if (!activeForms.has(form)) {
      var meta = getFormMeta(form);
      activeForms.set(form, { startedAt: Date.now(), submitted: false, meta: meta });
      pushEvent('form_start', meta);
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || form.tagName !== 'FORM' || form.id === 'login-form') return;

    // If form uses reCAPTCHA and lacks a response, stop submission with inline feedback
    var recaptchaEl = form.querySelector('.g-recaptcha');
    if (recaptchaEl && typeof grecaptcha !== 'undefined') {
      var widgetId = recaptchaEl.getAttribute('data-widget-id');
      var resp = widgetId !== null ? grecaptcha.getResponse(Number(widgetId)) : grecaptcha.getResponse();
      if (!resp) {
        e.preventDefault();
        var errBox = form.querySelector('[data-form-error]');
        if (errBox) {
          errBox.textContent = 'Please complete the reCAPTCHA verification box before submitting.';
          errBox.classList.remove('hidden');
        } else {
          alert("Please check the \"I'm not a robot\" reCAPTCHA verification box before submitting.");
        }
        return;
      }
    }

    var state = activeForms.get(form);
    var meta = state ? state.meta : getFormMeta(form);
    if (state) state.submitted = true;

    var eventType = meta.form_type === 'assessment' ? 'assessment_request' : 'generate_lead';
    pushEvent(eventType, Object.assign({}, meta, {
      fields_completed: countCompletedFields(form)
    }));
  });

  function checkAbandonment() {
    activeForms.forEach(function (state, form) {
      if (!state.submitted) {
        var filled = countCompletedFields(form);
        if (filled > 0) {
          pushEvent('form_abandonment', Object.assign({}, state.meta, {
            fields_completed: filled,
            elapsed_seconds: Math.round((Date.now() - state.startedAt) / 1000)
          }));
          state.submitted = true; // Fire once per session per form
        }
      }
    });
  }

  window.addEventListener('pagehide', checkAbandonment);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') checkAbandonment();
  });

  // Sticky mobile consultation & assessment bar on public pages
  function initStickyMobileBar() {
    var path = window.location.pathname;
    if (/\/(404|thank-you|admin-dashboard|access-onboarding|onboarding|hero-demo)/.test(path)) return;
    if (document.getElementById('mk-mobile-cta')) return;

    var bar = document.createElement('div');
    bar.id = 'mk-mobile-cta';
    bar.className = 'fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-xl border-t border-slate-200 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] px-3 py-2.5';
    bar.innerHTML =
      '<div class="flex items-center gap-2 max-w-md mx-auto">' +
        '<a href="tel:18334695644" data-cta="sticky_mobile_call" data-cta-location="sticky_mobile" ' +
          'class="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-bold">' +
          '<svg class="w-4 h-4 text-brand-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>' +
          '<span>Call 1-833-4MY-KOHI</span>' +
        '</a>' +
        '<a href="/practice-assessment" data-cta="sticky_mobile_assessment" data-cta-location="sticky_mobile" ' +
          'class="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-md">' +
          '<span>Free Assessment</span>' +
          '<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>' +
        '</a>' +
      '</div>';

    document.body.appendChild(bar);
    document.body.style.paddingBottom = '64px';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStickyMobileBar);
  } else {
    initStickyMobileBar();
  }
})();
