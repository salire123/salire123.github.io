/**
 * Lightweight, XSS-safe Markdown renderer with relative asset base-path resolution.
 * Automatically rewrites relative image/link paths (e.g., img/diagram.png or ./img/a.png)
 * against the post folder (e.g., blog/{slug}/).
 */
window.MarkdownRenderer = (function () {
  "use strict";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function resolveUrl(rawUrl, basePath) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return "#";
    // Disallow javascript: / vbscript: / data:text/html
    if (/^(javascript|vbscript):/i.test(trimmed)) return "#";
    if (/^(https?:|mailto:|tel:|#|\/|data:image\/)/i.test(trimmed)) {
      return trimmed;
    }
    const cleanBase = basePath ? basePath.replace(/\/+$/, "") + "/" : "";
    const cleanPath = trimmed.replace(/^\.\//, "");
    return cleanBase + cleanPath;
  }

  function renderInline(text, basePath) {
    const codeTokens = [];
    let out = String(text);

    // Protect inline code spans first
    out = out.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code>${escapeHtml(code)}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    out = escapeHtml(out);

    // Images: ![alt](src)
    out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, src, title) => {
      const url = escapeHtml(resolveUrl(src, basePath));
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
      return `<figure class="md-figure"><img src="${url}" alt="${alt}" loading="lazy"${titleAttr} />${
        alt ? `<figcaption>${alt}</figcaption>` : ""
      }</figure>`;
    });

    // Links: [label](href)
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const url = escapeHtml(resolveUrl(href, basePath));
      const external = /^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${url}"${external}>${label}</a>`;
    });

    // Bold + Italic, Bold, Italic, Strikethrough
    out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");

    // Restore inline code
    out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || "");
    return out;
  }

  function splitTableRow(line) {
    return line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());
  }

  function isTableSeparator(line) {
    return /^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line.trim());
  }

  function render(markdown, basePath) {
    const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
    const html = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Blank line
      if (!line.trim()) {
        i++;
        continue;
      }

      // Fenced code block
      const fenceMatch = line.match(/^```([\w-]*)\s*$/);
      if (fenceMatch) {
        const lang = fenceMatch[1] || "text";
        const codeLines = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // skip closing fence
        html.push(
          `<div class="md-code-block"><div class="md-code-head"><span>${escapeHtml(
            lang.toUpperCase()
          )}</span></div><pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre></div>`
        );
        continue;
      }

      // Headings
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        html.push(`<h${level}>${renderInline(headingMatch[2].trim(), basePath)}</h${level}>`);
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim())) {
        html.push("<hr />");
        i++;
        continue;
      }

      // Blockquote
      if (/^>\s?/.test(line)) {
        const quoteLines = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^>\s?/, ""));
          i++;
        }
        html.push(
          `<blockquote>${quoteLines.map((l) => renderInline(l, basePath)).join("<br />")}</blockquote>`
        );
        continue;
      }

      // Markdown table
      if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = splitTableRow(line);
        i += 2; // skip header + separator
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        html.push(
          `<div class="md-table-wrap"><table><thead><tr>${headers
            .map((h) => `<th>${renderInline(h, basePath)}</th>`)
            .join("")}</tr></thead><tbody>${rows
            .map(
              (r) =>
                `<tr>${r.map((cell) => `<td>${renderInline(cell, basePath)}</td>`).join("")}</tr>`
            )
            .join("")}</tbody></table></div>`
        );
        continue;
      }

      // Unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
          i++;
        }
        html.push(`<ul>${items.map((it) => `<li>${renderInline(it, basePath)}</li>`).join("")}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
          i++;
        }
        html.push(`<ol>${items.map((it) => `<li>${renderInline(it, basePath)}</li>`).join("")}</ol>`);
        continue;
      }

      // Paragraph (accumulate consecutive plain lines)
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(```|#{1,6}\s|>\s?|\s*[-*+]\s+|\s*\d+\.\s+|(\*{3,}|-{3,}|_{3,})\s*$)/.test(lines[i]) &&
        !(lines[i].includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      const joined = paraLines.join(" ");
      // If paragraph consists solely of an image, avoid wrapping figure in <p>
      if (/^!\[[^\]]*\]\([^)]+\)$/.test(joined)) {
        html.push(renderInline(joined, basePath));
      } else {
        html.push(`<p>${renderInline(joined, basePath)}</p>`);
      }
    }

    return html.join("\n");
  }

  return { render };
})();
