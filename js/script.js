$(function () {
  const root = document.documentElement;
  const $windowWrap = $(".window-wrap");
  const $cloudBack = $(".cloud-back");
  const $cloudFront = $(".cloud-front");

  let isDown = false;
  let lockUntil = 0;
  let touchStartY = 0;

  function setShade(down) {
    if (isDown === down || Date.now() < lockUntil) return;
    isDown = down;
    root.classList.toggle("is-down", down);
    if (!down) {
      root.classList.remove("is-linked");
      closeGalleries();
    }
    lockUntil = Date.now() + 1500;
  }

  window.addEventListener(
    "wheel",
    (e) => {
      if (e.deltaY > 0) setShade(true);
      else if (e.deltaY < 0) setShade(false);
    },
    { passive: true },
  );

  window.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length) {
        touchStartY = e.touches[0].clientY;
      }
    },
    { passive: true },
  );

  window.addEventListener(
    "touchmove",
    (e) => {
      if (!e.touches.length) return;
      const diff = touchStartY - e.touches[0].clientY;
      if (diff > 30) setShade(true);
      else if (diff < -30) setShade(false);
    },
    { passive: true },
  );

  $(window).on("mousemove", function (e) {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;

    $windowWrap.css(
      "transform",
      `translate3d(${nx * 14}px, ${ny * 10}px, 0) rotate(${nx * 0.6}deg)`,
    );
    $cloudBack.css("transform", `translate3d(${nx * -6}px, ${ny * -4}px, 0)`);
    $cloudFront.css(
      "transform",
      `translate3d(${nx * -16}px, ${ny * -10}px, 0)`,
    );
  });

  function closeGalleries() {
    root.classList.remove("is-gallery", "is-goods", "is-sns");
    $("#work-trigger, #goods-trigger, #sns-trigger").attr(
      "aria-expanded",
      "false",
    );
  }

  function toggleGallery(name, button) {
    const open = !root.classList.contains(name);
    closeGalleries();
    root.classList.toggle(name, open);
    $(button).attr("aria-expanded", open);
  }

  $("#star-trigger").on("click", function () {
    if (!isDown) return;
    root.classList.toggle("is-linked");
    closeGalleries();
  });

  $("#work-trigger").on("click", function () {
    toggleGallery("is-gallery", this);
  });

  $("#goods-trigger").on("click", function () {
    toggleGallery("is-goods", this);
  });

  $("#sns-trigger").on("click", function () {
    toggleGallery("is-sns", this);
  });

  const canvas = document.body.appendChild(document.createElement("canvas"));
  canvas.id = "pen";
  const ctx = canvas.getContext("2d");
  const buffer = document.createElement("canvas");
  const bctx = buffer.getContext("2d");

  const HOLD = 2000;
  const FADE = 2000;
  const COLORS = [
    [190, 35, 100],
    [225, 135, 60],
    [45, 115, 135],
    [125, 80, 145],
  ];
  let strokes = [];
  let current = null;
  let travel = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = buffer.width = window.innerWidth * dpr;
    canvas.height = buffer.height = window.innerHeight * dpr;
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function inkColor(d, light) {
    const pos = d / 350;
    const i = Math.floor(pos);
    const a = COLORS[i % COLORS.length];
    const b = COLORS[(i + 1) % COLORS.length];
    const c = a.map((v, k) => {
      const mix = v + (b[k] - v) * (pos - i);
      return Math.round(mix + (255 - mix) * light);
    });
    return `rgb(${c.join(",")})`;
  }

  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    e.preventDefault();
    const p = { x: e.clientX, y: e.clientY, w: 9, d: travel };
    current = { points: [p], end: null };
    strokes.push(current);
  });

  window.addEventListener("pointermove", (e) => {
    if (!current) return;
    const prev = current.points[current.points.length - 1];
    const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
    if (dist < 2) return;
    travel += dist;
    const target = Math.max(3, 9 - dist * 0.25);
    const w = prev.w + (target - prev.w) * 0.2 + (Math.random() - 0.5) * 0.7;
    current.points.push({ x: e.clientX, y: e.clientY, w, d: travel });
  });

  function endStroke() {
    if (!current) return;
    current.end = performance.now();
    current = null;
    travel += 60;
  }
  window.addEventListener("pointerup", endStroke);
  window.addEventListener("pointercancel", endStroke);
  window.addEventListener("blur", endStroke);

  function paint(points, shrink, light) {
    bctx.lineCap = "round";
    points.forEach((p, i) => {
      const a = points[i - 1] || p;
      bctx.strokeStyle = inkColor(p.d, light);
      bctx.lineWidth = Math.max(0.5, p.w - shrink);
      bctx.beginPath();
      bctx.moveTo(a.x, a.y);
      bctx.lineTo(p.x + 0.01, p.y);
      bctx.stroke();
    });

    [points[0], points[points.length - 1]].forEach((p) => {
      bctx.fillStyle = inkColor(p.d, light);
      bctx.beginPath();
      bctx.arc(
        p.x,
        p.y,
        Math.max(0.5, p.w * 0.65 - shrink / 2),
        0,
        Math.PI * 2,
      );
      bctx.fill();
    });
  }

  function draw(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes = strokes.filter((s) => !s.end || now - s.end < HOLD + FADE);

    strokes.forEach((s) => {
      bctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      paint(s.points, 0, 0);
      paint(s.points, 2, 0.3);

      const age = s.end ? now - s.end : 0;
      const fade = 1 - Math.max(0, age - HOLD) / FADE;
      ctx.globalAlpha = Math.max(0, Math.min(1, fade)) * 0.88;
      ctx.drawImage(buffer, 0, 0);
    });

    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
});
