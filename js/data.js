// All project content: chapters, home types, prices, pins and rooms.
// Everything here is sample data for a concept. Pin positions are percentages of img/map.
// The journey, in order. Each stop is a still; `clip` is the shot that flies there from the stop before.
// dot: where the visitor stands on the floor plan. day: the room also has a daytime still.
export const STOPS = [
  { id: 'arrive', still: 'arrive', name: 'Arrival', title: 'Maray', text: 'Forty-two homes around one lake, inside a golf course in Dubai.' },
  { id: 'lake', still: 'lake', clip: 'lake', name: 'The lake', title: 'The lake comes first', text: 'Fourteen villas stand at the water, each with a pool terrace facing it.' },
  { id: 'golf', still: 'golf', clip: 'golf', name: 'The course', title: 'Play to an island', text: 'The signature par 3 sits out on the lake. The fairways wrap around every home.' },
  { id: 'club', still: 'club', clip: 'club', name: 'The clubhouse', title: 'Evenings by the water', text: 'Dining, a pool and a pier, a short walk from every front door.' },
  { id: 'home', still: 'home', clip: 'home', name: 'The villa', title: 'The door is open', text: 'A five-bedroom lake villa. Keep scrolling and walk in.', dot: [54, 112] },
  { id: 'hall', still: 'hall-dark', clip: 'enter', name: 'Entrance', title: 'Entrance', text: 'You see the lake from the front door.', dot: [54, 78], day: 'hall-light', up: true },
  { id: 'living', still: 'living-dark', clip: 'living', name: 'Living room', title: 'Living room', text: 'Green marble on one side, a full wall of glass on the other.', dot: [33, 38], day: 'living-light' },
  { id: 'kitchen', still: 'kitchen-dark', clip: 'kitchen', name: 'Kitchen', title: 'Kitchen', text: 'A marble island for four, looking out to the pool.', dot: [80, 38], day: 'kitchen-light' },
  { id: 'terrace', still: 'terrace-dark', clip: 'terrace', name: 'Terrace', title: 'Terrace', text: 'Your pool, then the lake.', dot: [62, 10], day: 'terrace-light', end: true },
];
// upstairs is a side trip from the entrance
export const UPSTAIRS = { id: 'bedroom', still: 'bedroom-dark', clip: 'bedroom', name: 'Main bedroom', title: 'Main bedroom', text: 'Upstairs, facing the water.', dot: [35, 38], day: 'bedroom-light', side: true };

export const TYPES = {
  villa: { name: 'Lake villa', plural: 'Lake villas', beds: 5, baths: 6, area: '5,920', price: 11.8, view: 'Lake', img: 'villa',
    text: 'Two floors facing the lake, with a pool terrace, a study and a carport for two.' },
  twin: { name: 'Fairway twin', plural: 'Fairway twins', beds: 4, baths: 5, area: '3,650', price: 6.4, view: 'Golf course', img: 'twin',
    text: 'A pair of homes with gardens that open to the course.' },
  town: { name: 'Garden townhouse', plural: 'Townhouses', beds: 3, baths: 4, area: '2,380', price: 3.9, view: 'Golf course', img: 'town',
    text: 'Three floors with a front garden and a roof terrace over the course.' },
};
export const STATUS = { open: 'Available', held: 'Reserved', sold: 'Sold' };
const SOLD = [3, 9, 12, 18, 21, 27, 33, 38], HELD = [5, 16, 24, 30, 41];

// number, type, x %, y %
const PINS = [
  [1, 'villa', 31.12, 74.68], [2, 'villa', 22, 65.29], [3, 'villa', 18.13, 52.97], [4, 'villa', 18.8, 40.56], [5, 'villa', 24.08, 28.8], [6, 'villa', 33.68, 21.03],
  [7, 'villa', 44.83, 18.95], [8, 'villa', 54.49, 21.19], [9, 'villa', 61.54, 24.48], [10, 'villa', 68.85, 28.07], [11, 'villa', 78.04, 35.36], [12, 'villa', 84.3, 50.92],
  [13, 'villa', 79.24, 66.95], [14, 'villa', 67.67, 75.27], [15, 'town', 28.38, 93.02], [16, 'town', 30.03, 93.76], [17, 'town', 31.7, 94.49], [18, 'town', 33.38, 95.24],
  [19, 'twin', 11.11, 72.05], [20, 'twin', 12.22, 74.91], [21, 'twin', 9.34, 43.55], [22, 'twin', 8.85, 46.44], [23, 'town', 22.91, 18.05], [24, 'town', 21.89, 19.06],
  [25, 'town', 20.85, 20.09], [26, 'town', 19.8, 21.13], [27, 'twin', 42.87, 10.29], [28, 'twin', 41.16, 10.4], [29, 'twin', 59.69, 14.02], [30, 'twin', 58.01, 13.31],
  [31, 'town', 70.91, 18.91], [32, 'town', 69.73, 18.35], [33, 'town', 68.56, 17.8], [34, 'town', 67.39, 17.24], [35, 'twin', 87.64, 34.44], [36, 'twin', 86.2, 32.23],
  [37, 'twin', 89, 77.78], [38, 'twin', 90.38, 75.18], [39, 'town', 64.29, 95.33], [40, 'town', 66.01, 94.78], [41, 'town', 67.72, 94.24], [42, 'town', 69.43, 93.7],
];
export const HOMES = PINS.map(([n, type, x, y]) => ({
  n, type, x, y,
  status: SOLD.includes(n) ? 'sold' : HELD.includes(n) ? 'held' : 'open',
  price: TYPES[type].price + ((n * 7) % 5) * 0.1,
}));
// attached homes share one pin until the map is zoomed in
export const ROWS = [[15, 18], [19, 20], [21, 22], [23, 26], [27, 28], [29, 30], [31, 34], [35, 36], [37, 38], [39, 42]];
