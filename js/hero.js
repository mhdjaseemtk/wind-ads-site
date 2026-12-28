// Brings the background photo to life with WebGL: the light streams upward and the water moves.
// assets/hero/horizon-flow.png holds the direction of the light (red, green) and how much each part may move (blue).
(async () => {
  const hero = document.querySelector(".hero");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = document.createElement("div");
  scene.className = "scene";
  scene.setAttribute("aria-hidden", "true");
  hero.prepend(scene);

  // The visitor's choice of black and white or colour is remembered.
  const looks = document.querySelectorAll(".look button");
  const show = (look) => {
    document.documentElement.dataset.look = look;
    looks.forEach((button) => button.setAttribute("aria-pressed", button.value === look));
  };
  let saved = null;
  try { saved = localStorage.getItem("look"); } catch { /* storage is blocked */ }
  show(saved === "colour" ? "colour" : "mono");
  looks.forEach((button) => button.addEventListener("click", () => {
    show(button.value);
    try { localStorage.setItem("look", button.value); } catch { /* storage is blocked */ }
  }));

  // Read as data first, so WebGL accepts the picture from any host.
  const load = async (src) => {
    const image = new Image();
    image.src = URL.createObjectURL(await (await fetch(src)).blob());
    await image.decode();
    return image;
  };

  // The animation that plays on the white light, like an outdoor LED screen, drawn on a small canvas.
  // White stays invisible, because the picture is multiplied into the photo. It always stays black and white.
  const adWidth = 1024, adHeight = 576;
  const board = document.createElement("canvas");
  board.width = adWidth;
  board.height = adHeight;
  const pen = board.getContext("2d");
  const ease = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 4);
  // The font of each word, and how large it is drawn so that they look equal.
  const faces = { Growth: ["Word serif", 1.2], Reach: ["Geist", 0.9], Sales: ["Word pixel", 0.95], Leads: ["Word hand", 1.2] };
  // Growth words, small graphs and thin icons drift slowly up the light, far apart. The graphs grow as they rise.
  const icons = {
    heart: "M50 88C12 60 6 43 6 30A22 22 0 0 1 50 24A22 22 0 0 1 94 30C94 43 88 60 50 88Z",
    message: "M16 12H84A11 11 0 0 1 95 23V61A11 11 0 0 1 84 72H46L24 90V72H16A11 11 0 0 1 5 61V23A11 11 0 0 1 16 12Z",
    click: "M20 8L88 50L57 57L42 88Z",
  };
  for (const name in icons) icons[name] = new Path2D(icons[name]);
  const float = {
    time: 36, still: 7, words: false,
    // Three lanes, and in each lane a word, a graph or an icon, one after another.
    lanes: [["Growth", "message", "Leads"], ["line", "Reach", "click"], ["heart", "Sales", "bars"]],
    draw(t, tall) {
      const large = tall ? 1.35 : 1;
      pen.lineWidth = 7;
      pen.lineCap = pen.lineJoin = "round";
      this.lanes.forEach((lane, column) => lane.forEach((thing, row) => {
        const i = column * 3 + row, trip = (t / 18 + row / 3 + [0.12, 0, 0.2][column]) % 1;
        const x = [285, 570, 850][column] + Math.sin(t * 0.35 + i * 2) * 10, turn = [-5, 4, 3, -3, 5, -4, 6, -4, 3][i] + Math.sin(t * 0.4 + i) * 2;
        const grow = ease((trip - 0.16) * 3);
        pen.save();
        pen.translate(x, 670 - trip * 770);
        pen.rotate(turn * Math.PI / 180);
        pen.scale(large, large);
        if (icons[thing]) {
          pen.scale(0.78, 0.78);
          pen.translate(-50, -50);
          pen.stroke(icons[thing]);
        } else if (thing === "bars") {
          [22, 38, 34, 62, 92].forEach((high, n) => pen.fillRect(n * 30 - 71, 46 - high * grow, 20, high * grow));
        } else if (thing === "line") {
          const points = [[-85, 40], [-45, 12], [-10, 24], [35, -18], [85, -50]], end = grow * 4, last = Math.min(3, Math.floor(end));
          const tip = points[last].map((value, n) => value + (points[last + 1][n] - value) * (end - last));
          pen.beginPath();
          [...points.slice(0, last + 1), tip].forEach((point) => pen.lineTo(...point));
          pen.stroke();
          pen.beginPath();
          pen.arc(...tip, 11, 0, 7);
          pen.fill();
        } else {
          const [name, fit] = faces[thing];
          pen.font = `${(thing === "Growth" ? 90 : 72) * fit}px "${name}"`;
          pen.textAlign = "center";
          pen.textBaseline = "middle";
          pen.fillText(thing, 0, 0);
        }
        pen.restore();
      }));
    },
  };
  const film = float;
  const playFilm = (time, tall) => {
    const t = calm ? film.still : time % film.time;
    pen.globalAlpha = 1;
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, adWidth, adHeight);
    pen.fillStyle = pen.strokeStyle = "#000";
    pen.textAlign = "right";
    pen.globalAlpha = calm ? 1 : Math.min(1, t / 0.5, (film.time - t) / 0.5);
    pen.save();
    // On a phone the person stands in front of the lower part, so the words move above their head.
    if (tall && film.words) { pen.translate(adWidth * 0.36, 0); pen.scale(0.64, 0.64); }
    film.draw(t, tall);
    pen.restore();
  };

  const vertex = "attribute vec2 point; varying vec2 at; void main() { at = vec2(point.x, 1.0 - point.y); gl_Position = vec4(point * 2.0 - 1.0, 0.0, 1.0); }";
  const fragment = `
    precision highp float;
    varying vec2 at;
    uniform vec4 frame, wall; uniform vec2 size; uniform float time, narrow;
    uniform sampler2D photo, flow, ad;
    const float shore = 0.736;
    // The white light as one long curved screen. It is far away and small at the left, and near and tall at the right.
    // wall: where the screen starts to bend away, its height there, its right end, and how strong the animation is.
    vec3 billboard(vec2 p) {
      float from = p.x - wall.x, bend = from < 0.0 ? 5.4 : 0.55;
      float high = wall.y * exp(bend * from);
      float last = (1.0 - exp(-0.55 * (wall.z - wall.x))) / (0.55 * wall.y);
      float along = (1.0 - exp(-bend * from)) / (bend * wall.y);
      vec2 uv = vec2(1.0 - (last - along) * 1.5 / 1.7778, 1.0 - (shore - p.y) / high);
      vec2 inside = smoothstep(vec2(0.0), vec2(0.04, 0.02), uv) * (1.0 - smoothstep(vec2(0.99, 0.985), vec2(1.0), uv));
      vec3 picture = texture2D(ad, clamp(uv, 0.0, 1.0)).rgb;
      // The small lamps of an LED screen, only where they are large enough to see.
      vec2 grid = vec2(176.0, 99.0), lamp = fract(uv * grid) - 0.5;
      float fine = smoothstep(3.0, 6.0, high * frame.w / grid.y);
      picture = mix(picture, vec3(1.0), fine * smoothstep(0.32, 0.5, length(lamp)) * 0.6);
      return mix(vec3(1.0), picture, inside.x * inside.y * wall.w);
    }
    void main() {
      vec2 p = (at * size - frame.xy) / frame.zw;
      vec4 f = texture2D(flow, p);
      vec3 light;
      if (p.y < shore) {
        // Two overlapping passes along the streaks, so the light never stops or jumps.
        vec2 dir = (f.rg - 0.5) * 2.0;
        p.x += f.b * 0.0035 * sin(time * 0.6 + p.x * 17.0 + p.y * 4.0);
        float a = fract(time * 0.13), b = fract(time * 0.13 + 0.5);
        vec2 run = dir * vec2(0.055, 0.0825);
        light = mix(texture2D(photo, p - run * (a - 0.5)).rgb, texture2D(photo, p - run * (b - 0.5)).rgb, abs(a - 0.5) * 2.0);
        light *= 1.0 + 0.14 * (1.0 - smoothstep(0.6, shore, p.y)) * sin(p.x * 23.0 - time * 0.9) * sin(p.x * 9.0 + time * 0.5);
      } else {
        float deep = (p.y - shore) / (1.0 - shore);
        vec2 q = p + f.b * smoothstep(0.0, 0.3, deep) * vec2(
          0.0045 * sin(p.y * 190.0 - time * 1.5) + 0.004 * sin(p.y * 85.0 + time * 0.9 + p.x * 14.0),
          0.003 * sin(p.x * 38.0 + time * 1.1 + p.y * 30.0));
        light = texture2D(photo, vec2(q.x, max(q.y, shore))).rgb;
        light *= 1.0 + 0.12 * smoothstep(0.05, 0.4, deep) * sin(p.y * 130.0 - time * 1.2 + p.x * 7.0);
      }
      if (p.y < shore) light *= billboard(p);
      else {
        float deep = p.y - shore;
        vec2 mirror = vec2(p.x + 0.004 * sin(deep * 210.0 - time * 1.6) + 0.002 * sin(deep * 90.0 + time), shore - deep * 1.5);
        light *= mix(vec3(1.0), billboard(mirror), 0.55 * (1.0 - smoothstep(0.05, 0.24, deep)));
      }
      // On load the light rises from the left horizon to the top right, like a growth curve.
      float along = p.x * 0.8 + (1.0 - p.y) * 0.35, front = time * 0.5;
      light *= 1.0 - smoothstep(front - 0.3, front, along);
      light *= mix(1.0, smoothstep(0.0, 0.22, p.y), narrow);
      light *= 1.0 - narrow * 0.72 * smoothstep(0.7, 0.8, p.y);
      if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) light = vec3(0.0);
      gl_FragColor = vec4(light, 1.0);
    }`;

  try {
    const [photo, flow] = await Promise.all([
      load("assets/hero/horizon.webp"),
      load("assets/hero/horizon-flow.png"),
      ...["serif", "pixel", "hand"].map((name) => document.fonts.load(`100px "Word ${name}"`, "Growth")),
      document.fonts.load("100px Geist"),
    ]);
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) throw new Error("WebGL is not available");
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("The scene could not be drawn");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, "point");
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
    [photo, flow].forEach((image, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    });
    const at = (name) => gl.getUniformLocation(program, name);
    gl.uniform1i(at("photo"), 0);
    gl.uniform1i(at("flow"), 1);
    // The animation is drawn again for every frame, into the third picture slot.
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.uniform1i(at("ad"), 2);
    const wall = at("wall");
    const frame = at("frame"), size = at("size"), clock = at("time"), narrow = at("narrow");
    scene.append(canvas);

    let time = calm ? 20 : 0, last = performance.now(), lean = 0, pointer = 0;
    hero.addEventListener("pointermove", (event) => { pointer = event.clientX / innerWidth - 0.5; });
    const actions = document.querySelector(".actions");
    let clear = 0;
    const draw = () => {
      const w = scene.clientWidth, h = scene.clientHeight, ratio = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        clear = actions.getBoundingClientRect().bottom - scene.getBoundingClientRect().top;
      }
      // Wide screens are filled. Tall ones keep the picture below the heading, with the person in view.
      const tall = w < h * 0.85;
      const scale = (tall ? h * 0.76 / 1024 : Math.max(w / 1536, h / 1024)) * 1.03;
      const iw = 1536 * scale, ih = 1024 * scale;
      const x = Math.max(w - iw, Math.min(0, w * (tall ? 0.72 : 0.6) - iw * 0.588 - lean * 16));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(frame, x, h - ih, iw, ih);
      gl.uniform2f(size, w, h);
      gl.uniform1f(clock, time);
      gl.uniform1f(narrow, tall ? 1 : 0);
      // The animation fills the light from the horizon up to the menu, or up to the buttons on a phone.
      const top = tall ? clear + 14 : 84, tallest = (h - ih + ih * 0.736 - top) / ih;
      const right = Math.min(0.985, (w - x) / iw - 0.01), high = Math.max(0.15, Math.min(tall ? 0.4 : 0.52, tallest * (tall ? 1 : 0.86)));
      const strength = 0.42 * (calm ? 1 : Math.max(0, Math.min(1, (time - 2) / 1.2)));
      gl.uniform4f(wall, 0.55 + Math.log(high / 0.375) / 5.4, high, right, strength);
      playFilm(Math.max(0, time - 2), tall);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, board);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const tick = (now) => {
      const step = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += step;
      lean += (pointer - lean) * step * 2;
      draw();
      requestAnimationFrame(tick);
    };
    draw();
    if (calm) addEventListener("resize", draw);
    else requestAnimationFrame(tick);
  } catch (error) {
    console.error(error);
    scene.classList.add("still");
  }
})();
