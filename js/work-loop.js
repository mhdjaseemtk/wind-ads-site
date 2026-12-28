const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const rows = document.querySelectorAll("#work .work-grid");
const pixelsPerSecond = 38;

for (const row of rows) {
  const direction = row.dataset.scrollDirection === "reverse" ? -1 : 1;
  const originals = [...row.children];
  const copies = originals.map((item) => {
    const copy = item.cloneNode(true);
    copy.inert = true;
    copy.setAttribute("aria-hidden", "true");
    return copy;
  });

  let frame = 0;
  let previousTime = 0;
  let position = 0;
  let visible = false;
  let pointerActive = false;
  let resumeAfter = 0;
  let cycleWidth = 0;

  const measure = () => {
    if (copies[0].isConnected) {
      cycleWidth = copies[0].getBoundingClientRect().left - originals[0].getBoundingClientRect().left;
    }
    position = row.scrollLeft;
  };

  const tick = (now) => {
    const elapsed = previousTime ? Math.min(now - previousTime, 50) : 0;
    previousTime = now;
    if (row.matches(":hover, :focus-within") || pointerActive || now < resumeAfter || cycleWidth <= row.clientWidth) {
      position = row.scrollLeft;
    } else {
      position = (position + direction * elapsed * pixelsPerSecond / 1000 + cycleWidth) % cycleWidth;
      row.scrollLeft = position;
    }
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    cancelAnimationFrame(frame);
    previousTime = 0;
    if (reducedMotion.matches) {
      copies.forEach((copy) => copy.remove());
      row.classList.remove("work-loop");
      return;
    }
    if (!copies[0].isConnected) row.append(...copies);
    row.classList.add("work-loop");
    measure();
    if (visible) frame = requestAnimationFrame(tick);
  };

  row.addEventListener("pointerdown", () => { pointerActive = true; });
  const release = () => {
    pointerActive = false;
    resumeAfter = performance.now() + 1200;
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  row.addEventListener("wheel", () => { resumeAfter = performance.now() + 1200; }, { passive: true });
  new ResizeObserver(measure).observe(row);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(row);
  reducedMotion.addEventListener("change", update);
}
