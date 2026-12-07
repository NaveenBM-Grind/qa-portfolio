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
    const canvas = document.getElementById('gargantua-bg');
    if (!canvas) return null;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false }) ||
      canvas.getContext('experimental-webgl', { alpha: false, antialias: false });

    let warpState = {
      active: false,
      direction: 1, // +1 diving into black hole, -1 pulling out
      startTime: 0,
      duration: 760,
    };

    function computeWarpCamera(now) {
      if (!warpState.active) {
        return { camZoom: 1.0, streak: 0.0 };
      }
      const raw = Math.min(1, (now - warpState.startTime) / warpState.duration);
      if (raw >= 1) {
        warpState.active = false;
        return { camZoom: 1.0, streak: 0.0 };
      }

      // Smooth fly-through curve:
      // Forward (in): camera dives straight into the black hole (1 -> 5.2), crosses singularity at 0.5, emerges from distance (0.55 -> 1.0)
      // Backward (out): camera pulls back out (1 -> 0.52), crosses back at 0.5, returns from foreground (2.6 -> 1.0)
      const streak = Math.sin(raw * Math.PI);
      let camZoom = 1.0;

      if (warpState.direction === 1) {
        if (raw < 0.5) {
          const t = raw / 0.5;
          camZoom = 1.0 + Math.pow(t, 2.1) * 4.4;
        } else {
          const t = (raw - 0.5) / 0.5;
          const eased = 1 - Math.pow(1 - t, 3);
          camZoom = 0.52 + eased * 0.48;
        }
      } else {
        if (raw < 0.48) {
          const t = raw / 0.48;
          camZoom = 1.0 - Math.pow(t, 1.5) * 0.48;
        } else {
          const t = (raw - 0.48) / 0.52;
          const eased = 1 - Math.pow(1 - t, 3);
          camZoom = 2.8 - eased * 1.8;
        }
      }

      return { camZoom, streak };
    }

    if (gl) {
      const vertexSource = `
        attribute vec2 aPosition;
        void main() {
          gl_Position = vec4(aPosition, 0.0, 1.0);
        }
      `;

      const fragmentSource = `
        precision highp float;
        uniform vec2 uResolution;
        uniform float uTime;
        uniform float uCamZoom;
        uniform float uStreak;
        uniform float uWarpDir;
        uniform float uLightMode;

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
          for (int i = 0; i < 5; i++) {
            v += a * noise(p);
            p = rot * p * 2.05;
            a *= 0.5;
          }
          return v;
        }

        vec3 starfield(vec2 uv) {
          vec3 col = vec3(0.0);
          float r = length(uv);
          float a = atan(uv.y, uv.x);

          // Subtle radial star warp streaks during portal travel
          float streakScale = mix(1.0, 0.14, clamp(uStreak, 0.0, 1.0));
          vec2 polar = vec2(a * 28.0, log(max(r, 0.015)) * 18.0 * streakScale - uTime * 0.04);
          vec2 id = floor(polar);
          vec2 gv = fract(polar) - 0.5;

          float rnd = hash(id);
          if (rnd > 0.88) {
            float d = length(gv * vec2(1.0, mix(1.0, 0.28, uStreak)));
            float star = smoothstep(0.16, 0.0, d) * (0.45 + 0.55 * sin(uTime * 1.8 + rnd * 40.0));
            vec3 tint = mix(vec3(1.0, 0.88, 0.78), vec3(0.82, 0.88, 1.0), fract(rnd * 17.3));
            col += tint * star * (0.65 + uStreak * 1.4);
          }
          return col;
        }

        void main() {
          vec2 frag = (gl_FragCoord.xy - 0.5 * uResolution.xy) / min(uResolution.x, uResolution.y);

          // Camera fly-through zoom
          vec2 p = frag / max(uCamZoom, 0.25);

          float r = length(p);
          float angle = atan(p.y, p.x);

          // Gargantua event horizon shadow radius
          float R = 0.215;

          // Deep cosmic space gradient
          vec3 spaceBg = mix(vec3(0.06, 0.035, 0.03), vec3(0.012, 0.008, 0.014), smoothstep(0.1, 1.15, r));
          vec3 col = spaceBg;

          // Background stars outside shadow
          if (r > R * 1.01) {
            col += starfield(p);
          }

          // Gravitational lensing upper & lower arches (far side of accretion disk bent above/below)
          float archTilt = smoothstep(0.0, 0.08, abs(p.y));
          float topBoost = p.y > 0.0 ? 1.18 : 0.92;
          float haloDist = max(0.0, r - R * 0.985);

          float polarSpin = angle + uTime * (0.28 + 0.12 / (r + 0.12));
          float haloNoise = fbm(vec2(polarSpin * 2.4, haloDist * 19.0 - uTime * 0.35));
          float haloBands = 0.62 + 0.38 * sin(haloDist * 75.0 - uTime * 1.4 + haloNoise * 4.5);

          float haloEnvelope = exp(-haloDist * 9.5) * (0.55 + 0.65 * haloNoise) * haloBands * topBoost;
          float innerArchGlow = exp(-haloDist * 26.0) * 1.15;

          // Razor-sharp luminous Einstein / photon ring right on the shadow rim
          float photonRing = exp(-abs(r - R * 1.012) * 115.0) * 1.45;

          // Horizontal equatorial accretion disk (front + outer sweeping wings)
          float wingSpread = 0.022 + 0.065 * smoothstep(0.28, 1.05, abs(p.x));
          float diskY = p.y / wingSpread;
          float diskMaskX = smoothstep(1.32, 0.25, abs(p.x));

          float flowX = p.x * 4.2 - uTime * 0.65 * sign(p.x + 0.0001);
          float diskTurb = fbm(vec2(flowX, diskY * 2.4 + uTime * 0.18));
          float diskCoreLine = exp(-diskY * diskY * 1.85);
          float diskWisps = exp(-abs(diskY) * 1.15) * (0.45 + 0.85 * diskTurb);

          // Doppler beaming: subtle warmer/brighter left-side asymmetry
          float doppler = 1.0 + 0.16 * clamp(-p.x * 1.5, -1.0, 1.0);
          float diskIntensity = (diskCoreLine * 1.35 + diskWisps * 0.8) * diskMaskX * doppler;

          // Front-of-horizon occlusion:
          // Inside r < R, ONLY the front equatorial band passes in front of the black shadow
          float shadowMask = smoothstep(R * 0.985, R * 1.018, r);
          float frontBandMask = exp(-pow(p.y / 0.028, 2.0)) * smoothstep(R * 1.04, R * 0.0, abs(p.x));

          // Combine gravitational halo behind shadow + front equatorial accretion disk
          vec3 warmWhite = vec3(1.0, 0.95, 0.90);
          vec3 peachGold = vec3(0.95, 0.66, 0.48);
          vec3 deepAmber = vec3(0.62, 0.25, 0.14);

          vec3 haloCol = mix(deepAmber, peachGold, clamp(haloEnvelope * 1.1, 0.0, 1.0));
          haloCol = mix(haloCol, warmWhite, clamp(innerArchGlow + photonRing * 0.65, 0.0, 1.0));

          vec3 diskCol = mix(deepAmber, peachGold, clamp(diskIntensity * 0.75, 0.0, 1.0));
          diskCol = mix(diskCol, warmWhite, clamp(diskCoreLine * diskMaskX * 0.9, 0.0, 1.0));

          // Outside shadow: starfield + halo + photon ring + disk
          vec3 outside = col + haloCol * (haloEnvelope * archTilt + innerArchGlow * 0.65) + warmWhite * photonRing;
          col = mix(vec3(0.0), outside, shadowMask);

          // Add foreground equatorial disk cleanly across the front of the black shadow too
          float frontVisible = mix(frontBandMask, 1.0, shadowMask);
          col += diskCol * diskIntensity * frontVisible;

          // Subtle overall outer atmospheric haze
          float outerHaze = exp(-r * 2.3) * 0.18;
          col += peachGold * outerHaze * (0.6 + 0.4 * shadowMask);

          // Warp singularity glow surge
          col += warmWhite * (uStreak * 0.22 * exp(-r * 2.5));

          // Subtle filmic tone map + fine Interstellar film grain
          col = col / (1.0 + col * 0.45);
          col = pow(max(col, 0.0), vec3(0.92));

          float grain = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.028;
          col += grain;

          if (uLightMode > 0.5) {
            // Soft alabaster astronomical look for light mode
            float lum = dot(col, vec3(0.299, 0.587, 0.114));
            vec3 lightPaper = vec3(0.96, 0.94, 0.92);
            vec3 inkTone = vec3(0.54, 0.31, 0.16);
            col = mix(lightPaper, inkTone, clamp(lum * 0.85, 0.0, 0.85));
          }

          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `;

      function compileShader(type, source) {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      }

      const vShader = compileShader(gl.VERTEX_SHADER, vertexSource);
      const fShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
      const program = gl.createProgram();

      if (vShader && fShader && program) {
        gl.attachShader(program, vShader);
        gl.attachShader(program, fShader);
        gl.linkProgram(program);
      }

      if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.useProgram(program);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        const posLoc = gl.getAttribLocation(program, 'aPosition');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        const uResLoc = gl.getUniformLocation(program, 'uResolution');
        const uTimeLoc = gl.getUniformLocation(program, 'uTime');
        const uCamZoomLoc = gl.getUniformLocation(program, 'uCamZoom');
        const uStreakLoc = gl.getUniformLocation(program, 'uStreak');
        const uWarpDirLoc = gl.getUniformLocation(program, 'uWarpDir');
        const uLightModeLoc = gl.getUniformLocation(program, 'uLightMode');

        let rafId = null;
        const startTs = performance.now();

        function resizeGL() {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.floor(window.innerWidth * dpr);
          canvas.height = Math.floor(window.innerHeight * dpr);
          gl.viewport(0, 0, canvas.width, canvas.height);
        }

        function drawGL(now) {
          const reduced = Boolean(reduceMotionQuery && reduceMotionQuery.matches);
          const t = reduced ? 2.4 : (now - startTs) / 1000;
          const { camZoom, streak } = reduced ? { camZoom: 1.0, streak: 0.0 } : computeWarpCamera(now);
          const isLight = root.getAttribute('data-theme') === 'light' ? 1.0 : 0.0;

          gl.uniform2f(uResLoc, canvas.width, canvas.height);
          gl.uniform1f(uTimeLoc, t);
          gl.uniform1f(uCamZoomLoc, camZoom);
          gl.uniform1f(uStreakLoc, streak);
          gl.uniform1f(uWarpDirLoc, warpState.direction);
          gl.uniform1f(uLightModeLoc, isLight);
          gl.drawArrays(gl.TRIANGLES, 0, 6);

          if (!reduced && !document.hidden) {
            rafId = window.requestAnimationFrame(drawGL);
          } else {
            rafId = null;
          }
        }

        function startGL() {
          if (rafId !== null) return;
          rafId = window.requestAnimationFrame(drawGL);
        }

        resizeGL();
        startGL();

        window.addEventListener('resize', () => {
          resizeGL();
          if (reduceMotionQuery && reduceMotionQuery.matches) {
            drawGL(performance.now());
          }
        });

        window.addEventListener('portfolio-theme-change', () => {
          if (reduceMotionQuery && reduceMotionQuery.matches) {
            drawGL(performance.now());
          }
        });

        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            if (rafId !== null) {
              window.cancelAnimationFrame(rafId);
              rafId = null;
            }
          } else {
            startGL();
          }
        });

        return {
          triggerWarp(direction, duration) {
            warpState = {
              active: true,
              direction: direction === 'out' ? -1 : 1,
              startTime: performance.now(),
              duration: duration || 760,
            };
          },
        };
      }
    }

    // Fallback 2D canvas renderer if WebGL is unavailable
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let rafFallback = null;
    function renderFallback(now) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const { camZoom } = computeWarpCamera(now);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const R = Math.max(64, Math.min(w, h) * 0.17) * camZoom;

      ctx.fillStyle = root.getAttribute('data-theme') === 'light' ? '#f5f1ec' : '#050406';
      ctx.fillRect(0, 0, w, h);

      const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 2.1);
      halo.addColorStop(0, 'rgba(255, 240, 224, 0.85)');
      halo.addColorStop(0.3, 'rgba(224, 132, 78, 0.35)');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      const disk = ctx.createLinearGradient(cx - R * 3.4, cy, cx + R * 3.4, cy);
      disk.addColorStop(0, 'transparent');
      disk.addColorStop(0.5, 'rgba(255, 244, 232, 0.92)');
      disk.addColorStop(1, 'transparent');
      ctx.fillStyle = disk;
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 3.4, R * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!document.hidden && !(reduceMotionQuery && reduceMotionQuery.matches)) {
        rafFallback = window.requestAnimationFrame(renderFallback);
      }
    }
    rafFallback = window.requestAnimationFrame(renderFallback);

    return {
      triggerWarp(direction, duration) {
        warpState = {
          active: true,
          direction: direction === 'out' ? -1 : 1,
          startTime: performance.now(),
          duration: duration || 760,
        };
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
