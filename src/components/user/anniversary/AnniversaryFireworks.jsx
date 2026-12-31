import React, { useEffect, useRef } from 'react';

const MAX_PARTICLES = 260;
const MAX_ROCKETS = 5;

const DARK_PALETTES = [
  ['#fde68a', '#fbbf24', '#f59e0b'],
  ['#7dd3fc', '#38bdf8', '#818cf8'],
  ['#fda4af', '#fb7185', '#f59e0b'],
  ['#d8b4fe', '#c084fc', '#fde68a'],
  ['#6ee7b7', '#34d399', '#fef08a'],
];

const LIGHT_PALETTES = [
  ['#d97706', '#f59e0b', '#b45309'],
  ['#005ACD', '#2563eb', '#0284c7'],
  ['#e11d48', '#f43f5e', '#d97706'],
  ['#7c3aed', '#9333ea', '#005ACD'],
  ['#059669', '#0d9488', '#d97706'],
];

function isDarkThemeActive() {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function AnniversaryFireworks() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return undefined;

    const reducedMotionQuery = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    if (reducedMotionQuery && reducedMotionQuery.matches) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let animationId = null;
    let isRunning = true;
    let lastTimestamp = 0;
    let nextLaunchIn = 250;
    let rockets = [];
    let particles = [];
    let rings = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const getLaunchX = () => {
      // Favor outer margins on wider screens so bursts are clearly visible around the centered content column
      if (width > 760) {
        const marginZone = (width - 600) / 2;
        if (Math.random() < 0.72) {
          return Math.random() < 0.5
            ? randomBetween(width * 0.04, Math.max(width * 0.08, marginZone * 0.92))
            : randomBetween(Math.min(width * 0.92, width - marginZone * 0.92), width * 0.96);
        }
      }
      return randomBetween(width * 0.1, width * 0.9);
    };

    const spawnRocket = (customX) => {
      if (rockets.length >= MAX_ROCKETS) return;
      const dark = isDarkThemeActive();
      const palette = pick(dark ? DARK_PALETTES : LIGHT_PALETTES);
      const x = typeof customX === 'number' ? customX : getLaunchX();
      const targetY = randomBetween(height * 0.12, height * 0.52);

      rockets.push({
        x,
        y: height + randomBetween(6, 26),
        vx: randomBetween(-0.55, 0.55),
        vy: -randomBetween(6.8, 9.8),
        targetY,
        color: palette[0],
        palette,
        trail: [],
      });
    };

    const explode = (rocket) => {
      const { x, y, palette } = rocket;
      const dark = isDarkThemeActive();
      const style = Math.random();
      const available = MAX_PARTICLES - particles.length;
      if (available <= 0) return;

      const baseCount = Math.min(available, Math.floor(randomBetween(22, 34)));

      // Soft expanding shockwave ring
      rings.push({
        x,
        y,
        radius: 4,
        maxRadius: randomBetween(38, 68),
        alpha: dark ? 0.45 : 0.3,
        color: palette[0],
      });

      if (style < 0.35) {
        // Double-ring burst
        const innerCount = Math.floor(baseCount * 0.4);
        const outerCount = baseCount - innerCount;
        for (let i = 0; i < outerCount; i += 1) {
          const angle = (Math.PI * 2 * i) / outerCount + randomBetween(-0.08, 0.08);
          const speed = randomBetween(2.1, 3.6);
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: randomBetween(0.012, 0.02),
            size: randomBetween(1.8, 2.9),
            color: palette[i % palette.length],
            gravity: 0.045,
            drag: 0.975,
            twinkle: Math.random() < 0.35,
          });
        }
        for (let i = 0; i < innerCount; i += 1) {
          const angle = (Math.PI * 2 * i) / innerCount;
          const speed = randomBetween(1.0, 1.85);
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: randomBetween(0.016, 0.024),
            size: randomBetween(1.5, 2.2),
            color: palette[(i + 1) % palette.length],
            gravity: 0.04,
            drag: 0.97,
            twinkle: true,
          });
        }
      } else {
        // Classic starburst / willow cracker
        const isWillow = style > 0.72;
        for (let i = 0; i < baseCount; i += 1) {
          const angle = (Math.PI * 2 * i) / baseCount + randomBetween(-0.12, 0.12);
          const speed = randomBetween(isWillow ? 1.4 : 1.8, isWillow ? 3.2 : 4.1);
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: randomBetween(isWillow ? 0.009 : 0.013, isWillow ? 0.016 : 0.022),
            size: randomBetween(1.7, 3.1),
            color: palette[i % palette.length],
            gravity: isWillow ? 0.068 : 0.042,
            drag: isWillow ? 0.98 : 0.972,
            twinkle: Math.random() < 0.45,
          });
        }
      }
    };

    const tick = (timestamp) => {
      if (!isRunning) return;

      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min(timestamp - lastTimestamp, 50);
      lastTimestamp = timestamp;
      const step = dt / 16.6667;

      ctx.clearRect(0, 0, width, height);

      const dark = isDarkThemeActive();
      const baseOpacity = dark ? 0.68 : 0.48;

      nextLaunchIn -= dt;
      if (nextLaunchIn <= 0) {
        spawnRocket();
        if (Math.random() < 0.28) {
          spawnRocket();
        }
        nextLaunchIn = randomBetween(950, 1950);
      }

      // Update & draw rockets
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 6) r.trail.shift();

        r.x += r.vx * step;
        r.y += r.vy * step;
        r.vy += 0.065 * step;

        ctx.save();
        for (let t = 0; t < r.trail.length; t += 1) {
          const point = r.trail[t];
          const progress = (t + 1) / r.trail.length;
          ctx.globalAlpha = progress * 0.45 * baseOpacity;
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(point.x, point.y, 1.1 + progress * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 0.85 * baseOpacity;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -0.4) {
          explode(r);
          rockets.splice(i, 1);
        }
      }

      // Update & draw expanding rings
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const ring = rings[i];
        ring.radius += 1.9 * step;
        ring.alpha -= 0.018 * step;
        if (ring.alpha <= 0 || ring.radius >= ring.maxRadius) {
          rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.alpha * baseOpacity);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw burst particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        const prevX = p.x;
        const prevY = p.y;

        const dragFactor = Math.pow(p.drag, step);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.alpha -= p.decay * step;

        if (p.alpha <= 0.01) {
          particles.splice(i, 1);
          continue;
        }

        const twinkleFactor = p.twinkle ? randomBetween(0.55, 1) : 1;
        const drawAlpha = Math.max(0, p.alpha * baseOpacity * twinkleFactor);

        ctx.save();
        ctx.globalAlpha = drawAlpha * 0.7;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.size * 0.75);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.globalAlpha = drawAlpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationId = window.requestAnimationFrame(tick);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animationId !== null) {
          window.cancelAnimationFrame(animationId);
          animationId = null;
        }
        lastTimestamp = 0;
      } else if (isRunning && animationId === null) {
        lastTimestamp = 0;
        animationId = window.requestAnimationFrame(tick);
      }
    };

    const handleReducedMotionChange = (event) => {
      if (event.matches) {
        isRunning = false;
        if (animationId !== null) {
          window.cancelAnimationFrame(animationId);
          animationId = null;
        }
        ctx.clearRect(0, 0, width, height);
      }
    };

    resize();
    // Kick off with two subtle staggered rockets so the effect is visible right away
    spawnRocket(width * 0.22);
    spawnRocket(width * 0.78);

    animationId = window.requestAnimationFrame(tick);

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
    }

    return () => {
      isRunning = false;
      if (animationId !== null) {
        window.cancelAnimationFrame(animationId);
      }
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (reducedMotionQuery && reducedMotionQuery.removeEventListener) {
        reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
      }
      ctx.clearRect(0, 0, width, height);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="anniversary-fireworks-canvas"
      aria-hidden="true"
    />
  );
}

export default AnniversaryFireworks;
