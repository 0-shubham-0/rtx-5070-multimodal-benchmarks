const definitions = {
  accuracy:
    "The percentage of questions answered correctly. Getting 8 out of 10 right means 80% accuracy. Missing answers count as wrong.",
  overall:
    "Accuracy is the percentage of answers that are correct. Knowledge and math count equally, so 80% on one and 60% on the other gives 70% overall.",
  median:
    "The middle answer time when you sort responses from fastest to slowest. Timing starts when the question is sent and includes reasoning until the last token.",
  time: "The average of the two tests’ median answer times. If the middle response takes 2 seconds on knowledge and 6 on math, this shows 4 seconds.",
  vram: "Memory on the graphics card. We measured how much free memory dropped when the model loaded. Larger models may also use system RAM.",
  file: "The model’s download size in gigabytes. The memory needed to run it can be different.",
  load: "How long it took to load the model before asking a question. We show the median of the recorded loads.",
  quant:
    "A quant is a way to store model weights using fewer bits. It usually makes the model smaller and can change its accuracy.",
  weights:
    "The numbers a model learns during training. They account for most of its download size.",
  bf16: "A format that stores each weight in 16 bits. We use this file as the size baseline for the smaller versions.",
  build:
    "One specific version of a model, including its size, compression format and any changes by its creator.",
  variant:
    "How this build differs from the original release. Community creators may change its training or how it responds to requests.",
  token:
    "A chunk of text the model processes. A token can be a whole word, part of a word or a punctuation mark.",
  context:
    "The amount of text the model can work with at once, including the prompt and its response.",
  log: "Equal distances represent equal ratios. The gap from 1 to 2 seconds is the same as the gap from 5 to 10.",
};
function helpAttributes(key) {
  return (
    'data-help="' +
    key +
    '" aria-description="' +
    Bench.esc(definitions[key]) +
    '"'
  );
}
function term(label, key) {
  return (
    '<button type="button" class="term" ' +
    helpAttributes(key) +
    ">" +
    Bench.esc(label) +
    "</button>"
  );
}
function metricTerm(label, single = false) {
  const key = {
    "Average accuracy": "overall",
    Accuracy: single ? "accuracy" : "overall",
    "Answer time": single ? "median" : "time",
    "Time per answer": "time",
    "VRAM used": "vram",
    "File size": "file",
    "Load time": "load",
    Quant: "quant",
    Variant: "variant",
  }[label];
  return key ? term(label, key) : Bench.esc(label);
}

(() => {
  // Re-evaluate reading order when filters or report contents replace terms.
  function markFirstTerms() {
    const seen = new Set();
    for (const el of document.querySelectorAll("[data-help]")) {
      const key = el.dataset.help === "overall" ? "accuracy" : el.dataset.help;
      const first = !seen.has(key) && !el.closest("[inert]") && el.getClientRects().length > 0;
      el.classList.toggle("firstTerm", first);
      if (first) seen.add(key);
    }
  }
  const changes = new MutationObserver(markFirstTerms);
  for (const root of document.querySelectorAll("main, article")) {
    changes.observe(root, { childList: true, subtree: true });
  }
  matchMedia("(max-width: 700px)").addEventListener("change", markFirstTerms);

  const tip = document.createElement("div");
  tip.className = "definition";
  tip.setAttribute("role", "tooltip");
  tip.setAttribute("popover", "manual");
  tip.hidden = true;
  let current, timer;
  function close() {
    clearTimeout(timer);
    if (!current) return;
    tip.hidePopover?.();
    tip.hidden = true;
    current = null;
  }
  function show(el) {
    clearTimeout(timer);
    if (el === current) return;
    close();
    current = el;
    // Keep definitions inside the active modal for keyboard and screen reader users.
    (el.closest("dialog") || document.body).append(tip);
    tip.textContent = definitions[el.dataset.help];
    tip.hidden = false;
    tip.showPopover?.();
    const r = el.getBoundingClientRect(),
      gap = 9;
    const x = Math.max(
      10,
      Math.min(
        r.left + (r.width - tip.offsetWidth) / 2,
        innerWidth - tip.offsetWidth - 10,
      ),
    );
    const y =
      r.top > tip.offsetHeight + gap + 10
        ? r.top - tip.offsetHeight - gap
        : r.bottom + gap;
    tip.style.left = x + "px";
    tip.style.top =
      Math.max(8, Math.min(y, innerHeight - tip.offsetHeight - 8)) + "px";
  }
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch") return;
    if (e.target === tip) clearTimeout(timer);
    const el = e.target.closest("[data-help]");
    if (el) show(el);
  });
  document.addEventListener("pointerout", (e) => {
    if (
      e.pointerType !== "touch" &&
      current &&
      (e.target === tip || current.contains(e.target))
    ) {
      clearTimeout(timer);
      timer = setTimeout(close, 180);
    }
  });
  document.addEventListener("focusin", (e) => {
    if (e.target.matches("[data-help]:focus-visible")) show(e.target);
  });
  document.addEventListener("focusout", (e) => {
    if (e.target === current) close();
  });
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (current && e.target !== tip && !current.contains(e.target)) close();
    },
    true,
  );
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-help]");
    if (!el) return;
    if (el.hasAttribute("data-sort")) {
      close();
      return;
    }
    if (el === current && e.detail > 0 && !matchMedia("(hover: hover)").matches)
      close();
    else show(el);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && current) {
      e.preventDefault();
      close();
    }
  });
  document.addEventListener("close", close, true);
  document.addEventListener("scroll", close, true);
  window.addEventListener("resize", close);
})();
