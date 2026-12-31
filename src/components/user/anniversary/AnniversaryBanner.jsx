import React, { useEffect, useRef } from 'react';
import { IoClose, IoSparkles } from 'react-icons/io5';

const SPARKS = [
  { left: '8%', top: '20%', delay: '0s', size: 6 },
  { left: '22%', top: '76%', delay: '0.7s', size: 5 },
  { left: '46%', top: '14%', delay: '1.3s', size: 4 },
  { left: '72%', top: '24%', delay: '0.4s', size: 6 },
  { left: '88%', top: '68%', delay: '1.1s', size: 5 },
  { left: '93%', top: '28%', delay: '1.8s', size: 4 },
];

const BANNER_PALETTES = [
  ['#fef3c7', '#fde68a', '#fbbf24'],
  ['#e0f2fe', '#7dd3fc', '#fde68a'],
  ['#ffe4e6', '#fda4af', '#fbbf24'],
  ['#f3e8ff', '#d8b4fe', '#fde68a'],
];

const MAX_BANNER_PARTICLES = 90;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function BannerFireworksCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return undefined;

    const parent = canvas.parentElement;
    if (!parent) return undefined;

    const reducedMotionQuery = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    if (reducedMotionQuery && reducedMotionQuery.matches) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = parent.clientWidth || 320;
    let height = parent.clientHeight || 130;
    let animationId = null;
    let isRunning = true;
    let lastTimestamp = 0;
    let nextBurstIn = 220;
    let particles = [];
    let rings = [];

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnBurst = (customX, customY) => {
      const available = MAX_BANNER_PARTICLES - particles.length;
      if (available < 10) return;

      const palette = BANNER_PALETTES[Math.floor(Math.random() * BANNER_PALETTES.length)];
      // Favor corners & sides so the banner copy stays super readable
      const onRight = Math.random() < 0.6;
      const x = typeof customX === 'number'
        ? customX
        : onRight
          ? randomBetween(width * 0.68, width * 0.94)
          : randomBetween(width * 0.08, width * 0.36);
      const y = typeof customY === 'number'
        ? customY
        : randomBetween(height * 0.16, height * 0.78);

      rings.push({
        x,
        y,
        radius: 2,
        maxRadius: randomBetween(20, 34),
        alpha: 0.45,
        color: palette[1],
      });

      const count = Math.min(available, Math.floor(randomBetween(14, 22)));
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + randomBetween(-0.15, 0.15);
        const speed = randomBetween(0.85, 2.05);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: randomBetween(0.015, 0.026),
          size: randomBetween(1.1, 2.1),
          color: palette[i % palette.length],
          gravity: 0.025,
          drag: 0.968,
        });
      }
    };

    const tick = (timestamp) => {
      if (!isRunning) return;
      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min(timestamp - lastTimestamp, 50);
      lastTimestamp = timestamp;
      const step = dt / 16.6667;

      ctx.clearRect(0, 0, width, height);

      nextBurstIn -= dt;
      if (nextBurstIn <= 0) {
        spawnBurst();
        nextBurstIn = randomBetween(1100, 1950);
      }

      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const ring = rings[i];
        ring.radius += 0.95 * step;
        ring.alpha -= 0.018 * step;
        if (ring.alpha <= 0 || ring.radius >= ring.maxRadius) {
          rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.alpha * 0.65);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        const prevX = p.x;
        const prevY = p.y;
        const drag = Math.pow(p.drag, step);
        p.vx *= drag;
        p.vy = p.vy * drag + p.gravity * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.alpha -= p.decay * step;

        if (p.alpha <= 0.01) {
          particles.splice(i, 1);
          continue;
        }

        const alpha = Math.max(0, p.alpha * 0.72);
        ctx.save();
        ctx.globalAlpha = alpha * 0.65;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.8, p.size * 0.7);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.globalAlpha = alpha;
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
    spawnBurst(width * 0.84, height * 0.34);
    spawnBurst(width * 0.18, height * 0.72);

    animationId = window.requestAnimationFrame(tick);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(parent);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
    }

    return () => {
      isRunning = false;
      if (animationId !== null) {
        window.cancelAnimationFrame(animationId);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', resize);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (reducedMotionQuery && reducedMotionQuery.removeEventListener) {
        reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
      }
      ctx.clearRect(0, 0, width, height);
    };
  }, []);

  return <canvas ref={canvasRef} className="banner-fireworks-canvas" aria-hidden="true" />;
}

function AnniversaryBanner({ info, onDismiss }) {
  const { edition } = info;

  const badgeLabel = `${edition}th Anniversary`;
  const titleText = `Happy ${edition}th Anniversary, Alliance!`;
  const wishText = `Wishing the entire Alliance Water Solutions family joy, growth, and many more milestones ahead. Thank you for being part of our ${edition}-year journey!`;

  return (
    <section
      className="anniversary-banner"
      aria-label={`Alliance Water Solutions ${edition}th Anniversary wishes`}
    >
      {/* Decorative animated bursts & sparkles (purely visual, non-blocking) */}
      <div className="anniversary-banner-fx" aria-hidden="true">
        <BannerFireworksCanvas />
        <span className="banner-burst burst-one" />
        <span className="banner-burst burst-two" />
        <span className="banner-shimmer" />
        {SPARKS.map((spark, index) => (
          <span
            key={index}
            className="banner-spark"
            style={{
              left: spark.left,
              top: spark.top,
              width: `${spark.size}px`,
              height: `${spark.size}px`,
              animationDelay: spark.delay,
            }}
          />
        ))}
      </div>

      <button
        type="button"
        className="anniversary-dismiss-btn"
        onClick={onDismiss}
        title="Hide banner for this session"
        aria-label="Hide anniversary banner"
      >
        <IoClose />
      </button>

      <div className="anniversary-header">
        <div className="anniversary-emblem" aria-hidden="true">
          <span className="emblem-glow" />
          <span className="emblem-number">{edition}</span>
          <span className="emblem-label">YEARS</span>
        </div>

        <div className="anniversary-heading-group">
          <span className="anniversary-badge">
            <IoSparkles className="badge-icon" />
            <span>{badgeLabel}</span>
          </span>
          <h2 className="anniversary-title">{titleText}</h2>
        </div>
      </div>

      <p className="anniversary-wish">{wishText}</p>
    </section>
  );
}

export default AnniversaryBanner;
