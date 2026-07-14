import { useEffect, useState } from 'react';

/**
 * Delays a value so a search box fires one request after typing stops instead
 * of one request per keystroke.
 */
export const useDebounce = (value, delay = 350) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};
