import { useEffect, useRef, useState } from "react";

/**
 * Tracks which child element of a scroll container is most visible,
 * so the feed can play exactly one video at a time (the one in view)
 * and pause all others — core to the Reels-style UX.
 *
 * Returns a ref to attach to the scroll container, plus the index
 * of the currently "active" (most visible) item.
 */
export function useActiveIndexObserver(itemCount) {
  const containerRef = useRef(null);
  const itemRefs = useRef([]);
  const [activeIndex, setActiveIndex] = useState(0);

  itemRefs.current = Array(itemCount)
    .fill(null)
    .map((_, i) => itemRefs.current[i] || null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the entry with the highest intersection ratio that's
        // crossing the visibility threshold — this is the video "in view".
        let bestEntry = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry) {
          const index = Number(bestEntry.target.dataset.index);
          setActiveIndex(index);
        }
      },
      {
        root: container,
        threshold: [0.6], // an item must be >60% visible to count as "active"
      }
    );

    itemRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [itemCount]);

  const setItemRef = (index) => (el) => {
    itemRefs.current[index] = el;
  };

  return { containerRef, setItemRef, activeIndex };
}
