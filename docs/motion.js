// Artwork is optional. Every benchmark remains usable without gestures.
if (!task && !guide && $(".art")) {
  const intro = $("#intro");
  const art = $(".art");
  const fans = art.querySelectorAll(".blade");
  const headline = intro.querySelector("h1 em");
  // A lower release speed keeps the letters away between clicks.
  const launchSpeed = reduced ? 830 : 1460;
  const releaseSpeed = reduced ? 140 : 300;
  let flight = null;

  function gust() {
    // Measure the typeset letters before hiding the ink, keeping the layout and
    // accessible heading intact even when a gust happens during a resize.
    const bounds = intro.getBoundingClientRect();
    const card = art.getBoundingClientRect();
    const line = headline.getBoundingClientRect();
    const stacked = card.top > line.bottom;
    const layer = document.createElement("div");
    layer.className = "gust";
    layer.setAttribute("aria-hidden", "true");
    const style = getComputedStyle(headline);
    for (const prop of [
      "fontFamily",
      "fontSize",
      "fontStyle",
      "fontWeight",
      "lineHeight",
    ]) {
      layer.style[prop] = style[prop];
    }
    layer.style.letterSpacing = style.letterSpacing;
    const range = document.createRange();
    const text = headline.firstChild;
    const letters = [];
    for (let i = 0; i < text.length; i++) {
      if (text.data[i] === " ") continue;
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const rect = range.getBoundingClientRect();
      const glyph = document.createElement("span");
      glyph.textContent = text.data[i];
      glyph.style.left = rect.left - bounds.left + "px";
      glyph.style.top = line.top - bounds.top + line.height / 2 + "px";
      letters.push(glyph);
      layer.append(glyph);
    }

    const x = card.left - bounds.left + card.width * 0.27;
    const y = card.top - bounds.top + card.height * 0.48;
    const dx = line.left + line.width / 2 - bounds.left - x;
    const dy = line.top + line.height / 2 - bounds.top - y;
    const distance = Math.hypot(dx, dy);
    const direction = Math.atan2(dy, dx);
    for (let i = 0; !reduced && i < 12; i++) {
      const streak = document.createElement("i");
      const offset = ((i % 6) - 2.5) * 13;
      streak.style.left = x + "px";
      streak.style.top = y + "px";
      streak.style.width = distance * (0.11 + 0.025 * (i % 4)) + "px";
      layer.append(streak);
      const move = (progress, spread) =>
        `rotate(${direction}rad) translate(${distance * progress}px,${offset * spread}px)`;
      streak.animate(
        [
          { transform: move(0, 0.55), opacity: 0 },
          { transform: move(0.36, 0.9), opacity: 0.65 },
          { transform: move(1.22, 1.8), opacity: 0 },
        ],
        { duration: 640, delay: i * 46, fill: "both" },
      );
    }
    intro.append(layer);
    headline.style.opacity = "0";
    const animations = letters.map((letter, i) => {
      const lift = reduced
        ? 5 + Math.random() * 9
        : (stacked ? 100 : 70) + Math.random() * 90;
      const drift = reduced
        ? stacked
          ? i - 5
          : -10
        : stacked
          ? (i - 5) * 27
          : -120 - Math.random() * 190;
      const turn = (i % 2 ? 1 : -1) * (reduced ? 9 : 50 + Math.random() * 125);
      const at = (amount) =>
        `translate(${drift * amount}px,${-lift * amount}px) rotate(${turn * amount}deg)`;
      return letter.animate(
        [
          { transform: at(0), opacity: 1 },
          { transform: at(0.12), opacity: 1, offset: 0.28 },
          { transform: at(0.55), opacity: 0.88, offset: 0.69 },
          { transform: at(1), opacity: 0 },
        ],
        {
          duration: reduced ? 360 : 770,
          delay: reduced ? 0 : 180 + (letters.length - i) * 32,
          fill: "both",
        },
      );
    });
    flight = { layer, animations, returning: false };
  }

  function returnLetters() {
    const current = flight;
    current.returning = true;
    // Reverse the existing paths. A new click can turn them around mid-flight.
    for (const animation of current.animations) {
      animation.playbackRate = -1.45;
      animation.play();
    }
    Promise.all(current.animations.map((a) => a.finished)).then(() => {
      if (flight !== current || !current.returning) return;
      headline.style.removeProperty("opacity");
      current.layer.remove();
      flight = null;
    });
  }

  let angle = 0,
    speed = 0,
    lastTime = 0,
    frame = 0;

  // Integrate exponential drag using elapsed time, independent of refresh rate.
  function advance(now) {
    const dt = Math.max(0, now - lastTime) / 1000;
    const drag = reduced ? 1.85 : 1.06;
    const decay = Math.exp(-drag * dt);
    angle = (angle + (speed * (1 - decay)) / drag) % 360;
    speed *= decay;
    if (speed < 3) speed = 0;
    lastTime = now;
    fans.forEach((fan) =>
      fan.setAttribute("transform", "rotate(" + angle + ")"),
    );
  }
  function tick() {
    advance(performance.now());
    if (flight && !flight.returning && speed < releaseSpeed) returnLetters();
    frame = speed ? requestAnimationFrame(tick) : 0;
  }
  function boost() {
    advance(performance.now());
    speed = Math.min(reduced ? 1050 : 2400, speed + (reduced ? 430 : 720));
    if (flight?.returning) {
      flight.returning = false;
      for (const animation of flight.animations) {
        animation.playbackRate = 1;
        animation.play();
      }
    } else if (!flight && speed >= launchSpeed) {
      gust();
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }
  art.addEventListener("click", boost);
  art.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!event.repeat) boost();
    }
  });
  if (!reduced) {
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
  let tracking = null;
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
    tracking = { x: e.clientX, y: e.clientY, id: e.pointerId };
    // Leave a tap on a model intact. Capture only when the user drags.
    if (!e.target.closest(".point")) {
      content.setPointerCapture(e.pointerId);
      scrub(e);
    }
  };
  content.onpointermove = (e) => {
    if (tracking?.id !== e.pointerId) return;
    if (!content.hasPointerCapture(e.pointerId)) {
      if (Math.hypot(e.clientX - tracking.x, e.clientY - tracking.y) < 6) return;
      content.setPointerCapture(e.pointerId);
    }
    scrub(e);
  };
  content.onpointerup = content.onpointercancel = () => (tracking = null);
}
