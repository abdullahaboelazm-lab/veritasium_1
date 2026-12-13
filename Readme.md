# Veritasium Fan Hub (An Element of Truth)

I built this interactive website as a tribute to Derek Muller's **Veritasium** YouTube channel. The goal was to make a fun, all-ages science playground where you don't just read about weird physics—you actually mess with the controls and see it happen yourself.

Everything runs on plain HTML, CSS, and JavaScript. No frameworks, no npm install, and no server needed.

## What's Inside

- **Age & Depth Switcher:** There's a toggle at the top of the page for **Kid**, **Science Fan**, and **Deep Physics** modes. Flipping it rewrites the explanations across the site—from simple analogies to actual equations and vectors—so anyone can enjoy it.
- **Interactive Hero & 3D `Ve` Tile:** The background has a particle field that reacts to your mouse, alongside a 3D `Ve` periodic table card (atomic number *i*, mass `42.0`). Move your cursor to tilt it, or click it to flip it over for some channel lore.
- **Three Playable Physics Labs:**
  1. **Magnus Dam Drop:** Drop a basketball off the 126.5 m Gordon Dam, crank up the backspin (up to 1500 RPM), add crosswind, toggle force arrows, and watch it curve in slow motion.
  2. **Downwind Faster Than The Wind:** Test out the famous Blackbird wind cart. Tweak the tailwind and propeller pitch to see if you can pass wind speed and win the $10,000 bet.
  3. **Falling Slinky Paradox:** Drop a Slinky in super slow-mo (`0.18x`) and watch the bottom coil hang in mid-air while the center of mass drops at normal gravity.
- **Misconception Quiz:** Five classic Veritasium brain teasers (like why metal feels colder than wood, or how fast electricity lights up a bulb with 300,000 km of wire). After each guess, you see how many people on the street got tricked too, plus an explanation matched to your current depth mode.
- **Episode Explorer & Watchlist:** Browse 10 classic Veritasium episodes with custom SVG artwork, search by keyword, filter by topic, and save videos to a slide-out Watchlist with quick links to find them on YouTube.
- **Light/Dark Mode & Saved State:** Your theme, depth mode, and Watchlist are saved automatically in your browser's `localStorage`.

## Edits Made

- **Typography:** Switched the site font to **Space Grotesk**.
- **Color Palette:** Changed the accent colors to **emerald and teal**.
- **Hero Headline:** Updated the main headline copy to *"Think Like a Physicist. Break Your Intuition."*
- **3D `Ve` Tile Styling:** Restyled the 3D periodic table card with a **deep cosmic purple** gradient.
- **Card Styling:** Adjusted the custom card border-radius for softer, more rounded corners (`24px`).

## New Features Added

- **Surprise Me Episode Picker:** Added a button in the Episode Explorer that selects a random episode and filters directly to it.
- **Copy My Score Button:** Added a button on the quiz results screen to copy your final Truth Score and rank to the clipboard in one click.
- **Mind-Bending Science Facts Generator:** Added a dedicated section above the footer (with a link in the navigation bar) that lets users click through surprising science facts.

## Files

```text
├── index.html   # Page layout, labs, quiz, episode grid, and watchlist drawer
├── styles.css   # Light/dark themes, responsive grid, and 3D card styling
├── script.js    # Canvas physics simulations, quiz engine, and localStorage logic
└── README.md    # You are here