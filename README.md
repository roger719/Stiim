# Stiim

A **Decky Loader** plugin for Steam Deck / SteamOS Big Picture that replaces the Home (`/library/home`) and Library (`/library`) screens with a customizable **Bento grid** launcher — complete with resizable tiles, folders, widgets, background music, SteamGridDB integration, and full controller navigation.

## Features

- **Customizable Bento Home Grid (`3×5` or `3×6`)**:
  - Pin only the games, Non-Steam apps, folders, and widgets you want.
  - Resize tiles freely (`1×1`, `2×1`, `1×2`, `2×2`, `3×2`, etc.) and move them across pages.
  - Automatic shape-based artwork selection (`Square` 1:1, `Hero + Logo` wide, `Grid` vertical).
- **Restyled Library**:
  - Vertical grid covers, smooth sliding category tabs (`L1`/`R1`), sorting (`L2`), hidden games & collections filter (`R2`), and Steam-style tilted mosaic collection cards.
- **SteamGridDB Integration**:
  - Built-in browser for **Square, Grid, Icon, Hero, and Logo** artwork (with configurable logo anchor position and batch auto-download for missing artwork).
- **Widgets & Folders**:
  - Clock, System (SSD / microSD / updates), Library Stats, Steam Achievements, Recent Games, Downloads, Calendar, Battery, Random Backlog, Most Played, Note, and Custom Image widgets.
  - Slideshow folders with custom colors and SteamOS virtual keyboard renaming.
- **Background Music Player**:
  - Play local tracks (`~/Music`, `~/Downloads`, `~/Desktop`, `~/homebrew/sounds`) or audio URLs, with Favorites (`Y`), Shuffle, auto-pause in game, and stick volume slider.
- **4 Themes & Bilingual UI (FR / EN)**:
  - `Light Bento`, `Stiim Dark`, `Wii U Light`, and `Stiim Neon`.
  - Switch between **Français** and **English** directly from the Decky Quick Access menu.

## Build from Source

```bash
pnpm install
pnpm run typecheck
pnpm run build
```

## Installation (Decky Loader)

Install `Stiim.zip` directly from **Decky Loader → Settings → Developer → Install Plugin from ZIP**, then restart Decky Loader.
