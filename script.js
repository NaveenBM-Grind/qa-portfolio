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

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const matrixState = {
    speedScale: 1,
    pulse: 0,
    targetScrollBoost: 0,
    smoothScrollBoost: 0,
    tealMix: 0
  };

  let applyScrollParallax = null;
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

        if (!prefersReducedMotion() && typeof window.anime === 'function') {
          window.anime({
            targets: matrixState,
            pulse: [0, 0.55, 0],
            speedScale: [1, 1.45, 1],
            duration: 750,
            easing: 'easeOutQuad'
          });
          window.anime({
            targets: themeToggle,
            scale: [0.92, 1.06, 1],
            duration: 340,
            easing: 'easeOutBack'
          });
        }
      });
    }
  }

  function initCardSpotlight() {
    if (prefersReducedMotion()) return;
    const cards = Array.from(
      document.querySelectorAll('.impact-card, .timeline-card, .project-card, .skill-card, .credential-card, .contact-form')
    );

    cards.forEach((card) => {
      card.addEventListener('mousemove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
        card.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
      });
    });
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

        const matched = [];
        projectCards.forEach((card) => {
          const category = card.dataset.category || '';
          const shouldShow = filter === 'all' || category === filter;
          card.classList.toggle('is-hidden', !shouldShow);
          if (shouldShow) {
            card.classList.add('is-visible');
            matched.push(card);
          }
        });

        if (!prefersReducedMotion() && typeof window.gsap !== 'undefined' && matched.length) {
          window.gsap.fromTo(
            matched,
            { opacity: 0, y: 14, scale: 0.985 },
            { opacity: 1, y: 0, scale: 1, duration: 0.4, stagger: 0.06, ease: 'power2.out', clearProps: 'transform' }
          );
        }

        if (typeof window.ScrollTrigger !== 'undefined') {
          window.ScrollTrigger.refresh();
        }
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

  function initFallbackScrollReveal() {
    const revealEls = Array.from(document.querySelectorAll('.reveal'));
    if (!revealEls.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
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
      { threshold: 0.05 }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  function animateMetricElements(elements, baseDelay) {
    if (prefersReducedMotion() || typeof window.anime !== 'function') return;

    elements.forEach((el, idx) => {
      const raw = el.textContent.trim();
      const match = raw.match(/^([^0-9]*)(\d+)(.*)$/);
      if (!match) return;
      const [, prefix, numStr, suffix] = match;
      const target = parseInt(numStr, 10);
      const counter = { val: 0 };
      el.textContent = `${prefix}0${suffix}`;
      window.anime({
        targets: counter,
        val: target,
        round: 1,
        duration: 900,
        delay: baseDelay + idx * 75,
        easing: 'easeOutExpo',
        update: () => {
          el.textContent = `${prefix}${counter.val}${suffix}`;
        }
      });
    });
  }

  function initMotionChoreography() {
    const hasGsap = typeof window.gsap === 'object' || typeof window.gsap === 'function';
    const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';
    const hasAnime = typeof window.anime === 'function';

    if (!hasGsap || !hasScrollTrigger || prefersReducedMotion()) {
      initFallbackScrollReveal();
      if (hasAnime && !prefersReducedMotion()) {
        animateMetricElements(Array.from(document.querySelectorAll('.impact-value')), 180);
      }
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    root.classList.add('has-gsap');
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Top scroll progress bar
      const progressBar = document.querySelector('.scroll-progress');
      if (progressBar) {
        gsap.to(progressBar, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: 'body',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.25
          }
        });
      }

      // Hero entrance timeline
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      heroTl
        .from('.status-pill', { y: 12, opacity: 0, duration: 0.45 })
        .from('.hero-title', { y: 18, opacity: 0, duration: 0.65 }, '-=0.3')
        .from('.hero-role', { y: 14, opacity: 0, duration: 0.5 }, '-=0.42')
        .from('.hero-summary', { y: 14, opacity: 0, duration: 0.58 }, '-=0.38')
        .from('.hero-cta > *', { y: 12, opacity: 0, duration: 0.45, stagger: 0.06, clearProps: 'transform' }, '-=0.4')
        .from('.hero-meta-links', { y: 10, opacity: 0, duration: 0.45 }, '-=0.3')
        .from('.impact-card', { y: 16, opacity: 0, duration: 0.55, stagger: 0.07, clearProps: 'transform' }, '-=0.35');

      // Silky scroll velocity + 3D depth parallax coupled to Matrix rain
      let lastScrollY = window.scrollY || 0;
      let scrollDecayTimer = null;

      ScrollTrigger.create({
        trigger: 'body',
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const currentY = window.scrollY || 0;
          const dy = currentY - lastScrollY;
          lastScrollY = currentY;

          if (typeof applyScrollParallax === 'function' && dy !== 0) {
            applyScrollParallax(dy);
          }

          const vel = self.getVelocity();
          matrixState.targetScrollBoost = vel >= 0
            ? Math.min(1.15, vel / 1400)
            : Math.max(-0.45, vel / 2200);

          clearTimeout(scrollDecayTimer);
          scrollDecayTimer = setTimeout(() => {
            matrixState.targetScrollBoost = 0;
          }, 90);
        }
      });

      // Subtle emerald-to-teal hue harmony across page depth
      gsap.to(matrixState, {
        tealMix: 0.65,
        ease: 'none',
        scrollTrigger: {
          trigger: 'body',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1
        }
      });

      // Clean, fluid section & card reveals
      gsap.utils.toArray('.section-header').forEach((header) => {
        gsap.from(header, {
          y: 18,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: header,
            start: 'top 90%',
            once: true
          }
        });
      });

      ScrollTrigger.batch('.reveal', {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => {
          gsap.from(batch, {
            y: 22,
            opacity: 0,
            duration: 0.66,
            stagger: 0.075,
            ease: 'power2.out',
            clearProps: 'transform'
          });
        }
      });

      // Anime.js metric count-ups + skill tag stagger
      if (hasAnime) {
        animateMetricElements(Array.from(document.querySelectorAll('.impact-value')), 380);

        const projectsSection = document.getElementById('projects');
        const projectMetricNumbers = projectsSection
          ? Array.from(projectsSection.querySelectorAll('.metric-chip strong')).filter((el) =>
              /^[^0-9]*\d+%$/.test(el.textContent.trim())
            )
          : [];
        if (projectsSection && projectMetricNumbers.length) {
          ScrollTrigger.create({
            trigger: projectsSection,
            start: 'top 84%',
            once: true,
            onEnter: () => animateMetricElements(projectMetricNumbers, 140)
          });
        }

        const skillsSection = document.getElementById('skills');
        const skillTags = skillsSection ? Array.from(skillsSection.querySelectorAll('.skill-tags .tag')) : [];
        if (skillsSection && skillTags.length) {
          ScrollTrigger.create({
            trigger: skillsSection,
            start: 'top 84%',
            once: true,
            onEnter: () => {
              window.anime({
                targets: skillTags,
                opacity: [0, 1],
                translateY: [6, 0],
                duration: 380,
                delay: window.anime.stagger(16, { start: 100 }),
                easing: 'easeOutQuad'
              });
            }
          });
        }
      }
    });
  }

  function initMatrixRainBackground() {
    const canvas = document.getElementById('matrix-bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const glyphs =
      'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ<>{}[]/*=+-:;?!#$%&';

    const zoneWords = ['Welcome', 'To', 'My', 'Portfolio'];
    const baseFontSize = 15;
    const stepX = 18;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let columns = 0;
    let streams = [];
    let nextZoneToSpawn = 0;
    let nextZoneDelay = 0;
    let animationFrameId = null;
    let lastTime = performance.now();

    const pointer = {
      x: -9999,
      y: -9999,
      active: false
    };

    window.addEventListener('mousemove', (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    });

    window.addEventListener('mouseleave', () => {
      pointer.active = false;
    });

    function randomGlyph() {
      return glyphs.charAt(Math.floor(Math.random() * glyphs.length));
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function createStream(colIndex, randomStart, wordInfo) {
      const hasWord = Boolean(wordInfo && wordInfo.word);
      const depth = hasWord ? 2 : (Math.random() < 0.24 ? 2 : Math.random() < 0.64 ? 1 : 0);
      const fontSize = depth === 0 ? 12 : depth === 1 ? baseFontSize : 16;
      const lineGap = fontSize * 1.15;
      const depthSpeedFactor = depth === 0 ? 0.62 : depth === 1 ? 0.95 : 1.3;
      const depthAlphaFactor = depth === 0 ? 0.4 : depth === 1 ? 0.8 : 1.0;

      const minLen = hasWord ? wordInfo.word.length + 8 : 10;
      const length = minLen + Math.floor(Math.random() * 14);
      const streamHeight = length * lineGap;
      const chars = Array.from({ length }, () => randomGlyph());

      let wordStart = -1;
      let wordLength = 0;
      if (hasWord) {
        const w = wordInfo.word;
        wordLength = w.length;
        wordStart = 2;
        for (let k = 0; k < wordLength; k++) {
          chars[wordStart + wordLength - 1 - k] = w[k];
        }
      }

      const startY = hasWord
        ? (randomStart ? fontSize * 4 : -lineGap * 2)
        : (randomStart
          ? Math.random() * (height + streamHeight) - streamHeight * 0.4
          : -Math.random() * height * 0.45);

      return {
        x: colIndex * stepX + stepX * 0.5,
        depth,
        fontSize,
        lineGap,
        depthAlphaFactor,
        y: startY,
        speedPx: (hasWord ? 115 : 88 + Math.random() * 115) * depthSpeedFactor,
        length,
        chars,
        brightTip: hasWord ? true : depth === 2 || Math.random() > 0.3,
        wordZone: hasWord ? wordInfo.zoneIndex : -1,
        wordStart,
        wordLength
      };
    }

    function getZoneBounds(zoneIndex) {
      const zoneCount = zoneWords.length;
      const startCol = Math.floor((zoneIndex * columns) / zoneCount);
      const endCol = Math.max(startCol, Math.floor(((zoneIndex + 1) * columns) / zoneCount) - 1);
      return { startCol, endCol };
    }

    function assignWordToZone(zoneIndex, randomStart) {
      if (columns <= 0) return;
      const { startCol, endCol } = getZoneBounds(zoneIndex);
      const pickedCol = startCol + Math.floor(Math.random() * (endCol - startCol + 1));
      streams[pickedCol] = createStream(pickedCol, randomStart, {
        zoneIndex,
        word: zoneWords[zoneIndex]
      });
    }

    applyScrollParallax = function (dy) {
      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        // Subtle 3D parallax camera motion synchronized with page scroll
        const parallax = s.depth === 0 ? 0.05 : s.depth === 1 ? 0.13 : 0.22;
        s.y -= dy * parallax;
      }
    };

    function getThemeColors() {
      const isDark = root.getAttribute('data-theme') === 'dark';
      const mix = Math.max(0, Math.min(1, matrixState.tealMix));

      if (isDark) {
        const r = Math.round(lerp(16, 20, mix));
        const g = Math.round(lerp(235, 224, mix));
        const b = Math.round(lerp(110, 172, mix));
        return {
          isDark: true,
          bg: '#030705',
          headColor: '#ecfff2',
          headGlow: `rgb(${r}, ${g}, ${b})`,
          wordColor: '#d1ffe0',
          wordGlow: `rgba(${r}, ${g}, ${b}, 0.78)`,
          trailRgb: `${r}, ${g}, ${b}`,
          cursorRgb: '45, 212, 191',
          maxAlpha: 0.88
        };
      }

      const r = Math.round(lerp(5, 13, mix));
      const g = Math.round(lerp(150, 148, mix));
      const b = Math.round(lerp(105, 136, mix));
      return {
        isDark: false,
        bg: '#f3faf6',
        headColor: '#064e3b',
        headGlow: `rgba(${r}, ${g}, ${b}, 0.35)`,
        wordColor: '#065f46',
        wordGlow: `rgba(${r}, ${g}, ${b}, 0.3)`,
        trailRgb: `${r}, ${g}, ${b}`,
        cursorRgb: '13, 148, 136',
        maxAlpha: 0.32
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      columns = Math.ceil(width / stepX);
      streams = Array.from({ length: columns }, (_, i) => createStream(i, true, null));
      nextZoneToSpawn = 0;
      nextZoneDelay = 0;
      if (columns >= 4) {
        if (reduceMotionQuery && reduceMotionQuery.matches) {
          for (let z = 0; z < zoneWords.length; z++) {
            assignWordToZone(z, true);
          }
          nextZoneToSpawn = zoneWords.length;
        } else {
          assignWordToZone(0, true);
          nextZoneToSpawn = 1;
          nextZoneDelay = 1.2;
        }
      }
    }

    function updateAndDraw(dt, animate) {
      const colors = getThemeColors();

      // Critically damped easing on scroll velocity so rain blends seamlessly
      matrixState.smoothScrollBoost += (matrixState.targetScrollBoost - matrixState.smoothScrollBoost) * Math.min(1, dt * 8);
      const speedMult = matrixState.speedScale + matrixState.smoothScrollBoost;
      const pulseBoost = matrixState.pulse * 0.22;

      if (animate && columns >= 4 && nextZoneToSpawn >= 0 && nextZoneToSpawn < zoneWords.length) {
        nextZoneDelay -= dt;
        if (nextZoneDelay <= 0) {
          assignWordToZone(nextZoneToSpawn, false);
          nextZoneToSpawn += 1;
          nextZoneDelay = nextZoneToSpawn < zoneWords.length ? 1.2 : 0;
        }
      }

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      let activeFont = 0;

      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        const hasWord = s.wordZone >= 0;

        if (activeFont !== s.fontSize) {
          activeFont = s.fontSize;
          ctx.font = `600 ${s.fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        }

        const dxPointer = pointer.active ? Math.abs(s.x - pointer.x) : 9999;
        const nearCol = dxPointer < 130;

        if (animate) {
          const effectiveSpeed = hasWord
            ? s.speedPx * Math.max(0.7, speedMult)
            : s.speedPx * speedMult;

          s.y += dt * effectiveSpeed;

          if (Math.random() < (nearCol ? 0.24 : 0.1)) {
            const idx = Math.floor(Math.random() * s.chars.length);
            const inWord = hasWord && idx >= s.wordStart && idx < s.wordStart + s.wordLength;
            if (!inWord) {
              s.chars[idx] = randomGlyph();
            }
          }

          const streamTailY = s.y - s.length * s.lineGap;
          if (streamTailY > height + s.lineGap * 2 || s.y < -s.length * s.lineGap - height * 0.6) {
            const finishedZone = s.wordZone;
            streams[i] = createStream(i, false, null);
            if (finishedZone === zoneWords.length - 1) {
              nextZoneToSpawn = 0;
              nextZoneDelay = 0.7;
            }
            continue;
          }
        }

        for (let j = 0; j < s.length; j++) {
          const y = s.y - j * s.lineGap;
          if (y < -s.lineGap || y > height + s.lineGap) continue;

          const fade = Math.pow(1 - j / s.length, 1.55);
          const isWordGlyph = hasWord && j >= s.wordStart && j < s.wordStart + s.wordLength;

          let cursorEnergy = 0;
          if (nearCol && pointer.active) {
            const dist = Math.hypot(s.x - pointer.x, y - pointer.y);
            if (dist < 130) {
              cursorEnergy = (1 - dist / 130) * 0.5;
            }
          }

          if (isWordGlyph) {
            ctx.save();
            ctx.shadowColor = colors.wordGlow;
            ctx.shadowBlur = colors.isDark ? 9 : 3;
            ctx.fillStyle = colors.wordColor;
            ctx.fillText(s.chars[j], s.x, y);
            ctx.restore();
          } else if (j === 0 && s.brightTip) {
            ctx.save();
            ctx.shadowColor = colors.headGlow;
            ctx.shadowBlur = colors.isDark ? (s.depth === 2 ? 11 : 7) : 4;
            ctx.fillStyle = colors.headColor;
            ctx.fillText(s.chars[j], s.x, y);
            ctx.restore();
          } else {
            const alpha = Math.min(
              0.94,
              Math.max(0.02, fade * colors.maxAlpha * s.depthAlphaFactor + pulseBoost + cursorEnergy * 0.3)
            );
            const useCursorTint = cursorEnergy > 0.25 && j % 3 === 0;
            ctx.fillStyle = `rgba(${useCursorTint ? colors.cursorRgb : colors.trailRgb}, ${alpha.toFixed(3)})`;
            ctx.fillText(s.chars[j], s.x, y);
          }
        }
      }
    }

    function renderFrame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const reduced = Boolean(reduceMotionQuery && reduceMotionQuery.matches);

      updateAndDraw(dt, !reduced);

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

  function initButtonGlitchEffect() {
    const reduceMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const glitchGlyphs = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ01#$%&*<>';
    const buttons = Array.from(document.querySelectorAll('.nav-link, .btn, .filter-btn, .copy-btn'));

    function getTextContainer(el) {
      const span = el.querySelector('span');
      if (span) return span;
      return el;
    }

    buttons.forEach((button) => {
      const target = getTextContainer(button);
      if (!target || target.children.length > 0) return;

      const originalText = target.textContent.trim();
      if (!originalText) return;
      target.dataset.glitchOriginal = originalText;

      let rafId = null;
      let hoverInterval = null;
      let isActive = false;

      function isShowingCopied() {
        return button.classList.contains('copy-btn') && target.textContent === 'Copied';
      }

      function stopGlitch() {
        isActive = false;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (hoverInterval !== null) {
          window.clearInterval(hoverInterval);
          hoverInterval = null;
        }
        button.style.width = '';
        target.style.width = '';
        target.style.display = '';
        target.style.textAlign = '';
        if (!isShowingCopied()) {
          target.textContent = target.dataset.glitchOriginal || originalText;
        }
      }

      function runContinuousTick() {
        if (!isActive || (reduceMotionQuery && reduceMotionQuery.matches)) return;
        if (isShowingCopied()) return;

        const base = target.dataset.glitchOriginal || originalText;
        const chars = base.split('');
        const nonSpaceIndices = [];
        for (let i = 0; i < chars.length; i++) {
          if (chars[i] !== ' ') nonSpaceIndices.push(i);
        }
        if (!nonSpaceIndices.length) return;

        const count = Math.min(nonSpaceIndices.length, 1 + Math.floor(Math.random() * 3));
        for (let n = 0; n < count; n++) {
          const pick = nonSpaceIndices[Math.floor(Math.random() * nonSpaceIndices.length)];
          chars[pick] = glitchGlyphs.charAt(Math.floor(Math.random() * glitchGlyphs.length));
        }
        target.textContent = chars.join('');
      }

      function startGlitch() {
        if (reduceMotionQuery && reduceMotionQuery.matches) return;
        if (isShowingCopied()) return;

        stopGlitch();
        isActive = true;

        const btnWidth = button.getBoundingClientRect().width;
        if (btnWidth > 0) {
          button.style.width = `${Math.ceil(btnWidth)}px`;
        }
        if (target !== button) {
          const targetWidth = target.getBoundingClientRect().width;
          if (targetWidth > 0) {
            target.style.display = 'inline-block';
            target.style.width = `${Math.ceil(targetWidth)}px`;
            target.style.textAlign = 'center';
          }
        }

        const base = target.dataset.glitchOriginal || originalText;
        const duration = 480;
        const start = performance.now();
        let lastStepRender = 0;

        function step(now) {
          if (!isActive || isShowingCopied()) return;

          const progress = Math.min(1, (now - start) / duration);
          if (now - lastStepRender >= 60 || progress >= 1) {
            lastStepRender = now;
            const resolvedCount = Math.floor(progress * base.length);

            let out = '';
            for (let i = 0; i < base.length; i++) {
              const ch = base[i];
              if (i < resolvedCount || ch === ' ') {
                out += ch;
              } else {
                out += glitchGlyphs.charAt(Math.floor(Math.random() * glitchGlyphs.length));
              }
            }
            target.textContent = out;
          }

          if (progress < 1) {
            rafId = window.requestAnimationFrame(step);
          } else {
            rafId = null;
            if (isActive && hoverInterval === null) {
              hoverInterval = window.setInterval(runContinuousTick, 170);
            }
          }
        }

        rafId = window.requestAnimationFrame(step);
      }

      button.addEventListener('mouseenter', startGlitch);
      button.addEventListener('focus', startGlitch);
      button.addEventListener('mouseleave', stopGlitch);
      button.addEventListener('blur', stopGlitch);
    });
  }

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  initTheme();
  initMatrixRainBackground();
  initCardSpotlight();
  initMotionChoreography();
  initButtonGlitchEffect();
  initMobileMenu();
  initProjectFilters();
  initCopyButtons();
  initContactForm();
  initActiveNavOnScroll();
})();
