const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

function engraving() {
  return `<svg class="art" viewBox="0 -5 500 292" role="button" tabindex="0" aria-label="Spin the GPU fans. Press repeatedly to speed them up."><title>Click repeatedly to spin faster</title>
  <defs><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0" stroke="currentColor"/></pattern>
  <g id="fan">
  <circle r="73" fill="currentColor"/><circle r="68" fill="none" stroke="ivory"/>
  ${repeat(13, (i) => `<g transform="rotate(${(i * 360) / 13})"><path d="M-9 -20Q-19 -49 8 -65L28 -59Q0 -46 3 -20Z" fill="ivory"/><path d="M-5 -22Q-13 -50 16 -63" fill="none" stroke="black" stroke-width="2"/></g>`)}
  <circle r="23" fill="ivory"/><circle r="19" fill="url(#hatch)" stroke="black"/><circle r="12" fill="currentColor"/><path d="M0 -8V-4" stroke="ivory" stroke-width="3" stroke-linecap="round"/></g></defs>
  <circle cx="317" cy="128" r="122" fill="#e64823"/>
  <g transform="translate(74 98) skewY(-10)" stroke="currentColor" stroke-width="2" fill="#faf7ee">
  <path d="M0 0l-42 -27h366l42 27v149l-34 18H0Z" fill="url(#hatch)"/>
  <path d="M0 0l-42 -27v171l42 23Z" fill="currentColor"/>
  ${repeat(14, (i) => `<path d="M-34 ${i * 9 - 6}l25 16" stroke="ivory"/>`)}
  <path d="M0 0h366v149l-34 18H0Z"/>
  <path d="M4 4h358v140l-32 18H4Z" fill="url(#hatch)"/>
  <path d="M4 4h76l36 37h130l40 -37h76L230 158H145Z" fill="currentColor"/>
  <path d="M23 167v12h169v-12" fill="url(#hatch)"/>
  <g transform="translate(90 83)"><use class="blade" href="#fan"/></g><g transform="translate(276 83)"><use class="blade" href="#fan"/></g>
  <path d="M159 6l19 39M204 6l-19 39M160 154l18 -36M204 154l-19 -36" stroke="ivory" stroke-width="3"/>
  <path d="M-42 -27h366l42 27H0Z"/>
  <text x="94" y="-6" font-family="monospace" font-size="21" letter-spacing="3" fill="currentColor">GEFORCE RTX</text>
  </g></svg>`;
}

function network() {
  const canvas = document.querySelector("#network"),
    ctx = canvas.getContext("2d");
  const pts = Array.from(
    { length: Math.min(75, Math.ceil(innerWidth / 16)) },
    () => ({
      x: Math.random(),
      y: Math.random(),
      dx: (Math.random() - 0.5) / 3000,
      dy: (Math.random() - 0.5) / 3000,
    }),
  );
  let mouse = {},
    last = -100;
  addEventListener(
    "pointermove",
    (e) => (mouse = { x: e.clientX, y: e.clientY }),
  );
  function draw(t) {
    if (!reduced) requestAnimationFrame(draw);
    if (t - last < 35) return;
    last = t;
    const w = innerWidth,
      h = innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color;
    pts.forEach((p, i) => {
      p.x = (p.x + p.dx + 1) % 1;
      p.y = (p.y + p.dy + 1) % 1;
      const x = p.x * w,
        y = p.y * h;
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, 7);
      ctx.fill();
      function line(a, b, r) {
        const d = Math.hypot(x - a, y - b);
        if (d < r) {
          ctx.globalAlpha = 0.24 * (1 - d / r);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(a, b);
          ctx.stroke();
        }
      }
      for (let j = 0; j < i; j++) line(pts[j].x * w, pts[j].y * h, 165);
      line(mouse.x, mouse.y, 205);
    });
  }
  draw(0);
  if (reduced) addEventListener("resize", () => draw(performance.now()));
}
