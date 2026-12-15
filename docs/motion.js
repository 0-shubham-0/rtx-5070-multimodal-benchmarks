// Artwork is optional. Every benchmark remains usable without gestures.
if (!task && !guide) {
  const intro = $("#intro");
  const labels = ["Spin fans", "Stop fans"];
  const art = $(".art");
  const control = document.createElement("button");
  control.dataset.art = "";
  control.setAttribute("aria-pressed", "false");
  control.setAttribute("aria-label", labels[0]);
  control.title = labels[0];
  control.innerHTML = "↻";
  intro.append(control);
  let on = false;
  const set = () => {
    on = !on;
    control.setAttribute("aria-pressed", String(on));
    control.setAttribute("aria-label", labels[Number(on)]);
    control.title = labels[Number(on)];
    intro.classList.toggle("running", on);
  };
  control.onclick = set;
  art.onclick = set;
  if (!reduced) {
    set();
    const blades = [...art.querySelectorAll(".blade")];
    const spin = blades.map((blade, i) =>
      blade.animate(
        [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
        { duration: 4600 + i * 400, iterations: Infinity },
      ),
    );
    control.innerHTML = "Ⅱ";
    const toggle = () => {
      set();
      spin.forEach((anim) => (on ? anim.play() : anim.pause()));
      control.innerHTML = on ? "Ⅱ" : "▶";
    };
    control.onclick = art.onclick = toggle;
    let timer;
    const rate = (value) =>
      spin.forEach((anim) => anim.updatePlaybackRate(value));
    addEventListener(
      "scroll",
      () => {
        if (intro.getBoundingClientRect().bottom < 0) return;
        rate(3);
        clearTimeout(timer);
        timer = setTimeout(() => rate(1), 200);
      },
      { passive: true },
    );
    intro.onpointermove = (e) => {
      if (e.pointerType !== "mouse") return;
      const r = intro.getBoundingClientRect();
      art.style.setProperty(
        "--lean",
        ((e.clientX - r.left) / r.width - 0.5) * 7 + "deg",
      );
      art.style.setProperty(
        "--lift",
        ((e.clientY - r.top) / r.height - 0.5) * 24 + "px",
      );
    };
    intro.onpointerleave = () => {
      art.style.setProperty("--lean", "0deg");
      art.style.setProperty("--lift", "0px");
    };
  }
  if (!reduced) {
    const drift = () => {
      const y = Math.min(
        1,
        Math.max(0, -intro.getBoundingClientRect().top / intro.offsetHeight),
      );
      art.style.setProperty("--drift", y * 24 + "px");
    };
    addEventListener("scroll", drift, { passive: true });
  }
  // Drag through the map to scrub between builds, including tightly clustered results.
  let tracking = false;
  function scrub(e) {
    const points = [...document.querySelectorAll(".point")];
    if (!points.length) return;
    const distance = (p) => {
      const r = p.getBoundingClientRect();
      return Math.hypot(
        r.x + r.width / 2 - e.clientX,
        r.y + r.height / 2 - e.clientY,
      );
    };
    const nearest = points.reduce((a, b) =>
      distance(a) < distance(b) ? a : b,
    );
    if (Number(nearest.dataset.point) !== selected) {
      selected = Number(nearest.dataset.point);
      render();
    }
  }
  const content = $("#content");
  content.onpointerdown = (e) => {
    if (!e.target.closest(".chart")) return;
    tracking = true;
    content.setPointerCapture(e.pointerId);
    scrub(e);
  };
  content.onpointermove = (e) => {
    if (tracking) scrub(e);
  };
  content.onpointerup = content.onpointercancel = () => (tracking = false);
}
