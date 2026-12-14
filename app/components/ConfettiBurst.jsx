"use client";

import { useCallback, useEffect, useState } from "react";

const CONFETTI_STYLE = {
  position: "fixed",
  inset: 0,
  pointerEvents: "none",
  zIndex: 50,
};

export default function ConfettiBurst() {
  const [ConfettiComponent, setConfettiComponent] = useState(null);
  const [viewport, setViewport] = useState(null);
  const [isActive, setIsActive] = useState(true);

  const handleComplete = useCallback(() => {
    setIsActive(false);
  }, []);

  useEffect(() => {
    if (!isActive) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setIsActive(false);
      return;
    }

    let cancelled = false;
    let rafId = null;

    const updateViewport = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      setViewport((prev) =>
        prev && prev.width === width && prev.height === height
          ? prev
          : { width, height }
      );
    };

    const handleResize = () => {
      if (rafId !== null) {
        return;
      }

      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateViewport();
      });
    };

    updateViewport();
    window.addEventListener("resize", handleResize, { passive: true });

    import("react-confetti")
      .then((module) => {
        if (!cancelled && module?.default) {
          setConfettiComponent(() => module.default);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsActive(false);
        }
      });

    return () => {
      cancelled = true;
      window.removeEventListener("resize", handleResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [isActive]);

  if (!isActive || !viewport || !ConfettiComponent) {
    return null;
  }

  return (
    <ConfettiComponent
      width={viewport.width}
      height={viewport.height}
      numberOfPieces={250}
      recycle={false}
      onConfettiComplete={handleComplete}
      style={CONFETTI_STYLE}
    />
  );
}
