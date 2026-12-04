# Studs

A game about making games. You play a solo developer on a game platform like
Roblox: build small games, ship them, read the thumbs and reviews, ship
updates, and keep your players. Plays the same on phone and laptop.

Play: https://stewiefeh.github.io/studs/

## How it works

The simulation is modeled on how game discovery actually works on Roblox
(see the creator documentation on discovery and analytics):

- Ranking signals are per-player averages, never totals, so a small game with
  obsessed fans beats a big stale one.
- Play-through rate is the top signal; first-minute bounce is a negative one.
- Updates fire an explore wave of new players, and a well-engaged wave
  expands your distribution.
- The week has a rhythm: Saturday spikes, weekdays dip.
- A new game is graded against your personal best, and repeating the same
  genre and theme costs you points.

Reviews are generated from the exact numbers the simulation used, so every
complaint is something you can act on.

## Development

Plain HTML, CSS, and JavaScript. No build step. Open `index.html` or serve
the folder statically. The test harness lives at `tests.html`.

Saves are versioned in localStorage under `studs.save.v1`.
