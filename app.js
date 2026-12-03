(() => {
  "use strict";

  const DEFAULT_WORKER_URL = "https://nftoken-worker.ooog8c.workers.dev";
  const STORAGE_WORKER = "nf_studio_worker_url";
  const STORAGE_THEME = "nf_studio_theme_v3";
  const SESSION_PIN = "nf_studio_pin";

  const state = {
    workerUrl: "",
    pin: "",
    vault: [],
    activeTab: "dashboard",
    dashStep: "select",
    dashSearch: "",
    selectedId: null,
    quickMode: false,
    editingId: null,
    deletingId: null,
    searchQuery: "",
    theme: "dark",
    lastLinks: null,
  };

  const els = {
    spatialCanvas: document.getElementById("spatial-canvas"),
    lockScreen: document.getElementById("lock-screen"),
    lockSurface: document.querySelector(".lock-surface"),
    lockError: document.getElementById("lock-error"),
    pinDots: Array.from(document.querySelectorAll("#pin-dots .pin-dot")),
    lockWorkerBtn: document.getElementById("lock-worker-btn"),
    lockWorkerDot: document.getElementById("lock-worker-dot"),
    lockWorkerLabel: document.getElementById("lock-worker-label"),
    lockThemeBtn: document.getElementById("lock-theme-btn"),

    appShell: document.getElementById("app-shell"),
    brandSubtitle: document.getElementById("brand-subtitle"),
    themeColorMeta: document.getElementById("theme-color-meta"),
    segNav: document.getElementById("seg-nav"),
    segButtons: Array.from(document.querySelectorAll(".lg-seg-btn")),
    segLens: document.getElementById("seg-lens"),
    vaultCount: document.getElementById("vault-count"),
    workerStatusDot: document.getElementById("worker-status-dot"),
    workerStatusText: document.getElementById("worker-status-text"),
    statusSyncBtn: document.getElementById("status-sync-btn"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeIconSun: document.getElementById("theme-icon-sun"),
    themeIconMoon: document.getElementById("theme-icon-moon"),
    lockAppBtn: document.getElementById("lock-app-btn"),

    viewDashboard: document.getElementById("view-dashboard"),
    viewVault: document.getElementById("view-vault"),
    viewWorker: document.getElementById("view-worker"),

    dashStepSelect: document.getElementById("dash-step-select"),
    dashStepAction: document.getElementById("dash-step-action"),
    dashActionKicker: document.getElementById("dash-action-kicker"),
    dashActionHeading: document.getElementById("dash-action-heading"),
    dashBackBtn: document.getElementById("dash-back-btn"),
    dashChosenSummary: document.getElementById("dash-chosen-summary"),
    dashSearch: document.getElementById("dash-search"),
    cookieRows: document.getElementById("cookie-rows"),
    dashEmpty: document.getElementById("dash-empty"),
    dashAddBtn: document.getElementById("dash-add-btn"),
    emptyAddBtn: document.getElementById("empty-add-btn"),
    quickDrawer: document.getElementById("quick-drawer"),
    quickCookieInput: document.getElementById("quick-cookie-input"),
    quickDuplicateStatus: document.getElementById("quick-duplicate-status"),
    quickPasteBtn: document.getElementById("quick-paste-btn"),
    quickSaveBtn: document.getElementById("quick-save-btn"),
    quickClearBtn: document.getElementById("quick-clear-btn"),
    quickChooseBtn: document.getElementById("quick-choose-btn"),
    toggleQuickBtn: document.getElementById("toggle-quick-btn"),
    checkBtn: document.getElementById("check-btn"),
    checkResultPill: document.getElementById("check-result-pill"),
    generateBtn: document.getElementById("generate-btn"),

    resultsCard: document.getElementById("results-card"),
    resultsExpiry: document.getElementById("results-expiry"),
    outPc: document.getElementById("out-pc"),
    outPhone: document.getElementById("out-phone"),
    outTv: document.getElementById("out-tv"),
    openPc: document.getElementById("open-pc"),
    openPhone: document.getElementById("open-phone"),
    openTv: document.getElementById("open-tv"),

    vaultImportInput: document.getElementById("vault-import-input"),
    vaultImportBtn: document.getElementById("vault-import-btn"),
    vaultCheckAllBtn: document.getElementById("vault-check-all-btn"),
    vaultRenameAllBtn: document.getElementById("vault-rename-all-btn"),
    vaultPruneBtn: document.getElementById("vault-prune-btn"),
    vaultAddBtn: document.getElementById("vault-add-btn"),
    vaultDropzone: document.getElementById("vault-dropzone"),
    vaultSearch: document.getElementById("vault-search"),
    vaultManageList: document.getElementById("vault-manage-list"),

    workerTabBadge: document.getElementById("worker-tab-badge"),
    workerInlineForm: document.getElementById("worker-inline-form"),
    workerInlineInput: document.getElementById("worker-inline-input"),
    workerInlineFeedback: document.getElementById("worker-inline-feedback"),
    workerInlineTest: document.getElementById("worker-inline-test"),

    cookieDialog: document.getElementById("cookie-dialog"),
    cookieDialogTitle: document.getElementById("cookie-dialog-title"),
    cookieForm: document.getElementById("cookie-form"),
    cookieNameInput: document.getElementById("cookie-name-input"),
    cookieValueInput: document.getElementById("cookie-value-input"),
    cookieValueHint: document.getElementById("cookie-value-hint"),
    cookieDuplicateStatus: document.getElementById("cookie-duplicate-status"),
    dialogPasteBtn: document.getElementById("dialog-paste-btn"),
    cookieFormError: document.getElementById("cookie-form-error"),
    cookieSaveSubmit: document.getElementById("cookie-save-submit"),

    workerDialog: document.getElementById("worker-dialog"),
    workerForm: document.getElementById("worker-form"),
    workerUrlInput: document.getElementById("worker-url-input"),
    workerFormFeedback: document.getElementById("worker-form-feedback"),
    testWorkerBtn: document.getElementById("test-worker-btn"),

    deleteDialog: document.getElementById("delete-dialog"),
    deleteDialogCopy: document.getElementById("delete-dialog-copy"),
    confirmDeleteBtn: document.getElementById("confirm-delete-btn"),

    toast: document.getElementById("toast"),
  };

  let pinBuffer = "";
  let toastTimer = null;
  let glCtrl = null;

  function normalizeWorkerUrl(raw) {
    return String(raw || "").trim().replace(/\/+$/, "");
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2600);
  }

  function applyTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    localStorage.setItem(STORAGE_THEME, state.theme);
    const isLight = state.theme === "light";
    els.themeIconSun.toggleAttribute("hidden", isLight);
    els.themeIconMoon.toggleAttribute("hidden", !isLight);
    els.themeColorMeta?.setAttribute("content", isLight ? "#F6F7F9" : "#09090B");
    glCtrl?.update?.({ isLight });
  }

  function toggleTheme() {
    applyTheme(state.theme === "dark" ? "light" : "dark");
    showToast(state.theme === "light" ? "Light Appearance" : "Dark Appearance");
  }

  function updateFresnelVars(e, el) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const xPct = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
    const dx = e.clientX - (r.left + r.width * 0.5);
    const dy = e.clientY - (r.top + r.height * 0.5);
    const deg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
    el.style.setProperty("--lg-mx", `${xPct.toFixed(1)}%`);
    el.style.setProperty("--lg-my", `${yPct.toFixed(1)}%`);
    el.style.setProperty("--lg-angle", `${deg}deg`);
  }

  function formatRelativeDate(isoString) {
    if (!isoString) return "Synced";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Synced";
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return "Updated just now";
    if (diffSec < 3600) return `Updated ${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `Updated ${Math.floor(diffSec / 3600)}h ago`;
    return `Updated ${date.toLocaleDateString()}`;
  }

  function formatExpiry(expiresMs) {
    if (!expiresMs) return "Single-use NFToken URLs";
    const d = new Date(Number(expiresMs));
    if (Number.isNaN(d.getTime())) return "Single-use NFToken URLs";
    return `Expires ${d.toLocaleString()}`;
  }

  async function apiRequest(path, options = {}) {
    if (!state.workerUrl) throw new Error("Configure your Cloudflare Worker URL first.");
    const headers = { ...(options.headers || {}) };
    if (state.pin) headers["X-App-Pin"] = state.pin;
    if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    const res = await fetch(`${state.workerUrl}${path}`, { ...options, headers });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || payload.ok === false) {
      const err = new Error(payload.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return payload;
  }

  function setWorkerIndicator(online, label, kvBound = false) {
    els.lockWorkerDot.className = `status-dot ${online ? "online" : "offline"}`;
    els.lockWorkerLabel.textContent = label;
    els.workerStatusDot.className = `status-dot ${online ? "online" : "offline"}`;
    els.workerStatusText.textContent = label;
    els.brandSubtitle.textContent = online ? "Cloud Vault" : "Disconnected";
    els.workerTabBadge.textContent = online ? (kvBound ? "Connected · KV Ready" : "Bind KV") : "Offline";
    els.workerTabBadge.className = online && kvBound ? "badge-emerald" : "badge-neutral";
  }

  async function refreshWorkerHealth() {
    if (!state.workerUrl) {
      setWorkerIndicator(false, "No Worker");
      return false;
    }
    try {
      const res = await fetch(`${state.workerUrl}/api/health`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setWorkerIndicator(true, data.kvBound ? "Synced" : "Bind KV", Boolean(data.kvBound));
        return true;
      }
    } catch {
      // Offline handled below.
    }
    setWorkerIndicator(false, "Offline");
    return false;
  }

  /* PIN Lock Screen */
  function updatePinDots() {
    els.pinDots.forEach((dot, idx) => dot.classList.toggle("filled", idx < pinBuffer.length));
  }

  function triggerPinError(message) {
    els.lockError.textContent = message;
    els.lockError.hidden = false;
    els.lockSurface.classList.remove("shake");
    void els.lockSurface.offsetWidth;
    els.lockSurface.classList.add("shake");
    pinBuffer = "";
    updatePinDots();
  }

  async function attemptUnlock(pinToTry) {
    if (!state.workerUrl) {
      triggerPinError("Configure your Cloudflare Worker URL first.");
      return;
    }
    try {
      els.lockError.hidden = true;
      const res = await fetch(`${state.workerUrl}/api/auth/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinToTry }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        triggerPinError(data.error || "Incorrect PIN.");
        return;
      }
      state.pin = pinToTry;
      sessionStorage.setItem(SESSION_PIN, pinToTry);
      pinBuffer = "";
      updatePinDots();
      showWorkspace();
      await loadVault();
    } catch {
      triggerPinError("Could not reach Worker. Verify URL.");
    }
  }

  function handlePinDigit(digit) {
    if (pinBuffer.length >= 12) return;
    pinBuffer += digit;
    els.lockError.hidden = true;
    updatePinDots();
    if (pinBuffer.length === 4) attemptUnlock(pinBuffer);
  }

  function showLockScreen() {
    state.pin = "";
    state.vault = [];
    state.lastLinks = null;
    sessionStorage.removeItem(SESSION_PIN);
    els.appShell.hidden = true;
    els.lockScreen.hidden = false;
    pinBuffer = "";
    updatePinDots();
    els.lockError.hidden = true;
    refreshWorkerHealth();
  }

  function showWorkspace() {
    els.lockScreen.hidden = true;
    els.appShell.hidden = false;
    els.workerInlineInput.value = state.workerUrl || "";
    refreshWorkerHealth();
    switchTab(state.activeTab);
    requestAnimationFrame(positionSegLens);
  }

  function positionSegLens() {
    const activeBtn = els.segButtons.find((b) => b.classList.contains("is-active"));
    if (!activeBtn || !els.segLens || !els.segLens.parentElement) return;
    const padLeft = parseFloat(getComputedStyle(els.segLens.parentElement).paddingLeft) || 4;
    const offset = activeBtn.offsetLeft - padLeft;
    els.segLens.style.width = `${activeBtn.offsetWidth}px`;
    els.segLens.style.transform = `translateX(${offset}px)`;
  }

  function switchTab(tab) {
    if (tab === "dashboard" && state.activeTab === "dashboard" && state.dashStep === "action") {
      state.dashStep = "select";
    }
    state.activeTab = tab;
    els.segButtons.forEach((btn) => {
      const isAct = btn.dataset.tab === tab;
      btn.classList.toggle("is-active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });
    els.viewDashboard.hidden = tab !== "dashboard";
    els.viewVault.hidden = tab !== "vault";
    els.viewWorker.hidden = tab !== "worker";
    if (tab === "dashboard") renderDashboard();
    requestAnimationFrame(positionSegLens);
  }

  function enterActionStep() {
    state.dashStep = "action";
    state.lastLinks = null;
    setCheckPill(null, "");
    renderDashboard();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function decodeEscapesClient(raw) {
    if (!raw) return "";
    return String(raw)
      .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  }

  function normalizePlanLabelClient(rawPlan) {
    const clean = decodeEscapesClient(rawPlan).replace(/\s+/g, " ").trim();
    if (!clean) return "";
    const isHold = /on\s*hold/i.test(clean);
    const low = clean.toLowerCase();
    const hasAds = /\bads?\b|anuncios|werbung|anúncios|iklan|reklama|with_ads/i.test(low);
    let tier = clean;
    if (/premium|4k|uhd|ultra|cao[\s-]*cấp|cao-x20c/i.test(low)) {
      tier = "Premium";
    } else if (/standard|est[aá]ndar|padr[aã]o|standar|tiêu[\s-]*chuẩn/i.test(low)) {
      tier = hasAds ? "Standard Ads" : "Standard";
    } else if (/basic|b[aá]sic[oa]?|basis|essentiel|essencial|cơ[\s-]*bản/i.test(low)) {
      tier = hasAds ? "Basic Ads" : "Basic";
    } else if (/mobile|m[oó]vil/i.test(low)) {
      tier = "Mobile";
    } else if (/\bfree\b|no\s*active/i.test(low)) {
      tier = "Free";
    }
    return isHold && !/on\s*hold/i.test(tier) ? `${tier} (On Hold)` : tier;
  }

  function getPlanTierRank(item) {
    if (!item) return 99;
    if (item.lastStatus === "dead") return 90;
    const planStr = String(item.plan || item.name || "").toLowerCase();
    if (item.onHold || /on\s*hold/i.test(planStr)) return 75;
    if (item.hasActiveSub === false || /\bfree\b/i.test(planStr)) return 80;
    const hasAds = /\bads?\b|anuncios|werbung|anúncios|iklan|reklama/i.test(planStr);
    if (/premium|4k|uhd|ultra|cao[\s-]*cấp|cao-x20c/i.test(planStr)) return 10;
    if (/standard|est[aá]ndar|padr[aã]o|standar|tiêu[\s-]*chuẩn/i.test(planStr)) return hasAds ? 30 : 20;
    if (/basic|b[aá]sic[oa]?|basis|essentiel|essencial|cơ[\s-]*bản/i.test(planStr)) return hasAds ? 45 : 40;
    if (/mobile|m[oó]vil/i.test(planStr)) return 50;
    if (item.lastStatus === "alive") return 55;
    return 65;
  }

  function compareCookiesByRank(a, b) {
    const rankDiff = getPlanTierRank(a) - getPlanTierRank(b);
    if (rankDiff !== 0) return rankDiff;
    const aliveA = a?.lastStatus === "alive" ? 0 : 1;
    const aliveB = b?.lastStatus === "alive" ? 0 : 1;
    if (aliveA !== aliveB) return aliveA - aliveB;
    return String(a?.name || "").localeCompare(String(b?.name || ""), undefined, {
      numeric: true,
      sensitivity: "base",
    });
  }

  function countryCodeToFlagEmoji(code) {
    const cc = String(code || "").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return "";
    const fixed = cc === "UK" ? "GB" : cc;
    return String.fromCodePoint(0x1f1e6 + fixed.charCodeAt(0) - 65, 0x1f1e6 + fixed.charCodeAt(1) - 65);
  }

  function flagEmojiToCountryCode(flagStr) {
    const pts = Array.from(String(flagStr || "").trim());
    if (pts.length !== 2) return "";
    const c1 = pts[0].codePointAt(0);
    const c2 = pts[1].codePointAt(0);
    if (c1 >= 0x1f1e6 && c1 <= 0x1f1ff && c2 >= 0x1f1e6 && c2 <= 0x1f1ff) {
      return String.fromCharCode(65 + (c1 - 0x1f1e6), 65 + (c2 - 0x1f1e6));
    }
    return "";
  }

  function createCountryFlagNode(rawCode) {
    const cc = String(rawCode || "").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return null;
    const isoLower = (cc === "UK" ? "GB" : cc).toLowerCase();
    const emoji = countryCodeToFlagEmoji(cc);

    const wrap = document.createElement("span");
    wrap.className = "country-flag";
    wrap.title = cc;

    const img = document.createElement("img");
    img.className = "country-flag-img";
    img.src = `https://flagcdn.com/w40/${isoLower}.png`;
    img.alt = emoji || cc;
    img.width = 22;
    img.height = 16;
    img.loading = "lazy";

    const fb = document.createElement("span");
    fb.className = "country-flag-fallback";
    fb.textContent = emoji || cc;
    fb.toggleAttribute("hidden", true);

    img.addEventListener("error", () => {
      img.toggleAttribute("hidden", true);
      fb.toggleAttribute("hidden", false);
    });

    wrap.append(img, fb);
    return wrap;
  }

  const regionDisplayNames =
    typeof Intl !== "undefined" && Intl.DisplayNames
      ? new Intl.DisplayNames(["en"], { type: "region" })
      : null;

  function resolveRegionName(code) {
    const cc = String(code || "").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return "";
    const iso = cc === "UK" ? "GB" : cc;
    try {
      return regionDisplayNames?.of(iso) || iso;
    } catch {
      return iso;
    }
  }

  function extractAccountCountry(item) {
    const direct = String(item?.country || "").trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(direct)) return direct;
    const rawName = String(item?.name || "");
    const m = rawName.match(/·\s*([A-Za-z]{2}|[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF])(?:\s+\d+)?$/);
    if (!m) return "";
    return m[1].length === 2 ? m[1].toUpperCase() : flagEmojiToCountryCode(m[1]);
  }

  function formatCleanAccountTitle(item) {
    const rawName = decodeEscapesClient(String(item?.name || "Account")).trim();
    const m = rawName.match(/^(.*?)\s*·\s*([A-Za-z]{2}|[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF])(?:\s+(\d+))?$/);
    if (m) {
      const basePlan =
        item?.lastStatus === "alive" && item?.plan
          ? normalizePlanLabelClient(item.plan)
          : normalizePlanLabelClient(m[1]) || m[1].trim();
      return m[3] ? `${basePlan} #${m[3]}` : basePlan;
    }
    return rawName;
  }

  function formatCleanAccountSubtitle(item, cc) {
    const region = resolveRegionName(cc);
    if (item?.lastStatus === "dead") {
      return region ? `${region} · Expired session` : "Expired session";
    }
    if (item?.hasActiveSub === false) {
      const subNote = item?.onHold ? "Payment on hold" : "No active plan";
      return region ? `${region} · ${subNote}` : subNote;
    }
    const rel = formatRelativeDate(item?.updatedAt);
    return region ? `${region} · ${rel}` : rel;
  }

  function createAccountFlagTile(cc) {
    const tile = document.createElement("div");
    tile.className = "account-flag-tile";
    const flagNode = createCountryFlagNode(cc);
    if (flagNode) {
      tile.appendChild(flagNode);
    } else {
      tile.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a14.5 14.5 0 0 0 0 18"/><path d="M12 3a14.5 14.5 0 0 1 0 18"/></svg>';
    }
    return tile;
  }

  /* Vault & Dashboard Rendering */
  async function loadVault() {
    try {
      const data = await apiRequest("/api/cookies");
      state.vault = Array.isArray(data.cookies) ? data.cookies : [];
      state.vault.sort(compareCookiesByRank);
      if (state.selectedId && !state.vault.some((c) => c.id === state.selectedId)) {
        state.selectedId = null;
        if (!state.quickMode) state.dashStep = "select";
      }
      renderDashboard();
      renderVaultTab();
      requestAnimationFrame(positionSegLens);
    } catch (err) {
      if (err.status === 401) {
        showLockScreen();
        triggerPinError("Session expired. Enter PIN again.");
        return;
      }
      showToast(err.message);
    }
  }

  function formatStatusBadgeLabel(item) {
    if (item.lastStatus === "dead") return { cls: "badge-rose", text: "Dead" };
    if (item.lastStatus !== "alive") return { cls: "badge-neutral", text: "Unchecked" };

    const cleanPlan = normalizePlanLabelClient(item.plan);
    if (item.hasActiveSub === false) {
      const reason = item.onHold ? "On Hold" : "No Sub";
      return { cls: "badge-amber", text: reason };
    }
    return { cls: "badge-emerald", text: cleanPlan || "Active" };
  }

  function createStatusBadge(item) {
    const info = formatStatusBadgeLabel(item);
    if (!info) return null;
    const badge = document.createElement("span");
    badge.className = info.cls;
    badge.textContent = info.text;
    return badge;
  }

  function applyLocalCookieStatus(cookieId, res) {
    const idx = state.vault.findIndex((c) => c.id === cookieId);
    if (idx === -1) return;
    const prev = state.vault[idx];
    const nextStatus = res.status || (res.alive ? "alive" : "dead");
    state.vault[idx] = {
      ...prev,
      name: res.cookie?.name ? res.cookie.name : prev.name,
      lastStatus: nextStatus,
      checkedAt: res.checkedAt || new Date().toISOString(),
      plan: res.plan !== undefined ? res.plan : prev.plan,
      country: res.country !== undefined ? res.country : prev.country,
      hasActiveSub: res.hasActiveSub !== undefined ? res.hasActiveSub : prev.hasActiveSub,
      onHold: res.onHold !== undefined ? Boolean(res.onHold) : prev.onHold,
    };
    state.vault.sort(compareCookiesByRank);
  }

  function setCheckPill(status, text, countryCode = "") {
    if (!status) {
      els.checkResultPill.hidden = true;
      return;
    }
    els.checkResultPill.className =
      status === "alive"
        ? "badge-emerald"
        : status === "warn"
          ? "badge-amber"
          : status === "dead"
            ? "badge-rose"
            : "badge-neutral";
    els.checkResultPill.textContent = "";
    els.checkResultPill.append(document.createTextNode(text));
    if (countryCode) {
      const flagNode = createCountryFlagNode(countryCode);
      if (flagNode) {
        els.checkResultPill.append(document.createTextNode(" · "), flagNode);
      }
    }
    els.checkResultPill.hidden = false;
  }

  async function probeCookieStatus(payload) {
    try {
      return await apiRequest("/api/check", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (err.status !== 404) throw err;
      try {
        const gen = await apiRequest("/api/generate", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        return { ok: true, alive: true, status: "alive", expires: gen.expires ?? null };
      } catch (genErr) {
        if (genErr.status === 401 || genErr.status === 404) throw genErr;
        return { ok: true, alive: false, status: "dead", reason: genErr.message };
      }
    }
  }

  function matchesCookieQuery(item, query) {
    if (!query) return true;
    const cc = extractAccountCountry(item);
    const hay = [
      item.name,
      formatCleanAccountTitle(item),
      item.plan,
      normalizePlanLabelClient(item.plan),
      cc,
      resolveRegionName(cc),
      countryCodeToFlagEmoji(cc),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(query);
  }

  function buildAccountLeadNode(item) {
    const cc = extractAccountCountry(item);
    const lead = document.createElement("div");
    lead.className = "account-lead";

    const flagTile = createAccountFlagTile(cc);
    const main = document.createElement("div");
    main.className = "cookie-row-main";

    const title = document.createElement("strong");
    title.setAttribute("dir", "auto");
    title.textContent = formatCleanAccountTitle(item);

    const meta = document.createElement("span");
    meta.textContent = formatCleanAccountSubtitle(item, cc);

    main.append(title, meta);
    lead.append(flagTile, main);
    return lead;
  }

  function renderDashboard() {
    els.vaultCount.textContent = String(state.vault.length);

    const isActionStep = state.dashStep === "action";
    els.dashStepSelect.hidden = isActionStep;
    els.dashStepAction.hidden = !isActionStep;

    const sortedAll = [...state.vault].sort(compareCookiesByRank);
    const dashQuery = state.dashSearch.trim().toLowerCase();
    const filtered = sortedAll.filter((c) => matchesCookieQuery(c, dashQuery));

    els.cookieRows.innerHTML = "";
    const hasCookies = filtered.length > 0;
    els.cookieRows.hidden = !hasCookies;
    els.dashEmpty.hidden = state.vault.length > 0 || state.quickMode;

    for (const item of filtered) {
      const row = document.createElement("div");
      row.className = "lg-flat-row";
      const isSelected = !state.quickMode && state.selectedId === item.id;
      row.classList.toggle("is-selected", isSelected);
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(isSelected));
      row.setAttribute("tabindex", "0");

      const lead = buildAccountLeadNode(item);

      const tail = document.createElement("div");
      tail.className = "cookie-row-tail";

      const badge = createStatusBadge(item);
      if (badge) tail.appendChild(badge);

      if (isSelected) {
        const chooseBtn = document.createElement("button");
        chooseBtn.type = "button";
        chooseBtn.className = "lg-primary-pill dash-choose-btn";
        chooseBtn.textContent = "Choose →";
        chooseBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          enterActionStep();
        });
        tail.appendChild(chooseBtn);
      }

      row.append(lead, tail);
      const selectRow = () => {
        state.quickMode = false;
        state.selectedId = item.id;
        state.lastLinks = null;
        setCheckPill(null, "");
        renderDashboard();
      };
      row.addEventListener("click", selectRow);
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectRow();
        }
      });
      els.cookieRows.appendChild(row);
    }

    if (els.dashEmpty.hidden && state.vault.length > 0 && filtered.length === 0) {
      const noMatch = document.createElement("div");
      noMatch.className = "empty-row";
      const p = document.createElement("p");
      p.textContent = "No matching cookies.";
      noMatch.appendChild(p);
      els.cookieRows.hidden = false;
      els.cookieRows.appendChild(noMatch);
    }

    els.quickDrawer.hidden = !state.quickMode;
    els.toggleQuickBtn.setAttribute("aria-checked", String(state.quickMode));

    if (isActionStep) {
      els.dashChosenSummary.innerHTML = "";
      if (state.quickMode) {
        els.dashActionHeading.textContent = "Quick Paste Session";
        const info = document.createElement("div");
        info.className = "cookie-row-main";
        const strong = document.createElement("strong");
        strong.textContent = "One-Time Cookie";
        const span = document.createElement("span");
        span.textContent = "Verify session validity or generate sign-in links";
        info.append(strong, span);
        els.dashChosenSummary.appendChild(info);
      } else {
        const chosen = state.vault.find((c) => c.id === state.selectedId);
        if (!chosen) {
          state.dashStep = "select";
          els.dashStepSelect.hidden = false;
          els.dashStepAction.hidden = true;
          return;
        }
        els.dashActionHeading.textContent = "Account Access";
        const lead = buildAccountLeadNode(chosen);
        const tail = document.createElement("div");
        tail.className = "cookie-row-tail";
        const badge = createStatusBadge(chosen);
        if (badge) tail.appendChild(badge);
        els.dashChosenSummary.append(lead, tail);
      }
    }

    if (state.lastLinks) {
      els.outPc.value = state.lastLinks.loginUrl;
      els.outPhone.value = state.lastLinks.loginUrlPhone;
      els.outTv.value = state.lastLinks.loginUrlTv;
      els.openPc.href = state.lastLinks.loginUrl;
      els.openPhone.href = state.lastLinks.loginUrlPhone;
      els.openTv.href = state.lastLinks.loginUrlTv;
      els.resultsExpiry.textContent = formatExpiry(state.lastLinks.expires);
      els.resultsCard.hidden = false;
    } else {
      els.resultsCard.hidden = true;
    }
  }

  function renderVaultTab() {
    const query = state.searchQuery.trim().toLowerCase();
    const sorted = [...state.vault].sort(compareCookiesByRank);
    const filtered = sorted.filter((c) => matchesCookieQuery(c, query));
    els.vaultManageList.innerHTML = "";

    if (filtered.length === 0) {
      const row = document.createElement("div");
      row.className = "empty-row";
      const note = document.createElement("p");
      note.textContent = state.vault.length === 0 ? "No saved cookies yet." : "No matching cookies.";
      row.appendChild(note);
      els.vaultManageList.appendChild(row);
      return;
    }

    for (const item of filtered) {
      const row = document.createElement("div");
      row.className = "lg-grouped-row";

      const cc = extractAccountCountry(item);
      const lead = document.createElement("div");
      lead.className = "account-lead";
      const flagTile = createAccountFlagTile(cc);

      const info = document.createElement("div");
      info.className = "cookie-row-main";

      const rowHead = document.createElement("div");
      rowHead.className = "cookie-row-head";

      const title = document.createElement("strong");
      title.setAttribute("dir", "auto");
      title.textContent = formatCleanAccountTitle(item);
      rowHead.appendChild(title);

      const badge = createStatusBadge(item);
      if (badge) rowHead.appendChild(badge);

      const sub = document.createElement("span");
      sub.textContent = formatCleanAccountSubtitle(item, cc);

      info.append(rowHead, sub);
      lead.append(flagTile, info);

      const actions = document.createElement("div");
      actions.className = "manage-actions";

      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "lg-ghost-btn pill-xs";
      checkBtn.textContent = "Check";
      checkBtn.addEventListener("click", async () => {
        checkBtn.disabled = true;
        checkBtn.textContent = "Checking…";
        try {
          const res = await probeCookieStatus({ cookieId: item.id });
          applyLocalCookieStatus(item.id, res);
          renderDashboard();
          renderVaultTab();
          const label = formatStatusBadgeLabel(state.vault.find((c) => c.id === item.id) || {})?.text || (res.alive ? "Alive" : "Dead");
          showToast(`${item.name}: ${label}`);
        } catch (err) {
          showToast(err.message);
        } finally {
          checkBtn.disabled = false;
          checkBtn.textContent = "Check";
        }
      });

      const useBtn = document.createElement("button");
      useBtn.type = "button";
      useBtn.className = "lg-ghost-btn pill-xs";
      useBtn.textContent = "Use";
      useBtn.addEventListener("click", () => {
        state.quickMode = false;
        state.selectedId = item.id;
        state.lastLinks = null;
        setCheckPill(null, "");
        state.dashStep = "action";
        switchTab("dashboard");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "lg-ghost-btn pill-xs";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => openCookieDialog("edit", "", item.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "lg-ghost-btn pill-xs is-danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        state.deletingId = item.id;
        els.deleteDialogCopy.textContent = `Delete "${item.name}" permanently from Cloudflare KV?`;
        els.deleteDialog.showModal();
      });

      actions.append(checkBtn, useBtn, editBtn, delBtn);
      row.append(lead, actions);
      els.vaultManageList.appendChild(row);
    }
  }

  function getActivePayload() {
    if (state.quickMode) {
      const rawCookie = els.quickCookieInput.value.trim();
      if (!rawCookie) {
        showToast("Paste a cookie first");
        return null;
      }
      return { rawCookie };
    }
    if (state.selectedId) {
      return { cookieId: state.selectedId };
    }
    showToast("Select a saved cookie or enable Quick Paste");
    return null;
  }

  async function handleCheckActive() {
    const payload = getActivePayload();
    if (!payload) return;

    const labelSpan = els.checkBtn.querySelector("span");
    const prevText = labelSpan.textContent;
    els.checkBtn.disabled = true;
    labelSpan.textContent = "Checking…";
    setCheckPill("checking", "Checking cookie…");

    try {
      const res = await probeCookieStatus(payload);
      if (payload.cookieId) {
        applyLocalCookieStatus(payload.cookieId, res);
        renderDashboard();
        renderVaultTab();
      }
      if (!res.alive) {
        setCheckPill("dead", "Cookie Dead · Expired or Invalid");
        showToast("Cookie is dead or expired");
      } else if (res.hasActiveSub === false) {
        const cleanPlan = normalizePlanLabelClient(res.plan);
        const detail = res.onHold ? "On Hold" : cleanPlan || "No Active Plan";
        setCheckPill("warn", `No Active Sub · ${detail}`, res.country);
        showToast(`Cookie has no active plan (${detail})`);
      } else {
        const parts = ["Cookie Alive"];
        const cleanPlan = normalizePlanLabelClient(res.plan);
        if (cleanPlan) parts.push(cleanPlan);
        setCheckPill("alive", parts.join(" · "), res.country);
        const flagTxt = countryCodeToFlagEmoji(res.country);
        showToast(flagTxt ? `${parts.join(" · ")} · ${flagTxt}` : parts.join(" · "));
      }
    } catch (err) {
      setCheckPill("dead", err.message);
      showToast(err.message);
    } finally {
      els.checkBtn.disabled = false;
      labelSpan.textContent = prevText;
    }
  }

  let checkAllAborted = false;
  let checkAllRunning = false;

  async function handleCheckAllVault() {
    if (checkAllRunning) {
      checkAllAborted = true;
      els.vaultCheckAllBtn.textContent = "Stopping…";
      return;
    }
    if (state.vault.length === 0) {
      showToast("No saved cookies to check");
      return;
    }
    const prev = els.vaultCheckAllBtn.textContent;
    checkAllRunning = true;
    checkAllAborted = false;
    let aliveActive = 0;
    let noSub = 0;
    let dead = 0;

    try {
      const snapshot = [...state.vault];
      for (let i = 0; i < snapshot.length; i += 1) {
        if (checkAllAborted) break;
        const item = snapshot[i];
        els.vaultCheckAllBtn.textContent = `Stop (${i + 1}/${snapshot.length})`;
        const res = await probeCookieStatus({ cookieId: item.id });
        if (!res.alive) dead += 1;
        else if (res.hasActiveSub === false) noSub += 1;
        else aliveActive += 1;
        applyLocalCookieStatus(item.id, res);
        renderDashboard();
        renderVaultTab();
      }
      showToast(`Active: ${aliveActive} · No Sub: ${noSub} · Dead: ${dead}`);
    } catch (err) {
      showToast(err.message);
    } finally {
      checkAllRunning = false;
      els.vaultCheckAllBtn.textContent = prev;
    }
  }

  async function importCookieFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f && f.size < 2 * 1024 * 1024);
    if (files.length === 0) {
      showToast("No valid cookie files selected");
      return;
    }

    const prevText = els.vaultImportBtn.textContent;
    els.vaultImportBtn.disabled = true;
    els.vaultImportBtn.textContent = `Importing ${files.length}…`;

    try {
      const items = await Promise.all(
        files.map(async (f) => ({
          name: f.name.replace(/\.[^.]+$/, "") || f.name,
          rawCookie: await f.text(),
        }))
      );

      let added = 0;
      let dup = 0;
      let inv = 0;
      const chunkSize = 50;

      for (let i = 0; i < items.length; i += chunkSize) {
        const slice = items.slice(i, i + chunkSize);
        try {
          const res = await apiRequest("/api/cookies/import", {
            method: "POST",
            body: JSON.stringify({ items: slice }),
          });
          added += res.addedCount || 0;
          dup += res.duplicateCount || 0;
          inv += res.invalidCount || 0;
          if (Array.isArray(res.cookies)) {
            state.vault = res.cookies;
          }
        } catch (err) {
          if (err.status !== 404) throw err;
          for (const entry of slice) {
            try {
              await apiRequest("/api/cookies", { method: "POST", body: JSON.stringify(entry) });
              added += 1;
            } catch (e2) {
              if (e2.status === 409) dup += 1;
              else inv += 1;
            }
          }
          await loadVault();
        }
      }

      if (state.vault.length > 0 && !state.vault.some((c) => c.id === state.selectedId)) {
        state.selectedId = state.vault[0].id;
      }
      renderDashboard();
      renderVaultTab();
      showToast(`Imported ${added} (${dup} duplicate, ${inv} invalid)`);
    } catch (err) {
      showToast(err.message);
    } finally {
      els.vaultImportBtn.disabled = false;
      els.vaultImportBtn.textContent = prevText;
      els.vaultImportInput.value = "";
    }
  }

  async function handlePruneInactive() {
    const targets = state.vault.filter((c) => c.lastStatus === "dead" || c.hasActiveSub === false);
    if (targets.length === 0) {
      showToast("No checked dead or free cookies to remove");
      return;
    }
    const prev = els.vaultPruneBtn.textContent;
    els.vaultPruneBtn.disabled = true;
    els.vaultPruneBtn.textContent = "Removing…";

    try {
      try {
        const res = await apiRequest("/api/cookies/prune", { method: "POST", body: "{}" });
        state.vault = Array.isArray(res.cookies) ? res.cookies : state.vault;
        showToast(`Removed ${res.removedCount || targets.length} inactive cookie(s)`);
      } catch (err) {
        if (err.status !== 404) throw err;
        for (const t of targets) {
          await apiRequest(`/api/cookies/${encodeURIComponent(t.id)}`, { method: "DELETE" });
        }
        await loadVault();
        showToast(`Removed ${targets.length} inactive cookie(s)`);
      }
      if (!state.vault.some((c) => c.id === state.selectedId)) {
        state.selectedId = null;
        if (!state.quickMode) state.dashStep = "select";
      }
      state.lastLinks = null;
      renderDashboard();
      renderVaultTab();
    } catch (err) {
      showToast(err.message);
    } finally {
      els.vaultPruneBtn.disabled = false;
      els.vaultPruneBtn.textContent = prev;
    }
  }

  function formatSmartBaseClient(plan, country) {
    const p = normalizePlanLabelClient(plan);
    const c = String(country || "").trim().toUpperCase();
    const flag = countryCodeToFlagEmoji(c) || c;
    if (p && flag) return `${p} · ${flag}`;
    if (p) return p;
    if (flag) return `Account · ${flag}`;
    return "Account";
  }

  let autoNameAborted = false;
  let autoNameRunning = false;

  async function handleAutoNameAll() {
    if (autoNameRunning) {
      autoNameAborted = true;
      els.vaultRenameAllBtn.textContent = "Stopping…";
      return;
    }
    if (state.vault.length === 0) {
      showToast("No saved cookies to auto-name");
      return;
    }

    const prev = els.vaultRenameAllBtn.textContent;
    autoNameRunning = true;
    autoNameAborted = false;

    try {
      const needsProbe = state.vault.filter(
        (c) => !c.checkedAt || (c.lastStatus === "alive" && !c.plan && !c.country)
      );

      for (let i = 0; i < needsProbe.length; i += 1) {
        if (autoNameAborted) break;
        const item = needsProbe[i];
        els.vaultRenameAllBtn.textContent = `Stop (${i + 1}/${needsProbe.length})`;
        const res = await probeCookieStatus({ cookieId: item.id, autoName: true });
        applyLocalCookieStatus(item.id, res);
        renderDashboard();
        renderVaultTab();
      }

      if (!autoNameAborted) {
        els.vaultRenameAllBtn.textContent = "Renaming…";
        let renamedCount = 0;
        try {
          const renameRes = await apiRequest("/api/cookies/rename-all", { method: "POST", body: "{}" });
          if (Array.isArray(renameRes.cookies)) {
            state.vault = renameRes.cookies;
          } else {
            await loadVault();
          }
          renamedCount = renameRes.renamedCount ?? 0;
        } catch (err) {
          if (err.status !== 404) throw err;
          const used = new Set();
          for (const item of state.vault) {
            let nextName = item.name;
            if (item.plan || item.country || item.lastStatus === "dead") {
              const base =
                item.plan || item.country
                  ? formatSmartBaseClient(item.plan, item.country)
                  : "Dead";
              let n = 1;
              while (used.has(`${base} ${n}`.toLowerCase())) n += 1;
              nextName = `${base} ${n}`;
              used.add(nextName.toLowerCase());
            } else {
              used.add(String(item.name || "").trim().toLowerCase());
            }
            if (nextName !== item.name) {
              await apiRequest(`/api/cookies/${encodeURIComponent(item.id)}`, {
                method: "PUT",
                body: JSON.stringify({ name: nextName }),
              });
              renamedCount += 1;
            }
          }
          await loadVault();
        }
        renderDashboard();
        renderVaultTab();
        showToast(
          renamedCount > 0
            ? `Auto-named ${renamedCount} saved cookie(s)`
            : "All saved cookies already cleanly named"
        );
      } else {
        showToast("Auto-naming stopped");
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      autoNameRunning = false;
      els.vaultRenameAllBtn.textContent = prev;
    }
  }

  async function handleGenerate() {
    const payload = getActivePayload();
    if (!payload) return;

    const labelSpan = els.generateBtn.querySelector("span");
    const prevText = labelSpan.textContent;
    els.generateBtn.disabled = true;
    labelSpan.textContent = "Generating…";

    try {
      const result = await apiRequest("/api/generate", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.lastLinks = result;
      if (payload.cookieId) {
        applyLocalCookieStatus(payload.cookieId, { status: "alive" });
      }
      setCheckPill("alive", "Cookie Alive · Token Ready");
      renderDashboard();
      renderVaultTab();
      showToast("NFToken links generated");
    } catch (err) {
      if (payload.cookieId && err.status === 400) {
        applyLocalCookieStatus(payload.cookieId, { status: "dead", hasActiveSub: false });
        setCheckPill("dead", "Cookie Dead · Expired or Invalid");
        renderDashboard();
        renderVaultTab();
      }
      showToast(err.message);
    } finally {
      els.generateBtn.disabled = false;
      labelSpan.textContent = prevText;
    }
  }

  function extractNetflixIdClient(rawInput) {
    const text = String(rawInput || "").trim();
    if (!text) return "";

    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object") {
        const list = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed.cookies)
            ? parsed.cookies
            : null;
        if (list) {
          const found = list.find((x) => x && x.name === "NetflixId" && x.value != null);
          return found ? String(found.value) : "";
        }
        return parsed.NetflixId != null ? String(parsed.NetflixId) : "";
      }
    } catch {
      // Not JSON.
    }

    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      let parts = trimmed.split("\t");
      if (parts.length < 7) parts = trimmed.split(/\s+/);
      if (parts.length >= 7 && parts[5] === "NetflixId") {
        let val = parts[6];
        if (val.includes("%25")) {
          try { val = decodeURIComponent(val); } catch {}
        }
        return val;
      }
    }

    for (const line of text.split(/\r?\n/)) {
      let trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      if (trimmed.toLowerCase().startsWith("cookie:")) trimmed = trimmed.slice(7).trim();
      for (const part of trimmed.split(";")) {
        const eqIdx = part.indexOf("=");
        if (eqIdx === -1) continue;
        if (part.slice(0, eqIdx).trim() === "NetflixId") {
          return part.slice(eqIdx + 1).trim();
        }
      }
    }

    let single = text;
    if (single.length >= 2 && single[0] === single[single.length - 1] && (single[0] === '"' || single[0] === "'")) {
      single = single.slice(1, -1).trim();
    }
    if (
      single &&
      !/[\r\n\t\s]/.test(single) &&
      !single.startsWith("{") &&
      !single.startsWith("[") &&
      (single.length >= 20 || single.startsWith("v%3D") || single.startsWith("v="))
    ) {
      return single;
    }
    return "";
  }

  async function hashNetflixIdClient(val) {
    let s = String(val || "").trim();
    if (!s || !window.crypto?.subtle) return "";
    if (s.includes("%")) {
      try { s = decodeURIComponent(s); } catch {}
    }
    const bytes = new TextEncoder().encode(s);
    const digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function updateDuplicateIndicator(rawInput, statusEl, excludeId = null) {
    if (!statusEl) return;
    const trimmed = String(rawInput || "").trim();
    if (!trimmed) {
      statusEl.hidden = true;
      return;
    }

    const nid = extractNetflixIdClient(trimmed);
    if (!nid) {
      statusEl.className = "inline-feedback is-error";
      statusEl.textContent = "No valid NetflixId detected in pasted text.";
      statusEl.hidden = false;
      return;
    }

    const hash = await hashNetflixIdClient(nid);
    if (!hash) {
      statusEl.hidden = true;
      return;
    }

    const existing = state.vault.find((c) => c.id !== excludeId && c.fingerprint === hash);
    if (existing) {
      statusEl.className = "inline-feedback is-warning";
      statusEl.textContent = `Already stored in vault as "${existing.name}".`;
    } else {
      statusEl.className = "inline-feedback is-success";
      statusEl.textContent = "New cookie — not stored in vault yet.";
    }
    statusEl.hidden = false;
  }

  /* Dialogs */
  function openCookieDialog(mode, prefillRaw = "", editId = null) {
    state.editingId = mode === "edit" ? editId : null;
    els.cookieFormError.hidden = true;

    if (mode === "edit") {
      const current = state.vault.find((c) => c.id === editId);
      if (!current) return;
      els.cookieDialogTitle.textContent = "Edit Saved Cookie";
      els.cookieNameInput.required = true;
      els.cookieNameInput.placeholder = "Cookie name";
      els.cookieNameInput.value = current.name;
      els.cookieValueInput.value = "";
      els.cookieValueHint.textContent = "Leave cookie content blank to keep the existing stored cookie.";
    } else {
      els.cookieDialogTitle.textContent = "Add Saved Cookie";
      els.cookieNameInput.required = false;
      els.cookieNameInput.placeholder = "Auto: Plan · Country (leave blank)";
      els.cookieNameInput.value = "";
      els.cookieValueInput.value = prefillRaw;
      els.cookieValueHint.textContent = "Supports JSON, Netscape, Cookie header, or raw NetflixId.";
    }

    updateDuplicateIndicator(els.cookieValueInput.value, els.cookieDuplicateStatus, state.editingId);
    els.cookieDialog.showModal();
    els.cookieNameInput.focus();
  }

  function openWorkerDialog() {
    els.workerFormFeedback.hidden = true;
    els.workerUrlInput.value = state.workerUrl || "";
    els.workerDialog.showModal();
    els.workerUrlInput.focus();
  }

  async function testWorkerUrl(candidate, feedbackEl) {
    feedbackEl.hidden = false;
    if (!candidate) {
      feedbackEl.className = "inline-feedback is-error";
      feedbackEl.textContent = "Enter a valid Worker URL.";
      return;
    }
    feedbackEl.className = "inline-feedback";
    feedbackEl.textContent = "Checking Worker...";
    try {
      const res = await fetch(`${candidate}/api/health`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        feedbackEl.className = "inline-feedback is-success";
        feedbackEl.textContent = data.kvBound
          ? "Connected! COOKIES_KV is bound and ready."
          : "Worker reachable, but COOKIES_KV is not bound yet.";
      } else {
        throw new Error("Invalid response");
      }
    } catch {
      feedbackEl.className = "inline-feedback is-error";
      feedbackEl.textContent = "Unable to reach Worker URL.";
    }
  }

  /* Event Bindings */
  function bindEvents() {
    const onPointerGlow = (e) => {
      const el = e.target.closest("[data-fresnel]");
      if (el) updateFresnelVars(e, el);
    };
    document.addEventListener("pointermove", onPointerGlow, { passive: true });
    document.addEventListener("pointerdown", onPointerGlow, { passive: true });

    window.addEventListener("resize", () => requestAnimationFrame(positionSegLens));
    if (window.ResizeObserver && els.segNav) {
      new ResizeObserver(() => requestAnimationFrame(positionSegLens)).observe(els.segNav);
    }

    document.querySelectorAll(".keypad .key-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const digit = btn.dataset.key;
        const action = btn.dataset.action;
        if (digit !== undefined) handlePinDigit(digit);
        else if (action === "clear") {
          pinBuffer = "";
          els.lockError.hidden = true;
          updatePinDots();
        } else if (action === "backspace") {
          pinBuffer = pinBuffer.slice(0, -1);
          updatePinDots();
        }
      });
    });

    document.addEventListener("keydown", (e) => {
      if (els.lockScreen.hidden || els.workerDialog.open) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handlePinDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        pinBuffer = pinBuffer.slice(0, -1);
        updatePinDots();
      } else if (e.key === "Escape") {
        pinBuffer = "";
        updatePinDots();
      } else if (e.key === "Enter" && pinBuffer.length > 0) {
        e.preventDefault();
        attemptUnlock(pinBuffer);
      }
    });

    els.lockWorkerBtn.addEventListener("click", openWorkerDialog);
    els.lockThemeBtn.addEventListener("click", toggleTheme);
    els.themeToggleBtn.addEventListener("click", toggleTheme);
    els.lockAppBtn.addEventListener("click", showLockScreen);
    els.statusSyncBtn.addEventListener("click", () => switchTab("worker"));

    els.segButtons.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    els.dashAddBtn.addEventListener("click", () => openCookieDialog("add"));
    els.emptyAddBtn.addEventListener("click", () => openCookieDialog("add"));
    els.vaultAddBtn.addEventListener("click", () => openCookieDialog("add"));

    els.toggleQuickBtn.addEventListener("click", () => {
      state.quickMode = !state.quickMode;
      state.lastLinks = null;
      setCheckPill(null, "");
      renderDashboard();
      if (state.quickMode) els.quickCookieInput.focus();
    });

    els.quickPasteBtn.addEventListener("click", async () => {
      try {
        els.quickCookieInput.value = await navigator.clipboard.readText();
        updateDuplicateIndicator(els.quickCookieInput.value, els.quickDuplicateStatus);
        showToast("Pasted from clipboard");
      } catch {
        showToast("Press Ctrl+V to paste");
      }
    });

    els.quickCookieInput.addEventListener("input", () => {
      updateDuplicateIndicator(els.quickCookieInput.value, els.quickDuplicateStatus);
    });

    els.quickClearBtn.addEventListener("click", () => {
      els.quickCookieInput.value = "";
      els.quickDuplicateStatus.hidden = true;
      state.lastLinks = null;
      setCheckPill(null, "");
      renderDashboard();
    });

    els.quickSaveBtn.addEventListener("click", () => {
      openCookieDialog("add", els.quickCookieInput.value.trim());
    });

    els.quickChooseBtn?.addEventListener("click", () => {
      if (!els.quickCookieInput.value.trim()) {
        showToast("Paste a cookie first");
        return;
      }
      state.quickMode = true;
      enterActionStep();
    });

    els.dashBackBtn?.addEventListener("click", () => {
      state.dashStep = "select";
      renderDashboard();
    });

    els.dashSearch?.addEventListener("input", (e) => {
      state.dashSearch = e.target.value;
      renderDashboard();
    });

    els.checkBtn.addEventListener("click", handleCheckActive);
    els.vaultImportBtn.addEventListener("click", () => els.vaultImportInput.click());
    els.vaultImportInput.addEventListener("change", (e) => {
      if (e.target.files?.length) importCookieFiles(e.target.files);
    });
    els.vaultCheckAllBtn.addEventListener("click", handleCheckAllVault);
    els.vaultRenameAllBtn.addEventListener("click", handleAutoNameAll);
    els.vaultPruneBtn.addEventListener("click", handlePruneInactive);
    els.generateBtn.addEventListener("click", handleGenerate);

    els.vaultDropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      els.vaultDropzone.classList.add("is-dragover");
    });
    els.vaultDropzone.addEventListener("dragleave", () => {
      els.vaultDropzone.classList.remove("is-dragover");
    });
    els.vaultDropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      els.vaultDropzone.classList.remove("is-dragover");
      if (e.dataTransfer?.files?.length) importCookieFiles(e.dataTransfer.files);
    });

    els.vaultSearch.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderVaultTab();
    });

    els.cookieValueInput.addEventListener("input", () => {
      updateDuplicateIndicator(els.cookieValueInput.value, els.cookieDuplicateStatus, state.editingId);
    });

    els.dialogPasteBtn.addEventListener("click", async () => {
      try {
        els.cookieValueInput.value = await navigator.clipboard.readText();
        updateDuplicateIndicator(els.cookieValueInput.value, els.cookieDuplicateStatus, state.editingId);
      } catch {
        showToast("Press Ctrl+V to paste");
      }
    });

    document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById(btn.dataset.closeDialog)?.close();
      });
    });

    els.cookieForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      els.cookieFormError.hidden = true;
      const name = els.cookieNameInput.value.trim();
      const rawCookie = els.cookieValueInput.value.trim();

      if (state.editingId && !name) {
        els.cookieFormError.textContent = "Please enter a cookie name.";
        els.cookieFormError.hidden = false;
        return;
      }
      if (!state.editingId && !rawCookie) {
        els.cookieFormError.textContent = "Please paste the cookie value.";
        els.cookieFormError.hidden = false;
        return;
      }

      const prevBtnText = els.cookieSaveSubmit.textContent;
      els.cookieSaveSubmit.disabled = true;
      if (!state.editingId && !name) {
        els.cookieSaveSubmit.textContent = "Checking Plan & Saving…";
      }
      try {
        let saved;
        if (state.editingId) {
          saved = await apiRequest(`/api/cookies/${encodeURIComponent(state.editingId)}`, {
            method: "PUT",
            body: JSON.stringify({ name, rawCookie: rawCookie || undefined }),
          });
        } else {
          saved = await apiRequest("/api/cookies", {
            method: "POST",
            body: JSON.stringify({ name: name || undefined, rawCookie }),
          });
        }
        els.cookieDialog.close();
        state.quickMode = false;
        state.selectedId = saved.cookie.id;
        state.dashStep = "select";
        state.lastLinks = null;
        showToast(state.editingId ? "Cookie updated" : `Saved as "${saved.cookie.name}"`);
        await loadVault();
      } catch (err) {
        els.cookieFormError.textContent = err.message;
        els.cookieFormError.hidden = false;
      } finally {
        els.cookieSaveSubmit.disabled = false;
        els.cookieSaveSubmit.textContent = prevBtnText;
      }
    });

    els.confirmDeleteBtn.addEventListener("click", async () => {
      if (!state.deletingId) return;
      els.confirmDeleteBtn.disabled = true;
      try {
        await apiRequest(`/api/cookies/${encodeURIComponent(state.deletingId)}`, { method: "DELETE" });
        els.deleteDialog.close();
        state.deletingId = null;
        state.lastLinks = null;
        showToast("Saved cookie deleted");
        await loadVault();
      } catch (err) {
        showToast(err.message);
      } finally {
        els.confirmDeleteBtn.disabled = false;
      }
    });

    els.testWorkerBtn.addEventListener("click", () => {
      testWorkerUrl(normalizeWorkerUrl(els.workerUrlInput.value), els.workerFormFeedback);
    });

    els.workerInlineTest.addEventListener("click", () => {
      testWorkerUrl(normalizeWorkerUrl(els.workerInlineInput.value), els.workerInlineFeedback);
    });

    els.workerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const candidate = normalizeWorkerUrl(els.workerUrlInput.value);
      if (!candidate) return;
      state.workerUrl = candidate;
      localStorage.setItem(STORAGE_WORKER, candidate);
      els.workerDialog.close();
      await refreshWorkerHealth();
      showToast("Worker URL saved");
    });

    els.workerInlineForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const candidate = normalizeWorkerUrl(els.workerInlineInput.value);
      if (!candidate) return;
      state.workerUrl = candidate;
      localStorage.setItem(STORAGE_WORKER, candidate);
      await refreshWorkerHealth();
      showToast("Worker URL saved");
      await loadVault();
    });

    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const input = document.getElementById(btn.dataset.target);
        if (!input || !input.value) return;
        try {
          await navigator.clipboard.writeText(input.value);
        } catch {
          input.select();
          document.execCommand("copy");
        }
        const prev = btn.textContent;
        btn.textContent = "Copied";
        showToast("Link copied to clipboard");
        setTimeout(() => {
          btn.textContent = prev;
        }, 1500);
      });
    });
  }

  async function init() {
    const savedTheme = localStorage.getItem(STORAGE_THEME) || "dark";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    glCtrl = window.mountSpatialBackdrop?.(els.spatialCanvas, {
      isLight: savedTheme === "light",
      reducedMotion,
    });
    applyTheme(savedTheme);

    const urlParams = new URLSearchParams(window.location.search);
    const paramWorker = normalizeWorkerUrl(urlParams.get("worker"));
    if (paramWorker) {
      localStorage.setItem(STORAGE_WORKER, paramWorker);
      urlParams.delete("worker");
      const q = urlParams.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`);
    }

    state.workerUrl = normalizeWorkerUrl(localStorage.getItem(STORAGE_WORKER) || DEFAULT_WORKER_URL);
    bindEvents();

    const cachedPin = sessionStorage.getItem(SESSION_PIN);
    if (cachedPin && state.workerUrl) {
      try {
        const res = await fetch(`${state.workerUrl}/api/auth/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: cachedPin }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          state.pin = cachedPin;
          showWorkspace();
          await loadVault();
          return;
        }
      } catch {
        // Fall back to lock screen.
      }
    }

    showLockScreen();
  }

  init();
})();
