/**
 * NFToken — Adaptive 3-Tier Optical Liquid Glass & Physical Motion Engine (v18)
 *
 * Tier 1 ("desktop-snell"): Desktop Chromium — full tri-channel R/G/B chromatic dispersion Snell's Law meniscus + Schlick Fresnel.
 * Tier 2 ("mobile-snell"): Android Chrome & Samsung Internet (e.g., Galaxy S24 Ultra) — GPU fast-path 4-primitive Snell's Law meniscus + caustic saturation + prismatic rim.
 * Tier 3 ("ios-optical"): iPhone/iPad Safari & WebKit/Firefox — high-vibrancy UIVisualEffectView optical blur + conic prismatic Fresnel rim + touch bloom + scroll-coupled specular angle drift.
 */
(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reducedTransparencyQuery = window.matchMedia("(prefers-reduced-transparency: reduce)");

  /* ==================== 3-TIER OPTICAL CAPABILITY DETECTION ==================== */
  function detectOpticalTier() {
    if (reducedTransparencyQuery.matches) return "reduced";

    const ua = navigator.userAgent || "";
    const isIOSWebKit =
      /\b(iPhone|iPad|iPod|CriOS|EdgiOS|FxiOS|OPiOS)\b/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isFirefox = /\bFirefox\//i.test(ua);
    if (isIOSWebKit || isFirefox) return "ios-optical";

    const uad = navigator.userAgentData;
    const isChromiumBrand = Boolean(
      uad?.brands?.some((b) => /Chromium|Google Chrome|Microsoft Edge|Samsung Internet|Opera|Brave/i.test(b.brand))
    );
    const isChromiumUA = /\b(Chrome|Edg|EdgA|SamsungBrowser|OPR)\//i.test(ua);
    if (!isChromiumBrand && !isChromiumUA) return "ios-optical";

    const isMobileUA = /\b(Android|Mobile|SamsungBrowser)\b/i.test(ua) || Boolean(uad?.mobile);
    const isCoarseSmall = window.matchMedia("(max-width: 900px) and (pointer: coarse)").matches;
    if (isMobileUA || isCoarseSmall) {
      /* Preserve locked 60-120fps on ultra-low-memory phones while unlocking live Snell refraction on Galaxy S24 Ultra & modern Androids */
      if (typeof navigator.deviceMemory === "number" && navigator.deviceMemory < 3) {
        return "ios-optical";
      }
      return "mobile-snell";
    }

    return "desktop-snell";
  }

  let OPTICAL_TIER = detectOpticalTier();

  /* ==================== SNELL'S LAW CONVEX SQUIRCLE MENISCUS ==================== */
  const convexSquircle = (x) => Math.pow(1 - Math.pow(1 - x, 4), 0.25);

  function calculateSnellProfile(thickness, bezel, ior, samples = 128) {
    const eta = 1 / ior;
    const profile = new Float64Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = i / samples;
      const y = convexSquircle(x);
      const dx = x < 1 ? 0.0001 : -0.0001;
      const deriv = (convexSquircle(x + dx) - y) / dx;
      const mag = Math.hypot(deriv, 1);
      const nx = -deriv / mag;
      const ny = -1 / mag;
      const dot = ny;
      const k = 1 - eta * eta * (1 - dot * dot);
      if (k < 0) {
        profile[i] = 0;
        continue;
      }
      const sq = Math.sqrt(k);
      const rx = -(eta * dot + sq) * nx;
      const ry = eta - (eta * dot + sq) * ny;
      profile[i] = rx * ((y * bezel + thickness) / ry);
    }
    return profile;
  }

  /* ==================== PIXEL-SPACE MAP GENERATOR + LRU CACHE ==================== */
  const MAX_CACHE = 32;
  const mapCache = new Map();
  let filterSeq = 0;

  const PRESETS = {
    dock: { ior: 1.94, thick: 44, bezel: 22, blur: 6.5, aber: 0.052, spec: 0.50, sat: 1.55 },
    "mobile-dock": { ior: 1.92, thick: 38, bezel: 20, blur: 11.5, aber: 0.044, spec: 0.54, sat: 1.62 },
    fab: { ior: 1.96, thick: 34, bezel: 19, blur: 9.5, aber: 0.046, spec: 0.58, sat: 1.65 },
    pill: { ior: 1.88, thick: 30, bezel: 15, blur: 10.5, aber: 0.036, spec: 0.48, sat: 1.52 },
    sheet: { ior: 1.98, thick: 56, bezel: 32, blur: 10.5, aber: 0.048, spec: 0.46, sat: 1.50 },
    gate: { ior: 1.96, thick: 54, bezel: 30, blur: 8.5, aber: 0.046, spec: 0.48, sat: 1.48 },
    popover: { ior: 1.90, thick: 36, bezel: 18, blur: 16.0, aber: 0.038, spec: 0.44, sat: 1.45 },
    toast: { ior: 1.90, thick: 36, bezel: 18, blur: 18.0, aber: 0.042, spec: 0.48, sat: 1.50 },
  };

  function generateOpticalMaps(w, h, radius, presetName, fastMobile) {
    const p = PRESETS[presetName] || PRESETS.sheet;
    const r = Math.max(4, Math.min(Math.round(radius), Math.floor(w / 2), Math.floor(h / 2)));
    const bezel = Math.max(2, Math.min(p.bezel, r - 1, Math.floor(Math.min(w, h) / 2) - 1));
    const key = `${w}x${h}r${r}:${presetName}:${fastMobile ? "m" : "d"}`;

    if (mapCache.has(key)) {
      const hit = mapCache.get(key);
      mapCache.delete(key);
      mapCache.set(key, hit);
      return hit;
    }

    const scaleDown = fastMobile ? 0.55 : Math.max(w, h) > 560 ? 0.65 : 0.85;
    const mw = Math.max(16, Math.round(w * scaleDown));
    const mh = Math.max(16, Math.round(h * scaleDown));
    const mr = Math.max(3, Math.min(r * scaleDown, mw / 2 - 0.5, mh / 2 - 0.5));
    const mBezel = Math.max(2, Math.min(bezel * scaleDown, mr - 0.5));

    const profile = calculateSnellProfile(p.thick * scaleDown, mBezel, p.ior, fastMobile ? 72 : 128);
    let maxDisp = 1;
    for (let i = 0; i < profile.length; i++) {
      const a = Math.abs(profile[i]);
      if (a > maxDisp) maxDisp = a;
    }

    const dc = document.createElement("canvas");
    dc.width = mw;
    dc.height = mh;
    const dctx = dc.getContext("2d");
    const dimg = dctx.createImageData(mw, mh);
    const dd = dimg.data;
    for (let i = 0; i < dd.length; i += 4) {
      dd[i] = 128;
      dd[i + 1] = 128;
      dd[i + 2] = 0;
      dd[i + 3] = 255;
    }

    const sc = document.createElement("canvas");
    sc.width = mw;
    sc.height = mh;
    const sctx = sc.getContext("2d");
    const simg = sctx.createImageData(mw, mh);
    const sd = simg.data;

    const rSq = mr * mr;
    const r1Sq = (mr + 1) ** 2;
    const rBSq = Math.max(mr - mBezel, 0) ** 2;
    const specWidth = Math.max(2.5, Math.min(mBezel * 0.86, mr * 0.86));
    const rSpecBSq = Math.max(mr - specWidth, 0) ** 2;
    const wB = mw - mr * 2;
    const hB = mh - mr * 2;
    const S = profile.length;
    const angle = Math.PI / 3;
    const sv0 = Math.cos(angle);
    const sv1 = Math.sin(angle);

    for (let y1 = 0; y1 < mh; y1++) {
      for (let x1 = 0; x1 < mw; x1++) {
        const x = x1 < mr ? x1 - mr : x1 >= mw - mr ? x1 - mr - wB : 0;
        const y = y1 < mr ? y1 - mr : y1 >= mh - mr ? y1 - mr - hB : 0;
        const dSq = x * x + y * y;
        if (dSq > r1Sq || dSq === 0) continue;
        const dist = Math.sqrt(dSq);
        const fromSide = mr - dist;
        const op = dSq < rSq ? 1 : Math.max(0, 1 - (dist - mr));
        if (op <= 0) continue;
        const idx = (y1 * mw + x1) * 4;

        if (dSq >= rBSq) {
          const cos = x / dist;
          const sin = y / dist;
          const bi = Math.min(((fromSide / mBezel) * S) | 0, S - 1);
          const disp = profile[Math.max(0, bi)] || 0;
          dd[idx] = (128 + (-cos * disp / maxDisp) * 127 * op + 0.5) | 0;
          dd[idx + 1] = (128 + (-sin * disp / maxDisp) * 127 * op + 0.5) | 0;
        }

        if (dSq >= rSpecBSq) {
          const cos = x / dist;
          const sin = -y / dist;
          const dot = Math.pow(Math.abs(cos * sv0 + sin * sv1), 1.35);
          const fresnel = Math.pow(Math.max(0, 1 - fromSide / specWidth), 3.1);
          const coeff = (0.26 + 0.74 * dot) * fresnel;
          sd[idx] = 255;
          sd[idx + 1] = 255;
          sd[idx + 2] = 255;
          sd[idx + 3] = Math.min(255, (255 * coeff * op + 0.5) | 0);
        }
      }
    }

    dctx.putImageData(dimg, 0, 0);
    sctx.putImageData(simg, 0, 0);

    const entry = {
      dispUrl: dc.toDataURL(),
      specUrl: sc.toDataURL(),
      cssMaxDisp: maxDisp / scaleDown,
      preset: p,
    };

    if (mapCache.size >= MAX_CACHE) {
      const oldestKey = mapCache.keys().next().value;
      mapCache.delete(oldestKey);
    }
    mapCache.set(key, entry);
    return entry;
  }

  let defsNode = null;
  function ensureDefsNode() {
    if (defsNode) return defsNode;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("id", "lg-optical-defs");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("color-interpolation-filters", "sRGB");
    svg.style.cssText = "position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;";
    defsNode = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    svg.appendChild(defsNode);
    document.body.prepend(svg);
    return defsNode;
  }

  function applyRootOpticalClass() {
    document.documentElement.dataset.lgTier = OPTICAL_TIER;
  }

  function updateGlassElementFilter(el) {
    if (OPTICAL_TIER === "reduced") {
      el.classList.add("is-lg-ios-optical");
      el.style.removeProperty("--lg-filter");
      return;
    }

    if (OPTICAL_TIER === "ios-optical") {
      el.classList.add("is-lg-ios-optical");
      el.classList.remove("is-lg-mobile-snell");
      el.style.removeProperty("--lg-filter");
      return;
    }

    const fastMobile = OPTICAL_TIER === "mobile-snell";
    el.classList.toggle("is-lg-mobile-snell", fastMobile);
    el.classList.remove("is-lg-ios-optical");

    if (el.hidden || el.offsetParent === null) return;
    const w = Math.round(el.offsetWidth);
    const h = Math.round(el.offsetHeight);
    if (w < 12 || h < 12) return;

    const presetName = el.dataset.lg || "sheet";
    const sizeKey = `${w}x${h}:${presetName}:${fastMobile ? "m" : "d"}`;
    if (el._lgSizeKey === sizeKey && el._lgSig) return;

    const cs = getComputedStyle(el);
    const rawR = parseFloat(cs.borderTopLeftRadius) || 28;
    const radius = Math.min(rawR, Math.floor(w / 2), Math.floor(h / 2));
    const geomSig = `${w}x${h}r${Math.round(radius)}:${presetName}:${fastMobile ? "m" : "d"}`;
    el._lgSizeKey = sizeKey;
    if (el._lgSig === geomSig) return;
    el._lgSig = geomSig;

    const { dispUrl, specUrl, cssMaxDisp, preset } = generateOpticalMaps(w, h, radius, presetName, fastMobile);
    const defs = ensureDefsNode();

    if (el._lgFilterEl) {
      el._lgFilterEl.remove();
    }

    filterSeq += 1;
    const fid = `lg-lens-${filterSeq}`;
    const wrapper = document.createElementNS("http://www.w3.org/2000/svg", "g");

    if (fastMobile) {
      /* Tier 2: Mobile GPU Fast-Path (4 primitives) — real live Snell's Law refraction + Fresnel caustic at 60-120fps on Android Chrome & Samsung Internet */
      const mobileScale = Math.min(cssMaxDisp, 38).toFixed(2);
      const mobileBlur = Math.max(4.5, preset.blur * 0.92).toFixed(2);
      wrapper.innerHTML = `
        <filter id="${fid}" x="0%" y="0%" width="100%" height="100%" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="${mobileBlur}" result="blurred" />
          <feImage href="${dispUrl}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="dmap" />
          <feDisplacementMap in="blurred" in2="dmap" scale="${mobileScale}" xChannelSelector="R" yChannelSelector="G" result="refracted" />
          <feColorMatrix in="refracted" type="saturate" values="${preset.sat}" result="sat" />
          <feImage href="${specUrl}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="spec" />
          <feComponentTransfer in="spec" result="specRim">
            <feFuncA type="linear" slope="${(preset.spec * 0.92).toFixed(2)}" />
          </feComponentTransfer>
          <feBlend in="specRim" in2="sat" mode="normal" />
        </filter>
      `;
    } else {
      /* Tier 1: Desktop Chromium — Full Tri-Channel Chromatic Dispersion Snell Meniscus */
      const scaleG = cssMaxDisp;
      const scaleR = scaleG * (1 + preset.aber);
      const scaleB = scaleG * (1 - preset.aber);
      wrapper.innerHTML = `
        <filter id="${fid}" x="0%" y="0%" width="100%" height="100%" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="${preset.blur}" result="blurred" />
          <feImage href="${dispUrl}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="dmap" />
          <feDisplacementMap in="blurred" in2="dmap" scale="${scaleR.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dR" />
          <feDisplacementMap in="blurred" in2="dmap" scale="${scaleG.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dG" />
          <feDisplacementMap in="blurred" in2="dmap" scale="${scaleB.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="dB" />
          <feColorMatrix in="dR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cR" />
          <feColorMatrix in="dG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cG" />
          <feColorMatrix in="dB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cB" />
          <feBlend in="cR" in2="cG" mode="screen" result="cRG" />
          <feBlend in="cRG" in2="cB" mode="screen" result="refracted" />
          <feColorMatrix in="refracted" type="saturate" values="${preset.sat}" result="sat" />
          <feImage href="${specUrl}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="spec" />
          <feComposite in="sat" in2="spec" operator="in" result="specSat" />
          <feComponentTransfer in="spec" result="specRim">
            <feFuncA type="linear" slope="${preset.spec}" />
          </feComponentTransfer>
          <feBlend in="specSat" in2="refracted" mode="normal" result="withCaustic" />
          <feBlend in="specRim" in2="withCaustic" mode="normal" />
        </filter>
      `;
    }

    const filterEl = wrapper.firstElementChild;
    defs.appendChild(filterEl);
    el._lgFilterEl = filterEl;
    el.style.setProperty("--lg-filter", `url(#${fid})`);
  }

  let glassObserver = null;
  let glassSurfaces = [];
  function observeGlassSurfaces() {
    if (!glassObserver && typeof ResizeObserver !== "undefined") {
      glassObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          updateGlassElementFilter(entry.target);
        }
      });
    }
    glassSurfaces = Array.from(document.querySelectorAll("[data-lg]"));
    for (const el of glassSurfaces) {
      glassObserver?.observe(el);
      updateGlassElementFilter(el);
    }
  }

  /* ==================== SCULPTED ARCHITECTURAL STUDIO BACKDROP ==================== */
  let currentBackdropMode = "dark";
  let lastCanvasW = 0;
  let lastCanvasH = 0;
  let lastCanvasKey = "";

  function paintStudioEnvironment(theme = "dark", force = false) {
    const canvas = document.getElementById("studio-backdrop");
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const proofMode = params.get("backdrop") === "proof";
    currentBackdropMode = proofMode ? "proof" : theme;
    const themeKey = `${currentBackdropMode}:${theme}`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round((window.innerWidth || 1440) * dpr));
    const h = Math.max(1, Math.round((window.innerHeight || 900) * dpr));

    /* Avoid GPU canvas reallocation during mobile URL-bar collapse/expand while touch-scrolling */
    if (!force && w === lastCanvasW && themeKey === lastCanvasKey && Math.abs(h - lastCanvasH) < Math.round(180 * dpr)) {
      return;
    }
    lastCanvasW = w;
    lastCanvasH = h;
    lastCanvasKey = themeKey;

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (proofMode) {
      const bg = theme === "light" ? "#eef0f5" : "#191d25";
      const bandColor = theme === "light" ? "rgba(28, 34, 46, 0.78)" : "rgba(236, 240, 248, 0.82)";
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(-Math.PI / 6);
      ctx.fillStyle = bandColor;
      const pitch = Math.round(44 * dpr);
      const thick = Math.round(16 * dpr);
      const diag = Math.hypot(w, h);
      for (let y = -diag; y < diag; y += pitch) {
        ctx.fillRect(-diag, y, diag * 2, thick);
      }
      ctx.restore();
      return;
    }

    if (theme === "light") {
      const base = ctx.createLinearGradient(0, 0, w, h);
      base.addColorStop(0, "#edece7");
      base.addColorStop(0.50, "#d7dde8");
      base.addColorStop(1, "#bfc8d8");
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);

      const sun = ctx.createRadialGradient(w * 0.20, h * 0.14, 10, w * 0.20, h * 0.14, Math.max(w, h) * 0.68);
      sun.addColorStop(0, "rgba(255, 253, 248, 0.96)");
      sun.addColorStop(0.55, "rgba(240, 243, 249, 0.45)");
      sun.addColorStop(1, "rgba(190, 198, 214, 0)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);

      ctx.beginPath();
      ctx.moveTo(-w * 0.08, h * 0.74);
      ctx.bezierCurveTo(w * 0.28, h * 0.50, w * 0.54, h * 0.16, w * 1.08, h * 0.24);
      ctx.lineTo(w * 1.08, h * 1.06);
      ctx.lineTo(-w * 0.08, h * 1.06);
      ctx.closePath();
      const wave = ctx.createLinearGradient(0, h * 0.18, w * 0.85, h * 0.92);
      wave.addColorStop(0, "rgba(255, 255, 255, 0.92)");
      wave.addColorStop(0.38, "rgba(196, 205, 220, 0.72)");
      wave.addColorStop(1, "rgba(156, 166, 186, 0.85)");
      ctx.fillStyle = wave;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-w * 0.08, h * 0.74);
      ctx.bezierCurveTo(w * 0.28, h * 0.50, w * 0.54, h * 0.16, w * 1.08, h * 0.24);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.98)";
      ctx.lineWidth = 2.8 * dpr;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(w * 0.86, h * 0.88, Math.max(w, h) * 0.34, 0, Math.PI * 2);
      const sphere = ctx.createRadialGradient(w * 0.68, h * 0.60, 12, w * 0.86, h * 0.88, Math.max(w, h) * 0.34);
      sphere.addColorStop(0, "rgba(255, 255, 255, 0.90)");
      sphere.addColorStop(0.50, "rgba(182, 192, 208, 0.65)");
      sphere.addColorStop(1, "rgba(142, 152, 172, 0.82)");
      ctx.fillStyle = sphere;
      ctx.fill();
      return;
    }

    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, "#1d2129");
    base.addColorStop(0.48, "#292f3c");
    base.addColorStop(1, "#171a22");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.22, h * 0.16, 10, w * 0.22, h * 0.16, Math.max(w, h) * 0.68);
    glow.addColorStop(0, "rgba(238, 234, 226, 0.26)");
    glow.addColorStop(0.52, "rgba(168, 176, 192, 0.11)");
    glow.addColorStop(1, "rgba(23, 26, 34, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.moveTo(-w * 0.08, h * 0.73);
    ctx.bezierCurveTo(w * 0.30, h * 0.54, w * 0.52, h * 0.16, w * 1.08, h * 0.24);
    ctx.lineTo(w * 1.08, h * 1.08);
    ctx.lineTo(-w * 0.08, h * 1.08);
    ctx.closePath();
    const wave = ctx.createLinearGradient(0, h * 0.18, w * 0.85, h * 0.92);
    wave.addColorStop(0, "rgba(228, 232, 240, 0.24)");
    wave.addColorStop(0.28, "rgba(120, 128, 144, 0.18)");
    wave.addColorStop(0.70, "rgba(32, 37, 47, 0.86)");
    wave.addColorStop(1, "#151820");
    ctx.fillStyle = wave;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-w * 0.08, h * 0.73);
    ctx.bezierCurveTo(w * 0.30, h * 0.54, w * 0.52, h * 0.16, w * 1.08, h * 0.24);
    ctx.strokeStyle = "rgba(255, 252, 246, 0.44)";
    ctx.lineWidth = 2.1 * dpr;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w * 0.86, h * 0.88, Math.max(w, h) * 0.36, 0, Math.PI * 2);
    const orb = ctx.createRadialGradient(w * 0.68, h * 0.60, 12, w * 0.86, h * 0.88, Math.max(w, h) * 0.36);
    orb.addColorStop(0, "rgba(216, 222, 232, 0.24)");
    orb.addColorStop(0.50, "rgba(76, 84, 98, 0.22)");
    orb.addColorStop(1, "rgba(22, 25, 33, 0.92)");
    ctx.fillStyle = orb;
    ctx.fill();
  }

  /* ==================== POINTER, TOUCH BLOOM & SCROLL-COUPLED SPECULAR ==================== */
  function bindInteractiveLighting() {
    let pending = false;
    let cx = -9999;
    let cy = -9999;

    const tick = () => {
      pending = false;
      const vh = window.innerHeight;
      for (const el of glassSurfaces) {
        if (el.hidden || el.offsetParent === null) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom < -40 || r.top > vh + 40) continue;
        el.style.setProperty("--px", `${Math.round(cx - r.left)}px`);
        el.style.setProperty("--py", `${Math.round(cy - r.top)}px`);
      }
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (reducedMotionQuery.matches || e.pointerType === "touch" || OPTICAL_TIER === "reduced") return;
        cx = e.clientX;
        cy = e.clientY;
        if (!pending) {
          pending = true;
          requestAnimationFrame(tick);
        }
      },
      { passive: true }
    );

    /* Tactile touch-down specular illumination on mobile glass controls */
    window.addEventListener(
      "pointerdown",
      (e) => {
        if (reducedMotionQuery.matches) return;
        const surface = e.target?.closest?.("[data-lg]");
        if (!surface) return;
        const r = surface.getBoundingClientRect();
        surface.style.setProperty("--px", `${Math.round(e.clientX - r.left)}px`);
        surface.style.setProperty("--py", `${Math.round(e.clientY - r.top)}px`);
        surface.classList.add("is-touch-bloom");
        clearTimeout(surface._bloomTimer);
        surface._bloomTimer = setTimeout(() => surface.classList.remove("is-touch-bloom"), 280);
      },
      { passive: true }
    );

    /* Scroll-coupled subtle specular angle drift scoped ONLY to optical mobile/iOS surfaces (never mutating :root!) */
    let scrollRaf = 0;
    window.addEventListener(
      "scroll",
      () => {
        if (
          reducedMotionQuery.matches ||
          scrollRaf ||
          (OPTICAL_TIER !== "ios-optical" && OPTICAL_TIER !== "mobile-snell")
        ) {
          return;
        }
        scrollRaf = requestAnimationFrame(() => {
          scrollRaf = 0;
          const y = window.scrollY || 0;
          const angleVal = `${(135 + Math.sin(y * 0.008) * 14).toFixed(1)}deg`;
          for (const el of glassSurfaces) {
            if (!el.hidden && el.offsetParent !== null) {
              el.style.setProperty("--lg-spec-angle", angleVal);
            }
          }
        });
      },
      { passive: true }
    );
  }

  /* ==================== MOTION-GRADE DAMPED SPRING SOLVER ==================== */
  class Spring2D {
    constructor({ stiffness = 420, damping = 32, mass = 0.86, onUpdate }) {
      this.k = stiffness;
      this.c = damping;
      this.m = mass;
      this.onUpdate = onUpdate;
      this.a = { x: 0, v: 0, target: 0 };
      this.b = { x: 0, v: 0, target: 0 };
      this.ready = false;
      this.raf = null;
      this.last = 0;
    }

    set(ta, tb, immediate = false) {
      this.a.target = ta;
      this.b.target = tb;
      if (!this.ready || immediate || reducedMotionQuery.matches) {
        this.a.x = ta;
        this.a.v = 0;
        this.b.x = tb;
        this.b.v = 0;
        this.ready = true;
        if (this.raf) {
          cancelAnimationFrame(this.raf);
          this.raf = null;
        }
        this.onUpdate(ta, tb, 0);
        return;
      }
      if (!this.raf) {
        this.last = performance.now();
        this.raf = requestAnimationFrame((now) => this._step(now));
      }
    }

    _integrate(ch, dt) {
      const f = -this.k * (ch.x - ch.target) - this.c * ch.v;
      ch.v += (f / this.m) * dt;
      ch.x += ch.v * dt;
    }

    _step(now) {
      const dt = Math.min(0.032, Math.max(0.001, (now - this.last) * 0.001));
      this.last = now;
      const sub = dt / 3;
      for (let i = 0; i < 3; i++) {
        this._integrate(this.a, sub);
        this._integrate(this.b, sub);
      }
      this.onUpdate(this.a.x, this.b.x, this.a.v);

      const doneA = Math.abs(this.a.x - this.a.target) < 0.2 && Math.abs(this.a.v) < 1.8;
      const doneB = Math.abs(this.b.x - this.b.target) < 0.2 && Math.abs(this.b.v) < 1.8;
      if (doneA && doneB) {
        this.a.x = this.a.target;
        this.a.v = 0;
        this.b.x = this.b.target;
        this.b.v = 0;
        this.onUpdate(this.a.x, this.b.x, 0);
        this.raf = null;
      } else {
        this.raf = requestAnimationFrame((ts) => this._step(ts));
      }
    }
  }

  function createSegmentedLens(container, selector) {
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
      onUpdate(x, w, vx) {
        const stretch = Math.min(1.035, 1 + Math.abs(vx) * 0.000025);
        thumb.style.width = `${Math.max(0, w).toFixed(2)}px`;
        thumb.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scaleX(${stretch.toFixed(4)})`;
      },
    });

    const sync = (immediate = false) => {
      const active = container.querySelector(`${selector}.is-active`);
      if (!active || container.offsetParent === null) {
        thumb.style.opacity = "0";
        return;
      }
      const w = active.offsetWidth;
      if (w < 2) {
        thumb.style.opacity = "0";
        return;
      }
      thumb.style.opacity = "1";
      spring.set(active.offsetLeft, w, immediate);
    };

    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => sync(true)).observe(container);
    }
    return { sync };
  }

  function createLedgerHighlighter(listEl, pillEl) {
    if (!listEl || !pillEl) return { sync() {} };
    const spring = new Spring2D({
      stiffness: 440,
      damping: 34,
      mass: 0.86,
      onUpdate(y, h) {
        pillEl.style.height = `${Math.max(0, h).toFixed(2)}px`;
        pillEl.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      },
    });

    let hadSelection = false;
    const sync = (immediate = false) => {
      const row = listEl.querySelector(".ledger-row.is-selected");
      if (!row || listEl.hidden || listEl.offsetParent === null) {
        pillEl.style.opacity = "0";
        hadSelection = false;
        return;
      }
      const h = row.offsetHeight;
      if (h < 4) {
        pillEl.style.opacity = "0";
        return;
      }
      pillEl.style.opacity = "1";
      spring.set(row.offsetTop, h, immediate || !hadSelection);
      hadSelection = true;
    };

    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => sync(true)).observe(listEl);
    }
    return { sync };
  }

  window.LiquidGlass = {
    get opticalTier() {
      return OPTICAL_TIER;
    },
    supportsSvgBackdrop: OPTICAL_TIER === "desktop-snell" || OPTICAL_TIER === "mobile-snell",
    init(initialTheme = "dark") {
      OPTICAL_TIER = detectOpticalTier();
      applyRootOpticalClass();
      paintStudioEnvironment(initialTheme, true);
      observeGlassSurfaces();
      bindInteractiveLighting();

      let resizeRaf = 0;
      window.addEventListener(
        "resize",
        () => {
          if (resizeRaf) return;
          resizeRaf = requestAnimationFrame(() => {
            resizeRaf = 0;
            const nextTier = detectOpticalTier();
            if (nextTier !== OPTICAL_TIER) {
              OPTICAL_TIER = nextTier;
              applyRootOpticalClass();
            }
            paintStudioEnvironment(
              currentBackdropMode === "proof"
                ? document.documentElement.getAttribute("data-theme") || "dark"
                : currentBackdropMode
            );
            this.refreshAll();
          });
        },
        { passive: true }
      );
    },
    setTheme(theme) {
      paintStudioEnvironment(theme, true);
    },
    refreshAll() {
      if (glassSurfaces.length === 0) {
        glassSurfaces = Array.from(document.querySelectorAll("[data-lg]"));
      }
      for (const el of glassSurfaces) {
        updateGlassElementFilter(el);
      }
    },
    createSegmentedLens,
    createLedgerHighlighter,
  };
})();
