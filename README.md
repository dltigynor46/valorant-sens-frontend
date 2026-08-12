# Valorant Sensitivity Calculator

A lightweight, privacy-friendly calculator for understanding Valorant mouse settings. It runs entirely in the browser and does not require a backend for its core features.

## What it does

- Calculates **eDPI** (`DPI × in-game sensitivity`).
- Calculates approximate **cm/360**, the physical mouse travel required for one 360° turn.
- Shows a clearly labelled ±20% **trial range** around the current sensitivity. This is for experimentation, not a claim of a “perfect” setting.
- Stores the latest 10 calculations **only in the current browser**.
- Generates shareable links with DPI and sensitivity encoded in the URL.
- Displays a small set of example pro settings for comparison only.

## How calculations work

The calculator uses the following constants and formulae:

```text
eDPI = DPI × sensitivity
cm/360 = (360 / (eDPI × 0.07)) × 2.54
```

For example, `1600 DPI` and `0.125` sensitivity produces:

```text
eDPI:   200.00
cm/360: 65.31 cm
```

The trial range is calculated as 80%, 100%, and 120% of the entered sensitivity. It is a starting point for controlled practice, not a personalised or scientifically validated recommendation.

## Run locally

No build step is required.

1. Clone or download this repository.
2. Open `index.html` in a modern browser, or serve the directory with any static web server.
3. Enter your DPI and Valorant sensitivity, then select **Calculate settings**.

## Deploy

The project can be hosted on any static host, including GitHub Pages, Vercel, or Netlify. Because calculations and history are browser-local, no API key, database, or server environment variable is required.

## Product boundaries

This repository intentionally does not include advertising, affiliate, or support-link placeholders. Add monetisation only after a real destination, disclosure copy, and useful recommendation criteria are ready.

## Development notes

The current MVP is static-first. A separate FastAPI backend repository exists for future server-side capabilities, but the calculator UI does not depend on it.
