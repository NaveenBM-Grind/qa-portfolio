(function () {
  'use strict';

  const THEME_KEY = 'qa-portfolio-theme';
  const root = document.documentElement;
  const reduceMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  const floatingControls = document.getElementById('floating-controls');
  const themeToggle = document.getElementById('theme-toggle');
  const views = Array.from(document.querySelectorAll('.portal-view'));
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const copyButtons = Array.from(document.querySelectorAll('.copy-btn'));
  const contactForm = document.getElementById('contact-form');
  const warpFlash = document.getElementById('warp-flash');
  const toastEl = document.getElementById('toast');

  const VIEW_DEPTH = {
    welcome: 0,
    hub: 1,
    summary: 2,
    experience: 2,
    projects: 2,
    skills: 2,
    credentials: 2,
    contact: 2,
  };

  let toastTimer = null;
  let currentViewId = 'welcome';
  let isTransitioning = false;
  let gargantuaControl = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeToggle) {
      const isDark = theme === 'dark';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    window.dispatchEvent(new CustomEvent('portfolio-theme-change', { detail: { theme } }));
  }

  function initTheme() {
    const currentTheme = root.getAttribute('data-theme') || 'dark';
    applyTheme(currentTheme);

    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        const nextTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
        try {
          localStorage.setItem(THEME_KEY, nextTheme);
        } catch (err) {
          // Ignore storage errors in restricted contexts
        }
      });
    }
  }

  function syncFloatingControls(viewId) {
    if (!floatingControls) return;
    floatingControls.hidden = viewId === 'welcome';
  }

  function getViewEl(viewId) {
    return views.find((view) => view.dataset.view === viewId) || null;
  }

  function inferDirection(fromId, toId, explicitDirection) {
    if (explicitDirection === 'in' || explicitDirection === 'out') {
      return explicitDirection;
    }
    const fromDepth = VIEW_DEPTH[fromId] ?? 0;
    const toDepth = VIEW_DEPTH[toId] ?? 0;
    return toDepth < fromDepth ? 'out' : 'in';
  }

  function navigateTo(targetId, options = {}) {
    if (!Object.prototype.hasOwnProperty.call(VIEW_DEPTH, targetId)) return;
    if (targetId === currentViewId || isTransitioning) return;

    const fromEl = getViewEl(currentViewId);
    const toEl = getViewEl(targetId);
    if (!fromEl || !toEl) return;

    const direction = inferDirection(currentViewId, targetId, options.direction);
    const reduced = Boolean(reduceMotionQuery && reduceMotionQuery.matches);
    const warpDuration = reduced ? 120 : 760;

    if (options.updateHistory !== false) {
      const nextHash = `#${targetId}`;
      if (window.location.hash !== nextHash) {
        try {
          window.history.pushState({ viewId: targetId }, '', nextHash);
        } catch (err) {
          window.location.hash = nextHash;
        }
      }
    }

    isTransitioning = true;
    currentViewId = targetId;
    syncFloatingControls(targetId);

    if (gargantuaControl && !reduced) {
      gargantuaControl.triggerWarp(direction, warpDuration);
    }

    if (warpFlash && !reduced) {
      window.setTimeout(() => {
        warpFlash.classList.add('is-warping');
      }, 150);
      window.setTimeout(() => {
        warpFlash.classList.remove('is-warping');
      }, 450);
    }

    toEl.hidden = false;
    toEl.classList.remove('warp-out-forward', 'warp-out-back', 'warp-in-forward', 'warp-in-back', 'is-leaving');
    fromEl.classList.remove('warp-in-forward', 'warp-in-back', 'warp-out-forward', 'warp-out-back');

    fromEl.classList.add('is-leaving', direction === 'in' ? 'warp-out-forward' : 'warp-out-back');
    toEl.classList.add('is-active', direction === 'in' ? 'warp-in-forward' : 'warp-in-back');
    window.scrollTo({ top: 0, behavior: 'auto' });

    window.setTimeout(() => {
      fromEl.hidden = true;
      fromEl.classList.remove('is-active', 'is-leaving', 'warp-out-forward', 'warp-out-back');
      toEl.classList.remove('warp-in-forward', 'warp-in-back');
      if (warpFlash) {
        warpFlash.classList.remove('is-warping');
      }
      isTransitioning = false;
    }, warpDuration);
  }

  function initPortalRouter() {
    document.addEventListener('click', (event) => {
      const trigger = event.target instanceof Element ? event.target.closest('[data-nav]') : null;
      if (!trigger) return;
      const targetId = trigger.getAttribute('data-nav');
      const explicitDir = trigger.getAttribute('data-direction');
      if (targetId) {
        navigateTo(targetId, { direction: explicitDir });
      }
    });

    window.addEventListener('popstate', () => {
      const hashView = window.location.hash.replace('#', '') || 'welcome';
      if (Object.prototype.hasOwnProperty.call(VIEW_DEPTH, hashView)) {
        navigateTo(hashView, { updateHistory: false });
      }
    });

    const initialHash = window.location.hash.replace('#', '');
    if (initialHash && Object.prototype.hasOwnProperty.call(VIEW_DEPTH, initialHash) && initialHash !== 'welcome') {
      const welcomeEl = getViewEl('welcome');
      const targetEl = getViewEl(initialHash);
      if (welcomeEl && targetEl) {
        welcomeEl.hidden = true;
        welcomeEl.classList.remove('is-active');
        targetEl.hidden = false;
        targetEl.classList.add('is-active');
        currentViewId = initialHash;
      }
    }
    syncFloatingControls(currentViewId);
  }

  function initProjectFilters() {
    if (!filterButtons.length || !projectCards.length) return;

    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const filter = button.dataset.filter || 'all';

        filterButtons.forEach((btn) => {
          const isActive = btn === button;
          btn.classList.toggle('active', isActive);
          btn.setAttribute('aria-selected', String(isActive));
        });

        projectCards.forEach((card) => {
          const category = card.dataset.category || '';
          const shouldShow = filter === 'all' || category === filter;
          card.classList.toggle('is-hidden', !shouldShow);
        });
      });
    });
  }

  function initCopyButtons() {
    copyButtons.forEach((button) => {
      button.addEventListener('click', async () => {
        const value = button.dataset.copy;
        if (!value) return;

        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(value);
          } else {
            const temp = document.createElement('textarea');
            temp.value = value;
            temp.setAttribute('readonly', '');
            temp.style.position = 'absolute';
            temp.style.left = '-9999px';
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
          }
          const originalLabel = button.textContent;
          button.textContent = 'Copied';
          showToast(`Copied ${value}`);
          setTimeout(() => {
            button.textContent = originalLabel;
          }, 1500);
        } catch (err) {
          showToast('Copy failed — please copy manually.');
        }
      });
    });
  }

  function initContactForm() {
    if (!contactForm) return;

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const name = (document.getElementById('sender-name')?.value || '').trim();
      const email = (document.getElementById('sender-email')?.value || '').trim();
      const message = (document.getElementById('sender-message')?.value || '').trim();

      if (!name || !email || !message) {
        showToast('Please fill in your name, email, and message.');
        return;
      }

      const subject = encodeURIComponent(`QA & Automation Inquiry from ${name}`);
      const body = encodeURIComponent(`Hi Naveen,\n\n${message}\n\nBest regards,\n${name}\n(${email})`);
      window.location.href = `mailto:bmnaveen96@gmail.com?subject=${subject}&body=${body}`;
      showToast('Opening your email client...');
    });
  }

  function initGargantuaBackground() {
    const video = document.getElementById('gargantua-video');
    const overlay = document.getElementById('warp-overlay');
    const ctx = overlay ? overlay.getContext('2d') : null;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let warpTimer = null;
    let overlayRaf = null;
    let warpState = {
      active: false,
      direction: 1,
      startTime: 0,
      duration: 760,
    };

    const streaks = Array.from({ length: 110 }, (_, i) => {
      const seed = (n) => {
        const x = Math.sin((i + 1) * n * 12.9898) * 43758.5453;
        return x - Math.floor(x);
      };
      return {
        angle: seed(1.3) * Math.PI * 2,
        innerR: 0.08 + seed(2.7) * 0.35,
        speed: 0.55 + seed(4.1) * 1.15,
        width: 0.8 + seed(5.9) * 1.8,
        alpha: 0.35 + seed(7.3) * 0.65,
      };
    });

    function resizeOverlay() {
      if (!overlay || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      overlay.width = Math.floor(width * dpr);
      overlay.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function ensureVideoPlayback() {
      if (!video) return;
      const reduced = Boolean(reduceMotionQuery && reduceMotionQuery.matches);
      if (reduced || document.hidden) {
        video.pause();
      } else {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }
    }

    function drawWarpStreaks(now) {
      if (!ctx || !overlay) return;
      ctx.clearRect(0, 0, width, height);

      if (!warpState.active) {
        overlayRaf = null;
        return;
      }

      const raw = Math.min(1, (now - warpState.startTime) / warpState.duration);
      if (raw >= 1) {
        warpState.active = false;
        overlayRaf = null;
        return;
      }

      const intensity = Math.sin(raw * Math.PI);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(width, height) * 0.62;
      const isLight = root.getAttribute('data-theme') === 'light';
      const streakRgb = isLight ? '130, 74, 34' : '255, 232, 206';

      // Subtle glowing event-horizon ring expanding/contracting during warp
      const ringProgress = warpState.direction === 1 ? raw : 1 - raw;
      const ringRadius = maxR * (0.12 + Math.pow(ringProgress, 1.5) * 0.72);
      ctx.save();
      ctx.strokeStyle = `rgba(${streakRgb}, ${(intensity * 0.38).toFixed(3)})`;
      ctx.lineWidth = 2 + intensity * 5;
      ctx.shadowColor = `rgba(${streakRgb}, 0.6)`;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Radial hyperspace star streaks rushing past the camera
      for (const s of streaks) {
        const travel = warpState.direction === 1
          ? (s.innerR + raw * s.speed) % 1.05
          : ((s.innerR + (1 - raw) * s.speed) % 1.05);
        const r1 = travel * maxR;
        const tailLen = (24 + travel * 130) * intensity;
        const r0 = Math.max(0, r1 - tailLen * warpState.direction);

        const x0 = cx + Math.cos(s.angle) * r0;
        const y0 = cy + Math.sin(s.angle) * r0;
        const x1 = cx + Math.cos(s.angle) * r1;
        const y1 = cy + Math.sin(s.angle) * r1;

        ctx.strokeStyle = `rgba(${streakRgb}, ${(s.alpha * intensity * 0.78).toFixed(3)})`;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      overlayRaf = window.requestAnimationFrame(drawWarpStreaks);
    }

    resizeOverlay();
    ensureVideoPlayback();

    window.addEventListener('resize', resizeOverlay);
    document.addEventListener('visibilitychange', ensureVideoPlayback);
    if (reduceMotionQuery && typeof reduceMotionQuery.addEventListener === 'function') {
      reduceMotionQuery.addEventListener('change', ensureVideoPlayback);
    }

    return {
      triggerWarp(direction, duration) {
        const dur = duration || 760;
        warpState = {
          active: true,
          direction: direction === 'out' ? -1 : 1,
          startTime: performance.now(),
          duration: dur,
        };

        if (video) {
          video.classList.remove('video-warp-in', 'video-warp-out');
          void video.offsetWidth; // restart CSS warp animation cleanly
          video.classList.add(direction === 'out' ? 'video-warp-out' : 'video-warp-in');
          try {
            video.playbackRate = direction === 'out' ? 1.65 : 2.5;
          } catch (err) {
            // Ignore browsers restricting playbackRate
          }

          clearTimeout(warpTimer);
          warpTimer = setTimeout(() => {
            video.classList.remove('video-warp-in', 'video-warp-out');
            try {
              video.playbackRate = 1.0;
            } catch (err) {
              // Ignore
            }
          }, dur);
        }

        if (overlay && ctx && overlayRaf === null) {
          overlayRaf = window.requestAnimationFrame(drawWarpStreaks);
        }
      },
    };
  }

  initTheme();
  gargantuaControl = initGargantuaBackground();
  initPortalRouter();
  initProjectFilters();
  initCopyButtons();
  initContactForm();
})();
