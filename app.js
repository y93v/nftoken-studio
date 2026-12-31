(() => {
  "use strict";

  const DEFAULT_WORKER_URL = "https://nftoken-worker.ooog8c.workers.dev";
  const STORAGE_WORKER = "nf_studio_worker_url";
  const STORAGE_THEME = "nf_studio_theme_v3";
  const STORAGE_LOCAL_FAVS = "nf_studio_local_favs";
  const SESSION_PIN = "nf_studio_pin";
  const PASSCODE_LENGTH = 6;
  const CHECK_BATCH_SIZE = 8;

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
    commandDockInner: document.getElementById("command-dock-inner"),
    dockActions: document.getElementById("dock-actions"),
    mobileFilterSlot: document.getElementById("mobile-filter-slot"),
    workerStatusDot: document.getElementById("worker-status-dot"),
    workerStatusText: document.getElementById("worker-status-text"),
    statusSyncBtn: document.getElementById("status-sync-btn"),
    vaultImportInput: document.getElementById("vault-import-input"),
    dashAddBtn: document.getElementById("dash-add-btn"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeIconSun: document.getElementById("theme-icon-sun"),
    themeIconMoon: document.getElementById("theme-icon-moon"),
    lockAppBtn: document.getElementById("lock-app-btn"),

    mobileNavBar: document.querySelector(".mobile-nav-bar"),
    mobileSyncBtn: document.getElementById("mobile-sync-btn"),
    mobileStatusDot: document.getElementById("mobile-status-dot"),
    mobileStatusText: document.getElementById("mobile-status-text"),
    mobileThemeBtn: document.getElementById("mobile-theme-btn"),
    mobileThemeSun: document.getElementById("mobile-theme-sun"),
    mobileThemeMoon: document.getElementById("mobile-theme-moon"),
    mobileActionsBtn: document.getElementById("mobile-actions-btn"),
    mobileLockBtn: document.getElementById("mobile-lock-btn"),
    mobileBackBtn: document.getElementById("mobile-back-btn"),
    mobileNavTitle: document.getElementById("mobile-nav-title"),
    mobileDetailActions: document.getElementById("mobile-detail-actions"),
    mobileFavBtn: document.getElementById("mobile-fav-btn"),
    mobileEditBtn: document.getElementById("mobile-edit-btn"),
    mobileDeleteBtn: document.getElementById("mobile-delete-btn"),
    mobileBusyBadge: document.getElementById("mobile-busy-badge"),

    mobileTabTrack: document.getElementById("mobile-tab-track"),
    mobTabDir: document.getElementById("mob-tab-dir"),
    mobTabSession: document.getElementById("mob-tab-session"),
    mobTabQuick: document.getElementById("mob-tab-quick"),
    mobSessionDot: document.getElementById("mob-session-dot"),
    mobFabAdd: document.getElementById("mob-fab-add"),

    mobileActionsDialog: document.getElementById("mobile-actions-dialog"),
    mobActImport: document.getElementById("mob-act-import"),
    mobActCheck: document.getElementById("mob-act-check"),
    mobActCheckLabel: document.getElementById("mob-act-check-label"),
    mobActRename: document.getElementById("mob-act-rename"),
    mobActRenameLabel: document.getElementById("mob-act-rename-label"),
    mobActWorker: document.getElementById("mob-act-worker"),

    tierFiltersEl: document.getElementById("tier-filters"),
    filterChips: Array.from(document.querySelectorAll("#tier-filters .filter-chip")),
    favFilterChip: document.querySelector('#tier-filters .filter-chip[data-filter="favorites"]'),
    countAll: document.getElementById("count-all"),
    countFavorites: document.getElementById("count-favorites"),
    countPremium: document.getElementById("count-premium"),
    countStandard: document.getElementById("count-standard"),
    countBasic: document.getElementById("count-basic"),

    kpiTotal: document.getElementById("kpi-total"),
    kpiActive: document.getElementById("kpi-active"),
    kpiPremium: document.getElementById("kpi-premium"),
    kpiInactive: document.getElementById("kpi-inactive"),
    editorialTitleRow: document.querySelector(".editorial-title-row"),
    inactiveSummary: document.getElementById("inactive-summary"),
    vaultPruneBtn: document.getElementById("vault-prune-btn"),

    dashSearch: document.getElementById("dash-search"),
    dashSearchClear: document.getElementById("dash-search-clear"),
    toolsMenuBtn: document.getElementById("tools-menu-btn"),
    toolsMenuLabel: document.getElementById("tools-menu-label"),
    toolsPopover: document.getElementById("tools-popover"),
    vaultImportBtn: document.getElementById("vault-import-btn"),
    navQuickBtn: document.getElementById("nav-quick-btn"),
    vaultCheckAllBtn: document.getElementById("vault-check-all-btn"),
    vaultRenameAllBtn: document.getElementById("vault-rename-all-btn"),

    ledgerContainer: document.getElementById("ledger-container"),
    ledgerSelectionPill: document.getElementById("ledger-selection-pill"),
    cookieRows: document.getElementById("cookie-rows"),
    dashEmpty: document.getElementById("dash-empty"),
    emptyImportBtn: document.getElementById("empty-import-btn"),
    emptyAddBtn: document.getElementById("empty-add-btn"),

    inspectorPane: document.getElementById("inspector-pane"),
    dashBackBtn: document.getElementById("dash-back-btn"),
    sessionModeSwitch: document.getElementById("session-mode-switch"),
    inspTabAccount: document.getElementById("insp-tab-account"),
    inspTabQuick: document.getElementById("insp-tab-quick"),
    inspectorIdle: document.getElementById("inspector-idle"),
    idleQuickBtn: document.getElementById("idle-quick-btn"),
    inspectorActive: document.getElementById("inspector-active"),
    dashChosenCard: document.getElementById("dash-chosen-card"),
    dashChosenSummary: document.getElementById("dash-chosen-summary"),
    inspFavBtn: document.getElementById("insp-fav-btn"),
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
    outIphone: document.getElementById("out-iphone"),
    outIphoneApp: document.getElementById("out-iphone-app"),
    outPhone: document.getElementById("out-phone"),
    outTv: document.getElementById("out-tv"),
    openPc: document.getElementById("open-pc"),
    openIphone: document.getElementById("open-iphone"),
    openIphoneApp: document.getElementById("open-iphone-app"),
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
    toastText: document.getElementById("toast-text"),
  };

  let pinBuffer = "";
  let unlockBusy = false;
  let toastTimer = null;
  let dragDepth = 0;
  let filterLensCtrl = null;
  let modeLensCtrl = null;
  let mobileTabLensCtrl = null;
  let ledgerHighlightCtrl = null;
  const mobileMQ = window.matchMedia("(max-width: 767px)");

  const regionDisplayNames =
    typeof Intl !== "undefined" && Intl.DisplayNames
      ? new Intl.DisplayNames(["en"], { type: "region" })
      : null;

  const clientCollator =
    typeof Intl !== "undefined" ? new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }) : null;

  const VISIBLE_WINDOW_STEP = 75;
  let vaultById = new Map();
  let renderedFiltered = [];
  let renderedCount = 0;
  let renderedLimit = VISIBLE_WINDOW_STEP;
  let lastFilterKey = "";
  let loadMoreObserver = null;

  function parseSvgTemplate(markup) {
    const t = document.createElement("template");
    t.innerHTML = markup;
    return t.content.firstElementChild;
  }

  const tplRowStarSvg = parseSvgTemplate(
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
  );
  const tplInlineStarSvg = parseSvgTemplate(
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
  );
  const tplChevronSvg = parseSvgTemplate(
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>'
  );
  const tplGlobeSvg = parseSvgTemplate(
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>'
  );

  function getCachedVaultItem(id) {
    return id ? vaultById.get(id) || state.vault.find((c) => c.id === id) || null : null;
  }

  function normalizeWorkerUrl(raw) {
    return String(raw || "").trim().replace(/\/+$/, "");
  }

  function closeToolsPopover() {
    if (!els.toolsPopover.hidden) {
      els.toolsPopover.hidden = true;
      els.toolsMenuBtn.setAttribute("aria-expanded", "false");
    }
  }

  function toggleToolsPopover() {
    const opening = els.toolsPopover.hidden;
    els.toolsPopover.hidden = !opening;
    els.toolsMenuBtn.setAttribute("aria-expanded", String(opening));
    if (opening) {
      requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
    }
  }

  function showToast(message) {
    els.toastText.textContent = message;
    els.toast.hidden = false;
    requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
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
    els.mobileThemeSun?.toggleAttribute("hidden", isLight);
    els.mobileThemeMoon?.toggleAttribute("hidden", !isLight);
    els.themeColorMeta?.setAttribute("content", isLight ? "#E8EBF2" : "#1D2129");
    window.LiquidGlass?.setTheme?.(state.theme);
  }

  function toggleTheme() {
    applyTheme(state.theme === "dark" ? "light" : "dark");
    showToast(state.theme === "light" ? "Light Appearance" : "Dark Appearance");
  }

  function readLocalFavIds() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_LOCAL_FAVS) || "[]");
      return new Set(Array.isArray(raw) ? raw.map(String) : []);
    } catch {
      return new Set();
    }
  }

  function writeLocalFavIds(vaultItems) {
    try {
      const ids = (vaultItems || []).filter((c) => c.favorite).map((c) => c.id);
      localStorage.setItem(STORAGE_LOCAL_FAVS, JSON.stringify(ids));
    } catch {
      // Ignore storage quota issues.
    }
  }

  function hydrateFavorites(items) {
    const localFavs = readLocalFavIds();
    return (items || []).map((item) => ({
      ...item,
      favorite: typeof item.favorite === "boolean" ? item.favorite : localFavs.has(item.id),
    }));
  }

  function formatLastChecked(isoString) {
    if (!isoString) return "Not checked yet";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Not checked yet";
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return "Checked just now";
    if (diffSec < 3600) return `Checked ${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `Checked ${Math.floor(diffSec / 3600)}h ago`;
    const datePart = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const timePart = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return `Checked ${datePart} · ${timePart}`;
  }

  function formatExpiry(expiresMs) {
    if (!expiresMs) return "Single-use session";
    const d = new Date(Number(expiresMs));
    if (Number.isNaN(d.getTime())) return "Single-use session";
    return `Expires ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }

  async function apiRequest(path, options = {}) {
    if (!state.workerUrl) throw new Error("Configure your Cloud Endpoint URL first.");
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
    const cls = `status-dot ${online ? "online" : "offline"}`;
    els.lockWorkerDot.className = cls;
    els.lockWorkerLabel.textContent = label;
    els.workerStatusDot.className = cls;
    els.workerStatusText.textContent = label;
    if (els.mobileStatusDot) els.mobileStatusDot.className = cls;
    if (els.mobileStatusText) els.mobileStatusText.textContent = label;
  }

  function setBatchStatus(label) {
    els.toolsMenuLabel.textContent = label || "Actions";
    if (els.mobileBusyBadge) {
      els.mobileBusyBadge.textContent = label || "";
      els.mobileBusyBadge.hidden = !label;
    }
  }

  function syncResponsiveMount() {
    if (els.tierFiltersEl && els.mobileFilterSlot && els.commandDockInner) {
      if (mobileMQ.matches) {
        if (els.tierFiltersEl.parentElement !== els.mobileFilterSlot) {
          els.mobileFilterSlot.appendChild(els.tierFiltersEl);
        }
      } else if (els.tierFiltersEl.parentElement !== els.commandDockInner) {
        els.commandDockInner.insertBefore(els.tierFiltersEl, els.dockActions);
      }
    }
    if (els.vaultPruneBtn && els.editorialTitleRow && els.inactiveSummary) {
      if (mobileMQ.matches) {
        if (els.vaultPruneBtn.parentElement !== els.editorialTitleRow) {
          els.editorialTitleRow.appendChild(els.vaultPruneBtn);
        }
      } else if (els.vaultPruneBtn.parentElement !== els.inactiveSummary) {
        els.inactiveSummary.appendChild(els.vaultPruneBtn);
      }
    }
    requestAnimationFrame(() => {
      filterLensCtrl?.sync(true);
      mobileTabLensCtrl?.sync(true);
      updateFilterOverflowFade();
      window.LiquidGlass?.refreshAll?.();
    });
  }

  function updateFilterOverflowFade() {
    const el = els.tierFiltersEl;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    el.classList.toggle("has-fade-left", maxScroll > 4 && el.scrollLeft > 4);
    el.classList.toggle("has-fade-right", maxScroll > 4 && el.scrollLeft < maxScroll - 4);
  }

  function bindMobileScrollChrome() {
    let raf = 0;
    const syncScroll = () => {
      raf = 0;
      const scrolled = (window.scrollY || 0) > 48;
      els.mobileNavBar?.classList.toggle("is-scrolled", scrolled);
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!raf) raf = requestAnimationFrame(syncScroll);
      },
      { passive: true }
    );
    els.tierFiltersEl?.addEventListener("scroll", updateFilterOverflowFade, { passive: true });
    window.addEventListener("resize", updateFilterOverflowFade, { passive: true });
    syncScroll();
    updateFilterOverflowFade();
  }
  function bindVisualViewportKeyboard() {
    const vv = window.visualViewport;
    let focusInput = false;

    const update = () => {
      const vh = vv ? Math.round(vv.height) : window.innerHeight;
      document.documentElement.style.setProperty("--vvh", `${vh}px`);
      const shrunk = vv ? vv.height < window.innerHeight * 0.76 : false;
      const isKb = mobileMQ.matches && (shrunk || focusInput);
      document.body.classList.toggle("is-keyboard-open", isKb);
    };

    if (vv) {
      vv.addEventListener("resize", update, { passive: true });
      vv.addEventListener("scroll", update, { passive: true });
    }
    document.addEventListener("focusin", (e) => {
      const tag = e.target?.tagName;
      focusInput = tag === "INPUT" || tag === "TEXTAREA";
      update();
    });
    document.addEventListener("focusout", () => {
      focusInput = false;
      setTimeout(update, 80);
    });
    update();
  }

  async function refreshWorkerHealth() {
    if (!state.workerUrl) {
      setWorkerIndicator(false, "No Endpoint");
      return false;
    }
    try {
      const res = await fetch(`${state.workerUrl}/api/health`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.pinConfigured === false) {
          setWorkerIndicator(false, "Set PIN Secret");
        } else {
          setWorkerIndicator(true, data.kvBound ? "Synced" : "Bind KV");
        }
        return true;
      }
    } catch {
      // Handled below.
    }
    setWorkerIndicator(false, "Offline");
    return false;
  }

  /* ==================== PASSCODE GATE ==================== */
  function updatePinSlots() {
    els.pinSlots.forEach((slot, idx) => slot.classList.toggle("filled", idx < pinBuffer.length));
  }

  function pulseKeypadDigit(digit) {
    const keyBtn = document.querySelector(`.gate-pad .pad-key[data-key="${digit}"]`);
    if (!keyBtn) return;
    keyBtn.classList.add("is-pressed");
    setTimeout(() => keyBtn.classList.remove("is-pressed"), 140);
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
    if (unlockBusy) return;
    if (!state.workerUrl) {
      triggerPinError("Configure your Cloud Endpoint first.");
      return;
    }
    unlockBusy = true;
    try {
      els.lockError.hidden = true;
      const res = await fetch(`${state.workerUrl}/api/auth/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinToTry }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        triggerPinError(data.error || "Incorrect passcode.");
        return;
      }
      state.pin = pinToTry;
      sessionStorage.setItem(SESSION_PIN, pinToTry);
      pinBuffer = "";
      updatePinSlots();
      showWorkspace();
      await loadVault();
    } catch {
      triggerPinError("Unable to reach endpoint. Verify URL.");
    } finally {
      unlockBusy = false;
    }
  }

  function handlePinDigit(digit) {
    if (unlockBusy || pinBuffer.length >= PASSCODE_LENGTH) return;
    pinBuffer += digit;
    els.lockError.hidden = true;
    updatePinSlots();
    navigator.vibrate?.(8);
    if (pinBuffer.length === PASSCODE_LENGTH) attemptUnlock(pinBuffer);
  }

  function showLockScreen() {
    closeToolsPopover();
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
    requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
  }

  function showWorkspace() {
    els.lockScreen.hidden = true;
    els.appShell.hidden = false;
    refreshWorkerHealth();
    renderStudio(true);
    requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
  }

  /* ==================== TIER NORMALIZATION & FLAGS ==================== */
  function decodeEscapesClient(raw) {
    if (!raw) return "";
    return String(raw)
      .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  }

  function stripCombiningMarksClient(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
      .normalize("NFC");
  }

  const PLAN_ADS_RE =
    /\bads?\b|with[\s_-]*ads?|adverts?|anuncios|werbung|pub(?:licit[ey])?\b|reklam\w*|iklan|اعلانات|إعلانات|โฆษณา|quang[\s-]*cao|pubblicita|διαφημ|広告|廣告|광고|реклам/i;

  const PLAN_EXTRA_MEMBER_RE =
    /extra[\s_-]*member|anggota[\s_-]*ekstra|assinante[\s_-]*extra|miembro[\s_-]*extra|membre[\s_-]*suppl|abonne[\s_-]*suppl\w*|zusatzmitglied|عضو[\s_-]*(?:اضاف|إضاف)|สมาชิกเสริม|額外成員|额外成员|추가[\s_-]*회원/i;

  const PLAN_PREMIUM_RE =
    /\bpremium\b|4k|uhd|ultra|cao[\s-]*cap|المميز|مميز|พรีเมียม|πληρες|εξαιρετικ|\bozel\b|프리미엄|プレミアム|премиум|преміум|פרימיום|प्रीमियम|高級|高级/i;

  const PLAN_STANDARD_RE =
    /standaard|standard|standar\w*|estandar|padrao|tieu[\s-]*chuan|القياس|قياس|มาตรฐาน|τυπικ|스탠다드|スタンダード|стандарт|標準|标准|סטנדרט/i;

  const PLAN_BASIC_RE =
    /basic\w*|basis|essentiel|essencial|co[\s-]*ban|الاساس|اساس|พื้นฐาน|βασικ|\bdasar\b|\bminim\b|\btemel\b|podstawow|\balap\b|zakladni|\basas\b|\bbase\b|osnovn\w*|בסיס\w*|베이직|ベーシック|базов|基本|αρχικ/i;

  const PLAN_MOBILE_RE = /mobile|\bmobil\b|movil|ponsel|\bsmart\b|جوال|موبايل|มือถือ|모바일|モバイル|行動|手机|手機/i;

  function normalizePlanLabelClient(rawPlan) {
    const clean = decodeEscapesClient(rawPlan).replace(/\s+/g, " ").trim();
    if (!clean) return "";
    const isHold = /on\s*hold/i.test(clean);
    const low = stripCombiningMarksClient(clean)
      .replace(
        /([\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uff65-\uff9f])\s+(?=[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uff65-\uff9f])/g,
        "$1"
      )
      .toLowerCase();
    const hasAds = PLAN_ADS_RE.test(low);
    let tier = clean;
    if (PLAN_EXTRA_MEMBER_RE.test(low)) {
      tier = hasAds ? "Extra Member Ads" : "Extra Member";
    } else if (PLAN_PREMIUM_RE.test(low)) {
      tier = "Premium";
    } else if (PLAN_STANDARD_RE.test(low)) {
      tier = hasAds ? "Standard Ads" : "Standard";
    } else if (PLAN_BASIC_RE.test(low)) {
      tier = hasAds ? "Basic Ads" : "Basic";
    } else if (PLAN_MOBILE_RE.test(low)) {
      tier = hasAds ? "Mobile Ads" : "Mobile";
    } else if (/\bfree\b|no\s*active/i.test(low)) {
      tier = "Free";
    }
    return isHold && !/on\s*hold/i.test(tier) ? `${tier} (On Hold)` : tier;
  }

  function getPlanTierRank(item) {
    if (!item) return 99;
    if (typeof item._rank === "number") return item._rank;
    if (item.lastStatus === "dead") return 90;
    const rawPlanStr = String(item.plan || item.name || "");
    if (item.onHold || /on\s*hold/i.test(rawPlanStr)) return 75;
    if (item.hasActiveSub === false) return 80;
    const norm = (item._normPlan !== undefined ? item._normPlan : normalizePlanLabelClient(rawPlanStr)).toLowerCase();
    if (norm === "free") return 80;
    if (norm.startsWith("premium")) return 10;
    if (norm === "standard") return 20;
    if (norm === "standard ads") return 30;
    if (norm === "basic") return 40;
    if (norm === "basic ads") return 45;
    if (norm === "mobile") return 50;
    if (norm === "mobile ads") return 51;
    if (norm === "extra member") return 52;
    if (norm === "extra member ads") return 54;
    if (item.lastStatus === "alive") return 55;
    return 65;
  }

  function compareNaturalClient(a, b) {
    return clientCollator
      ? clientCollator.compare(a, b)
      : a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  }

  function compareCookiesByRank(a, b) {
    const favA = a?.favorite ? 0 : 1;
    const favB = b?.favorite ? 0 : 1;
    if (favA !== favB) return favA - favB;
    const rankDiff = getPlanTierRank(a) - getPlanTierRank(b);
    if (rankDiff !== 0) return rankDiff;
    const aliveA = a?.lastStatus === "alive" ? 0 : 1;
    const aliveB = b?.lastStatus === "alive" ? 0 : 1;
    if (aliveA !== aliveB) return aliveA - aliveB;
    const keyA = a?._sortKey ?? String(a?.name || "");
    const keyB = b?._sortKey ?? String(b?.name || "");
    const keyDiff = keyA === keyB ? 0 : compareNaturalClient(keyA, keyB);
    if (keyDiff !== 0) return keyDiff;
    return compareNaturalClient(String(a?.name || ""), String(b?.name || ""));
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
    const rawName = decodeEscapesClient(String(item?.name || "Profile")).trim();
    const m = rawName.match(/^(.*?)\s*·\s*([A-Za-z]{2}|[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF])(?:\s+(\d+))?$/);
    if (m) {
      const basePlan =
        item?.lastStatus === "alive" && item?.plan
          ? normalizePlanLabelClient(item.plan)
          : normalizePlanLabelClient(m[1]) || m[1].trim();
      return m[3] ? `${basePlan} #${m[3]}` : basePlan;
    }
    const mNoFlag = rawName.match(/^(.*?)\s+(\d+)$/);
    if (mNoFlag) {
      const normSeg = normalizePlanLabelClient(mNoFlag[1]);
      if (normSeg && normSeg !== mNoFlag[1].trim()) {
        return `${normSeg} #${mNoFlag[2]}`;
      }
    }
    return rawName;
  }

  function formatCleanAccountSubtitle(item, cc) {
    const region = resolveRegionName(cc);
    const checkedLabel = formatLastChecked(item?.checkedAt);
    if (item?.lastStatus === "dead") {
      return region ? `${region} · Expired · ${checkedLabel}` : `Expired · ${checkedLabel}`;
    }
    if (item?.hasActiveSub === false) {
      const subNote = item?.onHold ? "On hold" : "No plan";
      return region ? `${region} · ${subNote} · ${checkedLabel}` : `${subNote} · ${checkedLabel}`;
    }
    return region ? `${region} · ${checkedLabel}` : checkedLabel;
  }

  function createFlagBoxNode(cc) {
    const box = document.createElement("div");
    box.className = "flag-box";
    const clean = String(cc || "").trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(clean)) {
      const iso = clean === "UK" ? "GB" : clean;
      const img = document.createElement("img");
      img.className = "country-flag-img";
      img.src = `https://flagcdn.com/w40/${iso.toLowerCase()}.png`;
      img.alt = iso;
      img.loading = "lazy";
      img.decoding = "async";

      const fb = document.createElement("span");
      fb.className = "country-flag-fallback";
      fb.textContent = iso;
      fb.toggleAttribute("hidden", true);

      img.addEventListener("error", () => {
        img.toggleAttribute("hidden", true);
        fb.toggleAttribute("hidden", false);
      });
      box.title = resolveRegionName(iso);
      box.append(img, fb);
    } else {
      box.appendChild(tplGlobeSvg.cloneNode(true));
    }
    return box;
  }

  function formatStatusBadgeLabel(item) {
    if (item.lastStatus === "dead") return { cls: "tier-indicator is-expired", text: "Expired" };
    if (item.lastStatus !== "alive") return { cls: "tier-indicator", text: "Unverified" };
    const cleanPlan = item._normPlan !== undefined ? item._normPlan : normalizePlanLabelClient(item.plan);
    if (item.hasActiveSub === false) {
      return { cls: "tier-indicator is-warn", text: item.onHold ? "On Hold" : "Inactive" };
    }
    return { cls: "tier-indicator is-healthy", text: cleanPlan || "Active" };
  }

  function createStatusBadge(item) {
    const span = document.createElement("span");
    if (item._badgeCls) {
      span.className = item._badgeCls;
      span.textContent = item._badgeText;
      return span;
    }
    const info = formatStatusBadgeLabel(item);
    span.className = info.cls;
    span.textContent = info.text;
    return span;
  }

  function prepareVaultItem(item) {
    if (!item || typeof item !== "object") return item;
    const cc = extractAccountCountry(item);
    const normPlan = normalizePlanLabelClient(item.plan || "");
    const normSortPlan = normalizePlanLabelClient(item.plan || item.name || "");
    item._cc = cc;
    item._normPlan = normPlan;
    delete item._rank;
    item._rank = getPlanTierRank(item);
    item._cleanTitle = formatCleanAccountTitle(item);
    item._subtitle = formatCleanAccountSubtitle(item, cc);
    const badge = formatStatusBadgeLabel(item);
    item._badgeCls = badge.cls;
    item._badgeText = badge.text;
    item._sortKey = item.plan || cc ? `${normSortPlan} · ${cc}` : String(item.name || "");
    const region = resolveRegionName(cc);
    item._searchHay = [
      item.name,
      item._cleanTitle,
      item.plan,
      normPlan,
      cc,
      region,
      countryCodeToFlagEmoji(cc),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return item;
  }

  function syncVaultState(rawCookies, persistLocalFavs = true) {
    const hydrated = hydrateFavorites(Array.isArray(rawCookies) ? rawCookies : []);
    for (let i = 0; i < hydrated.length; i += 1) {
      prepareVaultItem(hydrated[i]);
    }
    hydrated.sort(compareCookiesByRank);
    state.vault = hydrated;
    vaultById = new Map(hydrated.map((c) => [c.id, c]));
    if (persistLocalFavs) writeLocalFavIds(hydrated);
    if (state.selectedId && !vaultById.has(state.selectedId)) {
      state.selectedId = null;
      state.lastLinks = null;
      if (!state.quickMode) state.mobileFocus = false;
    }
    return hydrated;
  }

  /* ==================== FILTERING & TELEMETRY ==================== */
  function matchesTierFilter(item, filter) {
    if (filter === "all") return true;
    if (filter === "favorites") return Boolean(item?.favorite);
    const rank = typeof item._rank === "number" ? item._rank : getPlanTierRank(item);
    if (filter === "inactive") {
      return item.lastStatus === "dead" || item.hasActiveSub === false || rank >= 75;
    }
    if (item.lastStatus === "dead" || item.hasActiveSub === false) return false;
    if (filter === "premium") return rank === 10;
    if (filter === "standard") return rank === 20 || rank === 30;
    if (filter === "basic") return rank >= 40 && rank <= 54;
    return true;
  }

  function matchesSearchQuery(item, query) {
    if (!query) return true;
    const hay = item._searchHay || String(item.name || "").toLowerCase();
    return hay.includes(query);
  }

  function renderTelemetry() {
    const vault = state.vault;
    const total = vault.length;
    let active = 0;
    let favorites = 0;
    let premium = 0;
    let standard = 0;
    let basic = 0;
    let inactive = 0;

    for (let i = 0; i < total; i += 1) {
      const c = vault[i];
      const rank = typeof c._rank === "number" ? c._rank : getPlanTierRank(c);
      if (c.favorite) favorites += 1;
      if (c.lastStatus === "dead" || c.hasActiveSub === false || rank >= 75) {
        inactive += 1;
      } else {
        if (c.lastStatus === "alive") active += 1;
        if (rank === 10) premium += 1;
        else if (rank === 20 || rank === 30) standard += 1;
        else if (rank >= 40 && rank <= 54) basic += 1;
      }
    }

    els.kpiTotal.textContent = String(total);
    els.kpiActive.textContent = String(active);
    els.kpiPremium.textContent = String(premium);
    els.kpiInactive.textContent = String(inactive);

    els.countAll.textContent = String(total);
    if (els.countFavorites) els.countFavorites.textContent = String(favorites);
    els.favFilterChip?.classList.toggle("has-favs", favorites > 0);
    els.countPremium.textContent = String(premium);
    els.countStandard.textContent = String(standard);
    els.countBasic.textContent = String(basic);

    if (inactive > 0) {
      els.inactiveSummary.hidden = false;
      els.vaultPruneBtn.hidden = false;
      els.vaultPruneBtn.textContent = `Clean (${inactive})`;
    } else {
      els.inactiveSummary.hidden = true;
      els.vaultPruneBtn.hidden = true;
    }
  }

  /* ==================== WORKSPACE RENDERING ==================== */
  async function loadVault() {
    try {
      const data = await apiRequest("/api/cookies");
      syncVaultState(data.cookies);
      renderStudio(true);
    } catch (err) {
      if (err.status === 401) {
        showLockScreen();
        triggerPinError("Session expired. Enter passcode again.");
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
    const updated = prepareVaultItem({
      ...prev,
      name: res.cookie?.name ? res.cookie.name : prev.name,
      lastStatus: nextStatus,
      checkedAt: res.checkedAt || new Date().toISOString(),
      plan: res.plan !== undefined ? res.plan : prev.plan,
      country: res.country !== undefined ? res.country : prev.country,
      hasActiveSub: res.hasActiveSub !== undefined ? res.hasActiveSub : prev.hasActiveSub,
      onHold: res.onHold !== undefined ? Boolean(res.onHold) : prev.onHold,
    });
    state.vault[idx] = updated;
    vaultById.set(cookieId, updated);
    state.vault.sort(compareCookiesByRank);
  }

  function setCheckPill(status, text) {
    if (!status) {
      els.checkStatusWrap.hidden = true;
      return;
    }
    els.checkResultPill.className =
      status === "alive"
        ? "tier-indicator is-healthy"
        : status === "warn"
          ? "tier-indicator is-warn"
          : status === "dead"
            ? "tier-indicator is-expired"
            : "tier-indicator";
    els.checkResultPill.textContent = text;
    els.checkStatusWrap.hidden = false;
  }

  async function toggleFavoriteProfile(cookieId) {
    const idx = state.vault.findIndex((c) => c.id === cookieId);
    if (idx === -1) return;
    const prev = Boolean(state.vault[idx].favorite);
    const next = !prev;
    const nextItem = prepareVaultItem({ ...state.vault[idx], favorite: next });
    state.vault[idx] = nextItem;
    vaultById.set(cookieId, nextItem);
    state.vault.sort(compareCookiesByRank);
    writeLocalFavIds(state.vault);
    renderStudio(false);
    navigator.vibrate?.(10);
    showToast(next ? "Added to Favorites ★" : "Removed from Favorites");

    try {
      const res = await apiRequest(`/api/cookies/${encodeURIComponent(cookieId)}`, {
        method: "PUT",
        body: JSON.stringify({ favorite: next }),
      });
      if (res?.cookie) {
        const curIdx = state.vault.findIndex((c) => c.id === cookieId);
        if (curIdx !== -1) {
          const synced = prepareVaultItem({
            ...state.vault[curIdx],
            ...res.cookie,
            favorite: typeof res.cookie.favorite === "boolean" ? res.cookie.favorite : next,
          });
          state.vault[curIdx] = synced;
          vaultById.set(cookieId, synced);
          state.vault.sort(compareCookiesByRank);
          writeLocalFavIds(state.vault);
          renderStudio(false);
        }
      }
    } catch {
      /* Local favorite fallback remains saved until Worker is updated */
    }
  }

  function buildIdentityNode(item, showInlineFavMark = true) {
    const cc = item._cc !== undefined ? item._cc : extractAccountCountry(item);
    const wrap = document.createElement("div");
    wrap.className = "card-identity";

    const flagBox = createFlagBoxNode(cc);
    const titles = document.createElement("div");
    titles.className = "card-titles";

    const titleLine = document.createElement("div");
    titleLine.className = "title-row-line";

    const strong = document.createElement("strong");
    strong.setAttribute("dir", "auto");
    strong.textContent = item._cleanTitle || formatCleanAccountTitle(item);
    titleLine.appendChild(strong);

    if (showInlineFavMark && item?.favorite) {
      const favMark = document.createElement("i");
      favMark.className = "title-fav-mark";
      favMark.setAttribute("aria-label", "Favorite");
      favMark.appendChild(tplInlineStarSvg.cloneNode(true));
      titleLine.appendChild(favMark);
    }

    const sub = document.createElement("span");
    sub.textContent = item._subtitle || formatCleanAccountSubtitle(item, cc);

    titles.append(titleLine, sub);
    wrap.append(flagBox, titles);
    return wrap;
  }

  function openMobileInspector() {
    state.mobileFocus = true;
    renderStudio();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function buildLedgerRowNode(item, isSelected) {
    const row = document.createElement("div");
    row.className = isSelected ? "ledger-row is-selected" : "ledger-row";
    row.dataset.id = item.id;
    row.setAttribute("role", "option");
    row.setAttribute("aria-selected", String(isSelected));
    row.setAttribute("tabindex", "0");

    const trailing = document.createElement("div");
    trailing.className = "row-trailing";
    trailing.appendChild(createStatusBadge(item));

    const favBtn = document.createElement("button");
    favBtn.type = "button";
    favBtn.className = item.favorite ? "row-fav-btn is-favorited" : "row-fav-btn";
    favBtn.setAttribute("aria-label", item.favorite ? "Remove from Favorites" : "Add to Favorites");
    favBtn.setAttribute("aria-pressed", String(Boolean(item.favorite)));
    favBtn.title = item.favorite ? "Remove from Favorites" : "Add to Favorites";
    favBtn.appendChild(tplRowStarSvg.cloneNode(true));
    trailing.appendChild(favBtn);

    if (isSelected) {
      const chooseBtn = document.createElement("button");
      chooseBtn.type = "button";
      chooseBtn.className = "dash-choose-btn";
      chooseBtn.textContent = "Choose →";
      trailing.appendChild(chooseBtn);
    }

    const chevron = document.createElement("span");
    chevron.className = "row-chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.appendChild(tplChevronSvg.cloneNode(true));
    trailing.appendChild(chevron);

    row.append(buildIdentityNode(item), trailing);
    return row;
  }

  function renderLoadMoreFooter() {
    const existing = els.cookieRows.querySelector("#ledger-load-more");
    if (existing) existing.remove();
    if (loadMoreObserver) loadMoreObserver.disconnect();

    const remaining = renderedFiltered.length - renderedCount;
    if (remaining <= 0) return;

    const wrap = document.createElement("div");
    wrap.id = "ledger-load-more";
    wrap.className = "ledger-load-more";

    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.id = "ledger-load-more-btn";
    moreBtn.className = "ledger-load-btn";
    moreBtn.textContent = `Show ${Math.min(VISIBLE_WINDOW_STEP, remaining)} more (${remaining} left)`;

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.id = "ledger-load-all-btn";
    allBtn.className = "ledger-load-btn";
    allBtn.textContent = `Show all (${renderedFiltered.length})`;

    wrap.append(moreBtn, allBtn);
    els.cookieRows.appendChild(wrap);

    if (typeof IntersectionObserver !== "undefined") {
      if (!loadMoreObserver) {
        loadMoreObserver = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              appendMoreLedgerRows(VISIBLE_WINDOW_STEP);
            }
          },
          { rootMargin: "500px 0px" }
        );
      }
      loadMoreObserver.observe(wrap);
    }
  }

  function appendMoreLedgerRows(step = VISIBLE_WINDOW_STEP) {
    if (renderedCount >= renderedFiltered.length) return;
    const footer = els.cookieRows.querySelector("#ledger-load-more");
    if (footer) footer.remove();
    if (loadMoreObserver) loadMoreObserver.disconnect();

    const nextEnd = Math.min(renderedFiltered.length, renderedCount + step);
    const frag = document.createDocumentFragment();
    for (let i = renderedCount; i < nextEnd; i += 1) {
      const item = renderedFiltered[i];
      const isSelected = !state.quickMode && state.selectedId === item.id;
      frag.appendChild(buildLedgerRowNode(item, isSelected));
    }
    els.cookieRows.appendChild(frag);
    renderedCount = nextEnd;
    renderedLimit = Math.max(renderedLimit, renderedCount);
    renderLoadMoreFooter();
  }

  function selectProfileInPlace(itemId) {
    if (state.selectedId === itemId && !state.quickMode) {
      if (window.matchMedia("(max-width: 980px)").matches) {
        openMobileInspector();
      }
      return;
    }

    const wasEmptyOrQuick = state.quickMode || !state.selectedId;
    state.quickMode = false;
    state.selectedId = itemId;
    state.lastLinks = null;
    setCheckPill(null, "");

    const prevSelected = els.cookieRows.querySelector(".ledger-row.is-selected");
    if (prevSelected && prevSelected.dataset.id !== itemId) {
      prevSelected.classList.remove("is-selected");
      prevSelected.setAttribute("aria-selected", "false");
      prevSelected.querySelector(".dash-choose-btn")?.remove();
    }

    const rows = els.cookieRows.children;
    let targetRow = null;
    for (let i = 0; i < rows.length; i += 1) {
      if (rows[i].dataset?.id === itemId) {
        targetRow = rows[i];
        break;
      }
    }
    if (targetRow) {
      targetRow.classList.add("is-selected");
      targetRow.setAttribute("aria-selected", "true");
      const trailing = targetRow.querySelector(".row-trailing");
      if (trailing && !trailing.querySelector(".dash-choose-btn")) {
        const chooseBtn = document.createElement("button");
        chooseBtn.type = "button";
        chooseBtn.className = "dash-choose-btn";
        chooseBtn.textContent = "Choose →";
        const chevron = trailing.querySelector(".row-chevron");
        trailing.insertBefore(chooseBtn, chevron || null);
      }
    }

    renderInspector();

    requestAnimationFrame(() => {
      ledgerHighlightCtrl?.sync(false);
      if (wasEmptyOrQuick) {
        modeLensCtrl?.sync(true);
        window.LiquidGlass?.refreshAll?.();
      }
    });
  }

  function renderStudio(immediateSprings = false) {
    renderTelemetry();

    const openDetail =
      state.mobileFocus && (mobileMQ.matches || Boolean(state.selectedId) || state.quickMode);
    els.studioSplit.classList.toggle("is-inspector-open", openDetail);
    els.appShell.classList.toggle("is-mobile-focus", openDetail);

    const activeMobTab = !state.mobileFocus ? "dir" : state.quickMode ? "quick" : "session";
    els.mobTabDir?.classList.toggle("is-active", activeMobTab === "dir");
    els.mobTabDir?.setAttribute("aria-selected", String(activeMobTab === "dir"));
    els.mobTabSession?.classList.toggle("is-active", activeMobTab === "session");
    els.mobTabSession?.setAttribute("aria-selected", String(activeMobTab === "session"));
    els.mobTabQuick?.classList.toggle("is-active", activeMobTab === "quick");
    els.mobTabQuick?.setAttribute("aria-selected", String(activeMobTab === "quick"));
    if (els.mobSessionDot) els.mobSessionDot.hidden = !state.selectedId;

    if (els.dashSearchClear) {
      els.dashSearchClear.hidden = !state.searchQuery;
    }

    els.filterChips.forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.filter === state.tierFilter);
    });

    const q = state.searchQuery.trim().toLowerCase();
    const nextFilterKey = `${state.tierFilter}::${q}`;
    if (nextFilterKey !== lastFilterKey) {
      lastFilterKey = nextFilterKey;
      renderedLimit = VISIBLE_WINDOW_STEP;
    }

    const filtered = [];
    for (let i = 0; i < state.vault.length; i += 1) {
      const c = state.vault[i];
      if (matchesTierFilter(c, state.tierFilter) && matchesSearchQuery(c, q)) {
        filtered.push(c);
      }
    }
    renderedFiltered = filtered;

    if (loadMoreObserver) loadMoreObserver.disconnect();
    els.cookieRows.innerHTML = "";
    renderedCount = 0;

    if (state.vault.length === 0) {
      els.ledgerContainer.hidden = true;
      els.dashEmpty.hidden = false;
    } else {
      els.dashEmpty.hidden = true;
      els.ledgerContainer.hidden = false;

      if (filtered.length === 0) {
        const emptyFilter = document.createElement("div");
        emptyFilter.className = "session-idle";
        emptyFilter.innerHTML =
          state.tierFilter === "favorites"
            ? "<h3>No Favorite Profiles</h3><p>Tap the star icon on any profile to pin it here for instant access.</p>"
            : "<h3>No Matching Profiles</h3><p>Try clearing your search query or switching the tier lens above.</p>";
        els.cookieRows.appendChild(emptyFilter);
      } else {
        let initialCap = renderedLimit;
        if (state.selectedId && !state.quickMode) {
          const selIdx = filtered.findIndex((c) => c.id === state.selectedId);
          if (selIdx >= initialCap) {
            initialCap = Math.min(filtered.length, selIdx + 20);
            renderedLimit = initialCap;
          }
        }
        const end = Math.min(filtered.length, initialCap);
        const frag = document.createDocumentFragment();
        for (let i = 0; i < end; i += 1) {
          const item = filtered[i];
          const isSelected = !state.quickMode && state.selectedId === item.id;
          frag.appendChild(buildLedgerRowNode(item, isSelected));
        }
        els.cookieRows.appendChild(frag);
        renderedCount = end;
        renderLoadMoreFooter();
      }
    }

    renderInspector();

    requestAnimationFrame(() => {
      filterLensCtrl?.sync(immediateSprings);
      modeLensCtrl?.sync(immediateSprings);
      mobileTabLensCtrl?.sync(immediateSprings);
      ledgerHighlightCtrl?.sync(immediateSprings);
      window.LiquidGlass?.refreshAll?.();
    });
  }

  function renderInspector() {
    els.inspTabAccount.classList.toggle("is-active", !state.quickMode);
    els.inspTabQuick.classList.toggle("is-active", state.quickMode);

    const chosen = !state.quickMode ? state.vault.find((c) => c.id === state.selectedId) : null;

    if (els.mobileNavTitle) {
      els.mobileNavTitle.textContent = state.quickMode
        ? "Quick Session"
        : chosen
          ? formatCleanAccountTitle(chosen)
          : "Session";
    }
    if (els.mobileDetailActions) {
      els.mobileDetailActions.hidden = state.quickMode || !chosen;
    }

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
      els.dashChosenSummary.appendChild(buildIdentityNode(chosen, false));

      const isFav = Boolean(chosen.favorite);
      [els.inspFavBtn, els.mobileFavBtn].filter(Boolean).forEach((btn) => {
        btn.classList.toggle("is-favorited", isFav);
        btn.setAttribute("aria-pressed", String(isFav));
        btn.title = isFav ? "Remove from Favorites" : "Add to Favorites";
      });

      if (!els.checkStatusWrap || els.checkStatusWrap.hidden) {
        const badge = formatStatusBadgeLabel(chosen);
        const lastCheckText = formatLastChecked(chosen.checkedAt);
        els.checkResultPill.className = badge.cls;
        els.checkResultPill.textContent = `${badge.text} · ${lastCheckText}`;
        els.checkStatusWrap.hidden = false;
      }
    }

    if (state.lastLinks) {
      const rawTok = String(state.lastLinks.token || "");
      const encTok = rawTok ? encodeURIComponent(rawTok) : "";
      const pcUrl =
        encTok && (!state.lastLinks.loginUrl || state.lastLinks.loginUrl.startsWith("https://netflix.com/"))
          ? `https://netflix.com/?nftoken=${encTok}`
          : state.lastLinks.loginUrl;
      const phoneUrl =
        encTok && (!state.lastLinks.loginUrlPhone || state.lastLinks.loginUrlPhone.startsWith("https://netflix.com/unsupported"))
          ? `https://netflix.com/unsupported?nftoken=${encTok}`
          : state.lastLinks.loginUrlPhone;
      const iphoneUrl =
        encTok && (!state.lastLinks.loginUrlIphone || state.lastLinks.loginUrlIphone.includes("/browse"))
          ? `https://www.netflix.com/account/profiles?nftoken=${encTok}`
          : state.lastLinks.loginUrlIphone || "";
      const iphoneAppUrl =
        encTok && (!state.lastLinks.loginUrlIphoneApp || state.lastLinks.loginUrlIphoneApp.includes("/browse"))
          ? `nflx://www.netflix.com/?nftoken=${encTok}`
          : state.lastLinks.loginUrlIphoneApp || "";
      const tvUrl =
        encTok && (!state.lastLinks.loginUrlTv || state.lastLinks.loginUrlTv.startsWith("https://netflix.com/tv8"))
          ? `https://netflix.com/tv8?nftoken=${encTok}`
          : state.lastLinks.loginUrlTv;

      els.outPc.value = pcUrl;
      if (els.outIphone) els.outIphone.value = iphoneUrl;
      if (els.outIphoneApp) els.outIphoneApp.value = iphoneAppUrl;
      els.outPhone.value = phoneUrl;
      els.outTv.value = tvUrl;
      els.openPc.href = pcUrl;
      if (els.openIphone) els.openIphone.href = iphoneUrl;
      if (els.openIphoneApp) els.openIphoneApp.href = iphoneAppUrl;
      els.openPhone.href = phoneUrl;
      els.openTv.href = tvUrl;
      els.resultsExpiry.textContent = formatExpiry(state.lastLinks.expires);
      els.resultsCard.hidden = false;
    } else {
      els.resultsCard.hidden = true;
    }
  }

  /* ==================== API OPERATIONS ==================== */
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
        showToast("Paste a session payload first");
        return null;
      }
      return { rawCookie };
    }
    if (state.selectedId) {
      return { cookieId: state.selectedId };
    }
    showToast("Select a profile first");
    return null;
  }

  async function handleCheckActive() {
    const payload = getActivePayload();
    if (!payload) return;

    const labelSpan = els.checkBtn.querySelector("span");
    const prevText = labelSpan.textContent;
    els.checkBtn.disabled = true;
    labelSpan.textContent = "Verifying…";
    setCheckPill("checking", "Verifying session health…");

    try {
      const res = await probeCookieStatus(payload);
      if (payload.cookieId) {
        applyLocalCookieStatus(payload.cookieId, res);
      }
      if (!res.alive) {
        setCheckPill("dead", "Expired Session");
        showToast("Session is expired");
      } else if (res.hasActiveSub === false || res.onHold) {
        const cleanPlan = normalizePlanLabelClient(res.plan);
        const detail = res.onHold ? "Payment on Hold" : cleanPlan || "No Active Plan";
        setCheckPill("warn", `Inactive · ${detail}`);
        showToast(`No active plan (${detail})`);
      } else {
        const cleanPlan = normalizePlanLabelClient(res.plan);
        const region = resolveRegionName(res.country);
        const parts = ["Verified Active", cleanPlan, region].filter(Boolean);
        setCheckPill("alive", parts.join(" · "));
        showToast(parts.join(" · "));
      }
      if (payload.cookieId) renderStudio();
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
    labelSpan.textContent = "Creating Session…";

    try {
      const result = await apiRequest("/api/generate", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.lastLinks = result;
      if (payload.cookieId) {
        applyLocalCookieStatus(payload.cookieId, { status: "alive" });
      }
      setCheckPill("alive", "Session Ready · Single-Use Handoff");
      renderStudio();
      showToast("Sign-in session created");
      if (window.innerWidth <= 980 && els.resultsCard) {
        requestAnimationFrame(() => {
          const rect = els.resultsCard.getBoundingClientRect();
          if (rect.bottom > window.innerHeight - 86) {
            els.resultsCard.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        });
      }
    } catch (err) {
      if (payload.cookieId && err.status === 400) {
        const isHold = /hold/i.test(String(err.message || ""));
        if (isHold) {
          applyLocalCookieStatus(payload.cookieId, { status: "alive", hasActiveSub: false, onHold: true });
          setCheckPill("warn", "On Hold · Payment issue");
        } else {
          applyLocalCookieStatus(payload.cookieId, { status: "dead", hasActiveSub: false });
          setCheckPill("dead", "Session Expired");
        }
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

  async function handleCheckAllVault(options = {}) {
    const silent = Boolean(options?.silent);
    if (!silent) closeToolsPopover();
    const menuSpan = els.vaultCheckAllBtn.querySelector("span");
    if (checkAllRunning) {
      if (!silent) {
        checkAllAborted = true;
        setBatchStatus("Stopping…");
      }
      return;
    }
    if (state.vault.length === 0) {
      if (!silent) showToast("No stored profiles to verify");
      return;
    }
    const prevMenu = menuSpan.textContent;
    checkAllRunning = true;
    checkAllAborted = false;
    let aliveActive = 0;
    let removedDead = 0;
    let removedNoSub = 0;
    let processed = 0;

    try {
      const snapshot = [...state.vault];
      const total = snapshot.length;
      let batchApiSupported = true;

      for (let i = 0; i < total; i += CHECK_BATCH_SIZE) {
        if (checkAllAborted) break;
        const slice = snapshot.slice(i, i + CHECK_BATCH_SIZE);
        const batchIds = slice.map((c) => c.id);
        const isFinalBatch = i + CHECK_BATCH_SIZE >= total;
        const nextCount = Math.min(i + slice.length, total);

        setBatchStatus(`${silent ? "Auto" : "Verifying"} ${nextCount}/${total}`);
        menuSpan.textContent = "Stop Verification";
        if (els.mobActCheckLabel) els.mobActCheckLabel.textContent = "Stop Verification";

        if (batchApiSupported) {
          try {
            const res = await apiRequest("/api/check-batch", {
              method: "POST",
              body: JSON.stringify({
                ids: batchIds,
                concurrency: CHECK_BATCH_SIZE,
                autoPrune: true,
                autoNormalize: true,
              }),
            });
            aliveActive += res.aliveActive || 0;
            removedDead += res.removedDead || 0;
            removedNoSub += res.removedNoSub || 0;
            processed += res.checkedCount || slice.length;
            if (Array.isArray(res.cookies)) {
              syncVaultState(res.cookies);
            }
            renderStudio();
            continue;
          } catch (err) {
            if (err.status !== 404) throw err;
            batchApiSupported = false;
          }
        }

        /* Backward-compatible parallel fallback if Worker hasn't been redeployed with /api/check-batch yet */
        const fallbackResults = await Promise.all(
          slice.map(async (item) => ({
            item,
            res: await probeCookieStatus({ cookieId: item.id }),
          }))
        );
        for (const { item, res } of fallbackResults) {
          if (!res.alive) removedDead += 1;
          else if (res.hasActiveSub === false) removedNoSub += 1;
          else aliveActive += 1;
          applyLocalCookieStatus(item.id, res);
          processed += 1;
        }
        renderStudio();

        if (isFinalBatch && !checkAllAborted) {
          let latestCookies = null;
          try {
            const pruned = await apiRequest("/api/cookies/prune", { method: "POST", body: "{}" });
            if (Array.isArray(pruned.cookies)) latestCookies = pruned.cookies;
          } catch {}
          try {
            const renamed = await apiRequest("/api/cookies/rename-all", { method: "POST", body: "{}" });
            if (Array.isArray(renamed.cookies)) latestCookies = renamed.cookies;
          } catch {}
          if (latestCookies) {
            syncVaultState(latestCookies);
          } else {
            syncVaultState(state.vault);
          }
          renderStudio();
        }
      }

      const totalRemoved = removedDead + removedNoSub;
      if (!silent || totalRemoved > 0) {
        const msg =
          totalRemoved > 0
            ? `Active: ${aliveActive} · Removed: ${totalRemoved} (${removedDead} expired, ${removedNoSub} no-sub) · Sorted`
            : `All ${aliveActive} active · Labels sorted`;
        showToast(msg);
      }
    } catch (err) {
      if (!silent) showToast(err.message);
    } finally {
      checkAllRunning = false;
      setBatchStatus("");
      menuSpan.textContent = prevMenu;
      if (els.mobActCheckLabel) els.mobActCheckLabel.textContent = prevMenu;
    }
  }

  function formatSmartBaseClient(plan, country) {
    const p = normalizePlanLabelClient(plan);
    const c = String(country || "").trim().toUpperCase();
    const flag = countryCodeToFlagEmoji(c) || c;
    if (p && flag) return `${p} · ${flag}`;
    if (p) return p;
    if (flag) return `Profile · ${flag}`;
    return "Profile";
  }

  let autoNameAborted = false;
  let autoNameRunning = false;

  async function handleAutoNameAll() {
    closeToolsPopover();
    const menuSpan = els.vaultRenameAllBtn.querySelector("span");
    if (autoNameRunning) {
      autoNameAborted = true;
      setBatchStatus("Stopping…");
      return;
    }
    if (state.vault.length === 0) {
      showToast("No stored profiles to normalize");
      return;
    }

    const prevMenu = menuSpan.textContent;
    autoNameRunning = true;
    autoNameAborted = false;

    try {
      const needsProbe = state.vault.filter(
        (c) => !c.checkedAt || (c.lastStatus === "alive" && !c.plan && !c.country)
      );

      let batchApiSupported = true;
      for (let i = 0; i < needsProbe.length; i += CHECK_BATCH_SIZE) {
        if (autoNameAborted) break;
        const slice = needsProbe.slice(i, i + CHECK_BATCH_SIZE);
        const nextCount = Math.min(i + slice.length, needsProbe.length);
        setBatchStatus(`Inspecting ${nextCount}/${needsProbe.length}`);
        menuSpan.textContent = "Stop Normalizing";
        if (els.mobActRenameLabel) els.mobActRenameLabel.textContent = "Stop Normalizing";

        if (batchApiSupported) {
          try {
            const res = await apiRequest("/api/check-batch", {
              method: "POST",
              body: JSON.stringify({
                ids: slice.map((c) => c.id),
                concurrency: CHECK_BATCH_SIZE,
                autoPrune: false,
                autoNormalize: true,
              }),
            });
            if (Array.isArray(res.cookies)) {
              syncVaultState(res.cookies, false);
            }
            renderStudio();
            continue;
          } catch (err) {
            if (err.status !== 404) throw err;
            batchApiSupported = false;
          }
        }

        const results = await Promise.all(
          slice.map(async (item) => ({
            item,
            res: await probeCookieStatus({ cookieId: item.id, autoName: true }),
          }))
        );
        for (const { item, res } of results) {
          applyLocalCookieStatus(item.id, res);
        }
        renderStudio();
      }

      if (!autoNameAborted) {
        setBatchStatus("Naming…");
        let renamedCount = 0;
        try {
          const renameRes = await apiRequest("/api/cookies/rename-all", { method: "POST", body: "{}" });
          if (Array.isArray(renameRes.cookies)) {
            syncVaultState(renameRes.cookies, false);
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
                  : "Expired";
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
          renamedCount > 0 ? `Normalized ${renamedCount} profile(s)` : "All profiles already normalized"
        );
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      autoNameRunning = false;
      setBatchStatus("");
      menuSpan.textContent = prevMenu;
      if (els.mobActRenameLabel) els.mobActRenameLabel.textContent = prevMenu;
    }
  }

  async function importCookieFiles(fileList) {
    closeToolsPopover();
    const files = Array.from(fileList || []).filter((f) => f && f.size < 2 * 1024 * 1024);
    if (files.length === 0) {
      showToast("No valid files selected");
      return;
    }

    setBatchStatus(`Importing ${files.length}…`);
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
            syncVaultState(res.cookies);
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

      renderStudio(true);
      showToast(`Imported ${added} (${dup} duplicate, ${inv} invalid)`);
    } catch (err) {
      showToast(err.message);
    } finally {
      setBatchStatus("");
      els.vaultImportInput.value = "";
    }
  }

  async function handlePruneInactive() {
    const targets = state.vault.filter(
      (c) => c.lastStatus === "dead" || c.hasActiveSub === false || c.onHold || /on\s*hold/i.test(String(c.plan || ""))
    );
    if (targets.length === 0) {
      showToast("No inactive profiles to clean");
      return;
    }
    els.vaultPruneBtn.disabled = true;
    els.vaultPruneBtn.textContent = "Cleaning…";

    try {
      try {
        const res = await apiRequest("/api/cookies/prune", { method: "POST", body: "{}" });
        if (Array.isArray(res.cookies)) {
          syncVaultState(res.cookies);
        }
        showToast(`Cleaned ${res.removedCount || targets.length} inactive profile(s)`);
      } catch (err) {
        if (err.status !== 404) throw err;
        for (const t of targets) {
          await apiRequest(`/api/cookies/${encodeURIComponent(t.id)}`, { method: "DELETE" });
        }
        await loadVault();
        showToast(`Cleaned ${targets.length} inactive profile(s)`);
      }
      state.lastLinks = null;
      renderStudio(true);
    } catch (err) {
      showToast(err.message);
    } finally {
      els.vaultPruneBtn.disabled = false;
      renderTelemetry();
    }
  }

  /* ==================== DUPLICATE DETECTION & DIALOGS ==================== */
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
      statusEl.textContent = "No valid session identifier detected in input.";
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
      statusEl.textContent = `Already stored as "${formatCleanAccountTitle(existing)}".`;
    } else {
      statusEl.className = "feedback-msg is-success";
      statusEl.textContent = "Unique profile — ready to save.";
    }
    statusEl.hidden = false;
  }

  function openCookieDialog(mode, prefillRaw = "", editId = null) {
    closeToolsPopover();
    state.editingId = mode === "edit" ? editId : null;
    els.cookieFormError.hidden = true;

    if (mode === "edit") {
      const current = state.vault.find((c) => c.id === editId);
      if (!current) return;
      els.cookieDialogTitle.textContent = "Edit Profile";
      els.cookieNameInput.required = true;
      els.cookieNameInput.placeholder = "Profile label";
      els.cookieNameInput.value = current.name;
      els.cookieValueInput.value = "";
      els.cookieValueHint.textContent = "Leave session data blank to keep the existing stored data.";
    } else {
      els.cookieDialogTitle.textContent = "New Profile";
      els.cookieNameInput.required = false;
      els.cookieNameInput.placeholder = "Auto: Tier · Region (leave blank)";
      els.cookieNameInput.value = "";
      els.cookieValueInput.value = prefillRaw;
      els.cookieValueHint.textContent = "Supports JSON export, Netscape format, Cookie header, or raw value.";
    }

    updateDuplicateIndicator(els.cookieValueInput.value, els.cookieDuplicateStatus, state.editingId);
    els.cookieDialog.showModal();
    requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
    els.cookieNameInput.focus();
  }

  function openWorkerDialog() {
    closeToolsPopover();
    els.workerFormFeedback.hidden = true;
    els.workerUrlInput.value = state.workerUrl || "";
    els.workerDialog.showModal();
    requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
    els.workerUrlInput.focus();
  }

  async function testWorkerUrl(candidate, feedbackEl) {
    feedbackEl.hidden = false;
    if (!candidate) {
      feedbackEl.className = "feedback-msg is-error";
      feedbackEl.textContent = "Enter a valid endpoint URL.";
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
          ? "Connected — KV storage bound and ready."
          : "Endpoint reachable, but KV namespace is unbound.";
      } else {
        throw new Error("Invalid response");
      }
    } catch {
      feedbackEl.className = "feedback-msg is-error";
      feedbackEl.textContent = "Unable to reach endpoint URL.";
    }
  }

  function switchToQuickPaste() {
    closeToolsPopover();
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

    document.addEventListener("click", (e) => {
      if (!els.toolsPopover.hidden && !e.target.closest(".tools-menu-anchor")) {
        closeToolsPopover();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !els.toolsPopover.hidden) {
        closeToolsPopover();
        return;
      }

      if (!els.lockScreen.hidden && !els.workerDialog.open) {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          pulseKeypadDigit(e.key);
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
    els.mobileSyncBtn?.addEventListener("click", openWorkerDialog);
    els.lockThemeBtn.addEventListener("click", toggleTheme);
    els.themeToggleBtn.addEventListener("click", toggleTheme);
    els.mobileThemeBtn?.addEventListener("click", toggleTheme);
    els.lockAppBtn.addEventListener("click", showLockScreen);
    els.mobileLockBtn?.addEventListener("click", showLockScreen);

    els.toolsMenuBtn.addEventListener("click", toggleToolsPopover);
    els.mobileActionsBtn?.addEventListener("click", () => {
      els.mobileActionsDialog?.showModal();
      requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
    });

    els.mobActImport?.addEventListener("click", () => {
      els.mobileActionsDialog?.close();
      els.vaultImportInput.click();
    });
    els.mobActCheck?.addEventListener("click", () => {
      els.mobileActionsDialog?.close();
      handleCheckAllVault();
    });
    els.mobActRename?.addEventListener("click", () => {
      els.mobileActionsDialog?.close();
      handleAutoNameAll();
    });
    els.mobActWorker?.addEventListener("click", () => {
      els.mobileActionsDialog?.close();
      openWorkerDialog();
    });

    els.dashAddBtn.addEventListener("click", () => openCookieDialog("add"));
    els.mobFabAdd?.addEventListener("click", () => openCookieDialog("add"));
    els.emptyAddBtn.addEventListener("click", () => openCookieDialog("add"));
    els.vaultImportBtn.addEventListener("click", () => {
      closeToolsPopover();
      els.vaultImportInput.click();
    });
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

    const exitMobileDetail = () => {
      state.mobileFocus = false;
      if (state.quickMode && !els.quickCookieInput.value.trim()) {
        state.quickMode = false;
      }
      renderStudio(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    els.dashBackBtn.addEventListener("click", exitMobileDetail);
    els.mobileBackBtn?.addEventListener("click", exitMobileDetail);

    els.mobTabDir?.addEventListener("click", exitMobileDetail);
    els.mobTabSession?.addEventListener("click", () => {
      state.quickMode = false;
      state.mobileFocus = true;
      renderStudio(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    els.mobTabQuick?.addEventListener("click", switchToQuickPaste);

    const openEditSelected = () => {
      if (state.selectedId) openCookieDialog("edit", "", state.selectedId);
    };
    const openDeleteSelected = () => {
      const current = state.vault.find((c) => c.id === state.selectedId);
      if (!current) return;
      state.deletingId = current.id;
      els.deleteDialogCopy.textContent = `Remove "${formatCleanAccountTitle(current)}" permanently from your synced vault?`;
      els.deleteDialog.showModal();
      requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
    };

    const toggleSelectedFav = () => {
      if (state.selectedId) toggleFavoriteProfile(state.selectedId);
    };

    els.inspFavBtn?.addEventListener("click", toggleSelectedFav);
    els.mobileFavBtn?.addEventListener("click", toggleSelectedFav);
    els.inspEditBtn.addEventListener("click", openEditSelected);
    els.mobileEditBtn?.addEventListener("click", openEditSelected);
    els.inspDeleteBtn.addEventListener("click", openDeleteSelected);
    els.mobileDeleteBtn?.addEventListener("click", openDeleteSelected);

    els.dashSearch.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderStudio(true);
    });

    els.dashSearchClear?.addEventListener("click", () => {
      els.dashSearch.value = "";
      state.searchQuery = "";
      renderStudio(true);
      els.dashSearch.focus();
    });

    els.filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        state.tierFilter = chip.dataset.filter;
        chip.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        renderStudio(false);
      });
    });

    els.cookieRows.addEventListener("click", (e) => {
      if (e.target.closest("#ledger-load-all-btn")) {
        appendMoreLedgerRows(renderedFiltered.length);
        return;
      }
      if (e.target.closest("#ledger-load-more-btn")) {
        appendMoreLedgerRows(VISIBLE_WINDOW_STEP);
        return;
      }
      if (e.target.closest(".dash-choose-btn")) {
        e.stopPropagation();
        openMobileInspector();
        return;
      }
      const favBtn = e.target.closest(".row-fav-btn");
      if (favBtn) {
        e.stopPropagation();
        const row = favBtn.closest(".ledger-row[data-id]");
        if (row?.dataset.id) toggleFavoriteProfile(row.dataset.id);
        return;
      }
      const row = e.target.closest(".ledger-row[data-id]");
      if (row?.dataset.id) {
        selectProfileInPlace(row.dataset.id);
      }
    });

    els.cookieRows.addEventListener("keydown", (e) => {
      const row = e.target.closest(".ledger-row[data-id]");
      if (!row?.dataset.id) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectProfileInPlace(row.dataset.id);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        let next = e.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling;
        if (next && next.id === "ledger-load-more") {
          appendMoreLedgerRows(VISIBLE_WINDOW_STEP);
          next = row.nextElementSibling;
        }
        if (next && next.classList.contains("ledger-row")) {
          next.focus();
          selectProfileInPlace(next.dataset.id);
        }
      }
    });

    els.vaultCheckAllBtn.addEventListener("click", () => handleCheckAllVault({ silent: false }));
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

    /* Global File Drag & Drop + Light Dismiss Dialogs */
    [els.cookieDialog, els.workerDialog, els.deleteDialog, els.mobileActionsDialog]
      .filter(Boolean)
      .forEach((dlg) => {
        dlg.addEventListener("click", (e) => {
          if (e.target === dlg) dlg.close();
        });
      });

    window.addEventListener("dragenter", (e) => {
      if (els.lockScreen && !els.lockScreen.hidden) return;
      if (e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
        dragDepth += 1;
        els.globalDropOverlay.hidden = false;
        requestAnimationFrame(() => window.LiquidGlass?.refreshAll?.());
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
        els.cookieFormError.textContent = "Please enter a profile label.";
        els.cookieFormError.hidden = false;
        return;
      }
      if (!state.editingId && !rawCookie) {
        els.cookieFormError.textContent = "Please paste the session data.";
        els.cookieFormError.hidden = false;
        return;
      }

      const prevBtnText = els.cookieSaveSubmit.textContent;
      els.cookieSaveSubmit.disabled = true;
      if (!state.editingId && !name) {
        els.cookieSaveSubmit.textContent = "Detecting Tier & Saving…";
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
        showToast(state.editingId ? "Profile updated" : `Saved as "${formatCleanAccountTitle(saved.cookie)}"`);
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
        showToast("Profile removed");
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
      showToast("Endpoint saved");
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
        btn.textContent = "Copied ✓";
        showToast("Link copied to clipboard");
        setTimeout(() => {
          btn.textContent = prev;
        }, 1500);
      });
    });
  }

  /* ==================== BOOTSTRAP ==================== */
  async function init() {
    const savedTheme = localStorage.getItem(STORAGE_THEME) || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme === "light" ? "light" : "dark");
    window.LiquidGlass?.init?.(savedTheme === "light" ? "light" : "dark");
    applyTheme(savedTheme);

    filterLensCtrl = window.LiquidGlass?.createSegmentedLens?.(els.tierFiltersEl, ".filter-chip");
    modeLensCtrl = window.LiquidGlass?.createSegmentedLens?.(els.sessionModeSwitch, ".insp-tab");
    mobileTabLensCtrl = window.LiquidGlass?.createSegmentedLens?.(els.mobileTabTrack, ".mob-tab");
    ledgerHighlightCtrl = window.LiquidGlass?.createLedgerHighlighter?.(els.cookieRows, els.ledgerSelectionPill);

    syncResponsiveMount();
    mobileMQ.addEventListener?.("change", syncResponsiveMount);
    bindVisualViewportKeyboard();
    bindMobileScrollChrome();

    const urlParamWorker = new URLSearchParams(window.location.search).get("worker");
    if (urlParamWorker) {
      state.workerUrl = normalizeWorkerUrl(urlParamWorker);
      localStorage.setItem(STORAGE_WORKER, state.workerUrl);
    } else {
      state.workerUrl = normalizeWorkerUrl(localStorage.getItem(STORAGE_WORKER) || DEFAULT_WORKER_URL);
    }

    bindEvents();

    const cachedPin = sessionStorage.getItem(SESSION_PIN);
    if (cachedPin && state.workerUrl) {
      state.pin = cachedPin;
      showWorkspace();
      await loadVault();
    } else {
      showLockScreen();
    }
  }

  init();
})();
