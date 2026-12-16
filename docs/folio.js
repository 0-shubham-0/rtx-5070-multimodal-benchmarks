// The Local Index keeps the chapter DOM mounted, including each chapter's controls.
const chapters = ["tiers", "family", "remixes", "rank", "plot", "compare"];
const preferences = new Map();
function activateChapter(k) {
  if (!k || k === view) return;
  preferences.set(view, { query, exactModel, family, suite, page });
  view = k;
  ({ query, exactModel, family, suite, page } = preferences.get(k) || {
    query: "",
    exactModel: null,
    family: "",
    suite: "",
    page: 0,
  });
}
function mountSearch(k) {
  const section = $("#" + k);
  const id = k + "-matches";
  section.insertAdjacentHTML("afterbegin",
    `<div class="search">${icon("search")}
      <input type="search" role="combobox" placeholder="Search models" autocomplete="off"
        aria-label="Search models in ${esc(views[k])}" aria-autocomplete="list"
        aria-controls="${id}" aria-expanded="false">
      <div class="matches" id="${id}" role="listbox" aria-label="Matching models" hidden></div>
    </div>`);
  const input = section.querySelector(".search input");
  const list = section.querySelector(".matches");
  let active = -1;
  function close() {
    active = -1;
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }
  function suggest() {
    activateChapter(k);
    close();
    if (!query.trim() || exactModel !== null) return;
    const matches = filtered().filter(m => !suite || tests[suite].has(m.key));
    if (!matches.length) return;
    list.innerHTML = matches.map(m =>
      `<div role="option" id="${id}-${m.id}" data-model="${m.id}" aria-selected="false">
        ${logo(m.family)}<span>${esc(m.label)}</span><small>${esc(m.quant)}</small>
      </div>`).join("");
    list.hidden = false;
    list.scrollTop = 0;
    input.setAttribute("aria-expanded", "true");
  }
  function update(model) {
    activateChapter(k);
    exactModel = model?.id ?? null;
    if (model) input.value = model.label;
    query = input.value;
    page = 0;
    render();
    suggest();
  }
  input.addEventListener("input", () => update());
  input.addEventListener("focus", suggest);
  input.addEventListener("blur", close);
  list.addEventListener("pointerdown", e => e.preventDefault());
  list.addEventListener("click", e => {
    const item = e.target.closest('[role="option"]');
    if (item) update(models[item.dataset.model]);
  });
  input.addEventListener("keydown", e => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (list.hidden) suggest();
      if (list.hidden) return;
      e.preventDefault();
      const items = list.children;
      if (active >= 0) items[active].setAttribute("aria-selected", "false");
      const step = e.key === "ArrowDown" ? 1 : -1;
      active = active < 0 ? (step > 0 ? 0 : items.length - 1)
        : (active + step + items.length) % items.length;
      const item = items[active];
      item.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", item.id);
      item.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else if (!list.hidden && (e.key === "Escape" || e.key === "Enter")) {
      e.preventDefault();
      if (e.key === "Enter" && active >= 0)
        update(models[list.children[active].dataset.model]);
      else close();
    }
  });
}
function mountIndex() {
  const initial = view;
  $("#tools").innerHTML =
    `<nav aria-label="Jump to section">${chapters.map((k, i) => `<a href="#${k}"><span>0${i + 1}</span>${views[k]}</a>`).join("")}<a href="#intro" aria-label="Back to top" title="Back to top">↑</a></nav>`;
  $("#content").innerHTML = chapters
    .map(
      (k) =>
        `<section id="${k}" class="chapter"><div class="chapterBody"></div></section>`,
    )
    .join("");
  for (const k of chapters) {
    activateChapter(k);
    render();
    if (["family", "rank", "plot", "tiers"].includes(k)) mountSearch(k);
  }
  // Select the chapter before the shared event handlers apply changes to its local filters.
  for (const type of ["click", "input", "change", "pointerdown"]) {
    document.addEventListener(
      type,
      (e) => activateChapter(e.target.closest(".chapter")?.id),
      true,
    );
  }
  const destination =
    initial === "compare" ? "compare" : location.hash.slice(1);
  if (chapters.includes(destination))
    requestAnimationFrame(() =>
      $("#" + destination).scrollIntoView({ behavior: "instant" }),
    );
  const sections = [...document.querySelectorAll(".chapter")];
  const links = [...document.querySelectorAll("#tools nav a")];
  const bar = $("#tools");
  const update = () => {
    const height = bar.offsetHeight;
    let current = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= height + innerHeight * 0.23)
        current = i;
    });
    const remaining = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= remaining - 4) current = sections.length - 1;
    links.forEach((a, i) => {
      if (i === current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    bar.style.setProperty(
      "--read",
      Math.min(1, scrollY / Math.max(1, remaining)),
    );
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
  if (reduced) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = entry.target;
        section.classList.add("arrived");
        observer.unobserve(section);
        animatePaper(section);
      }
    },
    { rootMargin: "0px 0px -5% 0px" },
  );
  sections.forEach((section) => observer.observe(section));
}
function animatePaper(section) {
  if (reduced) return;
  const reveal = (el, delay = 0, offset = 28) =>
    el.animate(
      [
        { opacity: 0, transform: `translateY(${offset}px)` },
        { opacity: 1, transform: "translateY(0)" },
      ],
      {
        duration: 680,
        delay,
        fill: "backwards",
        easing: "cubic-bezier(.18,.8,.22,1)",
      },
    );
  reveal(section.querySelector(".heading"));
  section
    .querySelectorAll(".tier,.branch,.row,.duel>div,.lineage,.delta,.plot")
    .forEach((el, i) => reveal(el, 80 + Math.min(i, 9) * 65));
  section.querySelectorAll(".tiles button").forEach((el, i) => {
    el.animate(
      [
        { opacity: 0, transform: "scale(.2) rotate(-22deg)" },
        { opacity: 1, transform: "none" },
      ],
      {
        duration: 390,
        delay: 140 + i * 9,
        fill: "backwards",
        easing: "ease-out",
      },
    );
  });
  section.querySelectorAll("meter").forEach((el, i) =>
    el.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
      duration: 700,
      delay: 180 + i * 70,
      fill: "backwards",
      easing: "ease-out",
    }),
  );
  section.querySelectorAll(".point").forEach((el, i) =>
    el.animate([{ scale: 0 }, { scale: 1.5 }, { scale: 1 }], {
      duration: 440,
      delay: 150 + i * 40,
      fill: "backwards",
    }),
  );
}
