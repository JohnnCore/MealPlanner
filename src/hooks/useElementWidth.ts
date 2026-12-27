import { useCallback, useState } from 'react';

/**
 * Measures an element's width and keeps it up to date — charts draw at the real pixel
 * width instead of scaling a fixed viewBox, so labels stay readable on phones.
 * Attach the returned `ref` to the element to measure.
 */
export function useElementWidth<T extends HTMLElement>() {
  const [width, setWidth] = useState(0);

  const ref = useCallback((node: T | null) => {
    if (!node) return;
    setWidth(node.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}
