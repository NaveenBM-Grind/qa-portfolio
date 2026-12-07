(function () {
  'use strict';

  const THEME_KEY = 'qa-portfolio-theme';
  const root = document.documentElement;
  const reduceMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  const themeToggle = document.getElementById('theme-toggle');
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const views = Array.from(document.querySelectorAll('.portal-view'));
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const copyButtons = Array.from(document.querySelectorAll('.copy-btn'));
  const contactForm = document.getElementById('contact-form');
  const warpVignette = document.getElementById('warp-vignette');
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
  let gargantuaWarpControl = null;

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

  function closeMobileMenu() {
    if (!navMenu || !menuToggle) return;
    navMenu.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation menu');
  }

  function initMobileMenu() {
    if (!menuToggle || !navMenu) return;

    menuToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeMobileMenu();
      }
    });

    document.addEventListener('click', (event) => {
      if (!navMenu.classList.contains('open')) return;
      const target = event.target;
      if (target instanceof Node && !navMenu.contains(target) && !menuToggle.contains(target)) {
        closeMobileMenu();
      }
    });
  }

  function updateActiveNav(viewId) {
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.nav === viewId);
    });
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
    if (targetId === currentViewId || isTransitioning) {
      closeMobileMenu();
      return;
    }

    const fromEl = getViewEl(currentViewId);
    const toEl = getViewEl(targetId);
    if (!fromEl || !toEl) return;

    closeMobileMenu();

    const direction = inferDirection(currentViewId, targetId, options.direction);
    const reduced = Boolean(reduceMotionQuery && reduceMotionQuery.matches);
    const warpDuration = reduced ? 120 : 580;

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
    updateActiveNav(targetId);

    if (gargantuaWarpControl && !reduced) {
      gargantuaWarpControl.triggerWarp(direction);
    }

    if (warpVignette && !reduced) {
      warpVignette.classList.add('is-warping');
    }

    // Prepare incoming view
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

      if (warpVignette) {
        warpVignette.classList.remove('is-warping');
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
        updateActiveNav(initialHash);
      }
    } else {
      updateActiveNav('welcome');
    }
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
    const canvas = document.getElementById('gargantua-bg');
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let animationFrameId = null;
    let lastTime = performance.now();
    let elapsed = 0;

    // Warp state for portal zoom-in / zoom-out transitions
    let warpPulse = 0;
    let warpDirection = 1; // +1 forward (zoom in), -1 backward (zoom out)

    function seeded(index) {
      const x = Math.sin(index * 127.1 + 311.7) * 43758.5453123;
      return x - Math.floor(x);
    }

    const stars = Array.from({ length: 190 }, (_, i) => {
      const angle = seeded(i + 1) * Math.PI * 2;
      const dist = 0.08 + Math.pow(seeded(i + 201), 0.72) * 0.92;
      return {
        angle,
        dist,
        size: 0.55 + seeded(i + 401) * 1.4,
        alpha: 0.25 + seeded(i + 601) * 0.65,
        twinkleSpeed: 0.6 + seeded(i + 801) * 1.8,
        phase: seeded(i + 1001) * Math.PI * 2,
      };
    });

    const diskParticles = Array.from({ length: 240 }, (_, i) => ({
      angle: seeded(i + 1200) * Math.PI * 2,
      band: seeded(i + 1400),
      speed: 0.18 + (1 - seeded(i + 1400)) * 0.42,
      len: 0.08 + seeded(i + 1600) * 0.22,
      thickness: 0.6 + seeded(i + 1800) * 1.9,
      brightness: 0.22 + seeded(i + 2000) * 0.65,
    }));

    function getPalette() {
      const isDark = root.getAttribute('data-theme') === 'dark';
      if (isDark) {
        return {
          isDark: true,
          bgCenter: '#160d0b',
          bgEdge: '#040305',
          starRgb: '255, 240, 224',
          ambientGlow: 'rgba(225, 145, 98, 0.22)',
          haloOuter: 'rgba(182, 94, 58, 0.14)',
          haloMid: 'rgba(246, 194, 156, 0.52)',
          haloInner: 'rgba(255, 246, 236, 0.92)',
          diskOuter: 'rgba(150, 62, 34, 0.12)',
          diskMid: 'rgba(235, 148, 98, 0.58)',
          diskCore: 'rgba(255, 245, 235, 0.95)',
          photonRing: 'rgba(255, 248, 240, 0.96)',
          shadowCore: '#000000',
        };
      }
      return {
        isDark: false,
        bgCenter: '#f8f3ee',
        bgEdge: '#ebe3da',
        starRgb: '122, 76, 44',
        ambientGlow: 'rgba(180, 112, 64, 0.14)',
        haloOuter: 'rgba(154, 91, 37, 0.08)',
        haloMid: 'rgba(186, 118, 66, 0.24)',
        haloInner: 'rgba(130, 72, 34, 0.42)',
        diskOuter: 'rgba(154, 91, 37, 0.06)',
        diskMid: 'rgba(176, 108, 56, 0.28)',
        diskCore: 'rgba(116, 60, 26, 0.5)',
        photonRing: 'rgba(92, 46, 18, 0.62)',
        shadowCore: '#140f0c',
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawStarfield(p, cx, cy, maxSpan, shadowR) {
      const streakLength = warpPulse * 78;
      for (const s of stars) {
        // Subtle inward gravitational drift + warp surge
        const drift = (s.dist - ((elapsed * 0.004) % 1) + 1) % 1;
        const r = drift * maxSpan;
        if (r < shadowR * 1.08) continue;

        const x = cx + Math.cos(s.angle) * r;
        const y = cy + Math.sin(s.angle) * r;
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
        const alpha = (p.isDark ? s.alpha : s.alpha * 0.45) * twinkle;

        if (streakLength > 2) {
          const tailR = Math.max(shadowR * 1.06, r - streakLength * warpDirection * (0.4 + drift));
          const tx = cx + Math.cos(s.angle) * tailR;
          const ty = cy + Math.sin(s.angle) * tailR;
          ctx.strokeStyle = `rgba(${p.starRgb}, ${Math.min(0.9, alpha + warpPulse * 0.45).toFixed(3)})`;
          ctx.lineWidth = s.size * (1 + warpPulse * 0.6);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${p.starRgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function drawLensingHalos(p, cx, cy, R) {
      // Soft atmospheric corona behind Gargantua
      const corona = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 3.3);
      corona.addColorStop(0, p.ambientGlow);
      corona.addColorStop(0.45, p.haloOuter);
      corona.addColorStop(1, 'transparent');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 3.3, 0, Math.PI * 2);
      ctx.fill();

      // Upper gravitational lensing arch (brighter far-side accretion light bent above)
      const upperOuter = R * 1.72;
      const upperGrad = ctx.createRadialGradient(cx, cy - R * 0.04, R * 0.96, cx, cy - R * 0.04, upperOuter);
      upperGrad.addColorStop(0, p.haloInner);
      upperGrad.addColorStop(0.28, p.haloMid);
      upperGrad.addColorStop(0.7, p.haloOuter);
      upperGrad.addColorStop(1, 'transparent');

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy - R * 0.03, upperOuter, upperOuter * 0.96, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = upperGrad;
      ctx.fill();
      ctx.restore();

      // Lower gravitational lensing arch (bent beneath the shadow)
      const lowerOuter = R * 1.56;
      const lowerGrad = ctx.createRadialGradient(cx, cy + R * 0.04, R * 0.96, cx, cy + R * 0.04, lowerOuter);
      lowerGrad.addColorStop(0, p.haloInner);
      lowerGrad.addColorStop(0.24, p.haloMid);
      lowerGrad.addColorStop(0.68, p.haloOuter);
      lowerGrad.addColorStop(1, 'transparent');

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy + R * 0.03, lowerOuter, lowerOuter * 0.94, 0, 0, Math.PI);
      ctx.fillStyle = lowerGrad;
      ctx.fill();
      ctx.restore();

      // Rotating faint lensing filament arcs around top and bottom
      ctx.save();
      for (let i = 0; i < 28; i++) {
        const radius = R * (1.04 + (i / 28) * 0.55);
        const rot = elapsed * (0.22 + (i % 5) * 0.05) + i * 0.9;
        const arcAlpha = (1 - i / 28) * (p.isDark ? 0.24 : 0.14);
        ctx.strokeStyle = `rgba(${p.isDark ? '255, 224, 198' : '140, 82, 42'}, ${arcAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.1 + (i % 3) * 0.5;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, rot, rot + 0.95);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawEventHorizon(p, cx, cy, R) {
      // Crisp pitch-black event horizon sphere
      ctx.fillStyle = p.shadowCore;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Thin razor-sharp photon ring surrounding the shadow
      ctx.save();
      ctx.shadowColor = p.photonRing;
      ctx.shadowBlur = p.isDark ? 16 : 6;
      ctx.strokeStyle = p.photonRing;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    function drawAccretionDisk(p, cx, cy, R) {
      // Wide tapered equatorial accretion disk slicing across the front of Gargantua
      const diskSpanX = R * 3.75;
      const diskThicknessY = R * 0.26;

      // Outer misty orange-rust wings
      const wingGrad = ctx.createRadialGradient(cx - R * 0.15, cy, R * 0.2, cx, cy, diskSpanX);
      wingGrad.addColorStop(0, p.diskCore);
      wingGrad.addColorStop(0.28, p.diskMid);
      wingGrad.addColorStop(0.62, p.diskOuter);
      wingGrad.addColorStop(1, 'transparent');

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.12);
      ctx.fillStyle = wingGrad;
      ctx.beginPath();
      ctx.arc(0, 0, diskSpanX, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Relativistic bright core equatorial band across the front face
      const bandGrad = ctx.createLinearGradient(cx - diskSpanX * 0.9, cy, cx + diskSpanX * 0.9, cy);
      bandGrad.addColorStop(0, 'transparent');
      bandGrad.addColorStop(0.18, p.diskMid);
      bandGrad.addColorStop(0.45, p.diskCore);
      bandGrad.addColorStop(0.55, p.diskCore);
      bandGrad.addColorStop(0.82, p.diskMid);
      bandGrad.addColorStop(1, 'transparent');

      ctx.save();
      ctx.shadowColor = p.diskCore;
      ctx.shadowBlur = p.isDark ? 18 : 6;
      ctx.fillStyle = bandGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, diskSpanX * 0.92, diskThicknessY * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Swirling plasma filaments orbiting horizontally around the disk
      ctx.save();
      for (const part of diskParticles) {
        const theta = part.angle + elapsed * part.speed;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        // Only draw front-half particles clearly across the sphere, back-half muted behind outer wings
        const radiusX = R * (1.08 + part.band * 2.45);
        const radiusY = R * (0.04 + part.band * 0.08);
        const x = cx + cosT * radiusX;
        const y = cy + sinT * radiusY;

        if (sinT < 0 && Math.abs(x - cx) < R * 0.96) continue;

        const dopplerBoost = cosT < 0 ? 1.15 : 0.85;
        const alpha = Math.min(0.85, part.brightness * dopplerBoost * (p.isDark ? 0.68 : 0.32));
        const arcW = R * part.len;

        ctx.strokeStyle = `rgba(${p.isDark ? '255, 226, 198' : '154, 91, 37'}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = part.thickness;
        ctx.beginPath();
        ctx.moveTo(x - arcW * 0.5, y);
        ctx.lineTo(x + arcW * 0.5, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    function renderFrame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const reduced = Boolean(reduceMotionQuery && reduceMotionQuery.matches);
      if (!reduced) {
        elapsed += dt;
        warpPulse = Math.max(0, warpPulse - dt * 1.75);
      } else {
        warpPulse = 0;
      }

      const palette = getPalette();
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxSpan = Math.hypot(width, height) * 0.62;

      const warpScale = 1 + warpDirection * warpPulse * 0.34;
      const baseRadius = Math.max(62, Math.min(width, height) * 0.165);
      const R = baseRadius * warpScale;

      // Space radial backdrop
      const bgGrad = ctx.createRadialGradient(cx, cy, R * 0.5, cx, cy, maxSpan * 1.15);
      bgGrad.addColorStop(0, palette.bgCenter);
      bgGrad.addColorStop(1, palette.bgEdge);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      drawStarfield(palette, cx, cy, maxSpan, R);
      drawLensingHalos(palette, cx, cy, R);
      drawEventHorizon(palette, cx, cy, R);
      drawAccretionDisk(palette, cx, cy, R);

      if (!reduced && !document.hidden) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      } else {
        animationFrameId = null;
      }
    }

    function startLoop() {
      if (animationFrameId !== null) return;
      lastTime = performance.now();
      animationFrameId = window.requestAnimationFrame(renderFrame);
    }

    resize();
    startLoop();

    window.addEventListener('resize', () => {
      resize();
      if (reduceMotionQuery && reduceMotionQuery.matches) {
        renderFrame(performance.now());
      }
    });

    window.addEventListener('portfolio-theme-change', () => {
      if (reduceMotionQuery && reduceMotionQuery.matches) {
        renderFrame(performance.now());
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (animationFrameId !== null) {
          window.cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      } else {
        startLoop();
      }
    });

    return {
      triggerWarp(direction) {
        warpDirection = direction === 'out' ? -1 : 1;
        warpPulse = 1;
      },
    };
  }

  initTheme();
  gargantuaWarpControl = initGargantuaBackground();
  initPortalRouter();
  initMobileMenu();
  initProjectFilters();
  initCopyButtons();
  initContactForm();
})();
