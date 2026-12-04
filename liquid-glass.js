/**
 * Optical Liquid Glass & Damped Spring Engine
 * - Analytical superellipse convex bezel refraction maps (Snell's Law + chromatic micro-dispersion)
 * - Pointer-reactive Fresnel specular rim coordinates (--px, --py)
 * - Second-order damped harmonic spring solver for sliding glass lenses & selection continuity
 */
(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reducedTransparencyQuery = window.matchMedia("(prefers-reduced-transparency: reduce)");

  function buildConvexLensDataURI(width, height, radius, bezel, curvePower = 1.9) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    const img = ctx.createImageData(width, height);
    const d = img.data;
    const hw = width * 0.5;
    const hh = height * 0.5;
    const r = Math.min(radius, hw - 1, hh - 1);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const rx = x + 0.5 - hw;
        const ry = y + 0.5 - hh;
        const qx = Math.abs(rx) - (hw - r);
        const qy = Math.abs(ry) - (hh - r);

        const outX = Math.max(qx, 0);
        const outY = Math.max(qy, 0);
        const outLen = Math.hypot(outX, outY);
        const sdf = outLen + Math.min(Math.max(qx, qy), 0) - r;
        const distInside = -sdf;

        let dx = 0;
        let dy = 0;

        if (distInside > -2 && distInside < bezel) {
          let gx = 0;
          let gy = 0;
          if (outLen > 1e-4) {
            gx = (outX / outLen) * Math.sign(rx || 1);
            gy = (outY / outLen) * Math.sign(ry || 1);
          } else if (qx > qy) {
            gx = Math.sign(rx || 1);
          } else {
            gy = Math.sign(ry || 1);
          }

          const rimRatio = Math.max(0, Math.min(1, 1 - distInside / bezel));
          const mag = Math.pow(rimRatio, curvePower);
          dx = -gx * mag;
          dy = -gy * mag;
        }

        d[idx] = Math.max(0, Math.min(255, Math.round(128 + dx * 127)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dy * 127)));
        d[idx + 2] = 128;
        d[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL("image/png");
  }

  function installOpticalFilters() {
    if (document.getElementById("lg-optical-defs") || reducedTransparencyQuery.matches) return;

    const capsuleURI = buildConvexLensDataURI(440, 76, 38, 22, 1.85);
    const squircleURI = buildConvexLensDataURI(320, 320, 46, 28, 1.95);
    const pillURI = buildConvexLensDataURI(180, 64, 32, 16, 1.8);
    if (!capsuleURI || !squircleURI || !pillURI) return;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("id", "lg-optical-defs");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:fixed;width:0;height:0;pointer-events:none;opacity:0;";

    svg.innerHTML = `
      <defs>
        <filter id="lg-capsule-lens" x="-6%" y="-16%" width="112%" height="132%" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.005 0.024" result="soft" />
          <feImage href="${capsuleURI}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="soft" in2="map" scale="0.088" xChannelSelector="R" yChannelSelector="G" result="dispR" />
          <feDisplacementMap in="soft" in2="map" scale="0.070" xChannelSelector="R" yChannelSelector="G" result="dispG" />
          <feDisplacementMap in="soft" in2="map" scale="0.054" xChannelSelector="R" yChannelSelector="G" result="dispB" />
          <feColorMatrix in="dispR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rC" />
          <feColorMatrix in="dispG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="gC" />
          <feColorMatrix in="dispB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bC" />
          <feBlend in="rC" in2="gC" mode="screen" result="rgC" />
          <feBlend in="rgC" in2="bC" mode="screen" />
        </filter>

        <filter id="lg-squircle-lens" x="-5%" y="-5%" width="110%" height="110%" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.011 0.011" result="soft" />
          <feImage href="${squircleURI}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="soft" in2="map" scale="0.058" xChannelSelector="R" yChannelSelector="G" result="dispR" />
          <feDisplacementMap in="soft" in2="map" scale="0.048" xChannelSelector="R" yChannelSelector="G" result="dispG" />
          <feDisplacementMap in="soft" in2="map" scale="0.038" xChannelSelector="R" yChannelSelector="G" result="dispB" />
          <feColorMatrix in="dispR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rC" />
          <feColorMatrix in="dispG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="gC" />
          <feColorMatrix in="dispB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bC" />
          <feBlend in="rC" in2="gC" mode="screen" result="rgC" />
          <feBlend in="rgC" in2="bC" mode="screen" />
        </filter>

        <filter id="lg-pill-lens" x="-8%" y="-16%" width="116%" height="132%" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.010 0.022" result="soft" />
          <feImage href="${pillURI}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="soft" in2="map" scale="0.085" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    `;

    document.body.prepend(svg);
  }

  function bindSpecularTracking() {
    let rafPending = false;
    let clientX = -9999;
    let clientY = -9999;

    const updateSurfaces = () => {
      rafPending = false;
      const nodes = document.querySelectorAll("[data-lg-rim]");
      for (const el of nodes) {
        if (el.hidden || el.offsetParent === null) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -40 || rect.top > window.innerHeight + 40) continue;
        el.style.setProperty("--px", `${Math.round(clientX - rect.left)}px`);
        el.style.setProperty("--py", `${Math.round(clientY - rect.top)}px`);
      }
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (reducedMotionQuery.matches) return;
        clientX = e.clientX;
        clientY = e.clientY;
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(updateSurfaces);
        }
      },
      { passive: true }
    );
  }

  class Spring2D {
    constructor({ stiffness = 420, damping = 32, mass = 0.88, onUpdate }) {
      this.k = stiffness;
      this.c = damping;
      this.m = mass;
      this.onUpdate = onUpdate;
      this.a = { x: 0, v: 0, target: 0 };
      this.b = { x: 0, v: 0, target: 0 };
      this.initialized = false;
      this.rafId = null;
      this.lastTs = 0;
    }

    set(targetA, targetB, immediate = false) {
      this.a.target = targetA;
      this.b.target = targetB;

      if (!this.initialized || immediate || reducedMotionQuery.matches) {
        this.a.x = targetA;
        this.a.v = 0;
        this.b.x = targetB;
        this.b.v = 0;
        this.initialized = true;
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
        this.onUpdate(this.a.x, this.b.x, 0);
        return;
      }

      if (!this.rafId) {
        this.lastTs = performance.now();
        this.rafId = requestAnimationFrame((ts) => this._tick(ts));
      }
    }

    _stepChannel(ch, dt) {
      const force = -this.k * (ch.x - ch.target) - this.c * ch.v;
      ch.v += (force / this.m) * dt;
      ch.x += ch.v * dt;
    }

    _tick(now) {
      const rawDt = Math.min(0.032, Math.max(0.001, (now - this.lastTs) * 0.001));
      this.lastTs = now;
      const steps = 3;
      const subDt = rawDt / steps;
      for (let i = 0; i < steps; i++) {
        this._stepChannel(this.a, subDt);
        this._stepChannel(this.b, subDt);
      }

      this.onUpdate(this.a.x, this.b.x, this.a.v);

      const settledA = Math.abs(this.a.x - this.a.target) < 0.25 && Math.abs(this.a.v) < 2;
      const settledB = Math.abs(this.b.x - this.b.target) < 0.25 && Math.abs(this.b.v) < 2;
      if (settledA && settledB) {
        this.a.x = this.a.target;
        this.a.v = 0;
        this.b.x = this.b.target;
        this.b.v = 0;
        this.onUpdate(this.a.x, this.b.x, 0);
        this.rafId = null;
      } else {
        this.rafId = requestAnimationFrame((ts) => this._tick(ts));
      }
    }
  }

  function createSegmentedLens(container, itemSelector) {
    if (!container) return { sync() {} };

    let thumb = container.querySelector(".lg-sliding-thumb");
    if (!thumb) {
      thumb = document.createElement("span");
      thumb.className = "lg-sliding-thumb";
      thumb.setAttribute("aria-hidden", "true");
      container.prepend(thumb);
    }

    const spring = new Spring2D({
      stiffness: 430,
      damping: 33,
      mass: 0.85,
      onUpdate(x, width, vx) {
        const stretch = Math.min(1.035, 1 + Math.abs(vx) * 0.000025);
        thumb.style.width = `${Math.max(0, width).toFixed(2)}px`;
        thumb.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scaleX(${stretch.toFixed(4)})`;
      },
    });

    const sync = (immediate = false) => {
      const active = container.querySelector(`${itemSelector}.is-active`);
      if (!active || container.offsetParent === null) {
        thumb.style.opacity = "0";
        return;
      }
      const cRect = container.getBoundingClientRect();
      const aRect = active.getBoundingClientRect();
      if (aRect.width < 2) {
        thumb.style.opacity = "0";
        return;
      }
      thumb.style.opacity = "1";
      const offsetX = aRect.left - cRect.left + container.scrollLeft;
      spring.set(offsetX, aRect.width, immediate);
    };

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => sync(true));
      ro.observe(container);
    }

    return { sync };
  }

  function createLedgerHighlighter(container, pillEl) {
    if (!container || !pillEl) return { sync() {} };

    const spring = new Spring2D({
      stiffness: 440,
      damping: 34,
      mass: 0.86,
      onUpdate(y, height) {
        pillEl.style.height = `${Math.max(0, height).toFixed(2)}px`;
        pillEl.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      },
    });

    let hadActive = false;

    const sync = (immediate = false) => {
      const selected = container.querySelector(".ledger-row.is-selected");
      if (!selected || container.hidden || container.offsetParent === null) {
        pillEl.style.opacity = "0";
        hadActive = false;
        return;
      }
      const top = selected.offsetTop;
      const height = selected.offsetHeight;
      if (height < 4) {
        pillEl.style.opacity = "0";
        return;
      }
      pillEl.style.opacity = "1";
      spring.set(top, height, immediate || !hadActive);
      hadActive = true;
    };

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => sync(true));
      ro.observe(container);
    }

    return { sync };
  }

  window.LiquidGlass = {
    init() {
      installOpticalFilters();
      bindSpecularTracking();
    },
    createSegmentedLens,
    createLedgerHighlighter,
  };
})();
