# Snake Game

A polished Snake game built with HTML5 Canvas. Features smooth rendering, a bonus food system, increasing difficulty, and persistent high scores.

![Snake Game Screenshot](screenshot.png)

## Features

- **Smooth canvas rendering** at 60fps with rounded segments
- **Animated snake eyes** that follow the direction of movement
- **Glowing food** with a pulsing animation
- **Bonus food** (gold) spawns randomly — eat it fast before it disappears
- **Progressive difficulty** — speed and points increase every level
- **High score** saved locally in the browser (localStorage)
- **Pause/resume** with the P key
- **Clean dark UI** with score, best score, and level display

## Controls

| Key | Action |
|-----|--------|
| Arrow Keys / WASD | Move the snake |
| P | Pause / Resume |

## Scoring

| Action | Points |
|--------|--------|
| Eat food | Level × 10 |
| Eat bonus food | Level × 30 |

Level increases every 50 points. The snake speeds up with each level.

## How to Run

No installation needed.

1. Clone or download this repository
2. Open `index.html` in any modern browser

Or serve locally:
```bash
python -m http.server 3000
```

## Tech Stack

- HTML5 Canvas
- CSS3
- Vanilla JavaScript

## Topics

`javascript` `snake-game` `html5-canvas` `game` `web-game` `css`
