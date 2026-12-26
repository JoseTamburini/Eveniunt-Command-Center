// The eight-character section mock-ups (owner rulings Q2 as amended and Q9 A): Mounts with eight characters.
import { sectionBody } from './pages-section.mjs';
import { namesFor } from './parts.mjs';

const names = namesFor(8);
const page = (file, name, title, pressed) => ({ file, name, title, chars: 8, pressed, huge: 'pct', current: 'Collections', nav: '', body: sectionBody({ names, pressed }) });
export const PAGES = [
  page('section-8.html', 'section-8', 'Mounts, eight characters', 0),
  page('section-8-mid.html', 'section-8-mid', 'Mounts, eight characters, middle widths', 0),
  page('section-8-phone.html', 'section-8-phone', 'Mounts, eight characters, phone', 2),
];
