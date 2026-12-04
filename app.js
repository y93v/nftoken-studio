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
    selectedId: null,
    quickMode: false,
    mobileFocus: false,
    searchQuery: "",
    tierFilter: "all",
    editingId: null,
    deletingId: null,
    theme: "dark",
    lastLinks: null,
  };

  const els = {
    spatialCanvas: document.getElementById("spatial-canvas"),
    globalDropOverlay: document.getElementById("global-drop-overlay"),
    themeColorMeta: document.getElementById("theme-color-meta"),

    lockScreen: document.getElementById("lock-screen"),
    gateCard: document.querySelector(".gate-card"),
    lockError: document.getElementById("lock-error"),
    pinSlots: Array.from(document.querySelectorAll("#pin-dots .pin-slot")),
    lockWorkerBtn: document.getElementById("lock-worker-btn"),
    lockWorkerDot: document.getElementById("lock-worker-dot"),
    lockWorkerLabel: document.getElementById("lock-worker-label"),
    lockThemeBtn: document.getElementById("lock-theme-btn"),

    appShell: document.getElementById("app-shell"),
    studioSplit: document.querySelector(".studio-split"),
    workerStatusDot: document.getElementById("worker-status-dot"),
    workerStatusText: document.getElementById("worker-status-text"),
    statusSyncBtn: document.getElementById("status-sync-btn"),
    navQuickBtn: document.getElementById("nav-quick-btn"),
    vaultImportInput: document.getElementById("vault-import-input"),
    vaultImportBtn: document.getElementById("vault-import-btn"),
    dashAddBtn: document.getElementById("dash-add-btn"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeIconSun: document.getElementById("theme-icon-sun"),
    themeIconMoon: document.getElementById("theme-icon-moon"),
    lockAppBtn: document.getElementById("lock-app-btn"),

    kpiTotal: document.getElementById("kpi-total"),
    kpiActive: document.getElementById("kpi-active"),
    kpiPremium: document.getElementById("kpi-premium"),
    kpiInactive: document.getElementById("kpi-inactive"),
    vaultPruneBtn: document.getElementById("vault-prune-btn"),

    dashSearch: document.getElementById("dash-search"),
    vaultCheckAllBtn: document.getElementById("vault-check-all-btn"),
    vaultRenameAllBtn: document.getElementById("vault-rename-all-btn"),
    filterChips: Array.from(document.querySelectorAll("#tier-filters .filter-chip")),
    cookieRows: document.getElementById("cookie-rows"),
    dashEmpty: document.getElementById("dash-empty"),
    emptyImportBtn: document.getElementById("empty-import-btn"),
    emptyAddBtn: document.getElementById("empty-add-btn"),

    inspectorPane: document.getElementById("inspector-pane"),
    dashBackBtn: document.getElementById("dash-back-btn"),
    inspTabAccount: document.getElementById("insp-tab-account"),
    inspTabQuick: document.getElementById("insp-tab-quick"),
    inspectorIdle: document.getElementById("inspector-idle"),
    idleQuickBtn: document.getElementById("idle-quick-btn"),
    inspectorActive: document.getElementById("inspector-active"),
    dashChosenCard: document.getElementById("dash-chosen-card"),
    dashChosenSummary: document.getElementById("dash-chosen-summary"),
    inspEditBtn: document.getElementById("insp-edit-btn"),
    inspDeleteBtn: document.getElementById("insp-delete-btn"),

    quickDrawer: document.getElementById("quick-drawer"),
    quickCookieInput: document.getElementById("quick-cookie-input"),
    quickDuplicateStatus: document.getElementById("quick-duplicate-status"),
    quickPasteBtn: document.getElementById("quick-paste-btn"),
    quickSaveBtn: document.getElementById("quick-save-btn"),
    quickClearBtn: document.getElementById("quick-clear-btn"),

    checkStatusWrap: document.getElementById("check-status-wrap"),
    checkResultPill: document.getElementById("check-result-pill"),
    checkBtn: document.getElementById("check-btn"),
    generateBtn: document.getElementById("generate-btn"),

    resultsCard: document.getElementById("results-card"),
    resultsExpiry: document.getElementById("results-expiry"),
    outPc: document.getElementById("out-pc"),
    outPhone: document.getElementById("out-phone"),
    outTv: document.getElementById("out-tv"),
    openPc: document.getElementById("open-pc"),
    openPhone: document.getElementById("open-phone"),
    openTv: document.getElementById("open-tv"),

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
  let dragDepth = 0;

  const regionDisplayNames =
    typeof Intl !== "undefined" && Intl.DisplayNames
      ? new Intl.DisplayNames(["en"], { type: "region" })
      : null;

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
    els.themeColorMeta?.setAttribute("content", isLight ? "#F3F4F8" : "#08090C");
    glCtrl?.update?.({ isLight });
  }

  function toggleTheme() {
    applyTheme(state.theme === "dark" ? "light" : "dark");
    showToast(state.theme === "light" ? "Light Theme" : "Dark Studio Theme");
  }

  function formatRelativeDate(isoString) {
    if (!isoString) return "Synced";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Synced";
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return "Verified just now";
    if (diffSec < 3600) return `Checked ${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `Checked ${Math.floor(diffSec / 3600)}h ago`;
    return `Checked ${date.toLocaleDateString()}`;
  }

  function formatExpiry(expiresMs) {
    if (!expiresMs) return "Single-use NFToken session";
    const d = new Date(Number(expiresMs));
    if (Number.isNaN(d.getTime())) return "Single-use NFToken session";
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

  function setWorkerIndicator(online, label) {
    els.lockWorkerDot.className = `led-dot ${online ? "online" : "offline"}`;
    els.lockWorkerLabel.textContent = label;
    els.workerStatusDot.className = `led-dot ${online ? "online" : "offline"}`;
    els.workerStatusText.textContent = label;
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
        setWorkerIndicator(true, data.kvBound ? "Cloud Synced" : "Bind KV");
        return true;
      }
    } catch {
      // Handled below.
    }
    setWorkerIndicator(false, "Offline");
    return false;
  }

  /* ==================== PIN GATE ==================== */
  function updatePinSlots() {
    els.pinSlots.forEach((slot, idx) => slot.classList.toggle("filled", idx < pinBuffer.length));
  }

  function triggerPinError(message) {
    els.lockError.textContent = message;
    els.lockError.hidden = false;
    els.gateCard.classList.remove("shake");
    void els.gateCard.offsetWidth;
    els.gateCard.classList.add("shake");
    pinBuffer = "";
    updatePinSlots();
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
      updatePinSlots();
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
    updatePinSlots();
    if (pinBuffer.length === 4) attemptUnlock(pinBuffer);
  }

  function showLockScreen() {
    state.pin = "";
    state.vault = [];
    state.selectedId = null;
    state.mobileFocus = false;
    state.lastLinks = null;
    sessionStorage.removeItem(SESSION_PIN);
    els.appShell.hidden = true;
    els.lockScreen.hidden = false;
    pinBuffer = "";
    updatePinSlots();
    els.lockError.hidden = true;
    refreshWorkerHealth();
  }

  function showWorkspace() {
    els.lockScreen.hidden = true;
    els.appShell.hidden = false;
    refreshWorkerHealth();
    renderStudio();
  }

  /* ==================== PLAN RANKING & COUNTRY FLAGS ==================== */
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

  function createFlagBoxNode(cc) {
    const box = document.createElement("div");
    box.className = "flag-box";
    const clean = String(cc || "").trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(clean)) {
      const isoLower = (clean === "UK" ? "GB" : clean).toLowerCase();
      const emoji = countryCodeToFlagEmoji(clean);
      const img = document.createElement("img");
      img.className = "country-flag-img";
      img.src = `https://flagcdn.com/w40/${isoLower}.png`;
      img.alt = emoji || clean;
      img.width = 22;
      img.height = 16;
      img.loading = "lazy";

      const fb = document.createElement("span");
      fb.className = "country-flag-fallback";
      fb.textContent = emoji || clean;
      fb.toggleAttribute("hidden", true);

      img.addEventListener("error", () => {
        img.toggleAttribute("hidden", true);
        fb.toggleAttribute("hidden", false);
      });
      box.title = resolveRegionName(clean);
      box.append(img, fb);
    } else {
      box.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M12 3a14.5 14.5 0 0 0 0 18"/><path d="M12 3a14.5 14.5 0 0 1 0 18"/></svg>';
    }
    return box;
  }

  function formatStatusBadgeLabel(item) {
    if (item.lastStatus === "dead") return { cls: "status-tag is-rose", text: "Dead" };
    if (item.lastStatus !== "alive") return { cls: "status-tag", text: "Unchecked" };
    const cleanPlan = normalizePlanLabelClient(item.plan);
    if (item.hasActiveSub === false) {
      return { cls: "status-tag is-amber", text: item.onHold ? "On Hold" : "No Sub" };
    }
    return { cls: "status-tag is-emerald", text: cleanPlan || "Active" };
  }

  function createStatusBadge(item) {
    const info = formatStatusBadgeLabel(item);
    const span = document.createElement("span");
    span.className = info.cls;
    span.textContent = info.text;
    return span;
  }

  /* ==================== FILTERING & TELEMETRY ==================== */
  function matchesTierFilter(item, filter) {
    if (filter === "all") return true;
    const rank = getPlanTierRank(item);
    if (filter === "inactive") {
      return item.lastStatus === "dead" || item.hasActiveSub === false || rank >= 75;
    }
    if (item.lastStatus === "dead" || item.hasActiveSub === false) return false;
    if (filter === "premium") return rank === 10;
    if (filter === "standard") return rank === 20 || rank === 30;
    if (filter === "basic") return rank === 40 || rank === 45 || rank === 50;
    return true;
  }

  function matchesSearchQuery(item, query) {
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

  function renderTelemetry() {
    const total = state.vault.length;
    const active = state.vault.filter((c) => c.lastStatus === "alive" && c.hasActiveSub !== false).length;
    const premium = state.vault.filter(
      (c) => c.lastStatus !== "dead" && c.hasActiveSub !== false && getPlanTierRank(c) === 10
    ).length;
    const inactive = state.vault.filter((c) => c.lastStatus === "dead" || c.hasActiveSub === false).length;

    els.kpiTotal.textContent = String(total);
    els.kpiActive.textContent = String(active);
    els.kpiPremium.textContent = String(premium);
    els.kpiInactive.textContent = String(inactive);

    if (inactive > 0) {
      els.vaultPruneBtn.hidden = false;
      els.vaultPruneBtn.textContent = `Clean (${inactive})`;
    } else {
      els.vaultPruneBtn.hidden = true;
    }
  }

  /* ==================== STUDIO RENDERING ==================== */
  async function loadVault() {
    try {
      const data = await apiRequest("/api/cookies");
      state.vault = Array.isArray(data.cookies) ? data.cookies : [];
      state.vault.sort(compareCookiesByRank);
      if (state.selectedId && !state.vault.some((c) => c.id === state.selectedId)) {
        state.selectedId = null;
        if (!state.quickMode) state.mobileFocus = false;
      }
      renderStudio();
    } catch (err) {
      if (err.status === 401) {
        showLockScreen();
        triggerPinError("Session expired. Enter PIN again.");
        return;
      }
      showToast(err.message);
    }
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

  function setCheckPill(status, text) {
    if (!status) {
      els.checkStatusWrap.hidden = true;
      return;
    }
    els.checkResultPill.className =
      status === "alive"
        ? "status-tag is-emerald"
        : status === "warn"
          ? "status-tag is-amber"
          : status === "dead"
            ? "status-tag is-rose"
            : "status-tag";
    els.checkResultPill.textContent = text;
    els.checkStatusWrap.hidden = false;
  }

  function buildIdentityNode(item) {
    const cc = extractAccountCountry(item);
    const wrap = document.createElement("div");
    wrap.className = "card-identity";

    const flagBox = createFlagBoxNode(cc);
    const titles = document.createElement("div");
    titles.className = "card-titles";

    const strong = document.createElement("strong");
    strong.setAttribute("dir", "auto");
    strong.textContent = formatCleanAccountTitle(item);

    const sub = document.createElement("span");
    sub.textContent = formatCleanAccountSubtitle(item, cc);

    titles.append(strong, sub);
    wrap.append(flagBox, titles);
    return wrap;
  }

  function openMobileInspector() {
    state.mobileFocus = true;
    renderStudio();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderStudio() {
    renderTelemetry();

    const showMobileInsp = state.mobileFocus && (Boolean(state.selectedId) || state.quickMode);
    els.studioSplit.classList.toggle("is-inspector-open", showMobileInsp);
    els.appShell.classList.toggle("is-mobile-focus", showMobileInsp);

    els.filterChips.forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.filter === state.tierFilter);
    });

    const sortedAll = [...state.vault].sort(compareCookiesByRank);
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = sortedAll.filter(
      (c) => matchesTierFilter(c, state.tierFilter) && matchesSearchQuery(c, q)
    );

    els.cookieRows.innerHTML = "";
    if (state.vault.length === 0) {
      els.cookieRows.hidden = true;
      els.dashEmpty.hidden = false;
    } else {
      els.dashEmpty.hidden = true;
      els.cookieRows.hidden = false;

      if (filtered.length === 0) {
        const emptyFilter = document.createElement("div");
        emptyFilter.className = "empty-stage";
        emptyFilter.style.gridColumn = "1 / -1";
        emptyFilter.innerHTML = "<h3>No Matching Accounts</h3><p>Try clearing your search or switching tier filters.</p>";
        els.cookieRows.appendChild(emptyFilter);
      } else {
        for (const item of filtered) {
          const card = document.createElement("div");
          card.className = "account-card";
          const isSelected = !state.quickMode && state.selectedId === item.id;
          card.classList.toggle("is-selected", isSelected);
          card.setAttribute("role", "option");
          card.setAttribute("aria-selected", String(isSelected));
          card.setAttribute("tabindex", "0");

          const top = document.createElement("div");
          top.className = "card-top";
          top.append(buildIdentityNode(item), createStatusBadge(item));

          const foot = document.createElement("div");
          foot.className = "card-foot";

          const miniTools = document.createElement("div");
          miniTools.className = "card-mini-tools";

          const checkMini = document.createElement("button");
          checkMini.type = "button";
          checkMini.className = "mini-tool-btn";
          checkMini.textContent = "Check";
          checkMini.addEventListener("click", async (e) => {
            e.stopPropagation();
            checkMini.disabled = true;
            checkMini.textContent = "...";
            try {
              const res = await probeCookieStatus({ cookieId: item.id });
              applyLocalCookieStatus(item.id, res);
              renderStudio();
              showToast(`${formatCleanAccountTitle(item)}: ${res.alive ? "Alive" : "Dead"}`);
            } catch (err) {
              showToast(err.message);
            }
          });

          const editMini = document.createElement("button");
          editMini.type = "button";
          editMini.className = "mini-tool-btn";
          editMini.textContent = "Edit";
          editMini.addEventListener("click", (e) => {
            e.stopPropagation();
            openCookieDialog("edit", "", item.id);
          });

          const delMini = document.createElement("button");
          delMini.type = "button";
          delMini.className = "mini-tool-btn is-del";
          delMini.textContent = "Delete";
          delMini.addEventListener("click", (e) => {
            e.stopPropagation();
            state.deletingId = item.id;
            els.deleteDialogCopy.textContent = `Delete "${formatCleanAccountTitle(item)}" permanently from Cloudflare KV?`;
            els.deleteDialog.showModal();
          });

          miniTools.append(checkMini, editMini, delMini);
          foot.appendChild(miniTools);

          if (isSelected) {
            const chooseBtn = document.createElement("button");
            chooseBtn.type = "button";
            chooseBtn.className = "dash-choose-btn";
            chooseBtn.textContent = "Choose →";
            chooseBtn.addEventListener("click", (e) => {
              e.stopPropagation();
              openMobileInspector();
            });
            foot.appendChild(chooseBtn);
          } else {
            const hint = document.createElement("span");
            hint.className = "card-select-hint";
            hint.textContent = "Select";
            foot.appendChild(hint);
          }

          card.append(top, foot);
          const onSelectCard = () => {
            if (state.selectedId !== item.id || state.quickMode) {
              state.quickMode = false;
              state.selectedId = item.id;
              state.lastLinks = null;
              setCheckPill(null, "");
              renderStudio();
            }
          };
          card.addEventListener("click", onSelectCard);
          card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelectCard();
            }
          });

          els.cookieRows.appendChild(card);
        }
      }
    }

    renderInspector();
  }

  function renderInspector() {
    els.inspTabAccount.classList.toggle("is-active", !state.quickMode);
    els.inspTabQuick.classList.toggle("is-active", state.quickMode);

    const chosen = !state.quickMode ? state.vault.find((c) => c.id === state.selectedId) : null;

    if (!state.quickMode && !chosen) {
      els.inspectorIdle.hidden = false;
      els.inspectorActive.hidden = true;
      return;
    }

    els.inspectorIdle.hidden = true;
    els.inspectorActive.hidden = false;

    if (state.quickMode) {
      els.dashChosenCard.hidden = true;
      els.quickDrawer.hidden = false;
    } else {
      els.quickDrawer.hidden = true;
      els.dashChosenCard.hidden = false;
      els.dashChosenSummary.innerHTML = "";
      els.dashChosenSummary.append(buildIdentityNode(chosen), createStatusBadge(chosen));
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

  /* ==================== API ACTIONS ==================== */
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

  function getActivePayload() {
    if (state.quickMode) {
      const rawCookie = els.quickCookieInput.value.trim();
      if (!rawCookie) {
        showToast("Paste a cookie payload first");
        return null;
      }
      return { rawCookie };
    }
    if (state.selectedId) {
      return { cookieId: state.selectedId };
    }
    showToast("Select an account first");
    return null;
  }

  async function handleCheckActive() {
    const payload = getActivePayload();
    if (!payload) return;

    const labelSpan = els.checkBtn.querySelector("span");
    const prevText = labelSpan.textContent;
    els.checkBtn.disabled = true;
    labelSpan.textContent = "Checking…";
    setCheckPill("checking", "Verifying session…");

    try {
      const res = await probeCookieStatus(payload);
      if (payload.cookieId) {
        applyLocalCookieStatus(payload.cookieId, res);
        renderStudio();
      }
      if (!res.alive) {
        setCheckPill("dead", "Expired or Invalid Cookie");
        showToast("Cookie is dead or expired");
      } else if (res.hasActiveSub === false) {
        const cleanPlan = normalizePlanLabelClient(res.plan);
        const detail = res.onHold ? "On Hold" : cleanPlan || "No Active Plan";
        setCheckPill("warn", `No Active Sub · ${detail}`);
        showToast(`No active plan (${detail})`);
      } else {
        const cleanPlan = normalizePlanLabelClient(res.plan);
        const region = resolveRegionName(res.country);
        const parts = ["Session Alive", cleanPlan, region].filter(Boolean);
        setCheckPill("alive", parts.join(" · "));
        showToast(parts.join(" · "));
      }
    } catch (err) {
      setCheckPill("dead", err.message);
      showToast(err.message);
    } finally {
      els.checkBtn.disabled = false;
      labelSpan.textContent = prevText;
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
      setCheckPill("alive", "Token Active · Ready to Launch");
      renderStudio();
      showToast("Sign-in links generated");
    } catch (err) {
      if (payload.cookieId && err.status === 400) {
        applyLocalCookieStatus(payload.cookieId, { status: "dead", hasActiveSub: false });
        setCheckPill("dead", "Cookie Dead · Expired Session");
        renderStudio();
      }
      showToast(err.message);
    } finally {
      els.generateBtn.disabled = false;
      labelSpan.textContent = prevText;
    }
  }

  let checkAllAborted = false;
  let checkAllRunning = false;

  async function handleCheckAllVault() {
    if (checkAllRunning) {
      checkAllAborted = true;
      els.vaultCheckAllBtn.querySelector("span").textContent = "Stopping…";
      return;
    }
    if (state.vault.length === 0) {
      showToast("No saved accounts to check");
      return;
    }
    const span = els.vaultCheckAllBtn.querySelector("span");
    const prev = span.textContent;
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
        span.textContent = `Stop (${i + 1}/${snapshot.length})`;
        const res = await probeCookieStatus({ cookieId: item.id });
        if (!res.alive) dead += 1;
        else if (res.hasActiveSub === false) noSub += 1;
        else aliveActive += 1;
        applyLocalCookieStatus(item.id, res);
        renderStudio();
      }
      showToast(`Active: ${aliveActive} · No Sub: ${noSub} · Dead: ${dead}`);
    } catch (err) {
      showToast(err.message);
    } finally {
      checkAllRunning = false;
      span.textContent = prev;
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
    const span = els.vaultRenameAllBtn.querySelector("span");
    if (autoNameRunning) {
      autoNameAborted = true;
      span.textContent = "Stopping…";
      return;
    }
    if (state.vault.length === 0) {
      showToast("No saved accounts to auto-name");
      return;
    }

    const prev = span.textContent;
    autoNameRunning = true;
    autoNameAborted = false;

    try {
      const needsProbe = state.vault.filter(
        (c) => !c.checkedAt || (c.lastStatus === "alive" && !c.plan && !c.country)
      );

      for (let i = 0; i < needsProbe.length; i += 1) {
        if (autoNameAborted) break;
        const item = needsProbe[i];
        span.textContent = `Stop (${i + 1}/${needsProbe.length})`;
        const res = await probeCookieStatus({ cookieId: item.id, autoName: true });
        applyLocalCookieStatus(item.id, res);
        renderStudio();
      }

      if (!autoNameAborted) {
        span.textContent = "Naming…";
        let renamedCount = 0;
        try {
          const renameRes = await apiRequest("/api/cookies/rename-all", { method: "POST", body: "{}" });
          if (Array.isArray(renameRes.cookies)) {
            state.vault = renameRes.cookies;
            state.vault.sort(compareCookiesByRank);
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
        renderStudio();
        showToast(
          renamedCount > 0 ? `Auto-named ${renamedCount} account(s)` : "All accounts already cleanly named"
        );
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      autoNameRunning = false;
      span.textContent = prev;
    }
  }

  async function importCookieFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f && f.size < 2 * 1024 * 1024);
    if (files.length === 0) {
      showToast("No valid cookie files selected");
      return;
    }

    const span = els.vaultImportBtn.querySelector("span");
    const prevText = span ? span.textContent : "";
    els.vaultImportBtn.disabled = true;
    if (span) span.textContent = `${files.length}…`;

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
            state.vault.sort(compareCookiesByRank);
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

      renderStudio();
      showToast(`Imported ${added} (${dup} duplicate, ${inv} invalid)`);
    } catch (err) {
      showToast(err.message);
    } finally {
      els.vaultImportBtn.disabled = false;
      if (span) span.textContent = prevText;
      els.vaultImportInput.value = "";
    }
  }

  async function handlePruneInactive() {
    const targets = state.vault.filter((c) => c.lastStatus === "dead" || c.hasActiveSub === false);
    if (targets.length === 0) {
      showToast("No dead or unsubscribed accounts to clean");
      return;
    }
    els.vaultPruneBtn.disabled = true;
    els.vaultPruneBtn.textContent = "Cleaning…";

    try {
      try {
        const res = await apiRequest("/api/cookies/prune", { method: "POST", body: "{}" });
        state.vault = Array.isArray(res.cookies) ? res.cookies : state.vault;
        state.vault.sort(compareCookiesByRank);
        showToast(`Cleaned ${res.removedCount || targets.length} inactive account(s)`);
      } catch (err) {
        if (err.status !== 404) throw err;
        for (const t of targets) {
          await apiRequest(`/api/cookies/${encodeURIComponent(t.id)}`, { method: "DELETE" });
        }
        await loadVault();
        showToast(`Cleaned ${targets.length} inactive account(s)`);
      }
      if (state.selectedId && !state.vault.some((c) => c.id === state.selectedId)) {
        state.selectedId = null;
        if (!state.quickMode) state.mobileFocus = false;
      }
      state.lastLinks = null;
      renderStudio();
    } catch (err) {
      showToast(err.message);
    } finally {
      els.vaultPruneBtn.disabled = false;
      renderTelemetry();
    }
  }

  /* ==================== DUPLICATE HASHING & DIALOGS ==================== */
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
      statusEl.className = "feedback-msg is-error";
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
      statusEl.className = "feedback-msg is-warning";
      statusEl.textContent = `Already saved in vault as "${formatCleanAccountTitle(existing)}".`;
    } else {
      statusEl.className = "feedback-msg is-success";
      statusEl.textContent = "New cookie — not stored in vault yet.";
    }
    statusEl.hidden = false;
  }

  function openCookieDialog(mode, prefillRaw = "", editId = null) {
    state.editingId = mode === "edit" ? editId : null;
    els.cookieFormError.hidden = true;

    if (mode === "edit") {
      const current = state.vault.find((c) => c.id === editId);
      if (!current) return;
      els.cookieDialogTitle.textContent = "Edit Account";
      els.cookieNameInput.required = true;
      els.cookieNameInput.placeholder = "Account label";
      els.cookieNameInput.value = current.name;
      els.cookieValueInput.value = "";
      els.cookieValueHint.textContent = "Leave cookie data blank to keep the existing stored cookie.";
    } else {
      els.cookieDialogTitle.textContent = "Add Account Cookie";
      els.cookieNameInput.required = false;
      els.cookieNameInput.placeholder = "Auto: Plan · Country (leave blank)";
      els.cookieNameInput.value = "";
      els.cookieValueInput.value = prefillRaw;
      els.cookieValueHint.textContent = "Supports Cookie-Editor JSON, Netscape format, Cookie header, or raw NetflixId.";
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
      feedbackEl.className = "feedback-msg is-error";
      feedbackEl.textContent = "Enter a valid Worker URL.";
      return;
    }
    feedbackEl.className = "feedback-msg";
    feedbackEl.textContent = "Testing connection…";
    try {
      const res = await fetch(`${candidate}/api/health`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        feedbackEl.className = "feedback-msg is-success";
        feedbackEl.textContent = data.kvBound
          ? "Connected — COOKIES_KV is bound and ready."
          : "Worker reachable, but COOKIES_KV is not bound yet.";
      } else {
        throw new Error("Invalid response");
      }
    } catch {
      feedbackEl.className = "feedback-msg is-error";
      feedbackEl.textContent = "Unable to reach Worker URL.";
    }
  }

  function switchToQuickPaste() {
    state.quickMode = true;
    state.mobileFocus = true;
    state.lastLinks = null;
    setCheckPill(null, "");
    renderStudio();
    setTimeout(() => els.quickCookieInput.focus(), 40);
  }

  /* ==================== EVENT BINDINGS ==================== */
  function bindEvents() {
    document.querySelectorAll(".gate-pad .pad-key").forEach((btn) => {
      btn.addEventListener("click", () => {
        const digit = btn.dataset.key;
        const action = btn.dataset.action;
        if (digit !== undefined) handlePinDigit(digit);
        else if (action === "clear") {
          pinBuffer = "";
          els.lockError.hidden = true;
          updatePinSlots();
        } else if (action === "backspace") {
          pinBuffer = pinBuffer.slice(0, -1);
          updatePinSlots();
        }
      });
    });

    document.addEventListener("keydown", (e) => {
      if (!els.lockScreen.hidden && !els.workerDialog.open) {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          handlePinDigit(e.key);
        } else if (e.key === "Backspace") {
          e.preventDefault();
          pinBuffer = pinBuffer.slice(0, -1);
          updatePinSlots();
        } else if (e.key === "Escape") {
          pinBuffer = "";
          updatePinSlots();
        } else if (e.key === "Enter" && pinBuffer.length > 0) {
          e.preventDefault();
          attemptUnlock(pinBuffer);
        }
        return;
      }

      if (
        e.key === "/" &&
        els.lockScreen.hidden &&
        !els.cookieDialog.open &&
        !els.workerDialog.open &&
        !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        els.dashSearch.focus();
      }
    });

    els.lockWorkerBtn.addEventListener("click", openWorkerDialog);
    els.statusSyncBtn.addEventListener("click", openWorkerDialog);
    els.lockThemeBtn.addEventListener("click", toggleTheme);
    els.themeToggleBtn.addEventListener("click", toggleTheme);
    els.lockAppBtn.addEventListener("click", showLockScreen);

    els.dashAddBtn.addEventListener("click", () => openCookieDialog("add"));
    els.emptyAddBtn.addEventListener("click", () => openCookieDialog("add"));
    els.vaultImportBtn.addEventListener("click", () => els.vaultImportInput.click());
    els.emptyImportBtn.addEventListener("click", () => els.vaultImportInput.click());
    els.vaultImportInput.addEventListener("change", (e) => {
      if (e.target.files?.length) importCookieFiles(e.target.files);
    });

    els.navQuickBtn.addEventListener("click", switchToQuickPaste);
    els.idleQuickBtn.addEventListener("click", switchToQuickPaste);

    els.inspTabAccount.addEventListener("click", () => {
      state.quickMode = false;
      state.lastLinks = null;
      setCheckPill(null, "");
      renderStudio();
    });

    els.inspTabQuick.addEventListener("click", switchToQuickPaste);

    els.dashBackBtn.addEventListener("click", () => {
      state.mobileFocus = false;
      if (state.quickMode && !els.quickCookieInput.value.trim()) {
        state.quickMode = false;
      }
      renderStudio();
    });

    els.inspEditBtn.addEventListener("click", () => {
      if (state.selectedId) openCookieDialog("edit", "", state.selectedId);
    });

    els.inspDeleteBtn.addEventListener("click", () => {
      const current = state.vault.find((c) => c.id === state.selectedId);
      if (!current) return;
      state.deletingId = current.id;
      els.deleteDialogCopy.textContent = `Delete "${formatCleanAccountTitle(current)}" permanently from Cloudflare KV?`;
      els.deleteDialog.showModal();
    });

    els.dashSearch.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderStudio();
    });

    els.filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        state.tierFilter = chip.dataset.filter;
        renderStudio();
      });
    });

    els.vaultCheckAllBtn.addEventListener("click", handleCheckAllVault);
    els.vaultRenameAllBtn.addEventListener("click", handleAutoNameAll);
    els.vaultPruneBtn.addEventListener("click", handlePruneInactive);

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
      renderStudio();
    });

    els.quickSaveBtn.addEventListener("click", () => {
      openCookieDialog("add", els.quickCookieInput.value.trim());
    });

    els.checkBtn.addEventListener("click", handleCheckActive);
    els.generateBtn.addEventListener("click", handleGenerate);

    /* Global File Drag & Drop */
    window.addEventListener("dragenter", (e) => {
      if (els.lockScreen && !els.lockScreen.hidden) return;
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
        dragDepth += 1;
        els.globalDropOverlay.hidden = false;
      }
    });

    window.addEventListener("dragover", (e) => {
      if (!els.globalDropOverlay.hidden) e.preventDefault();
    });

    window.addEventListener("dragleave", () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) els.globalDropOverlay.hidden = true;
    });

    window.addEventListener("drop", (e) => {
      if (els.lockScreen && !els.lockScreen.hidden) return;
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        dragDepth = 0;
        els.globalDropOverlay.hidden = true;
        importCookieFiles(e.dataTransfer.files);
      }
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
        els.cookieFormError.textContent = "Please enter an account label.";
        els.cookieFormError.hidden = false;
        return;
      }
      if (!state.editingId && !rawCookie) {
        els.cookieFormError.textContent = "Please paste the cookie data.";
        els.cookieFormError.hidden = false;
        return;
      }

      const prevBtnText = els.cookieSaveSubmit.textContent;
      els.cookieSaveSubmit.disabled = true;
      if (!state.editingId && !name) {
        els.cookieSaveSubmit.textContent = "Detecting Plan & Saving…";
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
        state.lastLinks = null;
        showToast(state.editingId ? "Account updated" : `Saved as "${formatCleanAccountTitle(saved.cookie)}"`);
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
        if (state.selectedId === state.deletingId) {
          state.selectedId = null;
          state.mobileFocus = false;
          state.lastLinks = null;
        }
        state.deletingId = null;
        showToast("Account deleted");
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

    els.workerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const candidate = normalizeWorkerUrl(els.workerUrlInput.value);
      if (!candidate) return;
      state.workerUrl = candidate;
      localStorage.setItem(STORAGE_WORKER, candidate);
      els.workerDialog.close();
      await refreshWorkerHealth();
      showToast("Worker endpoint saved");
      if (state.pin) await loadVault();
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
        // Fall back to lock gate.
      }
    }

    showLockScreen();
  }

  init();
})();
