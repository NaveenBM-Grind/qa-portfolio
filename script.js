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
    scrollBoost: 0,
    cyanMix: 0,
    activeWordSet: 'about'
  };

  const scanWaveState = {
    y: -120,
    alpha: 0
  };

  let onSectionWordChange = null;
  let onScrollParallaxDelta = null;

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

  function triggerScanWave(startY, travel) {
    if (prefersReducedMotion() || typeof window.anime !== 'function') return;
    const y = typeof startY === 'number' ? startY : window.innerHeight * 0.35;
    const dist = typeof travel === 'number' ? travel : 110;
    window.anime.remove(scanWaveState);
    scanWaveState.y = y;
    window.anime({
      targets: scanWaveState,
      alpha: [0.88, 0],
      y: [y, y + dist],
      duration: 740,
      easing: 'easeOutExpo'
    });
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
            pulse: [0, 0.9, 0],
            speedScale: [1, 1.9, 1],
            duration: 920,
            easing: 'easeOutExpo'
          });
          triggerScanWave(0, window.innerHeight * 0.55);
          window.anime({
            targets: themeToggle,
            scale: [0.92, 1.06, 1],
            duration: 360,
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
            { opacity: 1, y: 0, scale: 1, duration: 0.38, stagger: 0.06, ease: 'power2.out', clearProps: 'transform' }
          );
          const rect = matched[0].getBoundingClientRect();
          triggerScanWave(Math.max(40, rect.top), 85);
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

  function decodeElementWithAnime(el) {
    if (prefersReducedMotion() || typeof window.anime !== 'function' || !el) return;
    const original = el.dataset.decodeOriginal || el.textContent.trim();
    if (!original) return;
    el.dataset.decodeOriginal = original;

    const glyphs = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ01#$%<>/*';
    const state = { progress: 0 };

    window.anime({
      targets: state,
      progress: 1,
      duration: 460,
      easing: 'easeOutQuad',
      update: () => {
        const resolved = Math.floor(state.progress * original.length);
        let out = '';
        for (let i = 0; i < original.length; i++) {
          const ch = original[i];
          if (i < resolved || ch === ' ' || ch === '&') {
            out += ch;
          } else {
            out += glyphs.charAt(Math.floor(Math.random() * glyphs.length));
          }
        }
        el.textContent = out;
      },
      complete: () => {
        el.textContent = original;
      }
    });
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
        duration: 950,
        delay: baseDelay + idx * 80,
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
            scrub: 0.2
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
        .from('.impact-card', { y: 18, opacity: 0, duration: 0.55, stagger: 0.07, clearProps: 'transform' }, '-=0.35');

      // Bi-directional scroll velocity + parallax coupling into Matrix rain
      let lastScrollY = window.scrollY || 0;
      let scrollSurgeTimer = null;

      ScrollTrigger.create({
        trigger: 'body',
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const currentY = window.scrollY || 0;
          const dy = currentY - lastScrollY;
          lastScrollY = currentY;

          if (typeof onScrollParallaxDelta === 'function' && dy !== 0) {
            onScrollParallaxDelta(dy);
          }

          const vel = self.getVelocity();
          // Downward scroll surges forward; upward scroll creates subtle anti-gravity lift
          const boost = vel >= 0
            ? Math.min(2.6, vel / 850)
            : Math.max(-0.85, vel / 1450);

          matrixState.scrollBoost = boost;
          clearTimeout(scrollSurgeTimer);
          scrollSurgeTimer = setTimeout(() => {
            gsap.to(matrixState, { scrollBoost: 0, duration: 0.75, ease: 'power2.out' });
          }, 80);
        }
      });

      // Section-synced Matrix color shift + vertical keyword streams
      const sectionConfigs = [
        { id: 'about', cyanMix: 0 },
        { id: 'experience', cyanMix: 0.32 },
        { id: 'projects', cyanMix: 0.82 },
        { id: 'skills', cyanMix: 1.0 },
        { id: 'credentials', cyanMix: 0.18 },
        { id: 'contact', cyanMix: 0.45 }
      ];

      sectionConfigs.forEach(({ id, cyanMix }) => {
        const el = document.getElementById(id);
        if (!el) return;

        const activateSection = () => {
          gsap.to(matrixState, {
            cyanMix,
            duration: 0.85,
            ease: 'power2.out',
            overwrite: 'auto'
          });
          if (matrixState.activeWordSet !== id) {
            matrixState.activeWordSet = id;
            if (typeof onSectionWordChange === 'function') {
              onSectionWordChange(id);
            }
          }
        };

        ScrollTrigger.create({
          trigger: el,
          start: 'top 58%',
          end: 'bottom 42%',
          onEnter: activateSection,
          onEnterBack: activateSection
        });
      });

      // Matrix eyebrow decode + section header slide
      gsap.utils.toArray('.section-header').forEach((header) => {
        const eyebrow = header.querySelector('.section-eyebrow');
        gsap.from(header, {
          y: 16,
          opacity: 0,
          duration: 0.55,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: header,
            start: 'top 88%',
            once: true,
            onEnter: () => {
              if (eyebrow) decodeElementWithAnime(eyebrow);
            }
          }
        });
      });

      // Matrix-materialized card reveals synchronized with horizontal canvas phosphor scan-wave
      ScrollTrigger.batch('.reveal', {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => {
          const first = batch[0];
          if (first) {
            const rect = first.getBoundingClientRect();
            triggerScanWave(Math.max(40, Math.min(window.innerHeight - 100, rect.top)), 120);
          }

          gsap.from(batch, {
            y: 22,
            scale: 0.985,
            opacity: 0,
            duration: 0.64,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
            onStart: () => {
              batch.forEach((card) => {
                card.classList.add('is-materialized');
              });
            }
          });
        }
      });

      // Anime.js initial Matrix phosphor pulse + hero impact count-ups
      if (hasAnime) {
        window.anime({
          targets: matrixState,
          pulse: [0, 0.75, 0],
          duration: 1200,
          delay: 150,
          easing: 'easeOutQuad'
        });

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
            start: 'top 82%',
            once: true,
            onEnter: () => animateMetricElements(projectMetricNumbers, 140)
          });
        }

        const skillsSection = document.getElementById('skills');
        const skillTags = skillsSection ? Array.from(skillsSection.querySelectorAll('.skill-tags .tag')) : [];
        if (skillsSection && skillTags.length) {
          ScrollTrigger.create({
            trigger: skillsSection,
            start: 'top 82%',
            once: true,
            onEnter: () => {
              window.anime({
                targets: skillTags,
                opacity: [0, 1],
                translateY: [8, 0],
                scale: [0.96, 1],
                duration: 380,
                delay: window.anime.stagger(18, { start: 120 }),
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

    const sectionWordSets = {
      about: ['Welcome', 'To', 'My', 'Portfolio'],
      experience: ['In22Labs', 'SDLC', 'STLC', 'SAP_PM'],
      projects: ['Selenium', 'TestNG', 'Cucumber', 'Jenkins'],
      skills: ['Java', 'POM', 'JIRA', 'Agile'],
      credentials: ['FITA', 'NPTEL', 'EEE', 'QA'],
      contact: ['Chennai', 'GitHub', 'LinkedIn', 'Connect']
    };

    const baseFontSize = 15;
    const stepX = 16;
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

    function getActiveWords() {
      return sectionWordSets[matrixState.activeWordSet] || sectionWordSets.about;
    }

    function randomGlyph() {
      return glyphs.charAt(Math.floor(Math.random() * glyphs.length));
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function createStream(colIndex, randomStart, wordInfo) {
      const hasWord = Boolean(wordInfo && wordInfo.word);
      const depth = hasWord ? 2 : (Math.random() < 0.25 ? 2 : Math.random() < 0.65 ? 1 : 0);
      const fontSize = depth === 0 ? 12 : depth === 1 ? baseFontSize : 16;
      const depthSpeedFactor = depth === 0 ? 0.68 : depth === 1 ? 1.0 : 1.35;
      const depthAlphaFactor = depth === 0 ? 0.45 : depth === 1 ? 0.85 : 1.0;

      const minLen = hasWord ? wordInfo.word.length + 8 : 10;
      const length = minLen + Math.floor(Math.random() * 14);
      const maxRows = Math.max(20, Math.ceil(height / fontSize) + length);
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

      return {
        x: colIndex * stepX + stepX * 0.5,
        depth,
        fontSize,
        depthAlphaFactor,
        headRow: hasWord
          ? (randomStart ? 4 : 0)
          : (randomStart
            ? Math.floor(Math.random() * maxRows) - length
            : -Math.floor(Math.random() * 16)),
        speed: (hasWord ? 8.5 : 7 + Math.random() * 13) * depthSpeedFactor,
        progress: hasWord ? 0 : Math.random(),
        length,
        chars,
        brightTip: hasWord ? true : depth === 2 || Math.random() > 0.3,
        wordZone: hasWord ? wordInfo.zoneIndex : -1,
        wordStart,
        wordLength
      };
    }

    function getZoneBounds(zoneIndex, zoneCount) {
      const startCol = Math.floor((zoneIndex * columns) / zoneCount);
      const endCol = Math.max(startCol, Math.floor(((zoneIndex + 1) * columns) / zoneCount) - 1);
      return { startCol, endCol };
    }

    function assignWordToZone(zoneIndex, randomStart) {
      const words = getActiveWords();
      if (columns <= 0 || zoneIndex >= words.length) return;
      const { startCol, endCol } = getZoneBounds(zoneIndex, words.length);
      const pickedCol = startCol + Math.floor(Math.random() * (endCol - startCol + 1));
      streams[pickedCol] = createStream(pickedCol, randomStart, {
        zoneIndex,
        word: words[zoneIndex]
      });
    }

    onSectionWordChange = function () {
      if (columns < 4 || (reduceMotionQuery && reduceMotionQuery.matches)) return;
      nextZoneToSpawn = 0;
      nextZoneDelay = 0.08;
    };

    onScrollParallaxDelta = function (dy) {
      // Shift foreground/mid/background rows proportionally to page scroll
      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        if (s.wordZone >= 0) continue;
        const depthParallax = s.depth === 0 ? 0.08 : s.depth === 1 ? 0.18 : 0.34;
        s.headRow -= (dy / s.fontSize) * depthParallax;
      }
    };

    function getThemeColors() {
      const isDark = root.getAttribute('data-theme') === 'dark';
      const mix = Math.max(0, Math.min(1, matrixState.cyanMix));

      if (isDark) {
        const r = Math.round(lerp(16, 36, mix));
        const g = Math.round(lerp(235, 218, mix));
        const b = Math.round(lerp(110, 232, mix));
        return {
          isDark: true,
          bg: '#030705',
          headColor: mix > 0.5 ? '#e8fbff' : '#ecfff2',
          headGlow: `rgb(${r}, ${g}, ${b})`,
          wordColor: mix > 0.5 ? '#cffafe' : '#d1ffe0',
          wordGlow: `rgba(${r}, ${g}, ${b}, 0.82)`,
          trailRgb: `${r}, ${g}, ${b}`,
          cursorRgb: '56, 189, 248',
          scanRgb: mix > 0.5 ? '56, 189, 248' : '74, 222, 128',
          maxAlpha: 0.9
        };
      }

      const r = Math.round(lerp(5, 2, mix));
      const g = Math.round(lerp(150, 132, mix));
      const b = Math.round(lerp(105, 199, mix));
      return {
        isDark: false,
        bg: '#f3faf6',
        headColor: mix > 0.5 ? '#0c4a6e' : '#064e3b',
        headGlow: `rgba(${r}, ${g}, ${b}, 0.35)`,
        wordColor: mix > 0.5 ? '#0369a1' : '#065f46',
        wordGlow: `rgba(${r}, ${g}, ${b}, 0.32)`,
        trailRgb: `${r}, ${g}, ${b}`,
        cursorRgb: '2, 132, 199',
        scanRgb: `${r}, ${g}, ${b}`,
        maxAlpha: 0.28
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
      const words = getActiveWords();
      nextZoneToSpawn = 0;
      nextZoneDelay = 0;
      if (columns >= 4) {
        if (reduceMotionQuery && reduceMotionQuery.matches) {
          for (let z = 0; z < words.length; z++) {
            assignWordToZone(z, true);
          }
          nextZoneToSpawn = words.length;
        } else {
          assignWordToZone(0, true);
          nextZoneToSpawn = 1;
          nextZoneDelay = 1.1;
        }
      }
    }

    function updateAndDraw(dt, animate) {
      const colors = getThemeColors();
      const words = getActiveWords();
      const speedMult = matrixState.speedScale + matrixState.scrollBoost;
      const pulseBoost = matrixState.pulse * 0.24;
      const hasScanWave = scanWaveState.alpha > 0.015;

      if (animate && columns >= 4 && nextZoneToSpawn >= 0 && nextZoneToSpawn < words.length) {
        nextZoneDelay -= dt;
        if (nextZoneDelay <= 0) {
          assignWordToZone(nextZoneToSpawn, false);
          nextZoneToSpawn += 1;
          nextZoneDelay = nextZoneToSpawn < words.length ? 1.15 : 0;
        }
      }

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);

      if (hasScanWave) {
        const beamGrad = ctx.createLinearGradient(0, scanWaveState.y - 36, 0, scanWaveState.y + 36);
        const beamPeak = (colors.isDark ? 0.16 : 0.1) * scanWaveState.alpha;
        beamGrad.addColorStop(0, `rgba(${colors.scanRgb}, 0)`);
        beamGrad.addColorStop(0.5, `rgba(${colors.scanRgb}, ${beamPeak.toFixed(3)})`);
        beamGrad.addColorStop(1, `rgba(${colors.scanRgb}, 0)`);
        ctx.fillStyle = beamGrad;
        ctx.fillRect(0, scanWaveState.y - 36, width, 72);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      let activeFont = 0;

      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        const hasWord = s.wordZone >= 0;
        const maxVisibleRows = Math.ceil(height / s.fontSize) + 2;

        if (activeFont !== s.fontSize) {
          activeFont = s.fontSize;
          ctx.font = `600 ${s.fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        }

        const dxPointer = pointer.active ? Math.abs(s.x - pointer.x) : 9999;
        const nearCol = dxPointer < 130;

        if (animate) {
          const effectiveSpeed = hasWord
            ? s.speed * Math.max(0.75, speedMult)
            : s.speed * speedMult;

          s.progress += dt * effectiveSpeed;
          while (s.progress >= 1) {
            s.progress -= 1;
            s.headRow += 1;
            if (!hasWord) {
              s.chars.pop();
              s.chars.unshift(randomGlyph());
            }
          }
          while (s.progress <= -1) {
            s.progress += 1;
            s.headRow -= 1;
          }

          if (Math.random() < (nearCol ? 0.28 : 0.13)) {
            const idx = Math.floor(Math.random() * s.chars.length);
            const inWord = hasWord && idx >= s.wordStart && idx < s.wordStart + s.wordLength;
            if (!inWord) {
              s.chars[idx] = randomGlyph();
            }
          }

          if (s.headRow - s.length > maxVisibleRows || s.headRow < -s.length - 20) {
            const finishedZone = s.wordZone;
            streams[i] = createStream(i, false, null);
            if (finishedZone === words.length - 1) {
              nextZoneToSpawn = 0;
              nextZoneDelay = 0.7;
            }
            continue;
          }
        }

        for (let j = 0; j < s.length; j++) {
          const row = Math.floor(s.headRow) - j;
          if (row < -1 || row > maxVisibleRows) continue;

          const y = row * s.fontSize;
          const fade = Math.pow(1 - j / s.length, 1.38);
          const isWordGlyph = hasWord && j >= s.wordStart && j < s.wordStart + s.wordLength;

          let cursorEnergy = 0;
          if (nearCol && pointer.active) {
            const dist = Math.hypot(s.x - pointer.x, y - pointer.y);
            if (dist < 130) {
              cursorEnergy = (1 - dist / 130) * 0.55;
            }
          }

          let scanBoost = 0;
          if (hasScanWave) {
            const dyScan = Math.abs(y - scanWaveState.y);
            if (dyScan < 42) {
              scanBoost = (1 - dyScan / 42) * scanWaveState.alpha * 0.48;
            }
          }

          if (isWordGlyph) {
            ctx.save();
            ctx.shadowColor = colors.wordGlow;
            ctx.shadowBlur = colors.isDark ? 10 : 3;
            ctx.fillStyle = colors.wordColor;
            ctx.fillText(s.chars[j], s.x, y);
            ctx.restore();
          } else if (j === 0 && s.brightTip) {
            ctx.save();
            ctx.shadowColor = colors.headGlow;
            ctx.shadowBlur = colors.isDark ? (s.depth === 2 ? 12 : 8) : 4;
            ctx.fillStyle = colors.headColor;
            ctx.fillText(s.chars[j], s.x, y);
            ctx.restore();
          } else {
            const alpha = Math.min(
              0.96,
              Math.max(0.025, fade * colors.maxAlpha * s.depthAlphaFactor + pulseBoost + cursorEnergy * 0.32 + scanBoost)
            );
            const useCursorTint = (cursorEnergy > 0.25 && j % 3 === 0) || scanBoost > 0.22;
            ctx.fillStyle = `rgba(${useCursorTint ? colors.scanRgb : colors.trailRgb}, ${alpha.toFixed(3)})`;
            ctx.fillText(s.chars[j], s.x, y);
          }
        }
      }
    }

    function renderFrame(now) {
      const dt = Math.min(0.06, (now - lastTime) / 1000);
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
