# Launching My Portfolio & Markdown Blog System

Welcome to my technical blog and field log! This blog runs purely on **GitHub Pages** with zero build steps and native support for **Traditional Chinese** and **English** Markdown articles.

![Blog Architecture](img/structure.svg)

## Folder Convention

Every post lives in its own self-contained folder so text and images stay cleanly organized:

```text
blog/
├── posts.json                 # Post manifest
└── {title}/                   # Unique folder (slug) per post
    ├── zh.md                  # Traditional Chinese content
    ├── en.md                  # English content
    └── img/                   # Images belonging to this post
        └── diagram.png
```

## How to Publish a New Post

1. Create a folder under `blog/`, e.g., `blog/azure-monitoring-guide/`.
2. Add `zh.md` and `en.md`, and place any images inside `blog/azure-monitoring-guide/img/`.
3. Reference images with clean relative paths — the reader resolves them automatically:

```markdown
![Monitoring Diagram](img/architecture.png)
```

4. Register the post metadata at the top of `blog/posts.json` and push to GitHub.

> Tip: Switching **繁中 / EN** in the navbar while reading an article instantly swaps between `zh.md` and `en.md`.
