/* Small, dependency-free interactions. Everything readable without JavaScript. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const motionButton = document.querySelector('.motion-toggle');
  let motionPreference = 'on';
  try { motionPreference = localStorage.getItem('jairus-motion') || 'on'; } catch { /* Private browsing is supported. */ }
  let motionEnabled = false;
  let updateCanvasMotion = () => {};

  function applyMotionPreference() {
    motionEnabled = !reducedMotion.matches && motionPreference !== 'off';
    root.dataset.motion = motionEnabled ? 'on' : 'off';
    motionButton.setAttribute('aria-pressed', String(!motionEnabled));
    motionButton.setAttribute('aria-label', motionEnabled ? 'Pause animations' : 'Play animations');
    motionButton.title = reducedMotion.matches ? 'Reduced motion is enabled in your system settings' : motionEnabled ? 'Pause animations' : 'Play animations';
    motionButton.disabled = reducedMotion.matches;
    motionButton.querySelector('.motion-label').textContent = reducedMotion.matches ? 'Reduced motion' : motionEnabled ? 'Motion on' : 'Motion off';
    motionButton.querySelector('.motion-icon').textContent = motionEnabled ? 'Ⅱ' : '▷';
    if (!motionEnabled) {
      document.querySelectorAll('.will-reveal').forEach(el => el.classList.add('is-visible'));
      document.querySelectorAll('.magnetic, button, .flagship-badge, .project-links>a, .drawer-links>a, .text-link, .credential-link').forEach(el => el.style.removeProperty('translate'));
      document.querySelectorAll('[data-tilt]').forEach(el => {
        el.style.removeProperty('--rx');
        el.style.removeProperty('--ry');
      });
    }
    updateCanvasMotion();
  }
  motionButton.addEventListener('click', () => {
    motionPreference = motionEnabled ? 'off' : 'on';
    try { localStorage.setItem('jairus-motion', motionPreference); } catch { /* Motion toggle still works without storage. */ }
    applyMotionPreference();
  });
  reducedMotion.addEventListener('change', applyMotionPreference);
  applyMotionPreference();

  // Accessible mobile navigation, with Escape and outside-click dismissal.
  const menuButton = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  function closeMenu(returnFocus = false) {
    navLinks.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
    if (returnFocus) menuButton.focus();
  }
  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') !== 'true';
    navLinks.classList.toggle('is-open', isOpen);
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  });
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => closeMenu()));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') closeMenu(true);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.nav') && menuButton.getAttribute('aria-expanded') === 'true') closeMenu();
  });
  window.matchMedia('(min-width: 601px)').addEventListener('change', e => { if (e.matches) closeMenu(); });

  // Reveal elements once. Never hide content when an observer is unavailable.
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    document.querySelectorAll('.reveal').forEach(el => {
      if (motionEnabled) el.classList.add('will-reveal');
      revealObserver.observe(el);
    });
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.querySelectorAll('a').forEach(link => {
          const active = link.hash === `#${entry.target.id}`;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-15% 0px -65% 0px', threshold: 0 });
    document.querySelectorAll('main section[id]').forEach(section => navObserver.observe(section));
  }

  // Filter projects; native buttons provide keyboard behavior.
  const projectGrid = document.querySelector('.project-grid');
  const projectCards = [...projectGrid.querySelectorAll('.project-card')];
  document.querySelectorAll('.filter').forEach(button => {
    button.addEventListener('click', () => {
      const category = button.dataset.filter;
      let visibleCount = 0;
      document.querySelectorAll('.filter').forEach(other => {
        const active = other === button;
        other.classList.toggle('active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      projectGrid.classList.toggle('is-filtered', category !== 'all');
      projectCards.forEach(card => {
        card.hidden = category !== 'all' && !card.dataset.category.split(' ').includes(category);
        if (!card.hidden) {
          visibleCount++;
          card.classList.add('is-visible');
          if (motionEnabled && card.animate) card.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, easing: 'ease-out' });
        }
      });
      document.querySelector('.project-count').textContent = `SHOWING ${String(visibleCount).padStart(2, '0')} PROJECT${visibleCount === 1 ? '' : 'S'}`;
    });
  });

  // Fine-pointer flourishes stay small and never replace the native cursor.
  document.querySelectorAll('[data-tilt]').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (!motionEnabled || !finePointer.matches) return;
      const rect = card.querySelector('.project-art').getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      card.style.setProperty('--rx', `${(0.5 - y) * 4}deg`);
      card.style.setProperty('--ry', `${(x - 0.5) * 5}deg`);
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
  // Unified magnetic follow & cursor-sheen across all interactive buttons & links.
  const strongMagneticSelector = '.magnetic, .button, .filter, .flagship-badge, .td-role-btn, .inspect-btn, .mini-pill, .project-links > a, .drawer-links > a, .credential-link, .text-link, .drawer-nav-btn, .drawer-close, .motion-toggle, .contact-arrow';
  const subtleMagneticSelector = '.td-nav, .td-chip, .td-slot, .td-action-btn, .td-ghost-btn, .td-seg-btn, .if-tab, .if-btn, .if-tax-btn, .if-swatch, .lh-tab, .lh-btn, .lh-invite-btn, .wed-tab, .wed-seal, .wed-btn, .wed-pill, .wed-music, .wed-sw, .cs-mode, .cs-preset, .serin-view, .serin-day, .serin-snooze, .shop-tab, .shop-cat, .shop-add, .shop-buy-btn, .shop-status-btn';
  const anyMagneticSelector = `${strongMagneticSelector}, ${subtleMagneticSelector}`;
  let activeMagneticEl = null;

  document.addEventListener('pointermove', e => {
    const target = e.target instanceof Element ? e.target.closest(anyMagneticSelector) : null;
    if (activeMagneticEl && activeMagneticEl !== target) {
      activeMagneticEl.style.translate = '0px 0px';
      activeMagneticEl = null;
    }
    if (!target || target.disabled || !motionEnabled || !finePointer.matches) return;
    activeMagneticEl = target;
    const rect = target.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const isStrong = target.matches(strongMagneticSelector);
    const strength = isStrong ? 0.30 : 0.18;
    const maxX = isStrong ? 16 : 9;
    const maxY = isStrong ? 11 : 6;
    const dx = Math.max(-maxX, Math.min(maxX, (relX - rect.width / 2) * strength));
    const dy = Math.max(-maxY, Math.min(maxY, (relY - rect.height / 2) * strength));
    target.style.translate = `${dx}px ${dy}px`;
    target.style.setProperty('--bx', `${relX}px`);
    target.style.setProperty('--by', `${relY}px`);
  }, { passive: true });

  document.addEventListener('pointerleave', () => {
    if (activeMagneticEl) { activeMagneticEl.style.translate = '0px 0px'; activeMagneticEl = null; }
  });
  window.addEventListener('blur', () => {
    if (activeMagneticEl) { activeMagneticEl.style.translate = '0px 0px'; activeMagneticEl = null; }
  });

  // Reusable sliding hover pill + pointer spotlight for all pill/tab groups.
  function initPillTrack(track, btnSelector) {
    if (!track) return;
    track.classList.add('pill-track');
    let slider = track.querySelector('.pill-slider, .td-role-slider');
    if (!slider) {
      slider = document.createElement('span');
      slider.className = 'pill-slider';
      slider.setAttribute('aria-hidden', 'true');
      track.prepend(slider);
    } else {
      slider.classList.add('pill-slider');
    }
    const moveSlider = btn => {
      if (!btn || btn.disabled) return;
      slider.style.width = `${btn.offsetWidth}px`;
      slider.style.height = `${btn.offsetHeight}px`;
      slider.style.transform = `translate3d(${btn.offsetLeft}px, ${btn.offsetTop}px, 0)`;
      slider.classList.add('is-visible');
    };
    track.addEventListener('pointermove', e => {
      if (!finePointer.matches) return;
      const rect = track.getBoundingClientRect();
      track.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      track.style.setProperty('--my', `${e.clientY - rect.top}px`);
      const btn = e.target instanceof Element ? e.target.closest(btnSelector) : null;
      if (btn && track.contains(btn)) moveSlider(btn);
    }, { passive: true });
    track.addEventListener('focusin', e => {
      const btn = e.target instanceof Element ? e.target.closest(btnSelector) : null;
      if (btn && track.contains(btn)) moveSlider(btn);
    });
    track.addEventListener('pointerleave', () => slider.classList.remove('is-visible'));
    track.addEventListener('focusout', () => {
      queueMicrotask(() => { if (!track.contains(document.activeElement)) slider.classList.remove('is-visible'); });
    });
  }

  initPillTrack(document.querySelector('.filters'), '.filter');
  initPillTrack(document.querySelector('.td-role-bar'), '.td-role-btn');
  initPillTrack(document.querySelector('.td-seg'), '.td-seg-btn');
  initPillTrack(document.querySelector('.if-tabs'), '.if-tab');
  initPillTrack(document.querySelector('.lh-tabs'), '.lh-tab');
  initPillTrack(document.querySelector('.wed-tabs'), '.wed-tab');
  initPillTrack(document.querySelector('.cs-modes'), '.cs-mode');
  initPillTrack(document.querySelector('.serin-view-tabs'), '.serin-view');
  initPillTrack(document.querySelector('.shop-tabs'), '.shop-tab');
  let pointerFrame = 0;
  let pointerX = -900, pointerY = -900;
  window.addEventListener('pointermove', e => {
    if (!motionEnabled || !finePointer.matches) return;
    pointerX = e.clientX; pointerY = e.clientY;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      root.style.setProperty('--px', `${pointerX}px`);
      root.style.setProperty('--py', `${pointerY}px`);
      pointerFrame = 0;
    });
  }, { passive: true });
  const progress = document.querySelector('.scroll-progress');
  let scrollFrame = 0;
  function updateProgress() {
    const scrollable = root.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${scrollable > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollable)) : 0})`;
    scrollFrame = 0;
  }
  window.addEventListener('scroll', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateProgress); }, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();
  document.querySelector('#year').textContent = new Date().getFullYear();

  // A quiet constellation behind the hero: capped, throttled, and offscreen-aware.
  const canvas = document.querySelector('.hero-network');
  const ctx = canvas ? canvas.getContext('2d') : null;
  if (ctx) {
    let width = 1, height = 1, stars = [], canvasFrame = 0, lastTime = 0, heroVisible = true;
    function sizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      width = rect.width; height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 600 ? 17 : 30;
      stars = Array.from({ length: count }, () => ({ x: Math.random() * width, y: Math.random() * height, vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.1 }));
    }
    function draw(time) {
      canvasFrame = 0;
      if (!motionEnabled || !heroVisible || document.hidden) return;
      if (time - lastTime >= 40) {
        const step = Math.min(3, (time - lastTime) / 40 || 1);
        lastTime = time;
        ctx.clearRect(0, 0, width, height);
        stars.forEach((star, index) => {
          star.x += star.vx * step; star.y += star.vy * step;
          if (star.x < 0 || star.x > width) star.vx *= -1;
          if (star.y < 0 || star.y > height) star.vy *= -1;
          ctx.beginPath(); ctx.arc(star.x, star.y, 1.25, 0, Math.PI * 2); ctx.fillStyle = '#d2fa6970'; ctx.fill();
          for (let j = index + 1; j < stars.length; j++) {
            const next = stars[j], distance = Math.hypot(star.x - next.x, star.y - next.y);
            if (distance > 145) continue;
            ctx.beginPath(); ctx.moveTo(star.x, star.y); ctx.lineTo(next.x, next.y);
            ctx.strokeStyle = `rgba(210,250,105,${(1 - distance / 145) * 0.16})`; ctx.lineWidth = 0.5; ctx.stroke();
          }
        });
      }
      canvasFrame = requestAnimationFrame(draw);
    }
    updateCanvasMotion = () => {
      if (canvasFrame) cancelAnimationFrame(canvasFrame);
      canvasFrame = 0;
      if (motionEnabled && heroVisible && !document.hidden) { lastTime = 0; canvasFrame = requestAnimationFrame(draw); }
      else ctx.clearRect(0, 0, width, height);
    };
    sizeCanvas();
    if ('ResizeObserver' in window) new ResizeObserver(sizeCanvas).observe(document.querySelector('.hero'));
    else window.addEventListener('resize', sizeCanvas, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => { heroVisible = entries[0].isIntersecting; updateCanvasMotion(); }).observe(document.querySelector('.hero'));
    document.addEventListener('visibilitychange', updateCanvasMotion);
    updateCanvasMotion();
  }

  /* ========================================================================
     Interactive Project Previews & Feature Deep-Dive Drawer
     ======================================================================== */

  // --- 01 / TopDent Interactive Clinic Preview ---
  const tdDemo = document.querySelector('#td-demo');
  if (tdDemo) {
    const tdModules = {
      booking: {
        num: '01 / 07',
        title: 'Appointment Booking & Scheduling',
        desc: 'Patients pick services and available time slots online while TopDent confirms slots, triggers automated emails, and updates daily schedules in real time.',
        route: role => `topdent.website/${role}/appointments`,
        roles: ['admin', 'staff', 'patient']
      },
      queue: {
        num: '02 / 07',
        title: 'Live Clinic Queue Management',
        desc: 'Tracks walk-ins and confirmed arrivals from Waiting to In Chair to Completed so the front desk and dentists stay in sync.',
        route: role => `topdent.website/${role}/queue`,
        roles: ['admin', 'staff'],
        guardRoles: 'Staff / Admin',
        guardMsg: 'Queue dispatch controls are restricted to clinic staff and administrators via protected routes.'
      },
      records: {
        num: '03 / 07',
        title: 'Patient Dental Records & History',
        desc: 'Stores structured Cloud Firestore patient profiles, tooth notes, allergies, treatment timelines, and upcoming recall schedules.',
        route: role => role === 'patient' ? 'topdent.website/patient/my-records' : `topdent.website/${role}/patients/records`,
        roles: ['admin', 'staff', 'patient']
      },
      billing: {
        num: '04 / 07',
        title: 'Payments & Billing Tracking',
        desc: 'Links completed procedures to invoices, logs partial or full payments, and surfaces outstanding balances at a glance.',
        route: role => `topdent.website/${role}/billing`,
        roles: ['admin', 'staff'],
        guardRoles: 'Staff / Admin',
        guardMsg: 'Clinic billing ledgers and payment recording tools are protected behind Staff and Admin roles.'
      },
      analytics: {
        num: '05 / 07',
        title: 'Reports & Analytics Dashboard',
        desc: 'Summarizes clinic visit volume, collected revenue, and appointment completion trends across weekly and monthly views.',
        route: () => 'topdent.website/admin/analytics',
        roles: ['admin'],
        guardRoles: 'Admin only',
        guardMsg: 'Financial reports and clinic-wide analytics require Administrator permissions in Firebase Auth.'
      },
      emails: {
        num: '06 / 07',
        title: 'Automated Email Notifications',
        desc: 'Automatically sends booking confirmations, 24-hour appointment reminders, and follow-up recall emails without manual front-desk chasing.',
        route: role => `topdent.website/${role}/automations/emails`,
        roles: ['admin', 'staff'],
        guardRoles: 'Staff / Admin',
        guardMsg: 'Automated clinic notification logs and email triggers are restricted to Staff and Admin roles.'
      },
      roles: {
        num: '07 / 07',
        title: 'Role-Based Portals & Protected Routes',
        desc: 'Separates Patient, Staff, and Admin workspaces with authenticated route guards and account management controls.',
        route: role => `topdent.website/${role}/access-control`,
        roles: ['admin', 'staff', 'patient']
      }
    };

    let tdRole = 'admin';
    let tdTab = 'booking';

    const routeText = document.querySelector('#td-route-text');
    const rolePill = document.querySelector('#td-role-pill');
    const guardBox = document.querySelector('#td-guard');
    const guardRolesEl = document.querySelector('#td-guard-roles');
    const guardMsgEl = document.querySelector('#td-guard-msg');
    const guardSwitchBtn = document.querySelector('#td-guard-switch');
    const spotKicker = document.querySelector('#td-spot-kicker');
    const spotTitle = document.querySelector('#td-spot-title');
    const spotDesc = document.querySelector('#td-spot-desc');
    const navBtns = [...tdDemo.querySelectorAll('.td-nav')];
    const panels = [...tdDemo.querySelectorAll('.td-panel')];
    const roleBtns = [...document.querySelectorAll('.td-role-btn')];
    const jumpPills = [...document.querySelectorAll('.mini-pill[data-td-jump]')];

    function renderTopDentView() {
      const mod = tdModules[tdTab];
      const allowed = mod.roles.includes(tdRole);

      rolePill.textContent = `${tdRole.toUpperCase()} PORTAL`;
      rolePill.dataset.role = tdRole;
      routeText.textContent = allowed ? mod.route(tdRole) : `topdent.website/restricted · redirect(${tdRole})`;

      navBtns.forEach(btn => {
        const key = btn.dataset.tdTab;
        const active = key === tdTab;
        const isLocked = !tdModules[key].roles.includes(tdRole);
        btn.classList.toggle('active', active);
        btn.classList.toggle('is-locked', isLocked);
        btn.setAttribute('aria-selected', String(active));
      });

      jumpPills.forEach(pill => pill.classList.toggle('active', pill.dataset.tdJump === tdTab));
      roleBtns.forEach(btn => {
        const active = btn.dataset.tdRole === tdRole;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      spotKicker.textContent = `ACTIVE MODULE · ${mod.num}`;
      spotTitle.textContent = mod.title;
      spotDesc.textContent = mod.desc;

      if (!allowed) {
        panels.forEach(p => { p.hidden = true; });
        guardBox.hidden = false;
        guardRolesEl.textContent = mod.guardRoles;
        guardMsgEl.textContent = mod.guardMsg;
      } else {
        guardBox.hidden = true;
        panels.forEach(p => { p.hidden = p.dataset.tdPanel !== tdTab; });
      }
    }

    navBtns.forEach(btn => btn.addEventListener('click', () => { tdTab = btn.dataset.tdTab; renderTopDentView(); }));
    jumpPills.forEach(pill => pill.addEventListener('click', () => { tdTab = pill.dataset.tdJump; renderTopDentView(); }));
    roleBtns.forEach(btn => btn.addEventListener('click', () => { tdRole = btn.dataset.tdRole; renderTopDentView(); }));
    guardSwitchBtn.addEventListener('click', () => { tdRole = 'admin'; renderTopDentView(); });

    // TopDent Tab 1: Booking
    let selectedService = 'Oral Prophylaxis';
    let selectedTime = '10:30 AM';
    const bookedTimes = new Set();
    const bookingList = document.querySelector('#td-booking-list');
    const slotCountEl = document.querySelector('#td-slot-count');
    const bookBtn = document.querySelector('#td-book-btn');

    tdDemo.querySelectorAll('.td-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        tdDemo.querySelectorAll('.td-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        selectedService = chip.dataset.tdService;
      });
    });
    tdDemo.querySelectorAll('.td-slot').forEach(slot => {
      slot.addEventListener('click', () => {
        tdDemo.querySelectorAll('.td-slot').forEach(s => s.classList.remove('active'));
        slot.classList.add('active');
        selectedTime = slot.dataset.tdTime;
        bookBtn.textContent = bookedTimes.has(selectedTime) ? 'Slot booked ✓' : '+ Confirm slot';
      });
    });
    // TopDent Tab 6: Automated Email Workflows
    const emailLog = [
      { subject: 'Booking Confirmation · Oral Prophylaxis', recipient: 'elena.s@mail.com', status: 'Sent ✓', kind: 'done' },
      { subject: '24h Appointment Reminder · Consultation', recipient: 'hannah.v@mail.com', status: 'Queued', kind: 'wait' },
      { subject: '6-Month Dental Recall Notice', recipient: 'paolo.m@mail.com', status: 'Auto-scheduled', kind: 'wait' }
    ];
    const emailListEl = document.querySelector('#td-email-list');
    const emailCountEl = document.querySelector('#td-email-count');
    const bookingMailToast = document.querySelector('#td-booking-mail-toast');
    function renderEmailLog() {
      if (!emailListEl) return;
      const sentCount = emailLog.filter(e => e.kind === 'done').length;
      emailCountEl.textContent = `${sentCount} sent · Auto active`;
      emailListEl.innerHTML = emailLog.slice(0, 4).map(item => `
        <div class="td-row">
          <div><b>${item.subject}</b><small>To: ${item.recipient} · Automated mailer</small></div>
          <span class="td-tag ${item.kind}">${item.status}</span>
        </div>`).join('');
    }
    const sendConfirmBtn = document.querySelector('#td-send-confirm');
    if (sendConfirmBtn) {
      sendConfirmBtn.addEventListener('click', () => {
        emailLog.unshift({ subject: `Booking Confirmation · ${selectedService}`, recipient: 'patient@topdent.demo', status: 'Sent just now ✓', kind: 'done' });
        renderEmailLog();
      });
    }
    const sendRemBtn = document.querySelector('#td-send-reminder');
    if (sendRemBtn) {
      sendRemBtn.addEventListener('click', () => {
        emailLog.unshift({ subject: '24h Appointment Reminder · Tomorrow', recipient: 'hannah.v@mail.com', status: 'Sent just now ✓', kind: 'done' });
        renderEmailLog();
      });
    }
    renderEmailLog();

    bookBtn.addEventListener('click', () => {
      if (bookedTimes.has(selectedTime)) return;
      bookedTimes.add(selectedTime);
      const row = document.createElement('div');
      row.className = 'td-row';
      row.innerHTML = `<div><b>New Patient (${tdRole === 'patient' ? 'You' : 'Walk-in'})</b><small>${selectedService} · Dr. Cruz</small></div><span class="td-tag done">${selectedTime} · Confirmed</span>`;
      bookingList.prepend(row);
      slotCountEl.textContent = `${3 + bookedTimes.size} booked today`;
      bookBtn.textContent = 'Slot booked ✓';
      if (bookingMailToast) {
        bookingMailToast.textContent = `✉ Automated confirmation email sent for ${selectedTime} · 24h reminder queued`;
        bookingMailToast.hidden = false;
      }
      emailLog.unshift({ subject: `Booking Confirmation · ${selectedService} (${selectedTime})`, recipient: 'new.patient@topdent.demo', status: 'Sent ✓', kind: 'done' });
      renderEmailLog();
    });

    // TopDent Tab 2: Live Queue
    const initialQueue = [
      { code: 'Q-04', name: 'Marco Reyes', service: 'Ortho Adjustment', chair: 'Chair 1', state: 'active' },
      { code: 'Q-05', name: 'Clara Bautista', service: 'Oral Prophylaxis', chair: 'Waiting room', state: 'wait' },
      { code: 'Q-06', name: 'Miguel Torres', service: 'Tooth Restoration', chair: 'Checked in', state: 'wait' }
    ];
    let queueItems = initialQueue.map(i => ({ ...i }));
    let completedCount = 6;
    const queueListEl = document.querySelector('#td-queue-list');
    const qServingEl = document.querySelector('#td-q-serving');
    const qWaitingEl = document.querySelector('#td-q-waiting');
    const qDoneEl = document.querySelector('#td-q-done');

    function renderQueue() {
      const current = queueItems.find(q => q.state === 'active');
      const waiting = queueItems.filter(q => q.state === 'wait');
      qServingEl.textContent = current ? current.code : 'Done';
      qWaitingEl.textContent = String(waiting.length);
      qDoneEl.textContent = String(completedCount);
      queueListEl.innerHTML = queueItems.map(item => {
        const label = item.state === 'active' ? 'In Chair' : item.state === 'done' ? 'Completed' : 'Waiting';
        return `<div class="td-row"><div><b>${item.code} · ${item.name}</b><small>${item.service} · ${item.chair}</small></div><span class="td-tag ${item.state}">${label}</span></div>`;
      }).join('');
    }
    document.querySelector('#td-next-queue').addEventListener('click', () => {
      const activeIdx = queueItems.findIndex(q => q.state === 'active');
      if (activeIdx !== -1) {
        queueItems[activeIdx].state = 'done';
        queueItems[activeIdx].chair = 'Finished';
        completedCount++;
      }
      const nextWait = queueItems.find(q => q.state === 'wait');
      if (nextWait) {
        nextWait.state = 'active';
        nextWait.chair = 'Chair 1';
      }
      renderQueue();
    });
    document.querySelector('#td-reset-queue').addEventListener('click', () => {
      queueItems = initialQueue.map(i => ({ ...i }));
      completedCount = 6;
      renderQueue();
    });
    renderQueue();

    // TopDent Tab 3: Patient Dental Records
    const samplePatients = [
      {
        name: 'Elena Santos',
        recall: 'Next recall: Jun 2026',
        tags: ['Tooth #14 · Composite', 'Allergy: None', 'BP: Normal'],
        history: [
          ['Oral Prophylaxis & Polish', 'Mar 2026'],
          ['Composite Filling (#14)', 'Jan 2026'],
          ['Digital Panoramic X-Ray', 'Oct 2025']
        ]
      },
      {
        name: 'Marco Reyes',
        recall: 'Next adj: May 2026',
        tags: ['Upper/Lower Brackets', 'Month 8 of 18', 'Allergy: Latex'],
        history: [
          ['Ortho Wire Adjustment', 'Apr 2026'],
          ['Bracket Rebond (#23)', 'Feb 2026'],
          ['Initial Ortho Bonding', 'Sep 2025']
        ]
      },
      {
        name: 'Paolo Mendoza',
        recall: 'Recall overdue',
        tags: ['Tooth #36 · Crown', 'Sensitivity: Mild', 'Allergy: None'],
        history: [
          ['Porcelain Crown Fit (#36)', 'Nov 2025'],
          ['Root Canal Prep (#36)', 'Oct 2025'],
          ['Initial Consultation', 'Sep 2025']
        ]
      }
    ];
    const recName = document.querySelector('#td-rec-name');
    const recRecall = document.querySelector('#td-rec-recall');
    const recTeeth = document.querySelector('#td-rec-teeth');
    const recHistory = document.querySelector('#td-rec-history');
    function renderPatient(idx) {
      const p = samplePatients[idx];
      recName.textContent = p.name;
      recRecall.textContent = p.recall;
      recTeeth.innerHTML = p.tags.map(t => `<span>${t}</span>`).join('');
      recHistory.innerHTML = p.history.map(([tx, dt]) => `<li>${tx}<span>${dt}</span></li>`).join('');
    }
    tdDemo.querySelectorAll('.td-patient-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        tdDemo.querySelectorAll('.td-patient-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderPatient(Number(btn.dataset.tdPatient));
      });
    });
    renderPatient(0);

    // TopDent Tab 4: Billing & Payments
    const invoices = [
      { id: 'INV-401', patient: 'Elena Santos', item: 'Oral Prophylaxis', amount: 1200, paid: true },
      { id: 'INV-402', patient: 'Marco Reyes', item: 'Ortho Adjustment', amount: 2500, paid: false },
      { id: 'INV-403', patient: 'Clara Bautista', item: 'Tooth Restoration', amount: 1800, paid: false }
    ];
    const billingListEl = document.querySelector('#td-billing-list');
    const collectedEl = document.querySelector('#td-collected-total');
    function renderBilling() {
      const total = invoices.reduce((sum, inv) => sum + (inv.paid ? inv.amount : 0), 0);
      collectedEl.textContent = `Collected: ₱${total.toLocaleString()}`;
      billingListEl.innerHTML = invoices.map((inv, idx) => `
        <button type="button" class="td-row td-row-clickable" data-inv-idx="${idx}">
          <div><b>${inv.patient} · ₱${inv.amount.toLocaleString()}</b><small>${inv.id} · ${inv.item}</small></div>
          <span class="td-tag ${inv.paid ? 'done' : 'due'}">${inv.paid ? 'Paid ✓' : 'Mark Paid'}</span>
        </button>`).join('');
      billingListEl.querySelectorAll('[data-inv-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const inv = invoices[Number(btn.dataset.invIdx)];
          inv.paid = !inv.paid;
          renderBilling();
        });
      });
    }
    renderBilling();

    // TopDent Tab 5: Analytics
    const analyticsData = {
      week: {
        visits: '48', rev: '₱64.8k', rate: '94%',
        bars: [['Mon', 58, 7], ['Tue', 72, 9], ['Wed', 64, 8], ['Thu', 86, 10], ['Fri', 96, 11], ['Sat', 44, 5]]
      },
      month: {
        visits: '196', rev: '₱268k', rate: '96%',
        bars: [['W1', 68, 42], ['W2', 82, 51], ['W3', 75, 47], ['W4', 96, 56], ['Rec', 62, 34], ['New', 54, 29]]
      }
    };
    const anVisits = document.querySelector('#td-an-visits');
    const anRev = document.querySelector('#td-an-rev');
    const anRate = document.querySelector('#td-an-rate');
    const anBars = document.querySelector('#td-an-bars');
    function renderAnalytics(range) {
      const d = analyticsData[range];
      anVisits.textContent = d.visits;
      anRev.textContent = d.rev;
      anRate.textContent = d.rate;
      anBars.innerHTML = d.bars.map(([label, pct, val]) => `
        <div class="td-bar-col">
          <span class="td-bar-val">${val}</span>
          <div class="td-bar-fill ${pct > 85 ? 'peak' : ''}" style="height:${pct}%"></div>
          <small>${label}</small>
        </div>`).join('');
    }
    tdDemo.querySelectorAll('.td-seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        tdDemo.querySelectorAll('.td-seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAnalytics(btn.dataset.tdRange);
      });
    });
    renderAnalytics('week');
    renderTopDentView();
  }

  // --- 02 / InvoiceFlow Interactive Billing & Client Portal Demo ---
  const ifDemo = document.querySelector('#if-demo');
  if (ifDemo) {
    const ifLinesEl = document.querySelector('#if-lines');
    const ifSubLine = document.querySelector('#if-sub-line');
    const ifTotalVal = document.querySelector('#if-total-val');
    const ifBuilderStatus = document.querySelector('#if-builder-status');
    const ifPortalStatus = document.querySelector('#if-portal-status');
    const ifPortalAmount = document.querySelector('#if-portal-amount');
    const ifPortalNote = document.querySelector('#if-portal-note');
    const ifPayBtn = document.querySelector('#if-pay-btn');
    const ifResetPay = document.querySelector('#if-reset-pay');
    const ifTaxBtn = document.querySelector('#if-tax-btn');
    const ifAddBtn = document.querySelector('#if-add-item');
    const ifKpiCol = document.querySelector('#if-kpi-col');
    const ifKpiOut = document.querySelector('#if-kpi-out');
    const ifKpiRate = document.querySelector('#if-kpi-rate');
    const ifDecBar = document.querySelector('#if-dec-bar');
    const ifDecOpen = document.querySelector('#if-dec-open');

    const baseItems = [
      { label: 'Design System & UI Audit', cents: 180000 },
      { label: 'Next.js Frontend Sprint', cents: 100000 }
    ];
    const extraItems = [
      { label: 'QA & Production Deploy', cents: 45000 },
      { label: 'Analytics Instrumentation', cents: 35000 }
    ];
    let items = baseItems.map(i => ({ ...i }));
    let extraIdx = 0;
    let taxRate = 12;
    let isPaid = false;

    const fmtUSD = cents => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    function renderInvoiceFlow() {
      const subtotalCents = items.reduce((sum, item) => sum + item.cents, 0);
      const taxCents = Math.round(subtotalCents * (taxRate / 100));
      const totalCents = subtotalCents + taxCents;

      ifLinesEl.innerHTML = items.map(item => `
        <div class="if-line-row"><span>${item.label}</span><span>${fmtUSD(item.cents)}</span></div>`).join('');
      ifSubLine.textContent = `Subtotal ${fmtUSD(subtotalCents)} · Tax ${fmtUSD(taxCents)}`;
      ifTotalVal.textContent = fmtUSD(totalCents);
      ifPortalAmount.textContent = fmtUSD(totalCents);
      ifTaxBtn.textContent = `Tax: ${taxRate}%`;

      ifBuilderStatus.textContent = isPaid ? 'PAID' : 'DRAFT';
      ifBuilderStatus.className = `if-badge ${isPaid ? 'is-paid' : ''}`;
      ifPortalStatus.textContent = isPaid ? 'PAID ✓' : 'VIEWED';
      ifPortalStatus.className = `if-badge ${isPaid ? 'is-paid' : 'is-viewed'}`;
      ifPayBtn.hidden = isPaid;
      ifResetPay.hidden = !isPaid;
      ifPortalNote.textContent = isPaid
        ? 'Payment reconciled via Prisma $transaction — receipt #RCP-8041 issued and activity log recorded.'
        : 'First-view detected automatically (SENT → VIEWED). Pay via simulated Card / ACH checkout.';

      const baseCollected = 2460000;
      const baseOpen = 520000;
      const col = isPaid ? baseCollected + totalCents : baseCollected;
      const out = isPaid ? Math.max(0, baseOpen - totalCents) : baseOpen;
      const rate = Math.round((col / (col + out)) * 100);
      ifKpiCol.textContent = `$${(col / 100000).toFixed(1)}k`;
      ifKpiOut.textContent = `$${(out / 100000).toFixed(1)}k`;
      ifKpiRate.textContent = `${rate}%`;
      ifDecBar.style.height = isPaid ? '90%' : '72%';
      ifDecOpen.style.height = isPaid ? '4%' : '22%';
    }

    ifDemo.querySelectorAll('.if-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.ifTab;
        ifDemo.querySelectorAll('.if-tab').forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        ifDemo.querySelectorAll('.if-panel').forEach(p => { p.hidden = p.dataset.ifPanel !== tab; });
      });
    });

    ifDemo.querySelectorAll('.if-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        ifDemo.querySelectorAll('.if-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        ifDemo.style.setProperty('--if-accent', sw.dataset.ifColor);
      });
    });

    ifTaxBtn.addEventListener('click', () => {
      taxRate = taxRate === 12 ? 0 : 12;
      renderInvoiceFlow();
    });

    ifAddBtn.addEventListener('click', () => {
      if (extraIdx < extraItems.length) {
        items.push({ ...extraItems[extraIdx++] });
        ifAddBtn.textContent = extraIdx >= extraItems.length ? 'Reset items' : '+ Line item';
      } else {
        items = baseItems.map(i => ({ ...i }));
        extraIdx = 0;
        ifAddBtn.textContent = '+ Line item';
      }
      renderInvoiceFlow();
    });

    ifPayBtn.addEventListener('click', () => { isPaid = true; renderInvoiceFlow(); });
    ifResetPay.addEventListener('click', () => { isPaid = false; renderInvoiceFlow(); });
    renderInvoiceFlow();
  }

  // --- 03 / Little Hours Interactive Baby Care Demo ---
  const lhDemo = document.querySelector('#lh-demo');
  if (lhDemo) {
    const lhTimerEl = document.querySelector('#lh-timer');
    const lhSleepBtn = document.querySelector('#lh-sleep-btn');
    const lhMilkBtn = document.querySelector('#lh-milk-btn');
    const lhDiaperBtn = document.querySelector('#lh-diaper-btn');
    const lhLastMilkEl = document.querySelector('#lh-last-milk');
    const lhLastDiaperEl = document.querySelector('#lh-last-diaper');
    const lhTimelineEl = document.querySelector('#lh-timeline');
    const lhMilkTotalEl = document.querySelector('#lh-milk-total');
    const lhFeedCountEl = document.querySelector('#lh-feed-count');
    const lhSessionsEl = document.querySelector('#lh-sleep-sessions');
    const lhInviteBtn = document.querySelector('#lh-invite-btn');

    let sleepInterval = null;
    let sleepSeconds = 0;
    let milkTotal = 21;
    let feedCount = 7;
    let sleepSessions = 5;
    let diaperToggle = false;
    const lhEntries = [
      { kind: 'sleep', title: 'Sleep ended · 2h 46m', meta: 'Mommy · 6:55 PM' },
      { kind: 'feed', title: 'Milk · 1 oz', meta: 'Mommy · 3:50 PM' },
      { kind: 'diaper', title: 'Wet diaper', meta: 'Daddy · 3:04 PM' }
    ];

    function fmtTimer(sec) {
      const h = String(Math.floor(sec / 3600)).padStart(2, '0');
      const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      return `${h}:${m}:${s}`;
    }

    function renderLhTimeline() {
      lhTimelineEl.innerHTML = lhEntries.slice(0, 3).map(e => `
        <div class="lh-tl-row ${e.kind}">
          <b>${e.title}</b>
          <small>${e.meta}</small>
        </div>`).join('');
    }

    lhDemo.querySelectorAll('.lh-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.lhTab;
        lhDemo.querySelectorAll('.lh-tab').forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        lhDemo.querySelectorAll('.lh-panel').forEach(p => { p.hidden = p.dataset.lhPanel !== tab; });
      });
    });

    lhSleepBtn.addEventListener('click', () => {
      if (!sleepInterval) {
        sleepSeconds = 0;
        lhTimerEl.textContent = '00:00:01';
        sleepSeconds = 1;
        lhSleepBtn.textContent = '■ End sleep';
        lhSleepBtn.classList.add('is-running');
        sleepInterval = setInterval(() => {
          sleepSeconds++;
          lhTimerEl.textContent = fmtTimer(sleepSeconds);
        }, 1000);
      } else {
        clearInterval(sleepInterval);
        sleepInterval = null;
        sleepSessions++;
        lhSessionsEl.textContent = `${sleepSessions} sleep sessions`;
        const dur = sleepSeconds >= 60 ? `${Math.floor(sleepSeconds / 60)}m ${sleepSeconds % 60}s` : `${sleepSeconds}s`;
        lhEntries.unshift({ kind: 'sleep', title: `Sleep ended · ${dur}`, meta: 'Daddy · Just now' });
        lhTimerEl.textContent = '00:00:00';
        lhSleepBtn.textContent = '▶ Start sleep';
        lhSleepBtn.classList.remove('is-running');
        renderLhTimeline();
      }
    });

    lhMilkBtn.addEventListener('click', () => {
      milkTotal += 2;
      feedCount++;
      lhLastMilkEl.textContent = '2 oz';
      lhMilkTotalEl.textContent = `${milkTotal} oz`;
      lhFeedCountEl.textContent = `${feedCount} feedings`;
      lhEntries.unshift({ kind: 'feed', title: 'Milk · 2 oz', meta: 'Daddy · Just now' });
      renderLhTimeline();
    });

    lhDiaperBtn.addEventListener('click', () => {
      diaperToggle = !diaperToggle;
      const type = diaperToggle ? 'Mixed' : 'Wet';
      lhLastDiaperEl.textContent = type;
      lhEntries.unshift({ kind: 'diaper', title: `${type} diaper`, meta: 'Daddy · Just now' });
      renderLhTimeline();
    });

    lhInviteBtn.addEventListener('click', () => {
      lhInviteBtn.textContent = 'Copied ✓';
      setTimeout(() => { lhInviteBtn.textContent = 'Invite'; }, 1200);
    });

    renderLhTimeline();
  }

  // --- 04 / Jairus & Serin Wedding RSVP Interactive Demo ---
  const wedDemo = document.querySelector('#wed-demo');
  if (wedDemo) {
    const wedEnvelope = document.querySelector('#wed-envelope');
    const wedLetter = document.querySelector('#wed-letter');
    const wedSealBtn = document.querySelector('#wed-seal-btn');
    const wedResealBtn = document.querySelector('#wed-reseal-btn');
    const wedGoRsvp = document.querySelector('#wed-go-rsvp');
    const wedMusicBtn = document.querySelector('#wed-music-btn');
    const wedSwatchName = document.querySelector('#wed-swatch-name');
    const wedRsvpForm = document.querySelector('#wed-rsvp-form');
    const wedRsvpDone = document.querySelector('#wed-rsvp-done');
    const wedDoneTitle = document.querySelector('#wed-done-title');
    const wedDoneMeta = document.querySelector('#wed-done-meta');
    const wedSubmitBtn = document.querySelector('#wed-submit-btn');
    const wedResetRsvp = document.querySelector('#wed-reset-rsvp');

    let wedAttend = 'accept';
    let wedGuests = '2';

    function setWedTab(tab) {
      wedDemo.querySelectorAll('.wed-tab').forEach(b => {
        const active = b.dataset.wedTab === tab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      wedDemo.querySelectorAll('.wed-panel').forEach(p => { p.hidden = p.dataset.wedPanel !== tab; });
    }

    wedDemo.querySelectorAll('.wed-tab').forEach(btn => btn.addEventListener('click', () => setWedTab(btn.dataset.wedTab)));
    wedSealBtn.addEventListener('click', () => { wedEnvelope.hidden = true; wedLetter.hidden = false; });
    wedResealBtn.addEventListener('click', () => { wedLetter.hidden = true; wedEnvelope.hidden = false; });
    wedGoRsvp.addEventListener('click', () => setWedTab('rsvp'));

    wedMusicBtn.addEventListener('click', () => {
      const playing = wedMusicBtn.classList.toggle('is-playing');
      wedMusicBtn.setAttribute('aria-pressed', String(playing));
      wedMusicBtn.textContent = playing ? '⏸ Playing' : '♪ Song';
    });

    wedDemo.querySelectorAll('.wed-sw').forEach(sw => {
      sw.addEventListener('click', () => {
        wedDemo.querySelectorAll('.wed-sw').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        wedSwatchName.textContent = sw.dataset.wedColor;
      });
    });

    wedDemo.querySelectorAll('[data-wed-attend]').forEach(btn => {
      btn.addEventListener('click', () => {
        wedDemo.querySelectorAll('[data-wed-attend]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        wedAttend = btn.dataset.wedAttend;
      });
    });

    wedDemo.querySelectorAll('[data-wed-guests]').forEach(btn => {
      btn.addEventListener('click', () => {
        wedDemo.querySelectorAll('[data-wed-guests]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        wedGuests = btn.dataset.wedGuests;
      });
    });

    wedSubmitBtn.addEventListener('click', () => {
      wedDoneTitle.textContent = wedAttend === 'accept' ? 'We can’t wait to celebrate with you!' : 'We’ll miss you on our special day.';
      wedDoneMeta.textContent = wedAttend === 'accept'
        ? `Joyfully accepts · ${wedGuests} guest${wedGuests === '1' ? '' : 's'} · Gmail SMTP confirmation sent`
        : 'Regretfully declines · Logged in PostgreSQL & admin notified';
      wedRsvpForm.hidden = true;
      wedRsvpDone.hidden = false;
    });

    wedResetRsvp.addEventListener('click', () => {
      wedRsvpDone.hidden = true;
      wedRsvpForm.hidden = false;
    });

    const wedBulkBtn = document.querySelector('#wed-bulk-btn');
    const wedExportBtn = document.querySelector('#wed-export-btn');
    const wedAdminStatus = document.querySelector('#wed-admin-status');
    const wedAdminLog = document.querySelector('#wed-admin-log');
    if (wedBulkBtn && wedExportBtn) {
      wedBulkBtn.addEventListener('click', () => {
        wedAdminStatus.textContent = '12 sent ✓';
        wedAdminLog.textContent = '✓ Hono Edge Function dispatched 12 guest reminders via Nodemailer + Gmail SMTP.';
      });
      wedExportBtn.addEventListener('click', () => {
        wedAdminStatus.textContent = 'Exported ✓';
        wedAdminLog.textContent = '✓ Generated check-in QR codes (qrcode.react) and printable guest-list PDF (jsPDF).';
      });
    }
  }

  // --- 05 / CyberSafe PH Interactive Risk Checker ---
  const csDemo = document.querySelector('#cs-demo');
  if (csDemo) {
    const csSamples = {
      gcash: {
        msg: '“Congrats! Claim your ₱15,000 GCash reward now at gcash-claim-ph.xyz before midnight!”',
        score: '92', level: 'high', badge: 'HIGH RISK · PRIZE PHISHING',
        flags: ['Lookalike domain (.xyz)', 'Artificial urgency (“before midnight”)']
      },
      bank: {
        msg: '“Advisory: Unusual login detected. Verify your BDO account within 2 hours at bit.ly/bdo-sec-chk.”',
        score: '74', level: 'medium', badge: 'ELEVATED · CREDENTIAL LURE',
        flags: ['Shortened redirect link hides destination', 'Fear-based verification prompt']
      },
      safe: {
        msg: '“Reminder: Your parcel #PH8291 is scheduled for delivery today. Track via the official courier app.”',
        score: '12', level: 'low', badge: 'LOW RISK · NO SUSPICIOUS SIGNALS',
        flags: ['No external phishing URL or OTP request', 'Directs user to official app instead of a link']
      }
    };
    const msgBox = document.querySelector('#cs-msg-box');
    const scoreRing = document.querySelector('#cs-score-ring');
    const scoreNum = document.querySelector('#cs-score-num');
    const verdictBadge = document.querySelector('#cs-verdict-badge');
    const flagsList = document.querySelector('#cs-flags');

    csDemo.querySelectorAll('.cs-mode').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.csMode;
        csDemo.querySelectorAll('.cs-mode').forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        csDemo.querySelectorAll('.cs-panel').forEach(p => { p.hidden = p.dataset.csPanel !== mode; });
      });
    });

    csDemo.querySelectorAll('.cs-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        const data = csSamples[btn.dataset.csSample];
        csDemo.querySelectorAll('.cs-preset').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        msgBox.textContent = data.msg;
        scoreNum.textContent = data.score;
        scoreRing.dataset.level = data.level;
        verdictBadge.dataset.level = data.level;
        verdictBadge.textContent = data.badge;
        flagsList.innerHTML = data.flags.map(f => `<li>${f}</li>`).join('');
      });
    });

    const qFeedback = document.querySelector('#cs-q-feedback');
    csDemo.querySelectorAll('.cs-q-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        csDemo.querySelectorAll('.cs-q-opt').forEach(o => o.classList.remove('is-right', 'is-wrong'));
        if (opt.dataset.csAnswer === 'right') {
          opt.classList.add('is-right');
          qFeedback.textContent = '✓ Spot on! Legitimate banks never ask for your OTP to cancel a transaction.';
        } else {
          opt.classList.add('is-wrong');
          qFeedback.textContent = '✕ Careful — sharing an OTP authorizes the scammer’s transfer instead of reversing it.';
        }
      });
    });
  }

  // --- 03 / Serin Calendar Interactive Phone ---
  const serinDemo = document.querySelector('#serin-demo');
  if (serinDemo) {
    const serinDays = [
      [
        { time: '08:30 — 09:30', title: 'Morning walk & coffee', cat: 'Wellness', recur: 'Daily', color: '' },
        { time: '14:00 — 15:30', title: 'Weekly groceries list', cat: 'Home', recur: 'Weekly', color: 'rose' }
      ],
      [
        { time: '09:00 — 10:30', title: 'Focus work block', cat: 'Work', recur: 'Tue · Thu', color: 'blue' },
        { time: '18:30 — 20:00', title: 'Dinner date night', cat: 'Personal', recur: 'Weekly', color: 'rose' }
      ],
      [
        { time: '09:00 — 10:00', title: 'Make something great', cat: 'Personal project', recur: 'Daily', color: '' },
        { time: '14:00 — 15:00', title: 'A little time to learn', cat: 'Study session', recur: 'Weekly', color: 'blue' }
      ],
      [
        { time: '10:00 — 11:00', title: 'Pay utility bills', cat: 'Finance', recur: 'Monthly', color: 'rose' },
        { time: '16:00 — 17:00', title: 'Pilates stretch', cat: 'Wellness', recur: 'Thu', color: '' }
      ],
      [
        { time: '09:30 — 11:00', title: 'Wrap up week notes', cat: 'Work', recur: 'Weekly', color: 'blue' },
        { time: '19:00 — 21:00', title: 'Movie night at home', cat: 'Personal', recur: 'Friday', color: 'rose' }
      ]
    ];
    let serinDay = 2;
    let serinView = 'day';
    let snoozed = false;
    const eventsEl = document.querySelector('#serin-events');
    const remText = document.querySelector('#serin-rem-text');
    const snoozeBtn = document.querySelector('#serin-snooze-btn');

    function renderSerin() {
      serinDemo.querySelectorAll('.serin-day').forEach(btn => {
        btn.classList.toggle('selected', Number(btn.dataset.serinDay) === serinDay);
      });
      serinDemo.querySelectorAll('.serin-view').forEach(btn => {
        const active = btn.dataset.serinView === serinView;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      if (serinView === 'day') {
        eventsEl.innerHTML = serinDays[serinDay].map(ev => `
          <div class="serin-card ${ev.color}">
            <div class="serin-card-top"><small>${ev.time}</small><span class="serin-recur">↻ ${ev.recur}</span></div>
            <b>${ev.title}</b>
            <span class="serin-meta">${ev.cat}</span>
          </div>`).join('');
      } else if (serinView === 'week') {
        const labels = ['Mon 12', 'Tue 13', 'Wed 14', 'Thu 15'];
        eventsEl.innerHTML = labels.map((lbl, idx) => `
          <div class="serin-card ${serinDays[idx][0].color}" style="padding:6px 9px">
            <div class="serin-card-top"><small>${lbl} · ${serinDays[idx][0].time.split(' ')[0]}</small><span class="serin-recur">${serinDays[idx].length} events</span></div>
            <b>${serinDays[idx][0].title}</b>
          </div>`).join('');
      } else {
        const dots = new Set([2, 5, 7, 10, 12, 13, 14, 15, 16, 19, 22, 24]);
        eventsEl.innerHTML = `<div class="serin-month-grid">${Array.from({ length: 20 }, (_, i) => {
          const d = i + 6;
          return `<div class="serin-month-cell ${dots.has(d) ? 'has-dot' : ''} ${d === 14 ? 'is-today' : ''}">${d}</div>`;
        }).join('')}</div>`;
      }
    }

    serinDemo.querySelectorAll('.serin-day').forEach(btn => {
      btn.addEventListener('click', () => {
        serinDay = Number(btn.dataset.serinDay);
        if (serinView === 'month') serinView = 'day';
        renderSerin();
      });
    });
    serinDemo.querySelectorAll('.serin-view').forEach(btn => {
      btn.addEventListener('click', () => { serinView = btn.dataset.serinView; renderSerin(); });
    });
    snoozeBtn.addEventListener('click', () => {
      snoozed = !snoozed;
      remText.textContent = snoozed ? '⏰ Snoozed · next alert +10m' : '🔔 Reminder · 15m before';
      snoozeBtn.textContent = snoozed ? 'Reset' : 'Snooze +10m';
    });
    renderSerin();
  }

  // --- 04 / E-Commerce Interactive Storefront ---
  const shopDemo = document.querySelector('#shop-demo');
  if (shopDemo) {
    const products = [
      { id: 'p1', name: 'Studio Headphones', cat: 'audio', price: 3490, icon: '🎧', bg: 'linear-gradient(135deg,#3d3026,#6b5544)' },
      { id: 'p2', name: 'Tactile Desk Lamp', cat: 'desk', price: 1850, icon: '✦', bg: 'linear-gradient(135deg,#5a4c3b,#8c765d)' },
      { id: 'p3', name: 'Compact DAC Amp', cat: 'audio', price: 2290, icon: '◈', bg: 'linear-gradient(135deg,#2f3b33,#54695a)' }
    ];
    let shopCat = 'all';
    let shopTab = 'catalog';
    const cart = { p1: 1 };
    const orders = [
      { id: 'ORD-1041', summary: 'Studio Headphones ×1', total: 3490, status: 'Shipped' },
      { id: 'ORD-1042', summary: 'Tactile Desk Lamp ×2', total: 3700, status: 'Packed' }
    ];
    let nextOrderNum = 1043;

    const gridEl = document.querySelector('#shop-catalog-grid');
    const cartListEl = document.querySelector('#shop-cart-list');
    const totalEl = document.querySelector('#shop-total');
    const bagCountEl = document.querySelector('#shop-bag-count');
    const orderListEl = document.querySelector('#shop-order-list');
    const orderCountEl = document.querySelector('#shop-order-count');
    const jwtBadge = shopDemo.querySelector('.shop-jwt');

    function setShopTab(tab) {
      shopTab = tab;
      jwtBadge.textContent = tab === 'admin' ? 'JWT · ADMIN' : 'JWT · USER';
      shopDemo.querySelectorAll('.shop-tab').forEach(btn => {
        const active = btn.dataset.shopTab === tab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      shopDemo.querySelectorAll('.shop-panel').forEach(p => { p.hidden = p.dataset.shopPanel !== tab; });
    }

    function renderShop() {
      const bagTotalQty = Object.values(cart).reduce((a, b) => a + b, 0);
      bagCountEl.textContent = String(bagTotalQty);

      const visibleProducts = shopCat === 'all' ? products : products.filter(p => p.cat === shopCat);
      gridEl.innerHTML = visibleProducts.map(p => `
        <div class="shop-item">
          <div class="shop-swatch" style="background:${p.bg}" aria-hidden="true">${p.icon}</div>
          <b>${p.name}</b>
          <div class="shop-item-foot">
            <span>₱${p.price.toLocaleString()}</span>
            <button type="button" class="shop-add" data-add-id="${p.id}">+ Add</button>
          </div>
        </div>`).join('');

      gridEl.querySelectorAll('[data-add-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.addId;
          cart[id] = (cart[id] || 0) + 1;
          renderShop();
          const refreshed = gridEl.querySelector(`[data-add-id="${id}"]`);
          if (refreshed) { refreshed.textContent = 'Added ✓'; setTimeout(() => { if (refreshed) refreshed.textContent = '+ Add'; }, 700); }
        });
      });

      const cartEntries = Object.entries(cart).filter(([, qty]) => qty > 0);
      const total = cartEntries.reduce((sum, [id, qty]) => sum + products.find(p => p.id === id).price * qty, 0);
      totalEl.textContent = `₱${total.toLocaleString()}`;
      cartListEl.innerHTML = cartEntries.length ? cartEntries.map(([id, qty]) => {
        const p = products.find(x => x.id === id);
        return `<div class="shop-cart-row"><div><b>${p.name}</b><small>₱${p.price.toLocaleString()} each</small></div><div class="shop-qty"><button type="button" data-qty-id="${id}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${qty}</span><button type="button" data-qty-id="${id}" data-delta="1" aria-label="Increase quantity">+</button></div></div>`;
      }).join('') : '<div class="shop-empty">Your bag is empty. Add an item from the Catalog tab.</div>';

      cartListEl.querySelectorAll('[data-qty-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.qtyId;
          const next = (cart[id] || 0) + Number(btn.dataset.delta);
          if (next <= 0) delete cart[id];
          else cart[id] = next;
          renderShop();
        });
      });

      orderCountEl.textContent = `${orders.length} orders`;
      orderListEl.innerHTML = orders.slice(0, 3).map((ord, idx) => `
        <div class="shop-order-row">
          <div><b>#${ord.id} · ₱${ord.total.toLocaleString()}</b><small>${ord.summary}</small></div>
          <button type="button" class="shop-status-btn ${ord.status === 'Shipped' ? 'shipped' : ''}" data-ord-idx="${idx}">${ord.status} ↻</button>
        </div>`).join('');

      orderListEl.querySelectorAll('[data-ord-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const ord = orders[Number(btn.dataset.ordIdx)];
          const cycle = ['Pending', 'Packed', 'Shipped'];
          ord.status = cycle[(cycle.indexOf(ord.status) + 1) % cycle.length];
          renderShop();
        });
      });
    }

    shopDemo.querySelectorAll('.shop-tab').forEach(btn => btn.addEventListener('click', () => setShopTab(btn.dataset.shopTab)));
    shopDemo.querySelectorAll('.shop-cat').forEach(btn => {
      btn.addEventListener('click', () => {
        shopDemo.querySelectorAll('.shop-cat').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        shopCat = btn.dataset.shopCat;
        renderShop();
      });
    });
    document.querySelector('#shop-checkout-btn').addEventListener('click', () => {
      const entries = Object.entries(cart).filter(([, q]) => q > 0);
      if (!entries.length) return;
      const total = entries.reduce((sum, [id, q]) => sum + products.find(p => p.id === id).price * q, 0);
      const summary = entries.map(([id, q]) => `${products.find(p => p.id === id).name} ×${q}`).join(', ');
      orders.unshift({ id: `ORD-${nextOrderNum++}`, summary, total, status: 'Pending' });
      Object.keys(cart).forEach(k => delete cart[k]);
      renderShop();
      setShopTab('admin');
    });
    renderShop();
  }

  // --- Deep-Dive Feature Drawer (All 6 Projects) ---
  const projectData = {
    topdent: {
      eyebrow: '01 / FLAGSHIP · FULL STACK CLINIC PLATFORM',
      title: 'TopDent — Dental Clinic System',
      lead: 'An end-to-end dental clinic management system deployed live on topdent.website. Built to unify patient booking and dental history with front-desk queue control, billing, clinic analytics, and role-protected staff/admin workspaces.',
      meta: [
        ['DEPLOYMENT', 'Live · topdent.website'],
        ['ARCHITECTURE', 'React + Firebase'],
        ['ACCESS MODEL', 'Patient / Staff / Admin']
      ],
      features: [
        ['01', 'Appointment Booking & Scheduling', 'Online service selection, time-slot booking, confirmation tracking, and daily clinic schedule management.'],
        ['02', 'Patient Dental Records & History', 'Structured Cloud Firestore records storing patient profiles, tooth notes, past treatments, and recall dates.'],
        ['03', 'Live Clinic Queue Management', 'Real-time waiting room flow moving patients cleanly across Checked In, In Chair, and Completed states.'],
        ['04', 'Payments & Billing Tracking', 'Procedure-linked invoicing with collection tracking and quick visibility into paid vs. pending balances.'],
        ['05', 'Reports & Analytics Dashboard', 'Clinic-wide summaries of visit volume, collected revenue, and appointment completion trends.'],
        ['06', 'Automated Email Notifications', 'Automatically sends booking confirmations, 24-hour appointment reminders, and recall notices without manual clinic follow-up.'],
        ['07', 'Role-Based Portals & Route Guards', 'Firebase Auth account management enforcing protected routes across Patient, Staff, and Admin views.']
      ],
      arch: [
        'Cloud Firestore real-time collections keep appointments, queue states, and patient records synced across clinic terminals.',
        'Automated email workflows notify patients upon booking confirmation and queue scheduled reminders to reduce no-shows.',
        'Protected route wrappers isolate internal operational tools (queue, billing, analytics, automations) from patient-facing pages.',
        'Custom domain deployment on topdent.website designed for real day-to-day dental clinic workflows.'
      ],
      tags: ['React', 'Firebase Auth', 'Cloud Firestore', 'Automated Emails', 'Protected Routes', 'Clinic Operations'],
      links: [
        { label: 'Visit TopDent ↗', href: 'https://topdent.website/' },
        { label: 'Explore source ↗', href: 'https://github.com/jrsnzrn/dental-clinic-system-group' }
      ]
    },
    invoiceflow: {
      eyebrow: '02 / FULL STACK · BILLING & CLIENT PORTAL SAAS',
      title: 'InvoiceFlow',
      lead: 'A production-styled freelance billing, invoicing, and client payment portal built with Next.js 15, TypeScript, Tailwind CSS v4, and Prisma. Unifies a live split-screen invoice builder, tokenized public payment portals, PDF export, and 6-month cash-flow analytics.',
      meta: [
        ['LIVE DEMO', 'invoiceflow.jrsnzrn.tech'],
        ['STACK', 'Next.js 15 + Prisma'],
        ['ACCOUNTING', 'Integer-Cent Math']
      ],
      features: [
        ['01', 'Split-Screen WYSIWYG Builder', 'Dynamic line items, tax rates, discounts, Net-15/30/45 terms, and live preview tinted with your studio brand color.'],
        ['02', 'Tokenized Public Client Portal', 'Login-free /p/[token] share links with automatic first-view detection (SENT → VIEWED) and print-ready PDF stylesheets.'],
        ['03', 'Simulated Online Checkout', 'Interactive Card & ACH payment modal that reconciles balances atomically, marks invoices PAID, and issues receipts.'],
        ['04', 'Real-Time Cash-Flow Dashboard', 'Tracks Collected, Outstanding, Overdue, Collection Rate, and a 6-month stacked Recharts cash-flow breakdown.'],
        ['05', 'Client CRM & Ledger', 'Full client CRUD with aggregated lifetime billed, paid, and outstanding balances plus one-click pre-filled invoicing.'],
        ['06', 'Studio Branding & Recruiter Demo', 'Customizable studio accent color, wire details, and a one-click seeded workspace (Northstar Digital Studio) with instant reset.']
      ],
      arch: [
        'Integer-cent accounting stores and calculates all monetary values in cents to eliminate floating-point rounding drift.',
        'Prisma $transaction blocks atomically write payment records, transition PARTIAL/PAID invoice states, and append immutable ActivityLog entries.',
        'Secured with Node crypto.scryptSync password hashing, timingSafeEqual comparison, HTTP-only revocable sessions, and strict Zod API validation.'
      ],
      tags: ['Next.js 15', 'React 19', 'TypeScript', 'Tailwind CSS v4', 'Prisma', 'Zod', 'Recharts'],
      links: [
        { label: 'Visit InvoiceFlow ↗', href: 'https://invoiceflow.jrsnzrn.tech/' },
        { label: 'Explore source ↗', href: 'https://github.com/jrsnzrn/invoiceflow' }
      ]
    },
    wedding: {
      eyebrow: '04 / FULL STACK · FIGMA MAKE + SUPABASE + GMAIL SMTP',
      title: 'Jairus & Serin — Wedding RSVP',
      lead: 'Built in Figma Make with React and TypeScript on the frontend, Supabase (Auth, PostgreSQL, Deno + Hono Edge Functions) on the backend, and Nodemailer + Gmail SMTP for automated guest confirmations, admin alerts, and bulk reminders.',
      meta: [
        ['FRONTEND', 'React + TypeScript'],
        ['BACKEND', 'Supabase + Hono'],
        ['EMAIL & EXPORT', 'Gmail SMTP + PDF/QR']
      ],
      features: [
        ['01', 'Interactive Envelope & Motion', 'Wax-seal opening reveal, smooth page transitions, and scroll-triggered animations built with Motion for React (Framer Motion).'],
        ['02', 'Multi-Page Wedding Experience', 'React Router navigation across Home, Details, Gallery, Entourage, RSVP, and Contact with Tailwind CSS + Lucide icons.'],
        ['03', 'YouTube IFrame Music Controls', 'Persistent background music player powered by the YouTube IFrame API with play/pause controls.'],
        ['04', 'Supabase Auth & PostgreSQL', 'Admin sign-in via Supabase Auth protecting guest records stored persistently in PostgreSQL.'],
        ['05', 'Edge Functions & Gmail SMTP', 'Supabase Edge Functions (Deno + Hono) handle server-side RSVP processing and send Nodemailer + Gmail SMTP confirmations, admin alerts, and bulk reminders.'],
        ['06', 'Admin QR Codes & PDF Exports', 'Protected admin dashboard generating QR codes (qrcode.react) and printable guest-list PDFs (jsPDF).']
      ],
      arch: [
        'Frontend engineered in Figma Make with React, TypeScript, React Router, Tailwind CSS, Lucide React, and Framer Motion, bundled via Vite and pnpm.',
        'Server-side RSVP validation and bulk reminder workflows execute inside Supabase Edge Functions powered by Deno and Hono.',
        'Automated Nodemailer + Gmail SMTP pipeline delivers instant guest confirmations, admin alerts, and scheduled reminders while keeping RSVP records in PostgreSQL.'
      ],
      tags: ['Figma Make', 'React', 'TypeScript', 'React Router', 'Tailwind CSS', 'Framer Motion', 'YouTube API', 'Supabase', 'PostgreSQL', 'Deno + Hono', 'Gmail SMTP', 'qrcode.react', 'jsPDF', 'Vite'],
      links: [
        { label: 'Visit Wedding Site ↗', href: 'https://jairus-serin-wedding.figma.site' }
      ]
    },
    cybersafe: {
      eyebrow: '05 / CYBERSECURITY · SCAM AWARENESS MVP',
      title: 'CyberSafe PH',
      lead: 'A scam and phishing defense web app tailored for Filipino internet users — combining explainable message/link risk checks with localized awareness lessons, interactive quizzes, community scam reporting, and admin moderation tools.',
      meta: [
        ['FOCUS', 'PH Phishing & Scams'],
        ['FRONTEND', 'React + Vite + Router'],
        ['CHARTS', 'Recharts Dashboard']
      ],
      features: [
        ['01', 'Explainable Message Checker', 'Scores suspicious SMS/chat text and clearly explains each red flag instead of returning a black-box verdict.'],
        ['02', 'Link & URL Risk Inspection', 'Detects lookalike domains, shortened redirect traps, and urgent credential-harvesting lures.'],
        ['03', 'Scam Type Classification', 'Categorizes threats (prize scams, bank impersonation, parcel links) so users recognize repeat tactics.'],
        ['04', 'Awareness Lessons & Safety Tips', 'Bite-sized, practical Filipino-context guides covering OTP safety, e-wallets, and social engineering.'],
        ['05', 'Interactive Awareness Quiz', 'Reinforces safe habits with instant right/wrong explanations after every scenario.'],
        ['06', 'Report Flow & Admin Shells', 'User scam reporting paired with prototype Admin Dashboard, Report Queue, Pattern Manager, and Quiz/Tips managers.']
      ],
      arch: [
        'Modular multi-page React Router setup separating public protection tools from admin moderation views.',
        'Designed around explainable cybersecurity UX — teaching users why something is risky, not just blocking it.',
        'Structured with Firebase integration hooks ready for Firestore logging, Auth role checks, and rate limiting.'
      ],
      tags: ['React', 'Vite', 'React Router', 'Recharts', 'Explainable Risk Scoring'],
      links: [
        { label: 'Explore source ↗', href: 'https://github.com/jrsnzrn/CyberSafe' }
      ]
    },
    serin: {
      eyebrow: '06 / WEB + ANDROID · PERSONAL BUILD',
      title: 'Serin Calendar',
      lead: 'A thoughtful personal scheduling app I built for my wife — designed to feel calm and reliable across web and Android, with recurring events, custom category colors, snoozable reminders, and private on-device storage.',
      meta: [
        ['PLATFORMS', 'Web + Android'],
        ['PACKAGING', 'Capacitor Native'],
        ['STORAGE', 'Offline On-Device']
      ],
      features: [
        ['01', 'Day, Week & Month Views', 'Switch effortlessly between focused daily schedules, weekly overviews, and monthly dot calendars.'],
        ['02', 'Recurring Events Engine', 'Supports daily, weekly, and monthly repeating schedules without manually re-entering routines.'],
        ['03', 'Categories & Custom Colors', 'Color-coded event cards separate personal plans, work, wellness, and home reminders cleanly.'],
        ['04', 'Reminders & Snooze Controls', 'Timely local reminder notifications with quick snooze controls for busy moments.']
      ],
      arch: [
        'Built in lightweight JavaScript and wrapped with Capacitor for native Android packaging without cloud lock-in.',
        'Offline-first local storage keeps personal schedules fast, private, and available even without an internet connection.'
      ],
      tags: ['JavaScript', 'Capacitor', 'Android', 'Offline Local Storage'],
      links: []
    },
    ecommerce: {
      eyebrow: '07 / FULL STACK · ASP.NET CORE + VANILLA JS',
      title: 'E-Commerce Shop',
      lead: 'A full-stack e-commerce application pairing a responsive Vanilla JavaScript storefront with a structured ASP.NET Core Web API, Entity Framework Core, SQLite persistence, and JWT role-based security.',
      meta: [
        ['BACKEND', 'ASP.NET Core API'],
        ['DATABASE', 'SQLite + EF Core'],
        ['SECURITY', 'JWT + RBAC']
      ],
      features: [
        ['01', 'JWT Auth & Role Guards', 'Secure user registration, login, and role-based authorization separating shoppers from administrators.'],
        ['02', 'Product Catalog & Search', 'Filterable product browsing backed by structured API endpoints and admin-managed inventory.'],
        ['03', 'Shopping Cart & Checkout', 'Interactive bag state with quantity adjustments, live order totals, and end-to-end checkout submission.'],
        ['04', 'Order Tracking & Admin Fulfillment', 'Dedicated Orders and Dashboard controllers enabling order history views and admin fulfillment status updates.']
      ],
      arch: [
        'Clean REST controller architecture across Auth, Users, Cart, Orders, and Admin Dashboard endpoints.',
        'Entity Framework Core migrations paired with SQLite for straightforward local setup and relational integrity.'
      ],
      tags: ['ASP.NET Core', 'Entity Framework Core', 'SQLite', 'JWT', 'Vanilla JS'],
      links: [
        { label: 'Explore source ↗', href: 'https://github.com/jrsnzrn/ecomerce_fullstack_v1' }
      ]
    },
    library: {
      eyebrow: '08 / ACADEMIC · FULL STACK WEB FORMS',
      title: 'Library Web System',
      lead: 'An academic ASP.NET Web Forms library management system built with C# to digitize book cataloging, borrowing workflows, and student member records.',
      meta: [
        ['FRAMEWORK', 'ASP.NET Web Forms'],
        ['LANGUAGE', 'C# / .NET'],
        ['WORKFLOWS', 'Auth + CRUD']
      ],
      features: [
        ['01', 'Book Catalog CRUD', 'Add, edit, search, and manage library inventory entries through structured web forms.'],
        ['02', 'Borrowing & Return Tracking', 'Connects student records with borrowed books to keep circulation organized.'],
        ['03', 'User Login & Access', 'Authenticated login page gating library management operations.'],
        ['04', 'Student Record Management', 'Centralized member lookups and record updates inside a cohesive academic portal.']
      ],
      arch: [
        'Structured Visual Studio solution separating authentication views, homepage workflows, and C# code-behind logic.'
      ],
      tags: ['C#', 'ASP.NET Web Forms', 'CRUD', 'Web Application'],
      links: [
        { label: 'Explore source ↗', href: 'https://github.com/jrsnzrn/library-web-system' }
      ]
    },
    portfolio: {
      eyebrow: '09 / DESIGN & ENGINEERING · PERSONAL SITE',
      title: 'This little corner of the internet.',
      lead: 'My custom portfolio crafted with pure HTML, CSS, and vanilla JavaScript — zero frameworks, zero build steps, fast load times, and tactile interactive previews for every project.',
      meta: [
        ['STACK', 'HTML / CSS / JS'],
        ['DEPENDENCIES', 'Zero Packages'],
        ['HOSTING', 'GitHub Pages']
      ],
      features: [
        ['01', 'Interactive Project Simulations', 'Every featured project includes live clickable controls so visitors can feel workflows instead of reading static blurbs.'],
        ['02', 'Motion & Accessibility Controls', 'Persistent Motion on/off toggle, automatic prefers-reduced-motion respect, skip link, and keyboard-friendly dialogs.'],
        ['03', 'Viewport-Aware Canvas Hero', 'Constellation background automatically throttles and pauses when offscreen or when the browser tab is hidden.'],
        ['04', 'Editorial Responsive Grid', 'Adaptive typography and layouts tuned cleanly from wide desktop monitors down to small mobile screens.']
      ],
      arch: [
        'Progressive enhancement ensures core copy and links stay readable even with JavaScript disabled.',
        'Deployed directly to GitHub Pages with no bundler overhead.'
      ],
      tags: ['HTML5', 'Modern CSS', 'Vanilla JavaScript', 'Accessibility'],
      links: [
        { label: 'Explore source ↗', href: 'https://github.com/jrsnzrn/jrsnzrn.github.io' }
      ]
    },
    littlehours: {
      eyebrow: '03 / PERSONAL PROJECT · LIVE APP',
      title: 'Little Hours',
      lead: 'Built after becoming a father to make everyday baby care calmer and clearer — helping parents log feedings, diaper changes, and sleep while spotting patterns and staying aligned across family caregivers.',
      meta: [
        ['LIVE APP', 'littlehours.jrsnzrn.tech'],
        ['PURPOSE', 'Baby Routine Tracker'],
        ['COLLABORATION', 'Shared Caregivers']
      ],
      features: [
        ['01', 'Daily Care Timeline & Sleep Timer', 'One-tap sleep timer alongside last feeding, last diaper change, and an organized daily care timeline.'],
        ['02', 'Sleep & Feeding Patterns', 'Visual dashboard highlighting daily sleep and milk totals, weekly sleep rhythms, and feeding trends.'],
        ['03', 'Time-Between-Feeds Tracking', 'Makes it easy to see how long since the last feed and keep feeding reminders on track.'],
        ['04', 'Shared Family Caregiving', 'Syncs sleep timers and feeding history across caregivers so everyone knows what happened last.']
      ],
      arch: [
        'Designed for tired parents with fast one-handed logging, calm warm visual hierarchy, and installable web app access at littlehours.jrsnzrn.tech.'
      ],
      tags: ['Installable App', 'Sleep & Feeding Logs', 'Patterns Dashboard', 'Shared Caregivers'],
      links: [
        { label: 'Install Little Hours ↗', href: 'https://littlehours.jrsnzrn.tech/' }
      ]
    }
  };

  const drawerOrder = ['topdent', 'invoiceflow', 'littlehours', 'wedding', 'cybersafe', 'serin', 'ecommerce', 'library', 'portfolio'];
  const drawerEl = document.querySelector('#project-drawer');
  const drawerClose = document.querySelector('#drawer-close');
  const drawerEyebrow = document.querySelector('#drawer-eyebrow');
  const drawerTitle = document.querySelector('#drawer-title');
  const drawerBody = document.querySelector('#drawer-body');
  const drawerLinks = document.querySelector('#drawer-links');
  const drawerPrev = document.querySelector('#drawer-prev');
  const drawerNext = document.querySelector('#drawer-next');
  let activeDrawerId = null;
  let lastTrigger = null;

  function renderDrawer(id) {
    const data = projectData[id];
    if (!data) return;
    activeDrawerId = id;
    drawerEyebrow.textContent = data.eyebrow;
    drawerTitle.textContent = data.title;

    drawerBody.innerHTML = `
      <p class="drawer-lead">${data.lead}</p>
      <div class="drawer-meta-strip">
        ${data.meta.map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('')}
      </div>
      <div>
        <p class="drawer-sec-title">KEY FEATURES &amp; CAPABILITIES</p>
        <div class="drawer-features">
          ${data.features.map(([num, title, desc]) => `
            <div class="drawer-feat-card">
              <span class="drawer-feat-num">${num}</span>
              <h4>${title}</h4>
              <p>${desc}</p>
            </div>`).join('')}
        </div>
      </div>
      <div>
        <p class="drawer-sec-title">ARCHITECTURE &amp; ENGINEERING NOTES</p>
        <ul class="drawer-arch">${data.arch.map(item => `<li>${item}</li>`).join('')}</ul>
      </div>
      <div class="tags">${data.tags.map(t => `<span>${t}</span>`).join('')}</div>
    `;

    drawerLinks.innerHTML = data.links.length
      ? data.links.map(l => `<a href="${l.href}" target="_blank" rel="noopener noreferrer">${l.label}</a>`).join('')
      : '<span class="local-note"><span class="status-dot" aria-hidden="true"></span> Private local build</span>';

    drawerBody.scrollTop = 0;
  }

  function openDrawer(id, trigger) {
    lastTrigger = trigger || document.activeElement;
    renderDrawer(id);
    drawerEl.hidden = false;
    document.body.classList.add('drawer-open');
    requestAnimationFrame(() => drawerEl.classList.add('is-open'));
    drawerClose.focus();
  }

  function closeDrawer() {
    if (drawerEl.hidden) return;
    drawerEl.classList.remove('is-open');
    document.body.classList.remove('drawer-open');
    const finish = () => {
      drawerEl.hidden = true;
      if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
    };
    if (motionEnabled) setTimeout(finish, 220);
    else finish();
  }

  document.querySelectorAll('[data-open-drawer]').forEach(btn => {
    btn.addEventListener('click', () => openDrawer(btn.dataset.openDrawer, btn));
  });
  drawerClose.addEventListener('click', closeDrawer);
  drawerEl.addEventListener('click', e => { if (e.target === drawerEl) closeDrawer(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !drawerEl.hidden) closeDrawer();
  });
  drawerPrev.addEventListener('click', () => {
    const idx = drawerOrder.indexOf(activeDrawerId);
    renderDrawer(drawerOrder[(idx - 1 + drawerOrder.length) % drawerOrder.length]);
  });
  drawerNext.addEventListener('click', () => {
    const idx = drawerOrder.indexOf(activeDrawerId);
    renderDrawer(drawerOrder[(idx + 1) % drawerOrder.length]);
  });

  // --- Mobile / Small-Screen Interactive Demo Popup Modal ---
  const demoModal = document.querySelector('#demo-modal');
  const demoModalClose = document.querySelector('#demo-modal-close');
  const demoModalEyebrow = document.querySelector('#demo-modal-eyebrow');
  const demoModalTitle = document.querySelector('#demo-modal-title');
  const demoModalSubbar = document.querySelector('#demo-modal-subbar');
  const demoModalStage = document.querySelector('#demo-modal-stage');
  const mobileDemoMq = window.matchMedia('(max-width: 768px)');
  let activeDemoMounts = [];
  let lastDemoTrigger = null;

  function mountIntoDemoModal(node, container) {
    if (!node || !container) return;
    const placeholder = document.createComment('demo-mount');
    node.parentNode.insertBefore(placeholder, node);
    container.appendChild(node);
    activeDemoMounts.push({ node, placeholder });
  }

  function restoreDemoMounts() {
    while (activeDemoMounts.length) {
      const { node, placeholder } = activeDemoMounts.pop();
      if (placeholder.parentNode) {
        placeholder.parentNode.insertBefore(node, placeholder);
        placeholder.remove();
      }
    }
    demoModalSubbar.hidden = true;
  }

  function openDemoModal(projectId, trigger) {
    const card = document.querySelector(`.project-card[data-project="${projectId}"]`);
    if (!card || !demoModal) return;
    restoreDemoMounts();
    lastDemoTrigger = trigger || document.activeElement;

    const info = projectData[projectId];
    demoModalEyebrow.textContent = info ? info.eyebrow : 'INTERACTIVE DEMO';
    demoModalTitle.textContent = info ? info.title : 'Interactive Demo';

    if (projectId === 'topdent') {
      const roleBar = card.querySelector('.td-role-bar');
      if (roleBar) {
        demoModalSubbar.hidden = false;
        mountIntoDemoModal(roleBar, demoModalSubbar);
      }
    } else {
      demoModalSubbar.hidden = true;
    }

    const art = card.querySelector('.project-art.art-interactive');
    mountIntoDemoModal(art, demoModalStage);

    demoModal.hidden = false;
    document.body.classList.add('drawer-open');
    demoModalStage.scrollTop = 0;
    requestAnimationFrame(() => demoModal.classList.add('is-open'));
    demoModalClose.focus();
  }

  function closeDemoModal(immediate = false) {
    if (!demoModal || demoModal.hidden) return;
    demoModal.classList.remove('is-open');
    document.body.classList.remove('drawer-open');
    const finish = () => {
      restoreDemoMounts();
      demoModal.hidden = true;
      if (!immediate && lastDemoTrigger && typeof lastDemoTrigger.focus === 'function') lastDemoTrigger.focus();
    };
    if (!immediate && motionEnabled) setTimeout(finish, 200);
    else finish();
  }

  document.querySelectorAll('[data-open-demo]').forEach(btn => {
    btn.addEventListener('click', () => openDemoModal(btn.dataset.openDemo, btn));
  });
  if (demoModalClose) demoModalClose.addEventListener('click', () => closeDemoModal());
  if (demoModal) demoModal.addEventListener('click', e => { if (e.target === demoModal) closeDemoModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && demoModal && !demoModal.hidden) closeDemoModal();
  });
  mobileDemoMq.addEventListener('change', e => {
    if (!e.matches && demoModal && !demoModal.hidden) closeDemoModal(true);
  });
})();
