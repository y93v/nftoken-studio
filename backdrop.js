/**
 * Restrained Modern Dark Backdrop (WebGL2).
 * Dark Mode (Default): Deep obsidian-zinc (#09090B) with subtle crimson-ruby top ambient vignette.
 * Light Mode: Crisp neutral alabaster (#F8F9FB) with soft subtle light falloff.
 */
(() => {
  "use strict";

  const VERTEX_SRC = `#version 300 es
in vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

  const FRAGMENT_SRC = `#version 300 es
precision highp float;

uniform vec2 u_res;
uniform vec2 u_pointer;
uniform float u_time;
uniform float u_isLight;

out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / max(u_res, vec2(1.0));
  vec2 ptr = (u_pointer - 0.5) * 0.08;
  float t = u_time * 0.12;

  vec2 cTop = vec2(0.50 + 0.06 * sin(t), 0.92 + 0.03 * cos(t * 0.7)) + ptr * 0.5;
  vec2 cSide = vec2(0.82 + 0.04 * cos(t * 0.6), 0.18 + 0.04 * sin(t * 0.8)) - ptr * 0.3;

  float gTop = exp(-dot((uv - cTop) * vec2(1.0, 1.5), (uv - cTop) * vec2(1.0, 1.5)) * 2.8);
  float gSide = exp(-dot(uv - cSide, uv - cSide) * 3.4);

  if (u_isLight > 0.5) {
    vec3 base = mix(vec3(0.960, 0.963, 0.972), vec3(0.985, 0.986, 0.992), uv.y);
    base += vec3(0.020, 0.004, 0.008) * gTop * 0.45;
    outColor = vec4(clamp(base, 0.0, 1.0), 1.0);
  } else {
    vec3 base = mix(vec3(0.035, 0.035, 0.043), vec3(0.052, 0.052, 0.064), smoothstep(0.0, 1.0, uv.y));
    base += vec3(0.155, 0.014, 0.032) * gTop * 0.48;
    base += vec3(0.035, 0.035, 0.048) * gSide * 0.45;
    outColor = vec4(clamp(base, 0.0, 1.0), 1.0);
  }
}`;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  window.mountSpatialBackdrop = function mountSpatialBackdrop(canvas, options = {}) {
    if (!canvas) return null;
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return null;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_res");
    const uPointer = gl.getUniformLocation(program, "u_pointer");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uIsLight = gl.getUniformLocation(program, "u_isLight");

    let isLight = Boolean(options.isLight);
    let reducedMotion = Boolean(options.reducedMotion);
    let pointerTargetX = 0.5;
    let pointerTargetY = 0.85;
    let pointerX = 0.5;
    let pointerY = 0.85;
    let rafId = null;
    let lastDrawTs = 0;
    const startTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round((canvas.clientWidth || 1) * dpr));
      const h = Math.max(1, Math.round((canvas.clientHeight || 1) * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const drawFrame = (now) => {
      if (gl.isContextLost()) return;
      resize();
      pointerX += (pointerTargetX - pointerX) * 0.05;
      pointerY += (pointerTargetY - pointerY) * 0.05;
      const elapsed = reducedMotion ? 1.0 : (now - startTime) * 0.001;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uPointer, pointerX, pointerY);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uIsLight, isLight ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const loop = (now) => {
      if (now - lastDrawTs >= 40) {
        lastDrawTs = now;
        drawFrame(now);
      }
      if (!reducedMotion && !document.hidden) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    };

    const scheduleStart = () => {
      drawFrame(performance.now());
      if (!reducedMotion && !document.hidden && rafId === null) {
        rafId = requestAnimationFrame(loop);
      }
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (reducedMotion || window.innerWidth < 1 || window.innerHeight < 1) return;
        pointerTargetX = e.clientX / window.innerWidth;
        pointerTargetY = 1.0 - e.clientY / window.innerHeight;
      },
      { passive: true }
    );
    window.addEventListener("resize", scheduleStart, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden) {
        scheduleStart();
      }
    });

    scheduleStart();

    return {
      update({ isLight: nextLight, reducedMotion: nextReduced }) {
        if (typeof nextLight === "boolean") isLight = nextLight;
        if (typeof nextReduced === "boolean") reducedMotion = nextReduced;
        if (reducedMotion && rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        scheduleStart();
      },
    };
  };
})();
