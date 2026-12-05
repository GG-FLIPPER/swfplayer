# SWF Player

A lightweight browser-based SWF player powered by [Ruffle](https://ruffle.rs/). Choose or drop a `.swf` file to play it locally in your browser.

## Features

- Local file picker and drag-and-drop
- Play/pause, restart, volume, mute, and fullscreen controls
- Keyboard shortcuts: **Space** play/pause, **R** restart, **M** mute, **F** fullscreen
- Displays movie dimensions, frame rate, frame count, and SWF version
- GitHub Pages deployment through GitHub Actions

Files are read in your browser and are not uploaded to a server. Ruffle is loaded from the official `@ruffle-rs/ruffle` package on unpkg, so an internet connection is needed to start the player.

## Run locally

Serve this folder with any static web server, then open its local URL. For example:

```sh
python3 -m http.server 8000
```

## Deploy to GitHub Pages

Push to the `main` branch. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. The workflow publishes the site on each push.

## Playback notes

Ruffle supports a wide range of Flash content, but not every SWF feature is implemented. SWF files do not expose a universal playback timeline through Ruffle's browser API, so this player offers restart rather than seeking.
