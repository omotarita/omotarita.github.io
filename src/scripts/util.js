export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const DRUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const DRUM_NUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; // used only when a digit is involved
