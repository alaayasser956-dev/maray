// All project content lives here: home types, prices, chapters and tour stops.
// Everything is sample data for a concept.
export const TYPES = {
  villa: {
    name: 'Lake villa', beds: 5, baths: 6, area: 5920, plot: 7800, price: 11800000, enter: true,
    line: 'On the water, with a pool terrace facing the lake.',
    plan: [['Living', 0, 0, 11, 8], ['Kitchen', 11, 0, 5, 8], ['Guest', 0, 8, 6, 6], ['Hall', 6, 8, 5, 6], ['Study', 11, 8, 5, 6]],
    size: [16, 14],
  },
  twin: {
    name: 'Fairway twin', beds: 4, baths: 5, area: 3650, plot: 3900, price: 6400000,
    line: 'A pair of homes with gardens opening to the course.',
    plan: [['Living', 0, 0, 10.5, 6.5], ['Kitchen', 0, 6.5, 5, 6.5], ['Hall', 5, 6.5, 5.5, 6.5]],
    size: [10.5, 13],
  },
  town: {
    name: 'Garden townhouse', beds: 3, baths: 4, area: 2380, plot: 2100, price: 3900000,
    line: 'Three floors of light, one lane from the first tee.',
    plan: [['Living', 0, 0, 7.2, 6], ['Kitchen', 0, 6, 3.6, 6], ['Hall', 3.6, 6, 3.6, 6]],
    size: [7.2, 12],
  },
};
export const STATUS = { open: 'Available', held: 'Reserved', sold: 'Sold' };
const SOLD = [3, 9, 12, 18, 21, 27, 33, 38], HELD = [5, 16, 24, 30, 41];
export const statusOf = (n) => (SOLD.includes(n) ? 'sold' : HELD.includes(n) ? 'held' : 'open');
export const aed = (n) => 'AED ' + (n / 1e6).toFixed(2).replace(/0$/, '') + 'M';

// time: 0 = clear day, 1 = golden hour, 2 = blue evening
export const CHAPTERS = [
  { id: 'arrive', time: 0.55, focus: 0.5 },
  { id: 'lake', time: 0.3, focus: 0.5 },
  { id: 'golf', time: 0.15, focus: 0.55 },
  { id: 'club', time: 1.45, focus: 0.5 },
  { id: 'home', time: 1.75, focus: 0.5 },
];

export const STOPS = [
  { id: 'hall', name: 'Entrance' },
  { id: 'living', name: 'Living room' },
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'bedroom', name: 'Main bedroom' },
  { id: 'terrace', name: 'Terrace' },
];
