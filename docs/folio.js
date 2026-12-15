// The Local Index keeps the chapter DOM mounted, including each chapter's controls.
const chapters = ["tiers", "family", "remixes", "rank", "plot", "compare"];
const preferences = new Map();
function activateChapter(k) {
  if (!k || k === view) return;
  preferences.set(view, { query, family, suite, page });
  view = k;
  ({ query, family, suite, page } = preferences.get(k) || {
    query: "",
    family: "",
    suite: "",
    page: 0,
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
    if (["family", "rank", "plot", "tiers"].includes(k)) {
      const section = $("#" + k);
      section.insertAdjacentHTML("afterbegin", search());
      section
        .querySelector("input")
        .setAttribute("aria-label", "Search models in " + views[k]);
    }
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
