import React, { useCallback, useEffect, useState } from 'react';
import './anniversary.scss';
import AnniversaryBanner from './AnniversaryBanner';
import AnniversaryFireworks from './AnniversaryFireworks';
import {
  ANNIVERSARY_DISMISS_KEY,
  getAnniversaryInfo,
  msUntilNextLocalMidnight,
} from './anniversaryUtils';

function readDismissedState() {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(ANNIVERSARY_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function AnniversaryCelebration() {
  const [info, setInfo] = useState(() => getAnniversaryInfo());
  const [dismissed, setDismissed] = useState(() => {
    const initial = getAnniversaryInfo();
    return initial.isPreview ? false : readDismissedState();
  });

  // Re-evaluate automatically across midnight boundaries (Dec 31 -> Jan 1, Jan 3 -> Jan 4)
  useEffect(() => {
    let timerId = null;

    const scheduleCheck = () => {
      const wait = msUntilNextLocalMidnight();
      timerId = window.setTimeout(() => {
        setInfo(getAnniversaryInfo());
        scheduleCheck();
      }, wait);
    };

    scheduleCheck();
    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  const handleDismiss = useCallback(() => {
    setDismissed(true);
    if (!info.isPreview) {
      try {
        window.sessionStorage.setItem(ANNIVERSARY_DISMISS_KEY, '1');
      } catch {
        // Ignore storage errors (e.g. private mode restrictions)
      }
    }
  }, [info.isPreview]);

  if (!info.isActive || dismissed) {
    return null;
  }

  return (
    <>
      <AnniversaryFireworks />
      <AnniversaryBanner info={info} onDismiss={handleDismiss} />
    </>
  );
}

export default AnniversaryCelebration;
