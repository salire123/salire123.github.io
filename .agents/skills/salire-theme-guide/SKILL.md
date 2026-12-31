---
name: salire-theme-guide
description: >-
  Applies the unified IBM Design Language (10-step Gray) × Endfield (#fffa00)
  visual design system for salire123.github.io. Activate whenever creating,
  editing, or restyling any page, blog view, or standalone /tools/ WebApp in
  salire123.github.io.
---

# Salire.stream Unified Theme Guide

Use this runbook whenever creating, editing, or restyling any page, blog view,
or standalone `/tools/{tool-name}/` WebApp in `salire123.github.io`.

## 1. Single-Theme Policy

- **One theme only**: IBM Design Language 10-step Gray family (`#000000`–`#ffffff`)
  paired with Endfield Signature Yellow (`#fffa00`, dim `#d9d500`).
- **Forbidden**: `#cbff40` (or `rgba(203, 255, 64, ...)`), multi-theme switchers,
  `<select id="themeSelect">`, or legacy alt themes (`ba-style`, `midnight`,
  `ocean`, `warm`, `endfield-light`, etc.).
- Main site sections alternate dark (`#000000`/`#161616`) and industrial light
  (`#f4f4f4`/`#ffffff`); standalone `/tools/` WebApps use the unified dark
  workspace theme (`data-theme="endfield-dark"`).

## 2. Required `<head>` Setup for Standalone Tools

```html
<!DOCTYPE html>
<html lang="zh-Hant" data-lang="zh-Hant" data-theme="endfield-dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>TOOL-XX // Tool Title — Simon Li</title>
  <meta name="theme-color" content="#000000" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@300;400;500;600;700&family=Noto+Sans+TC:wght@400;500;700;900&display=swap" rel="stylesheet" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23141414'/%3E%3Cpolygon points='12,12 52,12 52,24 24,24 24,40 52,40 52,52 12,52' fill='%23fffa00'/%3E%3Crect x='36' y='28' width='16' height='8' fill='%23ffffff'/%3E%3C/svg%3E" />
  <link rel="stylesheet" href="/css/salire-theme.css?v=1" />
  <!-- Tool-local stylesheet ALWAYS loads AFTER salire-theme.css -->
  <link rel="stylesheet" href="/css/page-transition.css?v=2" />
  <script src="/js/page-transition.js?v=3"></script>
</head>
```

## 3. Shared Tokens, Geometry & Typography

Import `/css/salire-theme.css?v=1` before local styles instead of redeclaring
core colors:

- **Gray ramp**: `--ibm-black: #000000`, `--ibm-gray-100: #161616`,
  `--ibm-gray-90: #262626`, `--ibm-gray-80: #393939`, `--ibm-gray-70: #525252`,
  `--ibm-gray-60: #6f6f6f`, `--ibm-gray-50: #8d8d8d`, `--ibm-gray-30: #c6c6c6`,
  `--ibm-gray-20: #e0e0e0`, `--ibm-gray-10: #f4f4f4`, `--ibm-white: #ffffff`.
- **Accent & semantics**: `--ef-yellow` / `--accent: #fffa00`,
  `--accent-hover: #d9d500`, `--on-accent: #161616`, `--green: #42be65`,
  `--amber: #fffa00`, `--red: #fa4d56`, `--purple: #be95ff`, `--cyan: #33b1ff`.
- **Surfaces & hairlines**: `--bg-app: #000000`, `--bg-panel: #161616`,
  `--bg-elevated: #262626`, `--bg-hover: #393939`, `--bg-input: #0a0a0a`,
  `--border: #393939`, `--border-strong: #6f6f6f`, `--grid-line: rgba(255,255,255,0.032)`.
- **Fonts**: `--font-display` (`Chakra Petch`) for titles/headings,
  `--font-body` / `--font-sans` (`IBM Plex Sans` + `Noto Sans TC`) for prose/UI,
  `--font-mono` (`IBM Plex Mono`) for badges, controls, subtitles, and logs.
- **CJK optical scale**: `html[data-lang="zh-Hant"]` sets
  `--ibm-type-scale-factor: 0.95`. Keep `data-lang` updated on `<html>`.
- **Spacing**: Carbon 13-step scale `--cds-spacing-01` (2px) to
  `--cds-spacing-13` (160px).
- **Sharp geometry**: `--radius: 0px` across cards, panels, inputs, buttons,
  badges, and scrollbars. Use chamfered `clip-path` only on primary `#fffa00`
  CTAs (with `border: none`).
- **Scrollbars & selection**: Provided by `salire-theme.css` (`6px`, `#000000`
  track, `#525252` thumb, `#fffa00` hover; `::selection` `#fffa00` / `#161616`).
  Do not add destructive global resets that break third-party libraries (e.g.
  Leaflet).

## 4. 48px Pure-Black IBM UI Shell Topbar

- `height: 48px; min-height: 48px; background: #000000; border-bottom: 1px solid #393939; box-shadow: inset 0 -1px 0 rgba(255, 250, 0, 0.35);`
- **Left**: flush Back to `/tools/` link (with IBM `arrow-left` SVG + inner
  `<span>`), solid `#fffa00` / `#161616` `TOOL-XX` monospace badge,
  `Chakra Petch` title, optional `IBM Plex Mono` subtitle (hide subtitle on
  narrow mobile widths).
- **Right**: tool actions (if any) and flush `繁中 / EN` bilingual toggle button
  (with IBM `translate` SVG and `.lang-chip[data-lang-opt]` spans).

## 5. Monochrome SVG Icons (Zero UI Emojis)

- Use official Apache-2.0 **IBM Carbon 32×32** monochrome SVGs
  (`viewBox="0 0 32 32"`, `fill="currentColor"`, `aria-hidden="true"`,
  `focusable="false"`, classes `.ibm-icon` + `.ibm-icon--14/16/20/24`).
- Do **not** use UI emojis or raw arrow glyphs (`←`, `↗`, `📂`, `⚡`, `🔍`, `✕`,
  `⚠`, `⚙`, `📄`).
- **Critical**: Never put `data-i18n` on an element that also contains an
  `<svg>` child—`el.textContent = ...` will wipe the icon. Always place
  `data-i18n` (or JS text `id`) on an inner `<span>`.

## 6. Bilingual Synchronization

- Persist language under `localStorage` key `simon_portfolio_lang` (`"zh-Hant"`
  or `"en"`).
- Always sync both `document.documentElement.lang` and
  `document.documentElement.setAttribute("data-lang", lang)` so the CJK 95%
  optical scale updates properly.
- Invoke `window.EFPageTransition.switchLang(nextLang, applyFn, triggerEl)` when
  present, falling back to `applyFn()`.

## 7. Registering a New `/tools/{tool-name}/` WebApp

1. Place standalone app files under `tools/{tool-name}/`.
2. Add an entry (`id`, `code`, `status`, `url`, `tags`, bilingual `title` &
   `desc`) to `tools/tools.json`.
3. Add an IBM Carbon 32×32 SVG path in `js/icons.js` if a new icon is needed.
4. Map `"tool-name": "<icon-key>"` in `TOOL_ICONS` inside
   `renderToolsSection()` in `js/main.js`.
5. Bump `?v=` query strings for edited `icons.js` / `main.js` in `index.html`,
   `blog/index.html`, and `tools/index.html` (and local assets in the tool).

## 8. Verification Checklist

- [ ] `0` occurrences of `#themeSelect` or `#cbff40` / `rgba(203, 255, 64`
- [ ] `0` UI emojis or raw arrow glyphs (`←`, `↗`, etc.)
- [ ] Every `[data-i18n]` element has no child `<svg>`
- [ ] Topbar is `48px` tall (desktop), `#000000` background, `#fffa00` accent
- [ ] `0` JS syntax errors (`node --check`), `0` console errors, `0` failed HTTP
      requests
- [ ] `0` horizontal overflow at `1440px`, `390px`, and `360px` viewports
- [ ] Bilingual toggle switches text and `data-lang` cleanly while preserving
      all SVG icons
