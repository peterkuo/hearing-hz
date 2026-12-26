# Hearing Hz Test

**Hearing Hz Test** is a free, private, offline-first pure-tone hearing frequency and ear-age check that runs entirely in your browser via the Web Audio API — no account, no ads, and no uploads.

- **Planned live URL:** `https://peterkuo.github.io/hearing-hz/` *(pending initial GitHub Pages publication)*
- **Source repository:** `hearing-hz` (MIT License)
- **Author:** TaiOne *(pen name that sounds like Taiwan — if these little tools make your day easier, I hope they bring Taiwan a little closer to your heart.)*
- **Directory:** [webApps](https://peterkuo.github.io/webApps/)

## What It Does

- **20 Hz – 20 kHz Pure-Tone Sweep & Ear Age Estimate:** Play continuous sine waves across the full audible range, switch between Both / Left / Right channels, run directional log sweeps (`20k → 20 Hz`, `20 → 20k Hz`, or quick `8k → 20k Hz`), and tap once to log your hearing limit and estimated ear-age band.
- **Left / Right Ear Threshold Check & Simple Audiogram:** Guided 7-frequency (`250 Hz – 12 kHz`) binary-search check per ear using soft pulsed tones and a `1 kHz` reference tone, plotted live on an interactive SVG audiogram. Tap any plotted point to inspect and replay it.
- **Sample Profile Out of the Box:** Opens with a clearly labeled sample profile so you can inspect the audiogram, age bands, and share/export flows right away before running a live test.
- **Local Records & JSON Backup:** All measurements stay strictly in `localStorage` on your device. Export/import JSON backups, copy a clean text summary, or download a PNG summary card.
- **18 Languages & Offline HTML:** Supports 18 UI languages (including Arabic RTL) and downloads as a single self-contained offline HTML file (`Ctrl+S` / `⌘S` or via Help `?`).

## Important Safety & Medical Disclaimer

For self-reference and audio curiosity only. **Not a medical device or clinical diagnosis.** Relative dB levels reflect device attenuation rather than medically calibrated dB HL. Results vary widely with headphone response, fit, device volume, and ambient noise. Always keep volume comfortable and consult an ENT specialist or audiologist if you have hearing concerns.

## Privacy & Analytics

- All audio synthesis and test history stay 100% on-device. Nothing is uploaded.
- Only when opened online at `https://peterkuo.github.io/hearing-hz/`, a privacy-friendly page-view ping is sent to `https://taione.goatcounter.com/count` with fixed path `/hearing-hz/` and no URL parameters, readings, or personal data. Local previews and downloaded offline HTML files send nothing.

## Install / Offline Use

- **iPhone / iPad (Safari):** Tap Share → Add to Home Screen → Add.
- **Android (Chrome):** Open `⋮` → Install or Add to Home screen.
- **Portable Single File:** Open `?` Help and tap **Download offline HTML** (or press `Ctrl+S` / `⌘S`). The downloaded HTML never auto-updates.

## Development

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## License

[MIT License](./LICENSE) © 2026 TaiOne.
