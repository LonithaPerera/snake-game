# Snake Game

A polished Snake game built with HTML5 Canvas. Smooth rendering, power-ups, a top 5 leaderboard, wrap-around walls, and full mobile touch support.

![Snake Game Screenshot](screenshot.png)

## Features

- **Smooth canvas rendering** — rounded segments with animated eyes that follow direction
- **3 power-ups** — ❄️ Slow (reduces speed), 🛡️ Shield (absorbs one collision), ⚡ 2× Score multiplier
- **Top 5 leaderboard** — enter your initials on a qualifying score, persisted in localStorage
- **Wrap-around walls** — toggle to let the snake exit one side and enter the other
- **Bonus food** — gold food spawns randomly, disappears if not eaten in time
- **Progressive difficulty** — speed increases every level
- **Touch controls** — swipe gestures on mobile + on-screen D-pad
- **Pause** with the P key

## Controls

| Input | Action |
|-------|--------|
| Arrow Keys / WASD | Move |
| P | Pause / Resume |
| Swipe | Move (mobile) |

## Scoring

| Action | Points |
|--------|--------|
| Eat food | Level × 10 |
| Eat bonus food | Level × 30 |
| 2× multiplier active | Double all points |

## How to Run

No installation needed.

1. Clone this repository
2. Open `index.html` in any modern browser

```bash
git clone https://github.com/LonithaPerera/snake-game
cd snake-game
# open index.html in your browser
```

## Tech Stack

- HTML5 Canvas
- CSS3
- Vanilla JavaScript

## Topics

`javascript` `snake-game` `html5-canvas` `game` `web-game` `mobile` `css`
