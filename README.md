# Maray

A cinematic concept website for a fictional lake and golf community in Dubai: one unbroken camera shot, driven by scrolling, from the air to the terrace of a villa, and an aerial map of 42 homes.

Homes, prices and availability are sample data. The booking form is a demo and sends nothing.

## Run it

Plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```bash
python3 -m http.server 8000
```

## Where things are

- `js/data.js`: stops of the journey, home types, prices, availability and map pins
- `js/app.js`: scroll camera, captions, floor plan, map and booking
- `js/reel.js`: draws the picture; scroll position picks the video frame, and each stop resolves into a still with depth
- `js/frames.js`: decodes video frames ahead of the camera; the camera never moves faster than frames are ready
- `js/warps.js`: evens out the camera speed in each shot
- `img/`: stills (`-s` is the small version, `d-` is a depth map)
- `video/`: shots encoded for scrubbing (`-p` is the portrait crop for phones)
- `blueprint/`: the 3D model used to plan camera angles and depth; the site does not load it
