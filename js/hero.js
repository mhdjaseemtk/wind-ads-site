// Reveals the hero once, from the horizon toward the upper-right light.
// assets/hero/horizon-flow.png holds the direction of the light (red, green) and how much each part may move (blue).
(async () => {
  const scene = document.querySelector(".hero .scene");
  if (!scene || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const load = async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  };

  const vertex = "attribute vec2 point; varying vec2 at; void main() { at = vec2(point.x, 1.0 - point.y); gl_Position = vec4(point * 2.0 - 1.0, 0.0, 1.0); }";
  const fragment = `
    precision highp float;
    varying vec2 at;
    uniform vec4 frame; uniform vec2 size; uniform float time, narrow;
    uniform sampler2D photo, flow;
    const float shore = 0.736;
    void main() {
      vec2 p = (at * size - frame.xy) / frame.zw;
      vec3 original = texture2D(photo, p).rgb;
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
      // Ease the moving light and water back into the original photo.
      light = mix(light, original, smoothstep(2.1, 3.0, time));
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
    const frame = at("frame"), size = at("size"), clock = at("time"), narrow = at("narrow");
    const duration = 3;
    let time = 0;

    const draw = () => {
      const w = scene.clientWidth, h = scene.clientHeight, ratio = Math.min(devicePixelRatio, 2);
      const width = Math.round(w * ratio), height = Math.round(h * ratio);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      // Wide screens are filled. Tall ones keep the picture below the heading, with the person in view.
      const tall = w < h * 0.85;
      const scale = (tall ? h * 0.76 / 1024 : Math.max(w / 1536, h / 1024)) * 1.03;
      const iw = 1536 * scale, ih = 1024 * scale;
      const x = Math.max(w - iw, Math.min(0, w * (tall ? 0.72 : 0.6) - iw * 0.588));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(frame, x, h - ih, iw, ih);
      gl.uniform2f(size, w, h);
      gl.uniform1f(clock, time);
      gl.uniform1f(narrow, tall ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const started = performance.now();
    const tick = (now) => {
      if (!canvas.isConnected) return;
      time = Math.min((now - started) / 1000, duration);
      draw();
      if (time < duration) requestAnimationFrame(tick);
    };
    draw();
    scene.append(canvas);
    requestAnimationFrame(tick);
    const resize = new ResizeObserver(draw);
    resize.observe(scene);
    canvas.addEventListener("webglcontextlost", () => {
      resize.disconnect();
      canvas.remove();
    });
  } catch (error) {
    console.error(error);
  }
})();
