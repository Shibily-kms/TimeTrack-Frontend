import React from 'react';
import { IoClose, IoSparkles } from 'react-icons/io5';

const SPARKS = [
  { left: '8%', top: '20%', delay: '0s', size: 6 },
  { left: '22%', top: '76%', delay: '0.7s', size: 5 },
  { left: '46%', top: '14%', delay: '1.3s', size: 4 },
  { left: '72%', top: '24%', delay: '0.4s', size: 6 },
  { left: '88%', top: '68%', delay: '1.1s', size: 5 },
  { left: '93%', top: '28%', delay: '1.8s', size: 4 },
];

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
