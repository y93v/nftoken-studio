/**
 * Luminous Pink & White Spatial Stage (WebGL2) for Liquid Glass Refraction.
 * Light Mode (Default): Crisp pearl white (#FFF7FA) with soft rose-blush & white silk waves.
 * Dark Mode: Deep velvet obsidian-plum (#120D14) with luminous pink & pearl caustics.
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
  vec2 ptr = (u_pointer - 0.5) * 0.14;
  float t = u_time * 0.18;

  vec2 c1 = vec2(0.24 + 0.07 * sin(t), 0.78 + 0.05 * cos(t * 0.8)) + ptr * 0.7;
  vec2 c2 = vec2(0.78 + 0.06 * cos(t * 0.7), 0.24 + 0.06 * sin(t * 0.9)) - ptr * 0.5;
  vec2 c3 = vec2(0.50 + 0.08 * sin(t * 0.5 + 1.2), 0.52 + 0.06 * cos(t * 0.6));

  float g1 = exp(-dot(uv - c1, uv - c1) * 2.5);
  float g2 = exp(-dot(uv - c2, uv - c2) * 2.9);
  float g3 = exp(-dot(uv - c3, uv - c3) * 2.1);

  float silk = sin((uv.x * 1.15 + uv.y * 0.8) * 6.0 + sin(uv.y * 3.1 + t) * 0.65) * 0.5 + 0.5;
  float shimmer = smoothstep(0.56, 1.0, silk);

  if (u_isLight > 0.5) {
    vec3 base = mix(vec3(1.000, 0.952, 0.974), vec3(1.000, 0.988, 0.994), uv.y);
    base = mix(base, vec3(1.000, 0.825, 0.905), g1 * 0.42);
    base = mix(base, vec3(1.000, 0.865, 0.930), g2 * 0.36);
    base += vec3(0.020, 0.015, 0.018) * g3;
    base += vec3(0.015, 0.008, 0.012) * shimmer * uv.y;
    outColor = vec4(clamp(base, 0.0, 1.0), 1.0);
  } else {
    vec3 base = mix(vec3(0.065, 0.045, 0.076), vec3(0.102, 0.064, 0.112), smoothstep(0.0, 1.0, uv.y));
    base += vec3(0.240, 0.055, 0.145) * g1 * 0.52;
    base += vec3(0.185, 0.045, 0.120) * g2 * 0.46;
    base += vec3(0.095, 0.065, 0.090) * g3 * 0.40;
    base += vec3(0.032, 0.018, 0.028) * shimmer;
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

    let isLight = options.isLight !== false;
    let reducedMotion = Boolean(options.reducedMotion);
    let pointerTargetX = 0.35;
    let pointerTargetY = 0.72;
    let pointerX = 0.35;
    let pointerY = 0.72;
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
      pointerX += (pointerTargetX - pointerX) * 0.06;
      pointerY += (pointerTargetY - pointerY) * 0.06;
      const elapsed = reducedMotion ? 1.0 : (now - startTime) * 0.001;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uPointer, pointerX, pointerY);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uIsLight, isLight ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const loop = (now) => {
      if (now - lastDrawTs >= 32) {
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
