# Maray

A cinematic concept website for a fictional lake and golf community in Dubai: a five-scene film, an aerial map of 42 homes, and a walk-through villa by day and evening.

Homes, prices and availability are sample data. The booking form is a demo and sends nothing.

## Run it

Plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```bash
python3 -m http.server 8000
```

## Where things are

- `js/data.js`: chapters, home types, prices, availability, map pins and rooms
- `js/app.js`: film, map, tour and booking
- `js/lens.js`: draws stills with depth
- `img/`, `video/`: images (`-s` is the small version, `d-` is a depth map) and clips
- `blueprint/`: the 3D model used to plan camera angles and depth; the site does not load it
