// How long a page or a card takes to leave, as in styles.css. Nothing moves for
// people who turned animations off on their device.
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const LEAVE_MS = () => (still() ? 0 : 320);
export const PAGE_MS = () => (still() ? 0 : 180);
