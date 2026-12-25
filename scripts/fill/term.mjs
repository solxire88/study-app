// Terminal helpers for `npm run fill`: ANSI styles, line painting, key decoding. Zero dependencies.
const color = !process.env.NO_COLOR;
const c = (code) => (color ? code : "");
export const S = {
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  inv: "\x1b[7m",
  red: c("\x1b[31m"),
  green: c("\x1b[32m"),
  yellow: c("\x1b[33m"),
  blue: c("\x1b[34m"),
  accent: c("\x1b[1;35m"),
  rst: "\x1b[0m",
};
export const t = (text, style = "") => ({ text, style });
export const L = (...segs) => segs.map((s) => (typeof s === "string" ? t(s) : s));
export const ok = (s) => t(s, S.green);
export const bad = (s) => t(s, S.red);
export const warn = (s) => t(s, S.yellow);
export const dim = (s) => t(s, S.dim);
export const bold = (s) => t(s, S.bold);
export const accent = (s) => t(s, S.accent);

// A line is an array of {text, style}. Paint truncates by plain length, so no ANSI is ever measured.
export function paint(segs, w) {
  let out = "";
  let used = 0;
  for (const s of segs) {
    if (used >= w) break;
    const txt = s.text.slice(0, w - used);
    out += s.style ? s.style + txt + S.rst : txt;
    used += txt.length;
  }
  return out + " ".repeat(Math.max(0, w - used));
}
export const rule = (w) => paint([dim("-".repeat(w))], w);
export function bar(frac, width) {
  const n = Math.max(0, Math.min(width, Math.round(frac * width)));
  return "[" + "=".repeat(n) + ".".repeat(width - n) + "]";
}
export function wrap(text, width) {
  const out = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if ((line + " " + word).trim().length > width) {
      out.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) out.push(line);
  return out;
}
export function mmss(sec) {
  const m = Math.floor(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m >= 1 ? `${m} min` : `${sec} s`;
}

export const KEYMAP = { "\x1b[A": "up", "\x1b[B": "down", "\x1b[C": "right", "\x1b[D": "left", "\x1bOA": "up", "\x1bOB": "down", "\x1bOC": "right", "\x1bOD": "left", "\r": "enter", "\n": "enter", "\t": "tab", "\x7f": "backspace", "\b": "backspace", "\x1b": "esc", "\x1b[Z": "left" };

// Feeds raw stdin chunks, calls onKey(name) for keys and onPaste(text) for bracketed pastes.
export function makeDecoder(onKey, onPaste) {
  let pasting = false;
  let pasteBuf = "";
  return (chunk) => {
    let d = chunk;
    while (d.length) {
      if (pasting) {
        const end = d.indexOf("\x1b[201~");
        if (end < 0) {
          pasteBuf += d;
          return;
        }
        pasteBuf += d.slice(0, end);
        pasting = false;
        onPaste(pasteBuf);
        pasteBuf = "";
        d = d.slice(end + 6);
        continue;
      }
      const start = d.indexOf("\x1b[200~");
      if (start === 0) {
        pasting = true;
        pasteBuf = "";
        d = d.slice(6);
        continue;
      }
      if (KEYMAP[d]) return onKey(KEYMAP[d]);
      if (d.startsWith("\x1b")) return; // other escape sequences are ignored
      const upto = start > 0 ? start : d.length;
      for (const ch of d.slice(0, upto)) onKey(KEYMAP[ch] ?? ch);
      d = d.slice(upto);
    }
  };
}
