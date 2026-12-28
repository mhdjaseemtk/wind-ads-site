{
  // The ball travels up the glowing line on the About page.
  const line = document.querySelector("#line"), ball = document.querySelector(".ball"), long = line.getTotalLength();
  const place = (part) => {
    const point = line.getPointAtLength(long * part);
    ball.style.left = `${point.x / 14.4}%`;
    ball.style.top = `${point.y / 9}%`;
  };
  place(0.62);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const move = (now) => {
      if (ball.offsetParent) place((now / 11000 + 0.4) % 1);
      requestAnimationFrame(move);
    };
    requestAnimationFrame(move);
  }
}
