export const motionAllowed = (): boolean => window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
