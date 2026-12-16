(() => {
  const icon = document.querySelector('link[rel="icon"]');
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const fan = new Image();
  fan.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.translate(32, 32);

    // Six identical blades make a sixth of a turn a seamless loop.
    const frames = Array.from({ length: 24 }, (_, i) => {
      ctx.save();
      ctx.rotate((i * Math.PI) / 72);
      ctx.drawImage(fan, -32, -32);
      ctx.restore();
      const frame = canvas.toDataURL();
      ctx.clearRect(-32, -32, 64, 64);
      return frame;
    });

    let index = 0;
    let timer;
    function sync() {
      clearInterval(timer);
      if (document.hidden || motion.matches) return;
      timer = setInterval(() => {
        index = (index + 1) % frames.length;
        icon.href = frames[index];
      }, 200);
    }
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
  };
  fan.src = icon.href;
})();
