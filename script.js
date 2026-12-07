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

  function initMatrixRainBackground() {
    const canvas = document.getElementById('matrix-bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const glyphs =
      'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ<>{}[]/*=+-:;?!#$%&';

    const zoneWords = ['Welcome', 'To', 'My', 'Portfolio'];
    const fontSize = 15;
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

    function randomGlyph() {
      return glyphs.charAt(Math.floor(Math.random() * glyphs.length));
    }

    function createStream(colIndex, randomStart, wordInfo) {
      const hasWord = Boolean(wordInfo && wordInfo.word);
      const minLen = hasWord ? wordInfo.word.length + 7 : 10;
      const length = minLen + Math.floor(Math.random() * 14);
      const maxRows = Math.max(20, Math.ceil(height / fontSize) + length);
      const chars = Array.from({ length }, () => randomGlyph());

      let wordStart = -1;
      let wordLength = 0;
      if (hasWord) {
        const w = wordInfo.word;
        wordLength = w.length;
        // Place word vertically so top-to-bottom (higher j -> lower j) spells the word cleanly
        wordStart = 2;
        for (let k = 0; k < wordLength; k++) {
          chars[wordStart + wordLength - 1 - k] = w[k];
        }
      }

      return {
        x: colIndex * stepX + stepX * 0.5,
        headRow: hasWord
          ? (randomStart ? 4 : 0)
          : (randomStart
            ? Math.floor(Math.random() * maxRows) - length
            : -Math.floor(Math.random() * 16)),
        speed: hasWord ? 8.5 : 7 + Math.random() * 14,
        progress: hasWord ? 0 : Math.random(),
        length,
        chars,
        brightTip: hasWord ? true : Math.random() > 0.25,
        wordZone: hasWord ? wordInfo.zoneIndex : -1,
        wordStart,
        wordLength,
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
        word: zoneWords[zoneIndex],
      });
    }

    function getThemeColors() {
      const isDark = root.getAttribute('data-theme') === 'dark';
      if (isDark) {
        return {
          isDark: true,
          bg: '#020604',
          headColor: '#ebfff0',
          headGlow: '#00ff41',
          wordColor: '#c8ffd6',
          wordGlow: 'rgba(0, 255, 65, 0.7)',
          trailRgb: '0, 255, 65',
          maxAlpha: 0.92,
        };
      }
      return {
        isDark: false,
        bg: '#f4faf6',
        headColor: '#064e3b',
        headGlow: 'rgba(16, 185, 129, 0.35)',
        wordColor: '#065f46',
        wordGlow: 'rgba(5, 150, 105, 0.28)',
        trailRgb: '5, 150, 105',
        maxAlpha: 0.28,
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
          nextZoneDelay = 1.25;
        }
      }
    }

    function updateAndDraw(dt, animate) {
      const colors = getThemeColors();
      const maxVisibleRows = Math.ceil(height / fontSize) + 2;

      if (animate && columns >= 4 && nextZoneToSpawn >= 0 && nextZoneToSpawn < zoneWords.length) {
        nextZoneDelay -= dt;
        if (nextZoneDelay <= 0) {
          assignWordToZone(nextZoneToSpawn, false);
          nextZoneToSpawn += 1;
          nextZoneDelay = nextZoneToSpawn < zoneWords.length ? 1.25 : 0;
        }
      }

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);

      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        const hasWord = s.wordZone >= 0;

        if (animate) {
          s.progress += dt * s.speed;
          while (s.progress >= 1) {
            s.progress -= 1;
            s.headRow += 1;
            if (!hasWord) {
              // Shift trail characters downward and insert a new glyph at the leading tip
              s.chars.pop();
              s.chars.unshift(randomGlyph());
            }
          }

          // Subtle random character mutation inside active streams (skip embedded word letters)
          if (Math.random() < 0.14) {
            const idx = Math.floor(Math.random() * s.chars.length);
            const inWord = hasWord && idx >= s.wordStart && idx < s.wordStart + s.wordLength;
            if (!inWord) {
              s.chars[idx] = randomGlyph();
            }
          }

          if (s.headRow - s.length > maxVisibleRows) {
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
          const row = s.headRow - j;
          if (row < -1 || row > maxVisibleRows) continue;

          const y = row * fontSize;
          const fade = Math.pow(1 - j / s.length, 1.35);
          const isWordGlyph = hasWord && j >= s.wordStart && j < s.wordStart + s.wordLength;

          if (isWordGlyph) {
            ctx.save();
            ctx.shadowColor = colors.wordGlow;
            ctx.shadowBlur = colors.isDark ? 8 : 2;
            ctx.fillStyle = colors.wordColor;
            ctx.fillText(s.chars[j], s.x, y);
            ctx.restore();
          } else if (j === 0 && s.brightTip) {
            ctx.save();
            ctx.shadowColor = colors.headGlow;
            ctx.shadowBlur = colors.isDark ? 10 : 4;
            ctx.fillStyle = colors.headColor;
            ctx.fillText(s.chars[j], s.x, y);
            ctx.restore();
          } else {
            const alpha = Math.max(0.03, fade * colors.maxAlpha);
            ctx.fillStyle = `rgba(${colors.trailRgb}, ${alpha.toFixed(3)})`;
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

        // Glitch 1 to 3 characters continuously while cursor stays on button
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

        // Lock dimensions during hover so glyph width differences never shift or vibrate the button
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
  initButtonGlitchEffect();
  initMobileMenu();
  initProjectFilters();
  initCopyButtons();
  initContactForm();
  initActiveNavOnScroll();
  initScrollReveal();
})();
