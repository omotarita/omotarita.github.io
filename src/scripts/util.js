export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const DRUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
