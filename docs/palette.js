// Per-browser color and mode preferences.
(() => {
  const themes = {
    Newsprint: [],
    Porcelain: [
      "f3f6fd",
      "ffffff",
      "e0eafb",
      "17294e",
      "465970",
      "2155bc",
      "b7c7df",
      214,
    ],
    Sage: [
      "edf1e5",
      "f7faef",
      "dce8d1",
      "18372d",
      "485c4c",
      "246542",
      "b0c2ad",
      126,
    ],
    Rose: [
      "fff3f0",
      "fffaf8",
      "f6dfdf",
      "42242a",
      "775158",
      "ac2450",
      "dbbfc2",
      -34,
    ],
  };
  const root = document.documentElement,
    key = "dev-colors-folio";
  const url = new URL(location.href);
  const picker = document.createElement("div");
  picker.className = "palette";
  picker.innerHTML = `<button class="togglePalette" title="Preview colors" aria-label="Preview colors" aria-expanded="false"><span></span></button>
    <div hidden><small>Preview colors</small>${Object.entries(themes)
      .map(
        ([name, t]) =>
          `<button data-theme="${name}"><i style="background:${t.length ? "linear-gradient(120deg,#" + t[0] + " 50%,#" + t[5] + " 50%)" : "conic-gradient(#e99567,#8cd4d2,#a690ff,#e99567)"}"></i>${name}</button>`,
      )
      .join(
        "",
      )}<a href="?${new URLSearchParams([...url.searchParams, ["clean", "1"]])}">Hide picker ↗</a></div>`;
  const panel = picker.querySelector("div"),
    toggle = picker.querySelector("button");
  function open(value) {
    panel.hidden = !value;
    toggle.setAttribute("aria-expanded", String(value));
  }
  const night = {
    Newsprint: [
      "191915",
      "21211d",
      "302f28",
      "f8f2df",
      "c5bfab",
      "ff8761",
      "4c493e",
    ],
    Porcelain: [
      "101829",
      "172238",
      "24344e",
      "edf4ff",
      "b5c7e3",
      "88b8ff",
      "354868",
    ],
    Sage: [
      "101e1a",
      "172a23",
      "253c33",
      "f2f5df",
      "b3cfbd",
      "8dddac",
      "405b50",
    ],
    Rose: [
      "22161b",
      "302027",
      "422c35",
      "fff1ef",
      "dfbbc2",
      "ff95b5",
      "65404b",
    ],
  };
  let dark = localStorage.getItem("folio-mode") === "dark";
  const mode = document.createElement("button");
  {
    mode.className = "modeSwitch";
    mode.onclick = () => {
      dark = !dark;
      localStorage.setItem("folio-mode", dark ? "dark" : "light");
      apply(localStorage.getItem(key));
    };
  }
  function apply(name) {
    if (!Object.hasOwn(themes, name)) name = Object.keys(themes)[0];
    const t = dark ? night[name] : themes[name];
    {
      root.dataset.mode = dark ? "dark" : "light";
      mode.title = dark ? "Use light mode" : "Use dark mode";
      mode.setAttribute("aria-label", mode.title);
      mode.innerHTML =
        '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        (dark
          ? '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
          : '<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>') +
        "</svg>";
    }
    ["bg", "panel", "surface", "ink", "dim", "accent", "line"].forEach((k, i) =>
      root.style.setProperty("--" + k, t[i] ? "#" + t[i] : ""),
    );
    root.style.setProperty("--hue", (themes[name][7] || 0) + "deg");
    picker
      .querySelectorAll("[data-theme]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(name === b.dataset.theme)),
      );
    localStorage.setItem(key, name);
  }
  apply(localStorage.getItem(key));
  document.addEventListener("DOMContentLoaded", mount);
  function mount() {
    $("header .links").prepend(mode);
    if (url.searchParams.has("clean")) {
      document.querySelectorAll('a[href^="?"],a[href="./"]').forEach((a) => {
        const link = new URL(a.href);
        link.searchParams.set("clean", "1");
        a.href = link;
      });
      return;
    }
    // Position beside the site navigation so it never covers results or dialogue controls.
    $("header .links").prepend(picker);
    toggle.onclick = () => open(panel.hidden);
    panel.onclick = (e) => {
      const b = e.target.closest("button");
      if (b) apply(b.dataset.theme);
    };
    document.addEventListener("pointerdown", (e) => {
      if (!picker.contains(e.target)) open(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") open(false);
    });
  }
})();
