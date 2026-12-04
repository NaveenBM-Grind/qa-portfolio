(function () {
  'use strict';

  const THEME_KEY = 'qa-portfolio-theme';
  const root = document.documentElement;
  root.classList.add('js-enabled');

  const themeToggle = document.getElementById('theme-toggle');
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const copyButtons = Array.from(document.querySelectorAll('.copy-btn'));
  const contactForm = document.getElementById('contact-form');
  const toastEl = document.getElementById('toast');
  const yearEl = document.getElementById('current-year');

  let toastTimer = null;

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
    const currentTheme = root.getAttribute('data-theme') || 'light';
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

    navLinks.forEach((link) => {
      link.addEventListener('click', closeMobileMenu);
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

  function initActiveNavOnScroll() {
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    if (!sections.length || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-30% 0px -60% 0px' }
    );

    sections.forEach((section) => observer.observe(section));
  }

  function initScrollReveal() {
    const revealEls = Array.from(document.querySelectorAll('.reveal'));
    if (!revealEls.length) return;

    if (!('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.1 }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  function initSynthCityBackground() {
    const canvas = document.getElementById('synth-bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let animationFrameId = null;
    let lastTime = performance.now();
    let gridOffset = 0;
    let elapsed = 0;

    // Deterministic pseudo-random helper so skyline & stars never flicker on resize
    function seeded(index) {
      const x = Math.sin(index * 127.1 + 311.7) * 43758.5453123;
      return x - Math.floor(x);
    }

    const stars = Array.from({ length: 85 }, (_, i) => ({
      x: seeded(i + 1),
      y: seeded(i + 101) * 0.52,
      r: 0.6 + seeded(i + 201) * 1.4,
      phase: seeded(i + 301) * Math.PI * 2,
      speed: 0.6 + seeded(i + 401) * 1.4,
    }));

    const buildings = Array.from({ length: 34 }, (_, i) => {
      const isLeft = i < 17;
      const idx = isLeft ? i : i - 17;
      const lane = 0.04 + (idx / 17) * 0.36;
      return {
        xRatio: isLeft ? lane : 1 - lane,
        wRatio: 0.018 + seeded(i + 501) * 0.026,
        hRatio: 0.055 + seeded(i + 601) * 0.145,
        windowsSeed: i + 700,
        neonAccent: i % 2 === 0 ? 'cyan' : 'magenta',
      };
    });

    function getPalette() {
      const isDark = root.getAttribute('data-theme') === 'dark';
      if (isDark) {
        return {
          isDark: true,
          skyTop: '#04020f',
          skyMid: '#13072b',
          skyHorizon: '#581260',
          sunTop: '#fde047',
          sunMid: '#fb7185',
          sunBottom: '#d946ef',
          sunGlow: 'rgba(236, 72, 153, 0.36)',
          horizonGlow: 'rgba(217, 70, 239, 0.42)',
          groundTop: '#080317',
          groundBottom: '#14062b',
          gridLine: 'rgba(217, 70, 239, 0.5)',
          gridCyan: 'rgba(34, 211, 238, 0.45)',
          mountainFill: '#0b041c',
          mountainStroke: 'rgba(34, 211, 238, 0.42)',
          cityFill: '#070316',
          windowCyan: 'rgba(34, 211, 238, 0.55)',
          windowMagenta: 'rgba(244, 114, 182, 0.55)',
          roadFill: 'rgba(7, 4, 20, 0.92)',
          roadRail: 'rgba(34, 211, 238, 0.85)',
          roadDash: 'rgba(244, 114, 182, 0.78)',
          carBody: '#09071a',
          carTrim: 'rgba(34, 211, 238, 0.78)',
          tailLight: '#ff2e63',
        };
      }

      return {
        isDark: false,
        skyTop: '#f6f3fc',
        skyMid: '#ece4fb',
        skyHorizon: '#f8d7e8',
        sunTop: 'rgba(251, 191, 36, 0.55)',
        sunMid: 'rgba(244, 114, 182, 0.45)',
        sunBottom: 'rgba(168, 85, 247, 0.4)',
        sunGlow: 'rgba(244, 114, 182, 0.16)',
        horizonGlow: 'rgba(192, 132, 252, 0.2)',
        groundTop: '#ede7f9',
        groundBottom: '#e5dcf6',
        gridLine: 'rgba(147, 51, 234, 0.2)',
        gridCyan: 'rgba(13, 148, 136, 0.22)',
        mountainFill: 'rgba(196, 181, 253, 0.35)',
        mountainStroke: 'rgba(124, 58, 237, 0.28)',
        cityFill: 'rgba(167, 139, 250, 0.3)',
        windowCyan: 'rgba(13, 148, 136, 0.35)',
        windowMagenta: 'rgba(219, 39, 119, 0.3)',
        roadFill: 'rgba(232, 224, 249, 0.85)',
        roadRail: 'rgba(13, 148, 136, 0.45)',
        roadDash: 'rgba(219, 39, 119, 0.4)',
        carBody: '#312e81',
        carTrim: 'rgba(13, 148, 136, 0.65)',
        tailLight: '#e11d48',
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

    function drawSkyAndSun(p, horizonY, cx) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, p.skyTop);
      skyGrad.addColorStop(0.62, p.skyMid);
      skyGrad.addColorStop(1, p.skyHorizon);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY + 2);

      if (p.isDark) {
        for (const s of stars) {
          const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * s.speed + s.phase));
          ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Retro sliced sun
      const sunRadius = Math.max(85, Math.min(width, height) * 0.21);
      const sunY = horizonY - sunRadius * 0.16;

      const glow = ctx.createRadialGradient(cx, sunY, sunRadius * 0.35, cx, sunY, sunRadius * 1.9);
      glow.addColorStop(0, p.sunGlow);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, sunY, sunRadius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, sunY, sunRadius, 0, Math.PI * 2);
      ctx.clip();

      const sunGrad = ctx.createLinearGradient(0, sunY - sunRadius, 0, sunY + sunRadius);
      sunGrad.addColorStop(0, p.sunTop);
      sunGrad.addColorStop(0.55, p.sunMid);
      sunGrad.addColorStop(1, p.sunBottom);
      ctx.fillStyle = sunGrad;
      ctx.fillRect(cx - sunRadius, sunY - sunRadius, sunRadius * 2, sunRadius * 2);

      // Synthwave horizontal scanline cutouts across lower half of sun
      ctx.fillStyle = p.skyHorizon;
      for (let i = 0; i < 6; i++) {
        const yCut = sunY + sunRadius * (0.08 + i * 0.145);
        const hCut = 2 + i * 2.1;
        ctx.fillRect(cx - sunRadius, yCut, sunRadius * 2, hCut);
      }
      ctx.restore();
    }

    function drawMountainsAndCity(p, horizonY, cx) {
      // Geometric mountain ridge framing the sun
      const peaks = [
        [0, 0.11], [0.09, 0.17], [0.18, 0.08], [0.27, 0.15],
        [0.37, 0.05], [0.5, 0.015], [0.63, 0.05], [0.73, 0.15],
        [0.82, 0.08], [0.91, 0.17], [1, 0.11],
      ];
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      for (const [xr, hr] of peaks) {
        ctx.lineTo(xr * width, horizonY - hr * height);
      }
      ctx.lineTo(width, horizonY);
      ctx.closePath();
      ctx.fillStyle = p.mountainFill;
      ctx.fill();
      ctx.strokeStyle = p.mountainStroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Synth City skyscraper silhouettes flanking the highway vanishing point
      for (const b of buildings) {
        const bw = Math.max(14, b.wRatio * width);
        const bh = b.hRatio * height;
        const bx = b.xRatio * width - bw / 2;
        const by = horizonY - bh;

        ctx.fillStyle = p.cityFill;
        ctx.fillRect(bx, by, bw, bh);

        ctx.strokeStyle = b.neonAccent === 'cyan' ? p.gridCyan : p.gridLine;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(bx, by, bw, bh);

        // Lit neon window grid
        const cols = Math.max(2, Math.floor(bw / 7));
        const rows = Math.max(3, Math.floor(bh / 11));
        ctx.fillStyle = b.neonAccent === 'cyan' ? p.windowCyan : p.windowMagenta;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (seeded(b.windowsSeed + r * 19 + c * 7) > 0.56) {
              ctx.fillRect(bx + 3 + c * 6, by + 5 + r * 9, 3, 4);
            }
          }
        }
      }

      // Soft horizon atmospheric glow
      const hGlow = ctx.createLinearGradient(0, horizonY - 24, 0, horizonY + 24);
      hGlow.addColorStop(0, 'transparent');
      hGlow.addColorStop(0.5, p.horizonGlow);
      hGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = hGlow;
      ctx.fillRect(0, horizonY - 24, width, 48);
      void cx;
    }

    function drawPerspectiveGridAndRoad(p, horizonY, cx) {
      const groundH = height - horizonY;
      const groundGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      groundGrad.addColorStop(0, p.groundTop);
      groundGrad.addColorStop(1, p.groundBottom);
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, horizonY, width, groundH);

      // Perspective radial grid lines
      const numRays = 26;
      ctx.lineWidth = 1;
      for (let i = -numRays; i <= numRays; i++) {
        const t = i / numRays;
        const bottomX = cx + t * width * 2.15;
        ctx.strokeStyle = Math.abs(i) % 3 === 0 ? p.gridCyan : p.gridLine;
        ctx.beginPath();
        ctx.moveTo(cx, horizonY);
        ctx.lineTo(bottomX, height);
        ctx.stroke();
      }

      // Exponential perspective horizontal grid lines moving toward camera
      const lineCount = 16;
      for (let i = 0; i < lineCount; i++) {
        const progress = ((i / lineCount) + gridOffset) % 1;
        const depth = Math.pow(progress, 2.35);
        const y = horizonY + depth * groundH;
        ctx.strokeStyle = p.gridLine;
        ctx.lineWidth = 0.8 + depth * 1.1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Central retro highway
      const roadTopHalf = Math.max(8, width * 0.008);
      const roadBotHalf = Math.max(90, width * 0.16);

      ctx.beginPath();
      ctx.moveTo(cx - roadTopHalf, horizonY);
      ctx.lineTo(cx + roadTopHalf, horizonY);
      ctx.lineTo(cx + roadBotHalf, height);
      ctx.lineTo(cx - roadBotHalf, height);
      ctx.closePath();
      ctx.fillStyle = p.roadFill;
      ctx.fill();

      // Glowing neon highway edge rails
      ctx.strokeStyle = p.roadRail;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - roadTopHalf, horizonY);
      ctx.lineTo(cx - roadBotHalf, height);
      ctx.moveTo(cx + roadTopHalf, horizonY);
      ctx.lineTo(cx + roadBotHalf, height);
      ctx.stroke();

      // Animated dashed center lane dividers
      const dashSegments = 10;
      for (let i = 0; i < dashSegments; i++) {
        const p1 = ((i / dashSegments) + gridOffset) % 1;
        const p2 = Math.min(1, p1 + 0.045);
        if (p2 <= p1) continue;
        const y1 = horizonY + Math.pow(p1, 2.35) * groundH;
        const y2 = horizonY + Math.pow(p2, 2.35) * groundH;
        ctx.strokeStyle = p.roadDash;
        ctx.lineWidth = 1.2 + Math.pow(p1, 1.8) * 3;
        ctx.beginPath();
        ctx.moveTo(cx, y1);
        ctx.lineTo(cx, y2);
        ctx.stroke();
      }
    }

    function drawRetroCar(p, horizonY, cx) {
      const groundH = height - horizonY;
      const bob = Math.sin(elapsed * 3.4) * 1.4;
      const sway = Math.sin(elapsed * 0.85) * 6;
      const carW = Math.max(66, Math.min(116, width * 0.095));
      const carH = carW * 0.34;
      const carX = cx + sway;
      const carY = horizonY + groundH * 0.68 + bob;

      // Ground neon underglow reflection
      const underglow = ctx.createRadialGradient(carX, carY + carH * 0.45, 4, carX, carY + carH * 0.45, carW * 0.85);
      underglow.addColorStop(0, p.isDark ? 'rgba(255, 46, 99, 0.38)' : 'rgba(225, 29, 72, 0.2)');
      underglow.addColorStop(1, 'transparent');
      ctx.fillStyle = underglow;
      ctx.beginPath();
      ctx.ellipse(carX, carY + carH * 0.48, carW * 0.78, carH * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tires
      ctx.fillStyle = '#03020a';
      ctx.fillRect(carX - carW * 0.46, carY + carH * 0.14, carW * 0.15, carH * 0.36);
      ctx.fillRect(carX + carW * 0.31, carY + carH * 0.14, carW * 0.15, carH * 0.36);

      // Wedge sports car rear silhouette
      ctx.beginPath();
      ctx.moveTo(carX - carW * 0.5, carY + carH * 0.25);
      ctx.lineTo(carX - carW * 0.42, carY - carH * 0.16);
      ctx.lineTo(carX - carW * 0.28, carY - carH * 0.52);
      ctx.lineTo(carX + carW * 0.28, carY - carH * 0.52);
      ctx.lineTo(carX + carW * 0.42, carY - carH * 0.16);
      ctx.lineTo(carX + carW * 0.5, carY + carH * 0.25);
      ctx.closePath();
      ctx.fillStyle = p.carBody;
      ctx.fill();
      ctx.strokeStyle = p.carTrim;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Rear louver window
      ctx.fillStyle = p.isDark ? 'rgba(34, 211, 238, 0.18)' : 'rgba(13, 148, 136, 0.25)';
      ctx.beginPath();
      ctx.moveTo(carX - carW * 0.24, carY - carH * 0.44);
      ctx.lineTo(carX + carW * 0.24, carY - carH * 0.44);
      ctx.lineTo(carX + carW * 0.34, carY - carH * 0.16);
      ctx.lineTo(carX - carW * 0.34, carY - carH * 0.16);
      ctx.closePath();
      ctx.fill();

      // Glowing neon tail light bar
      ctx.save();
      ctx.shadowColor = p.tailLight;
      ctx.shadowBlur = p.isDark ? 12 : 6;
      ctx.fillStyle = p.tailLight;
      ctx.fillRect(carX - carW * 0.43, carY - carH * 0.05, carW * 0.24, carH * 0.14);
      ctx.fillRect(carX + carW * 0.19, carY - carH * 0.05, carW * 0.24, carH * 0.14);
      ctx.fillStyle = 'rgba(255, 180, 200, 0.85)';
      ctx.fillRect(carX - carW * 0.18, carY - carH * 0.01, carW * 0.36, carH * 0.05);
      ctx.restore();
    }

    function renderFrame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const reduced = reduceMotionQuery && reduceMotionQuery.matches;
      if (!reduced) {
        elapsed += dt;
        gridOffset = (gridOffset + dt * 0.28) % 1;
      }

      const palette = getPalette();
      const horizonY = height * 0.56;
      const cx = width * 0.5;

      ctx.clearRect(0, 0, width, height);
      drawSkyAndSun(palette, horizonY, cx);
      drawMountainsAndCity(palette, horizonY, cx);
      drawPerspectiveGridAndRoad(palette, horizonY, cx);
      drawRetroCar(palette, horizonY, cx);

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
  }

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  initTheme();
  initSynthCityBackground();
  initMobileMenu();
  initProjectFilters();
  initCopyButtons();
  initContactForm();
  initActiveNavOnScroll();
  initScrollReveal();
})();
