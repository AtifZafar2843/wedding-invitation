(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     0. Google Sheets RSVP Configuration
        Deploy google-apps-script/rsvp-sheet.gs as a Web App and paste the URL
        below (e.g. 'https://script.google.com/macros/s/.../exec').
     ------------------------------------------------------------------------ */
  const RSVP_CONFIG = {
    googleSheetEndpoint: '',
    localBackupKey: 'atif-wedding-rsvp-submissions-v1'
  };

  /* ------------------------------------------------------------------------
     1. Royal Curtain Preloader & Synced Nasheed Audio Toggle
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById('preloader');
  const preloaderDuaText = document.getElementById('preloader-dua-text');
  const preloaderAmeen = document.getElementById('preloader-ameen');
  const preloaderAudioStatus = document.getElementById('preloader-audio-status');
  const nasheedAudio = document.getElementById('nasheed-audio');
  const audioToggleBtns = Array.from(document.querySelectorAll('[data-audio-toggle]'));
  let preloaderClosed = false;
  let audioEnabled = false;

  const syncAudioButtons = (isPlaying) => {
    audioToggleBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isPlaying));
      btn.setAttribute(
        'aria-label',
        isPlaying ? 'Mute nasheed audio' : 'Play soft nasheed background audio'
      );
      const mutedIcon = btn.querySelector('.icon-audio-muted');
      const onIcon = btn.querySelector('.icon-audio-on');
      if (mutedIcon) mutedIcon.hidden = isPlaying;
      if (onIcon) onIcon.hidden = !isPlaying;
    });
  };

  audioToggleBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!nasheedAudio) return;
      const nextOn = !audioEnabled;

      if (nextOn) {
        nasheedAudio.volume = 0.35;
        try {
          await nasheedAudio.play();
          audioEnabled = true;
          syncAudioButtons(true);
          if (preloaderAudioStatus) preloaderAudioStatus.textContent = 'Nasheed playing';
        } catch {
          audioEnabled = false;
          syncAudioButtons(false);
          if (preloaderAudioStatus) preloaderAudioStatus.textContent = 'Tap again to play audio';
        }
      } else {
        nasheedAudio.pause();
        audioEnabled = false;
        syncAudioButtons(false);
        if (preloaderAudioStatus) preloaderAudioStatus.textContent = '';
      }
    });
  });

  const swapDuaMessage = (text) => {
    if (!preloaderDuaText || preloaderClosed) return;
    preloaderDuaText.classList.add('is-swapping');
    setTimeout(() => {
      if (!preloaderDuaText || preloaderClosed) return;
      preloaderDuaText.textContent = text;
      preloaderDuaText.classList.remove('is-swapping');
    }, 180);
  };

  const finishPreloader = () => {
    if (preloaderClosed) return;
    preloaderClosed = true;
    window.scrollTo(0, 0);
    document.body.classList.remove('is-preloading');
    document.body.classList.add('loaded', 'preloader-complete');
    if (preloader) preloader.classList.add('is-gone');
  };

  const startFadeSequence = () => {
    if (preloaderClosed) return;
    window.scrollTo(0, 0);
    if (preloader) preloader.classList.add('is-closing');
    setTimeout(finishPreloader, 720);
  };

  if (reducedMotion) {
    finishPreloader();
  } else {
    document.body.classList.add('is-preloading');
    window.scrollTo(0, 0);

    const startTime = performance.now();
    const fadeStartMs = 2500;
    const maxFallbackMs = 4200;

    setTimeout(() => swapDuaMessage('InshaAllah, a beautiful journey awaits'), 1400);
    setTimeout(() => {
      swapDuaMessage('Almost ready...');
      if (preloaderAmeen) preloaderAmeen.hidden = false;
    }, 1900);

    const scheduleFadeOut = () => {
      const elapsed = performance.now() - startTime;
      const remaining = Math.max(0, fadeStartMs - elapsed);
      setTimeout(startFadeSequence, remaining);
    };

    if (document.readyState === 'complete') {
      scheduleFadeOut();
    } else {
      window.addEventListener('load', scheduleFadeOut, { once: true });
      setTimeout(startFadeSequence, maxFallbackMs);
    }
  }

  /* ------------------------------------------------------------------------
     2. Sticky Header, Scroll Progress Hairline & Active Section Sync
     ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  const scrollProgressBar = document.getElementById('scroll-progress-bar');
  const sections = ['home', 'couple', 'events', 'location', 'rsvp']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const updateScrollEffects = () => {
    const scrollY = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 18);
    }
    if (scrollProgressBar) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
      scrollProgressBar.style.transform = `scaleX(${progress})`;
    }
  };

  window.addEventListener('scroll', updateScrollEffects, { passive: true });
  updateScrollEffects();

  const setActiveNav = (sectionId) => {
    document.querySelectorAll('[data-nav-link], [data-drawer-link], [data-bottom-link]').forEach((link) => {
      const target = link.getAttribute('data-nav-link')
        || link.getAttribute('data-drawer-link')
        || link.getAttribute('data-bottom-link');
      if (target === sectionId) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveNav(entry.target.id);
        }
      });
    }, {
      rootMargin: '-38% 0px -52% 0px',
      threshold: 0
    });
    sections.forEach((sec) => navObserver.observe(sec));
  }

  /* ------------------------------------------------------------------------
     3. Scroll Fade-In Animations (Armed Safely on Scroll / Hash Jump)
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  let revealsArmed = false;

  const revealElement = (el) => {
    el.classList.remove('reveal-pending');
    el.classList.add('is-visible');
  };

  const armScrollReveals = () => {
    if (revealsArmed || reducedMotion || !('IntersectionObserver' in window)) return;
    revealsArmed = true;

    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          revealElement(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px 80px 0px',
      threshold: 0.02
    });

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.98) {
        el.classList.add('reveal-pending');
        revealObserver.observe(el);
      } else {
        revealElement(el);
      }
    });
  };

  window.addEventListener('scroll', armScrollReveals, { once: true, passive: true });
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', () => {
      revealEls.forEach((el) => revealElement(el));
    });
  });

  /* ------------------------------------------------------------------------
     4. Mobile Slide-In Drawer
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const drawerClose = document.getElementById('drawer-close');
  const backdrop = document.getElementById('drawer-backdrop');
  let drawerOpen = false;

  const openDrawer = () => {
    if (!drawer || !backdrop || !menuToggle) return;
    drawerOpen = true;
    drawer.hidden = false;
    requestAnimationFrame(() => {
      drawer.classList.add('is-open');
      backdrop.classList.add('is-open');
    });
    menuToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    drawerClose?.focus();
  };

  const closeDrawer = ({ restoreFocus = true } = {}) => {
    if (!drawer || !backdrop || !menuToggle || !drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    const finishClose = () => {
      if (!drawerOpen) drawer.hidden = true;
    };
    if (reducedMotion) {
      finishClose();
    } else {
      setTimeout(finishClose, 280);
    }
    if (restoreFocus) menuToggle.focus();
  };

  menuToggle?.addEventListener('click', () => {
    if (drawerOpen) closeDrawer();
    else openDrawer();
  });

  drawerClose?.addEventListener('click', () => closeDrawer());
  backdrop?.addEventListener('click', () => closeDrawer());

  drawer?.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => closeDrawer({ restoreFocus: false }));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawerOpen) {
      closeDrawer();
    }
  });

  /* ------------------------------------------------------------------------
     5. Live Countdown (7 January 2027, 3:00 PM IST)
     ------------------------------------------------------------------------ */
  const nikahTargetMs = new Date('2027-01-07T15:00:00+05:30').getTime();
  const walimaTargetMs = new Date('2027-01-09T13:00:00+05:30').getTime();

  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');
  const countdownMessage = document.getElementById('countdown-message');

  const updateCountdown = () => {
    const diff = nikahTargetMs - Date.now();

    if (diff <= 0) {
      if (cdDays) cdDays.textContent = '00';
      if (cdHours) cdHours.textContent = '00';
      if (cdMins) cdMins.textContent = '00';
      if (cdSecs) cdSecs.textContent = '00';
      if (countdownMessage) countdownMessage.hidden = false;
      return;
    }

    if (countdownMessage) countdownMessage.hidden = true;
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    if (cdDays) cdDays.textContent = String(days).padStart(2, '0');
    if (cdHours) cdHours.textContent = String(hours).padStart(2, '0');
    if (cdMins) cdMins.textContent = String(mins).padStart(2, '0');
    if (cdSecs) cdSecs.textContent = String(secs).padStart(2, '0');
  };

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------------------
     6. Events Section: Dynamic .ICS, Share Event & Mini Countdowns
     ------------------------------------------------------------------------ */
  const pad2 = (n) => String(n).padStart(2, '0');
  const formatIcsLocal = (d) =>
    `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;

  const calendarEvents = {
    nikah: {
      title: 'Nikah Ceremony - Atif Zafar & Family',
      start: formatIcsLocal(new Date(2027, 0, 7, 15, 0, 0)),
      end: formatIcsLocal(new Date(2027, 0, 7, 18, 0, 0)),
      location: 'Makkah Madina Masjid, Hamdard Nagar A, Jamalpur, Aligarh, Uttar Pradesh 202001',
      desc: 'Nikah Ceremony on 7th January 2027 at 3:00 PM onwards. Venue: Makkah Madina Masjid, Hamdard Nagar A, Jamalpur, Aligarh.',
      filename: 'nikah-ceremony-7jan2027.ics',
      shareText: 'You are warmly invited to the Nikah Ceremony of Atif Zafar & Family on 7th January 2027 (3:00 PM onwards) at Makkah Madina Masjid, Hamdard Nagar A, Jamalpur, Aligarh.'
    },
    walima: {
      title: 'Walima & Rukhsati - Atif Zafar & Family',
      start: formatIcsLocal(new Date(2027, 0, 9, 13, 0, 0)),
      end: formatIcsLocal(new Date(2027, 0, 9, 16, 30, 0)),
      location: 'Zayn Garden, Aligarh Bypass Road, Manjoor Garhi, Aligarh, Uttar Pradesh 202001',
      desc: 'Walima & Rukhsati on 9th January 2027 at 1:00 PM onwards (Lunch will be served). Venue: Zayn Garden, Aligarh Bypass Road, Manjoor Garhi, Aligarh.',
      filename: 'walima-rukhsati-9jan2027.ics',
      shareText: 'You are warmly invited to the Walima & Rukhsati of Atif Zafar & Family on 9th January 2027 (1:00 PM onwards, Lunch) at Zayn Garden, Aligarh Bypass Road, Manjoor Garhi, Aligarh.'
    }
  };

  document.querySelectorAll('[data-calendar-event]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-calendar-event');
      const item = calendarEvents[key];
      if (!item) return;

      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Atif Zafar & Family Wedding//EN',
        'BEGIN:VEVENT',
        `UID:${key}-2027-aligarh@atifzafarwedding.local`,
        `DTSTAMP:${formatIcsLocal(new Date())}`,
        `DTSTART:${item.start}`,
        `DTEND:${item.end}`,
        `SUMMARY:${item.title}`,
        `LOCATION:${item.location}`,
        `DESCRIPTION:${item.desc}`,
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  });

  document.querySelectorAll('[data-share-event]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const key = btn.getAttribute('data-share-event');
      const item = calendarEvents[key];
      const feedback = document.getElementById(`share-feedback-${key}`);
      if (!item) return;

      if (navigator.share) {
        try {
          await navigator.share({
            title: item.title,
            text: item.shareText,
            url: window.location.href
          });
          if (feedback) feedback.textContent = 'Event shared.';
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      try {
        await navigator.clipboard.writeText(`${item.shareText} (${window.location.href})`);
        if (feedback) feedback.textContent = 'Event details copied to clipboard.';
      } catch {
        if (feedback) feedback.textContent = item.shareText;
      }
    });
  });

  const nikahMiniCd = document.getElementById('nikah-mini-cd');
  const walimaMiniCd = document.getElementById('walima-mini-cd');

  const formatMiniCountdown = (targetMs, label) => {
    const diff = targetMs - Date.now();
    if (diff <= 0) return `Alhamdulillah! ${label} is here`;
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    return `${days} days ${hours} hours until ${label}`;
  };

  const updateMiniCountdowns = () => {
    if (nikahMiniCd) nikahMiniCd.textContent = formatMiniCountdown(nikahTargetMs, 'Nikah');
    if (walimaMiniCd) walimaMiniCd.textContent = formatMiniCountdown(walimaTargetMs, 'Walima & Rukhsati');
  };

  updateMiniCountdowns();
  setInterval(updateMiniCountdowns, 60000);

  /* ------------------------------------------------------------------------
     7. Dua Section "Ameen" Tooltip & Location Map Skeletons + Copy Toast
     ------------------------------------------------------------------------ */
  const ameenBtn = document.getElementById('ameen-btn');
  const ameenTooltip = document.getElementById('ameen-tooltip');

  if (ameenBtn && ameenTooltip) {
    const toggleAmeen = (open) => {
      const next = typeof open === 'boolean' ? open : ameenTooltip.hidden;
      ameenTooltip.hidden = !next;
      ameenBtn.setAttribute('aria-expanded', String(next));
    };

    ameenBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleAmeen();
    });

    document.addEventListener('click', (e) => {
      if (!ameenTooltip.hidden && !ameenBtn.contains(e.target) && !ameenTooltip.contains(e.target)) {
        toggleAmeen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !ameenTooltip.hidden) {
        toggleAmeen(false);
        ameenBtn.focus();
      }
    });
  }

  document.querySelectorAll('.map-embed-wrap').forEach((wrap) => {
    const iframe = wrap.querySelector('.map-iframe');
    const clearLoading = () => wrap.classList.remove('is-loading');

    if (iframe) {
      iframe.addEventListener('load', clearLoading, { once: true });
      setTimeout(clearLoading, 3800);
    } else {
      clearLoading();
    }
  });

  const toastBanner = document.getElementById('toast-banner');
  let toastTimer = null;

  const showToast = (message) => {
    if (!toastBanner) return;
    toastBanner.textContent = message;
    toastBanner.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.hidden = true;
    }, 3000);
  };

  document.querySelectorAll('[data-copy-venue]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const address = btn.getAttribute('data-copy-venue');
      if (!address) return;
      try {
        await navigator.clipboard.writeText(address);
        showToast('Venue address copied to clipboard.');
      } catch {
        showToast(`Address: ${address}`);
      }
    });
  });

  /* ------------------------------------------------------------------------
     8. Google Sheets RSVP Form with Inline Validation & Guest Stepper
     ------------------------------------------------------------------------ */
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpErrorSummary = document.getElementById('rsvp-error-summary');
  const rsvpName = document.getElementById('rsvp-name');
  const rsvpNameError = document.getElementById('rsvp-name-error');
  const rsvpPhone = document.getElementById('rsvp-phone');
  const rsvpPhoneError = document.getElementById('rsvp-phone-error');
  const rsvpGuestsGroup = document.getElementById('rsvp-guests-group');
  const rsvpGuests = document.getElementById('rsvp-guests');
  const rsvpGuestsError = document.getElementById('rsvp-guests-error');
  const guestsMinusBtn = document.getElementById('guests-minus');
  const guestsPlusBtn = document.getElementById('guests-plus');
  const rsvpMessage = document.getElementById('rsvp-message');
  const rsvpSubmitBtn = document.getElementById('rsvp-submit-btn');
  const rsvpSubmitStatus = document.getElementById('rsvp-submit-status');
  const rsvpSuccess = document.getElementById('rsvp-success');
  const rsvpSuccessTitle = document.getElementById('rsvp-success-title');
  const rsvpSuccessSummary = document.getElementById('rsvp-success-summary');
  const rsvpResetBtn = document.getElementById('rsvp-reset-btn');

  const getSelectedAttending = () => {
    const checked = rsvpForm?.querySelector('input[name="attending"]:checked');
    return checked ? checked.value : 'Both Ceremonies (Nikah & Walima)';
  };

  const isDeclining = () => getSelectedAttending() === 'Unable to Attend';

  const setFieldError = (inputEl, errorEl, message) => {
    if (!inputEl || !errorEl) return;
    if (message) {
      inputEl.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      inputEl.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  };

  const validateName = () => {
    const val = (rsvpName?.value || '').trim();
    if (val.length < 2) {
      setFieldError(rsvpName, rsvpNameError, 'Please enter your full name.');
      return false;
    }
    setFieldError(rsvpName, rsvpNameError, '');
    return true;
  };

  const validatePhone = () => {
    const val = (rsvpPhone?.value || '').trim();
    const digits = val.replace(/\D/g, '');
    if (digits.length < 10) {
      setFieldError(rsvpPhone, rsvpPhoneError, 'Please enter a valid 10-digit mobile number.');
      return false;
    }
    setFieldError(rsvpPhone, rsvpPhoneError, '');
    return true;
  };

  const validateGuests = () => {
    if (isDeclining()) {
      setFieldError(rsvpGuests, rsvpGuestsError, '');
      return true;
    }
    const count = parseInt(rsvpGuests?.value || '0', 10);
    if (Number.isNaN(count) || count < 1 || count > 20) {
      setFieldError(rsvpGuests, rsvpGuestsError, 'Enter between 1 and 20 guests.');
      return false;
    }
    setFieldError(rsvpGuests, rsvpGuestsError, '');
    return true;
  };

  const syncGuestsVisibility = () => {
    if (!rsvpGuestsGroup) return;
    const hideGuests = isDeclining();
    rsvpGuestsGroup.classList.toggle('rsvp-field--hidden', hideGuests);
    if (hideGuests) setFieldError(rsvpGuests, rsvpGuestsError, '');
  };

  rsvpForm?.querySelectorAll('input[name="attending"]').forEach((radio) => {
    radio.addEventListener('change', syncGuestsVisibility);
  });
  syncGuestsVisibility();

  guestsMinusBtn?.addEventListener('click', () => {
    if (!rsvpGuests) return;
    const current = parseInt(rsvpGuests.value || '1', 10);
    rsvpGuests.value = String(Math.max(1, (Number.isNaN(current) ? 2 : current) - 1));
    validateGuests();
  });

  guestsPlusBtn?.addEventListener('click', () => {
    if (!rsvpGuests) return;
    const current = parseInt(rsvpGuests.value || '1', 10);
    rsvpGuests.value = String(Math.min(20, (Number.isNaN(current) ? 1 : current) + 1));
    validateGuests();
  });

  rsvpName?.addEventListener('blur', validateName);
  rsvpPhone?.addEventListener('blur', validatePhone);
  rsvpGuests?.addEventListener('blur', validateGuests);

  const saveLocalBackup = (payload) => {
    try {
      const existing = JSON.parse(localStorage.getItem(RSVP_CONFIG.localBackupKey) || '[]');
      existing.push(payload);
      localStorage.setItem(RSVP_CONFIG.localBackupKey, JSON.stringify(existing));
    } catch {
      // Storage unavailable
    }
  };

  rsvpForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nameValid = validateName();
    const phoneValid = validatePhone();
    const guestsValid = validateGuests();

    if (!nameValid || !phoneValid || !guestsValid) {
      if (rsvpErrorSummary) {
        rsvpErrorSummary.textContent = 'Please check the highlighted RSVP fields below.';
        rsvpErrorSummary.hidden = false;
      }
      if (!nameValid) rsvpName?.focus();
      else if (!phoneValid) rsvpPhone?.focus();
      else rsvpGuests?.focus();
      return;
    }

    if (rsvpErrorSummary) rsvpErrorSummary.hidden = true;

    const payload = {
      submittedAt: new Date().toISOString(),
      name: (rsvpName?.value || '').trim(),
      phone: (rsvpPhone?.value || '').trim(),
      attending: getSelectedAttending(),
      guests: isDeclining() ? '0' : String(parseInt(rsvpGuests?.value || '1', 10)),
      message: (rsvpMessage?.value || '').trim()
    };

    if (rsvpSubmitBtn) {
      rsvpSubmitBtn.disabled = true;
      rsvpSubmitBtn.setAttribute('aria-busy', 'true');
      rsvpSubmitBtn.classList.add('is-submitting');
    }
    if (rsvpSubmitStatus) rsvpSubmitStatus.textContent = 'Saving your RSVP...';

    try {
      if (RSVP_CONFIG.googleSheetEndpoint) {
        await fetch(RSVP_CONFIG.googleSheetEndpoint, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
      }

      saveLocalBackup(payload);

      if (rsvpSuccessTitle) {
        rsvpSuccessTitle.textContent = `JazakAllah Khair, ${payload.name}!`;
      }
      if (rsvpSuccessSummary) {
        rsvpSuccessSummary.textContent = isDeclining()
          ? 'Thank you for letting us know. We kindly ask you to remember both couples in your Duas.'
          : `Recorded for ${payload.attending} (${payload.guests} ${payload.guests === '1' ? 'guest' : 'guests'}). We look forward to welcoming you in Aligarh.`;
      }

      rsvpForm.hidden = true;
      if (rsvpSuccess) rsvpSuccess.hidden = false;
      if (rsvpSubmitStatus) rsvpSubmitStatus.textContent = '';
    } catch {
      if (rsvpErrorSummary) {
        rsvpErrorSummary.textContent = 'Could not submit right now. Please try again or call our family enquiry numbers.';
        rsvpErrorSummary.hidden = false;
        rsvpErrorSummary.focus();
      }
      if (rsvpSubmitStatus) rsvpSubmitStatus.textContent = '';
    } finally {
      if (rsvpSubmitBtn) {
        rsvpSubmitBtn.disabled = false;
        rsvpSubmitBtn.removeAttribute('aria-busy');
        rsvpSubmitBtn.classList.remove('is-submitting');
      }
    }
  });

  rsvpResetBtn?.addEventListener('click', () => {
    if (!rsvpForm || !rsvpSuccess) return;
    rsvpForm.reset();
    if (rsvpGuests) rsvpGuests.value = '2';
    syncGuestsVisibility();
    setFieldError(rsvpName, rsvpNameError, '');
    setFieldError(rsvpPhone, rsvpPhoneError, '');
    setFieldError(rsvpGuests, rsvpGuestsError, '');
    if (rsvpErrorSummary) rsvpErrorSummary.hidden = true;
    rsvpSuccess.hidden = true;
    rsvpForm.hidden = false;
    rsvpName?.focus();
  });

  /* ------------------------------------------------------------------------
     9. Back to Top Button
     ------------------------------------------------------------------------ */
  const backToTopBtn = document.getElementById('back-to-top');

  const updateBackToTop = () => {
    if (!backToTopBtn) return;
    backToTopBtn.classList.toggle('is-visible', window.scrollY > 360);
  };

  window.addEventListener('scroll', updateBackToTop, { passive: true });
  updateBackToTop();

  backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth'
    });
  });
})();
