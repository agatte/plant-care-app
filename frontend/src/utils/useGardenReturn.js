import { useEffect, useRef } from 'react';
import { gardenDay } from './plantHelpers';

// A mobile tab can sleep through a date change. Refresh on return only, never poll in the background.
export default function useGardenReturn(refresh) {
  const last = useRef(Date.now());
  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - last.current < 10 * 60000 && gardenDay(last.current) === gardenDay(now)) return;
      last.current = now;
      refresh();
    };
    document.addEventListener('visibilitychange', onReturn);
    return () => document.removeEventListener('visibilitychange', onReturn);
  }, [refresh]);
}
