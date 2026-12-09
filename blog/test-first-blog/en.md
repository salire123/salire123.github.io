# Test First Blog: Markdown & Image Pipeline Check

Welcome to **salire.stream/blog**! This is my first test post verifying Traditional Chinese / English switching, Markdown typography, and automatic image resolution from `./blog/test-first-blog/img/`.

![Test First Blog Banner](img/test-banner.svg)

## Verification Checklist

- **Bilingual Toggle**: Click `繁中 / EN` in the top bar to switch live between `en.md` and `zh.md`.
- **Self-Contained Images**: The banner above lives in `./blog/test-first-blog/img/test-banner.svg` and is referenced simply as `![Alt](img/test-banner.svg)`.
- **Code Blocks**: Clean dark terminal styling with horizontal scroll support.

```bash
# Publish a new blog post to GitHub Pages
git add blog/
git commit -m "Publish new blog post"
git push origin main
```

## Table Rendering Check

| Section | URL | Status |
| :--- | :--- | :--- |
| Main Portfolio | `https://salire.stream/` | Online |
| Blog Hub | `https://salire.stream/blog` | Online |
| WebApp Tools | `https://salire.stream/tools` | Online |

> Whenever you write a new article, simply duplicate this `test-first-blog` folder, update `zh.md`, `en.md`, and `img/`, and add one entry to `blog/posts.json`.
