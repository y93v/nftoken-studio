/**
 * Cloudflare Worker backend for Netflix NFToken Studio.
 * Bind a KV Namespace named `COOKIES_KV` in Worker Settings -> Bindings.
 * Required encrypted secret: `PIN` (configure in Worker Settings -> Variables & Secrets -> Secret).
 * Optional Cron Trigger: add a schedule under Settings -> Trigger Events -> Cron Triggers
 * for automatic background health checks, dead/no-sub pruning, and smart label sorting.
 */

const NETFLIX_API_URL = "https://ios.prod.ftl.netflix.com/iosui/user/15.48";

const QUERY_PARAMS = {
  appVersion: "15.48.1",
  config:
    '{"gamesInTrailersEnabled":"false","isTrailersEvidenceEnabled":"false","cdsMyListSortEnabled":"true","kidsBillboardEnabled":"true","addHorizontalBoxArtToVideoSummariesEnabled":"false","skOverlayTestEnabled":"false","homeFeedTestTVMovieListsEnabled":"false","baselineOnIpadEnabled":"true","trailersVideoIdLoggingFixEnabled":"true","postPlayPreviewsEnabled":"false","bypassContextualAssetsEnabled":"false","roarEnabled":"false","useSeason1AltLabelEnabled":"false","disableCDSSearchPaginationSectionKinds":["searchVideoCarousel"],"cdsSearchHorizontalPaginationEnabled":"true","searchPreQueryGamesEnabled":"true","kidsMyListEnabled":"true","billboardEnabled":"true","useCDSGalleryEnabled":"true","contentWarningEnabled":"true","videosInPopularGamesEnabled":"true","avifFormatEnabled":"false","sharksEnabled":"true"}',
  device_type: "NFAPPL-02-",
  esn: "NFAPPL-02-IPHONE8=1-PXA-02026U9VV5O8AUKEAEO8PUJETCGDD4PQRI9DEB3MDLEMD0EACM4CS78LMD334MN3MQ3NMJ8SU9O9MVGS6BJCURM1PH1MUTGDPF4S4200",
  idiom: "phone",
  iosVersion: "15.8.5",
  isTablet: "false",
  languages: "en-US",
  locale: "en-US",
  maxDeviceWidth: "375",
  model: "saget",
  modelType: "IPHONE8-1",
  odpAware: "true",
  path: '["account","token","default"]',
  pathFormat: "graph",
  pixelDensity: "2.0",
  progressive: "false",
  responseFormat: "json",
};

const BASE_HEADERS = {
  "User-Agent": "Argo/15.48.1 (iPhone; iOS 15.8.5; Scale/2.00)",
  "x-netflix.request.attempt": "1",
  "x-netflix.request.client.user.guid": "A4CS633D7VCBPE2GPK2HL4EKOE",
  "x-netflix.context.profile-guid": "A4CS633D7VCBPE2GPK2HL4EKOE",
  "x-netflix.request.routing": '{"path":"/nq/mobile/nqios/~15.48.0/user","control_tag":"iosui_argo"}',
  "x-netflix.context.app-version": "15.48.1",
  "x-netflix.argo.translated": "true",
  "x-netflix.context.form-factor": "phone",
  "x-netflix.context.sdk-version": "2012.4",
  "x-netflix.client.appversion": "15.48.1",
  "x-netflix.context.max-device-width": "375",
  "x-netflix.context.ab-tests": "",
  "x-netflix.tracing.cl.useractionid": "4DC655F2-9C3C-4343-8229-CA1B003C3053",
  "x-netflix.client.type": "argo",
  "x-netflix.client.ftl.esn":
    "NFAPPL-02-IPHONE8=1-PXA-02026U9VV5O8AUKEAEO8PUJETCGDD4PQRI9DEB3MDLEMD0EACM4CS78LMD334MN3MQ3NMJ8SU9O9MVGS6BJCURM1PH1MUTGDPF4S4200",
  "x-netflix.context.locales": "en-US",
  "x-netflix.context.top-level-uuid": "90AFE39F-ADF1-4D8A-B33E-528730990FE3",
  "x-netflix.client.iosversion": "15.8.5",
  "accept-language": "en-US;q=1",
  "x-netflix.argo.abtests": "",
  "x-netflix.context.os-version": "15.8.5",
  "x-netflix.request.client.context": '{"appState":"foreground"}',
  "x-netflix.context.ui-flavor": "argo",
  "x-netflix.argo.nfnsm": "9",
  "x-netflix.context.pixel-density": "2.0",
  "x-netflix.request.toplevel.uuid": "90AFE39F-ADF1-4D8A-B33E-528730990FE3",
  "x-netflix.request.client.timezoneid": "Asia/Dhaka",
};

const COOKIE_KEYS = ["NetflixId", "SecureNetflixId", "nfvdid", "OptanonConsent"];
const KV_INDEX_KEY = "vault:cookies";

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-App-Pin",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(request),
    },
  });
}

function parseCookiesInput(rawInput) {
  const text = String(rawInput || "").trim();
  if (!text) return { error: "Cookie input is empty." };

  const cookies = {};

  // 1. JSON format (Cookie-Editor array, {"cookies": [...]}, or {"NetflixId": "..."})
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object") {
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.cookies)
          ? parsed.cookies
          : null;

      if (list) {
        for (const item of list) {
          if (item && typeof item === "object" && COOKIE_KEYS.includes(item.name) && item.value != null) {
            cookies[item.name] = String(item.value);
          }
        }
      } else {
        for (const key of COOKIE_KEYS) {
          if (parsed[key] != null) cookies[key] = String(parsed[key]);
        }
      }
      if (!cookies.NetflixId) return { error: "Required cookie missing: NetflixId" };
      return { cookies };
    }
  } catch {
    // Not JSON; continue to Netscape / header / raw parsing.
  }

  // 2. Netscape format (tab- or space-separated)
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    let parts = trimmed.split("\t");
    if (parts.length < 7) parts = trimmed.split(/\s+/);
    if (parts.length >= 7) {
      const name = parts[5];
      let value = parts[6];
      if (COOKIE_KEYS.includes(name)) {
        if (value.includes("%25")) {
          try {
            value = decodeURIComponent(value);
          } catch {
            // Keep raw value if malformed encoding.
          }
        }
        cookies[name] = value;
      }
    }
  }

  // 3. Raw Cookie header or key=value lines
  if (Object.keys(cookies).length === 0) {
    for (const line of text.split(/\r?\n/)) {
      let trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      if (trimmed.toLowerCase().startsWith("cookie:")) {
        trimmed = trimmed.slice(7).trim();
      }
      for (const part of trimmed.split(";")) {
        const eqIdx = part.indexOf("=");
        if (eqIdx === -1) continue;
        const name = part.slice(0, eqIdx).trim();
        const value = part.slice(eqIdx + 1).trim();
        if (COOKIE_KEYS.includes(name) && value) {
          cookies[name] = value;
        }
      }
    }
  }

  // 4. Raw NetflixId value fallback
  if (Object.keys(cookies).length === 0) {
    let single = text;
    if (
      single.length >= 2 &&
      single[0] === single[single.length - 1] &&
      (single[0] === '"' || single[0] === "'")
    ) {
      single = single.slice(1, -1).trim();
    }
    if (
      single &&
      !/[\r\n\t\s]/.test(single) &&
      !single.startsWith("{") &&
      !single.startsWith("[") &&
      (single.length >= 20 || single.startsWith("v%3D") || single.startsWith("v="))
    ) {
      cookies.NetflixId = single;
    }
  }

  if (!cookies.NetflixId) {
    return {
      error: "No valid NetflixId found. Paste JSON, Netscape cookies.txt, Cookie header, or raw NetflixId.",
    };
  }
  return { cookies };
}

const AUTH_WINDOW_SEC = 900;
const AUTH_MAX_ATTEMPTS = 5;
const memoryRateMap = new Map();

function getClientIp(request) {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function getConfiguredPin(env) {
  return String(env?.PIN || "").trim();
}

async function verifyPinConstantTime(provided, expected) {
  if (!provided || !expected) return false;
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(String(provided))),
    crypto.subtle.digest("SHA-256", enc.encode(String(expected))),
  ]);
  const a = new Uint8Array(hashA);
  const b = new Uint8Array(hashB);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0 && String(provided).length === String(expected).length;
}

async function getAuthFailCount(env, ip) {
  const now = Date.now();
  const mem = memoryRateMap.get(ip);
  let count = mem && mem.expiresAt > now ? mem.count : 0;
  if (env?.COOKIES_KV && ip !== "unknown") {
    try {
      const kvVal = await env.COOKIES_KV.get(`ratelimit:auth:${ip}`);
      if (kvVal) count = Math.max(count, parseInt(kvVal, 10) || 0);
    } catch {
      // Ignore KV read error for rate limit.
    }
  }
  return count;
}

async function recordAuthFailure(env, ip) {
  const next = (await getAuthFailCount(env, ip)) + 1;
  memoryRateMap.set(ip, { count: next, expiresAt: Date.now() + AUTH_WINDOW_SEC * 1000 });
  if (env?.COOKIES_KV && ip !== "unknown") {
    try {
      await env.COOKIES_KV.put(`ratelimit:auth:${ip}`, String(next), { expirationTtl: AUTH_WINDOW_SEC });
    } catch {
      // Ignore KV write error for rate limit.
    }
  }
  return next;
}

async function clearAuthFailures(env, ip, prevCount = 0) {
  const hadMem = memoryRateMap.has(ip);
  memoryRateMap.delete(ip);
  /* Skip KV delete when there were no recorded failures to preserve daily KV free-tier quota */
  if ((prevCount > 0 || hadMem) && env?.COOKIES_KV && ip !== "unknown") {
    try {
      await env.COOKIES_KV.delete(`ratelimit:auth:${ip}`);
    } catch {
      // Ignore KV delete error.
    }
  }
}

async function checkRequestAuthorization(request, env) {
  const expected = getConfiguredPin(env);
  if (!expected) {
    return { ok: false, status: 503, error: "Passcode secret (PIN) is not set in Worker Settings." };
  }
  const ip = getClientIp(request);
  const now = Date.now();
  const mem = memoryRateMap.get(ip);
  if (mem && mem.expiresAt > now && mem.count >= AUTH_MAX_ATTEMPTS) {
    return { ok: false, status: 429, error: "Too many failed attempts. Try again in 15 minutes." };
  }
  const provided = request.headers.get("X-App-Pin") || "";
  const valid = await verifyPinConstantTime(provided, expected);
  if (valid) {
    return { ok: true, status: 200 };
  }
  if ((await getAuthFailCount(env, ip)) >= AUTH_MAX_ATTEMPTS) {
    return { ok: false, status: 429, error: "Too many failed attempts. Try again in 15 minutes." };
  }
  if (provided) await recordAuthFailure(env, ip);
  return { ok: false, status: 401, error: "Unauthorized. Invalid passcode." };
}

function hasVaultMetadataChanged(prev, next) {
  if (!prev) return true;
  return (
    prev.name !== next.name ||
    (prev.lastStatus || null) !== (next.lastStatus || null) ||
    (prev.plan || null) !== (next.plan || null) ||
    (prev.country || null) !== (next.country || null) ||
    (prev.hasActiveSub ?? null) !== (next.hasActiveSub ?? null) ||
    Boolean(prev.onHold) !== Boolean(next.onHold) ||
    !prev.checkedAt
  );
}

async function readVault(env) {
  if (!env?.COOKIES_KV) {
    throw new Error("KV namespace 'COOKIES_KV' is not bound to this Worker.");
  }
  const raw = await env.COOKIES_KV.get(KV_INDEX_KEY, "json");
  return Array.isArray(raw) ? raw : [];
}

async function writeVault(env, items) {
  if (!env?.COOKIES_KV) {
    throw new Error("KV namespace 'COOKIES_KV' is not bound to this Worker.");
  }
  await env.COOKIES_KV.put(KV_INDEX_KEY, JSON.stringify(items));
}

function normalizeNetflixId(val) {
  let s = String(val || "").trim();
  if (s.includes("%")) {
    try {
      s = decodeURIComponent(s);
    } catch {
      // Keep raw if malformed.
    }
  }
  return s;
}

async function hashNetflixId(val) {
  const normalized = normalizeNetflixId(val);
  if (!normalized) return "";
  const bytes = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function findDuplicateCookie(items, netflixId, excludeId = null) {
  const targetHash = await hashNetflixId(netflixId);
  if (!targetHash) return null;
  for (const item of items) {
    if (excludeId && item.id === excludeId) continue;
    const itemHash = item.fingerprint || (await hashNetflixId(item?.cookies?.NetflixId || ""));
    if (itemHash && itemHash === targetHash) {
      return item;
    }
  }
  return null;
}

const ACCOUNT_URL = "https://www.netflix.com/YourAccount";

function decodeJsonEscaped(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function stripCombiningMarks(str) {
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

function normalizePlanLabel(rawPlan) {
  const clean = decodeJsonEscaped(String(rawPlan || "")).replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const isHold = /on\s*hold/i.test(clean);
  const low = stripCombiningMarks(clean)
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
  if (item.lastStatus === "dead") return 90;
  const rawPlanStr = String(item.plan || item.name || "");
  if (item.onHold || /on\s*hold/i.test(rawPlanStr)) return 75;
  if (item.hasActiveSub === false) return 80;
  const norm = normalizePlanLabel(rawPlanStr).toLowerCase();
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

function isVaultItemHold(item) {
  return Boolean(item?.onHold) || /on\s*hold/i.test(String(item?.plan || ""));
}

function isVaultItemPrunable(item) {
  return item?.lastStatus === "dead" || item?.hasActiveSub === false || isVaultItemHold(item);
}

const workerCollator =
  typeof Intl !== "undefined" ? new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }) : null;

function compareNaturalStrings(a, b) {
  return workerCollator
    ? workerCollator.compare(a, b)
    : a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function compareVaultItems(a, b) {
  const favA = a?.favorite ? 0 : 1;
  const favB = b?.favorite ? 0 : 1;
  if (favA !== favB) return favA - favB;
  const rankDiff = getPlanTierRank(a) - getPlanTierRank(b);
  if (rankDiff !== 0) return rankDiff;
  const aliveA = a?.lastStatus === "alive" ? 0 : 1;
  const aliveB = b?.lastStatus === "alive" ? 0 : 1;
  if (aliveA !== aliveB) return aliveA - aliveB;
  const keyA = a?.plan || a?.country ? `${normalizePlanLabel(a.plan || "")} · ${String(a.country || "").toUpperCase()}` : String(a?.name || "");
  const keyB = b?.plan || b?.country ? `${normalizePlanLabel(b.plan || "")} · ${String(b.country || "").toUpperCase()}` : String(b?.name || "");
  const keyDiff = compareNaturalStrings(keyA, keyB);
  if (keyDiff !== 0) return keyDiff;
  return compareNaturalStrings(String(a?.name || ""), String(b?.name || ""));
}

function countryCodeToFlagEmoji(code) {
  const cc = String(code || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return "";
  const fixed = cc === "UK" ? "GB" : cc;
  return String.fromCodePoint(0x1f1e6 + fixed.charCodeAt(0) - 65, 0x1f1e6 + fixed.charCodeAt(1) - 65);
}

function formatSmartBaseName(plan, country) {
  const cleanPlan = normalizePlanLabel(plan);
  const cleanCountry = String(country || "").trim().toUpperCase();
  const flag = countryCodeToFlagEmoji(cleanCountry) || cleanCountry;
  let base = "Account";
  if (cleanPlan && flag) {
    base = `${cleanPlan} · ${flag}`;
  } else if (cleanPlan) {
    base = cleanPlan;
  } else if (flag) {
    base = `Account · ${flag}`;
  }
  return Array.from(base).slice(0, 52).join("").trim() || "Account";
}

function assignUniqueSmartName(items, baseName, excludeId = null) {
  const cleanBase = String(baseName || "Account").replace(/\s+/g, " ").trim().slice(0, 52) || "Account";
  const taken = new Set();
  for (const item of items || []) {
    if (excludeId && item?.id === excludeId) continue;
    if (item?.name) taken.add(String(item.name).trim().toLowerCase());
  }
  let n = 1;
  while (taken.has(`${cleanBase} ${n}`.toLowerCase())) {
    n += 1;
  }
  return `${cleanBase} ${n}`;
}

function assignUniqueFromSet(usedLowerNames, baseName) {
  const cleanBase = String(baseName || "Account").replace(/\s+/g, " ").trim().slice(0, 52) || "Account";
  let n = 1;
  while (usedLowerNames.has(`${cleanBase} ${n}`.toLowerCase())) {
    n += 1;
  }
  const chosen = `${cleanBase} ${n}`;
  usedLowerNames.add(chosen.toLowerCase());
  return chosen;
}

async function sanitizeVaultItem(item) {
  const nid = String(item?.cookies?.NetflixId || "");
  const preview = nid.length > 14 ? `${nid.slice(0, 8)}…${nid.slice(-4)}` : "••••";
  const fingerprint = item.fingerprint || (await hashNetflixId(nid));
  return {
    id: item.id,
    name: item.name,
    updatedAt: item.updatedAt,
    preview,
    keysCount: Object.keys(item.cookies || {}).length,
    lastStatus: item.lastStatus || null,
    checkedAt: item.checkedAt || null,
    plan: item.plan ? normalizePlanLabel(item.plan) : null,
    country: item.country || null,
    hasActiveSub: item.hasActiveSub ?? null,
    onHold: Boolean(item.onHold),
    favorite: Boolean(item.favorite),
    fingerprint,
  };
}

function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
  const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined;
  return fetch(url, signal ? { ...options, signal } : options);
}

function normalizeAndSortVault(items) {
  const sorted = [...(items || [])].sort(compareVaultItems);
  const usedLowerNames = new Set();
  let renamedCount = 0;

  for (let i = 0; i < sorted.length; i += 1) {
    const item = sorted[i];
    const prevName = String(item.name || "").trim();
    const normPlan = item.plan ? normalizePlanLabel(item.plan) : "";
    let nextName = prevName;

    if (normPlan || item.country) {
      const base = formatSmartBaseName(normPlan, item.country);
      nextName = assignUniqueFromSet(usedLowerNames, base);
    } else if (item.lastStatus === "dead") {
      nextName = assignUniqueFromSet(usedLowerNames, "Dead");
    } else if (prevName && !usedLowerNames.has(prevName.toLowerCase())) {
      usedLowerNames.add(prevName.toLowerCase());
      nextName = prevName;
    } else {
      const m = prevName.match(/^(.*?)\s+(\d+)$/);
      const fallbackBase = (m ? m[1] : prevName).trim() || "Account";
      nextName = assignUniqueFromSet(usedLowerNames, fallbackBase);
    }

    if (nextName !== prevName || (normPlan && normPlan !== item.plan)) {
      renamedCount += 1;
    }
    sorted[i] = {
      ...item,
      plan: normPlan || item.plan || null,
      name: nextName,
    };
  }

  return { items: sorted, renamedCount };
}

async function mapWithConcurrency(list, limit, workerFn) {
  const size = list.length;
  const out = new Array(size);
  const maxWorkers = Math.max(1, Math.min(limit, size));
  let cursor = 0;

  async function runner() {
    while (cursor < size) {
      const idx = cursor;
      cursor += 1;
      out[idx] = await workerFn(list[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: maxWorkers }, () => runner()));
  return out;
}

const HOLD_FLAG_RE =
  /"(?:isUserOnHold|isOnHold|isPaymentOnHold|paymentHold|isAccountOnHold|hasPaymentHold|hasHold|isInGracePeriod|accountOnHold|onHold|isPaused|isMemberPaused|membershipPaused|isBillingOnHold|isSuspended)"\s*:\s*(?:true|\{[^}]*"value"\s*:\s*true\b[^}]*\})/i;
const NO_SERVICE_RE = /"hasService"\s*:\s*(?:false|\{[^}]*"value"\s*:\s*false\b[^}]*\})/i;
const HOLD_STATUS_KEY_RE =
  /"(?:holdStatus|billingHoldStatus|paymentHoldStatus|serviceEndReason)"\s*:\s*"(?!none|false|ok|no_hold|no|unset|service_end_unset)([^"]+)"/i;
const HOLD_TEXT_RE =
  /(?:\b(?:your\s+account|your\s+membership|subscription|payment)\s+(?:is\s+)?(?:on\s+hold|paused)\b|please\s+add\s+your\s+payment\s+information\s+to\s+continue\s+streaming|data-uia=["'][^"']*(?:on-hold|payment-hold|hold-alert|retry-payment)[^"']*["'])/i;
const HOLD_URL_RE = /\/(?:youraccountpayment|payment-hold|managepayment|simplemember\/hold)\b/i;
const HOLD_MEMBERSHIP_STATUSES = new Set([
  "ON_HOLD",
  "PAYMENT_HOLD",
  "PAST_DUE",
  "HOLD",
  "SUSPENDED",
  "PAUSED",
  "CANCELLED",
  "CANCELED",
  "INACTIVE",
]);

async function fetchAccountDetails(cookieHeader) {
  try {
    const res = await fetchWithTimeout(
      ACCOUNT_URL,
      {
        method: "GET",
        headers: {
          Cookie: cookieHeader,
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
        redirect: "follow",
      },
      8500
    );
    const finalUrl = String(res.url || "").toLowerCase();
    if (res.status === 401 || finalUrl.includes("/login")) {
      return { dead: true };
    }
    if (res.status === 429 || res.status === 403 || res.status === 408 || res.status >= 500) {
      return { transient: true };
    }
    if (!res.ok) {
      return null;
    }

    const html = await res.text();
    const planM =
      html.match(/"localizedPlanName"\s*:\s*\{[^}]*"value"\s*:\s*"([^"]+)"/) ||
      html.match(/"localizedPlanName"\s*:\s*"([^"]+)"/) ||
      html.match(/"planName"\s*:\s*"([^"]+)"/) ||
      html.match(/"plan"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"/);
    const countryM =
      html.match(/"countryOfSignup"\s*:\s*"([^"]+)"/) ||
      html.match(/"currentCountry"\s*:\s*"([^"]+)"/);
    const statusM = html.match(/"membershipStatus"\s*:\s*"([^"]+)"/);

    const rawPlan = planM ? decodeJsonEscaped(planM[1]) : "";
    const plan = normalizePlanLabel(rawPlan);
    const country = countryM ? countryM[1].trim().toUpperCase() : "";
    const membershipStatus = statusM ? statusM[1].trim().toUpperCase() : "";

    const isCurrentMember = membershipStatus === "CURRENT_MEMBER";
    const holdFlag = HOLD_FLAG_RE.test(html) || HOLD_STATUS_KEY_RE.test(html) || HOLD_TEXT_RE.test(html);
    const noService = isCurrentMember && NO_SERVICE_RE.test(html);
    const urlHold = HOLD_URL_RE.test(finalUrl);
    const onHold = holdFlag || noService || urlHold || HOLD_MEMBERSHIP_STATUSES.has(membershipStatus);

    if (!plan && !membershipStatus && !country && !onHold) {
      return null;
    }

    // Leave hasActiveSub as null when YourAccount HTML omits membershipStatus or a
    // recognized plan on CURRENT_MEMBER so partial responses never falsely delete.
    let hasActiveSub = null;
    if (
      onHold ||
      (membershipStatus && membershipStatus !== "CURRENT_MEMBER") ||
      (plan && plan.toLowerCase() === "free")
    ) {
      hasActiveSub = false;
    } else if (
      membershipStatus === "CURRENT_MEMBER" &&
      Boolean(plan) &&
      plan.toLowerCase() !== "free"
    ) {
      hasActiveSub = true;
    }

    const finalPlan = onHold
      ? plan && !/on\s*hold/i.test(plan)
        ? `${plan} (On Hold)`
        : plan || "On Hold"
      : plan || membershipStatus || "Free";

    return {
      dead: false,
      transient: false,
      plan: finalPlan,
      country: country || null,
      onHold,
      membershipStatus: membershipStatus || null,
      hasActiveSub,
    };
  } catch {
    return { transient: true };
  }
}

async function probeNetflixCookie(cookies, includeDetails = true, verifyToken = true) {
  const cookieHeader = COOKIE_KEYS.filter((k) => cookies[k])
    .map((k) => `${k}=${cookies[k]}`)
    .join("; ");

  let details = null;
  if (includeDetails) {
    /* Verify YourAccount first so Dead / No-Sub / On-Hold accounts NEVER waste an NFToken request */
    details = await fetchAccountDetails(cookieHeader);
    if (details?.dead) {
      return {
        alive: false,
        hasActiveSub: false,
        reason: "Expired or invalid session",
      };
    }
    if (details && !details.transient && (details.hasActiveSub === false || details.onHold)) {
      return {
        alive: true,
        expires: null,
        plan: details.plan ?? null,
        country: details.country ?? null,
        onHold: Boolean(details.onHold),
        hasActiveSub: false,
        reason: details.onHold ? "Subscription is On Hold (payment issue)" : "No active paid plan",
      };
    }
    if (!verifyToken && details?.transient) {
      return {
        alive: false,
        transient: true,
        hasActiveSub: null,
        reason: "Account check throttled or timed out",
      };
    }
    if (!verifyToken && details && !details.transient) {
      return {
        alive: true,
        expires: null,
        plan: details.plan ?? null,
        country: details.country ?? null,
        onHold: false,
        hasActiveSub: details.hasActiveSub ?? null,
      };
    }
  }

  if (!verifyToken) {
    return {
      alive: false,
      transient: true,
      hasActiveSub: null,
      reason: "Account details unavailable",
    };
  }

  const url = new URL(NETFLIX_API_URL);
  for (const [key, val] of Object.entries(QUERY_PARAMS)) {
    url.searchParams.set(key, val);
  }

  let res;
  try {
    res = await fetchWithTimeout(
      url.toString(),
      {
        method: "GET",
        headers: {
          ...BASE_HEADERS,
          Cookie: cookieHeader,
        },
      },
      8500
    );
  } catch {
    return {
      alive: false,
      transient: true,
      hasActiveSub: null,
      reason: "Upstream request timed out",
    };
  }

  if (!res.ok) {
    const isTransient =
      res.status === 429 ||
      res.status === 403 ||
      res.status === 408 ||
      res.status >= 500;
    return {
      alive: false,
      transient: isTransient,
      hasActiveSub: isTransient ? null : false,
      reason: `HTTP ${res.status}`,
    };
  }

  const data = await res.json().catch(() => null);
  const tokenData = data?.value?.account?.token?.default || {};
  const token = tokenData.token;
  if (!token) {
    return {
      alive: false,
      hasActiveSub: false,
      reason: "Expired or invalid session",
    };
  }

  const resolvedPlan = details && !details.transient ? details.plan ?? null : null;
  const resolvedActive = details && !details.transient ? details.hasActiveSub : null;
  const resolvedHold = Boolean(details && !details.transient ? details.onHold : false);

  const encToken = encodeURIComponent(token);

  return {
    alive: true,
    expires: tokenData.expires ?? null,
    plan: resolvedPlan,
    country: details && !details.transient ? details.country ?? null : null,
    onHold: resolvedHold,
    hasActiveSub: resolvedActive,
    result: {
      token,
      expires: tokenData.expires ?? null,
      loginUrl: `https://netflix.com/?nftoken=${encToken}`,
      loginUrlPhone: `https://netflix.com/unsupported?nftoken=${encToken}`,
      loginUrlIphone: `https://www.netflix.com/account/profiles?nftoken=${encToken}`,
      loginUrlIphoneApp: `nflx://www.netflix.com/?nftoken=${encToken}`,
      loginUrlTv: `https://netflix.com/tv8?nftoken=${encToken}`,
    },
  };
}

async function runBatchMaintenance(env, options = {}) {
  const {
    ids = null,
    maxCount = 38,
    concurrency = 6,
    autoPrune = true,
    autoNormalize = true,
    persistTimestamps = false,
    verifyToken = false,
  } = options;

  let items = await readVault(env);
  if (items.length === 0) {
    return {
      checkedCount: 0,
      aliveActive: 0,
      removedDead: 0,
      removedNoSub: 0,
      removedCount: 0,
      renamedCount: 0,
      remainingCount: 0,
      results: [],
      cookies: [],
    };
  }

  let targets = [];
  if (Array.isArray(ids) && ids.length > 0) {
    const idSet = new Set(ids.slice(0, 10));
    targets = items.filter((item) => idSet.has(item.id));
  } else {
    /* Cron mode: YourAccount-first uses ~1 subrequest/account, safely checking up to 38 under 50-subrequest limit */
    const cap = Math.max(1, Math.min(Number(maxCount) || 38, 40));
    targets = [...items]
      .sort((a, b) => {
        const ta = a.checkedAt ? Date.parse(a.checkedAt) || 0 : 0;
        const tb = b.checkedAt ? Date.parse(b.checkedAt) || 0 : 0;
        return ta - tb;
      })
      .slice(0, cap);
  }

  const poolSize = Math.max(1, Math.min(Number(concurrency) || 6, 8));
  const probedList = await mapWithConcurrency(targets, poolSize, async (item) => {
    const probe = await probeNetflixCookie(item.cookies, true, verifyToken);
    return { id: item.id, probe, checkedAt: new Date().toISOString() };
  });

  const byId = new Map(probedList.map((entry) => [entry.id, entry]));
  const results = [];
  let aliveActive = 0;
  let removedDead = 0;
  let removedNoSub = 0;
  let metadataChanged = false;
  const nextItems = [];

  for (const curItem of items) {
    const hit = byId.get(curItem.id);
    if (!hit) {
      if (autoPrune && !Array.isArray(ids) && isVaultItemPrunable(curItem)) {
        if (curItem.lastStatus === "dead") removedDead += 1;
        else removedNoSub += 1;
        metadataChanged = true;
        continue;
      }
      nextItems.push(curItem);
      continue;
    }

    const { probe, checkedAt } = hit;
    if (probe.transient) {
      results.push({
        id: curItem.id,
        alive: curItem.lastStatus === "alive",
        transient: true,
        status: curItem.lastStatus || "unknown",
        pruned: false,
      });
      nextItems.push(curItem);
      continue;
    }

    const status = probe.alive ? "alive" : "dead";
    const isDead = !probe.alive;
    const isNoSub = probe.alive && (probe.hasActiveSub === false || Boolean(probe.onHold));

    results.push({
      id: curItem.id,
      alive: probe.alive,
      status,
      plan: probe.alive ? probe.plan : null,
      country: probe.alive ? probe.country : null,
      hasActiveSub: probe.hasActiveSub,
      onHold: Boolean(probe.onHold),
      pruned: Boolean(autoPrune && (isDead || isNoSub)),
    });

    if (autoPrune && (isDead || isNoSub)) {
      if (isDead) removedDead += 1;
      else removedNoSub += 1;
      metadataChanged = true;
      continue;
    }

    if (probe.alive && probe.hasActiveSub !== false) {
      aliveActive += 1;
    }

    const updatedItem = {
      ...curItem,
      lastStatus: status,
      checkedAt,
      plan: probe.alive ? probe.plan ?? curItem.plan ?? null : null,
      country: probe.alive ? probe.country ?? curItem.country ?? null : null,
      hasActiveSub: probe.hasActiveSub !== null ? probe.hasActiveSub : curItem.hasActiveSub ?? null,
      onHold: Boolean(probe.onHold),
    };

    if (hasVaultMetadataChanged(curItem, updatedItem)) {
      metadataChanged = true;
    }
    nextItems.push(updatedItem);
  }

  let finalItems = nextItems;
  let renamedCount = 0;
  if (autoNormalize) {
    const normalized = normalizeAndSortVault(nextItems);
    finalItems = normalized.items;
    renamedCount = normalized.renamedCount;
  } else {
    finalItems = nextItems.sort(compareVaultItems);
  }

  const removedCount = removedDead + removedNoSub;
  const shouldWrite = metadataChanged || removedCount > 0 || renamedCount > 0 || (persistTimestamps && targets.length > 0);
  if (shouldWrite) {
    await writeVault(env, finalItems);
  }

  return {
    checkedCount: targets.length,
    aliveActive,
    removedDead,
    removedNoSub,
    removedCount,
    renamedCount,
    remainingCount: finalItems.length,
    results,
    cookies: await Promise.all(finalItems.map(sanitizeVaultItem)),
  };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    try {
      if (request.method === "GET" && (path === "/" || path === "/api/health")) {
        return jsonResponse(request, {
          ok: true,
          kvBound: Boolean(env?.COOKIES_KV),
          pinConfigured: Boolean(getConfiguredPin(env)),
          service: "nftoken-worker",
        });
      }

      if (request.method === "POST" && path === "/api/auth/verify") {
        const expected = getConfiguredPin(env);
        if (!expected) {
          return jsonResponse(
            request,
            { ok: false, error: "Set the PIN secret in Cloudflare Worker Settings -> Variables & Secrets." },
            503
          );
        }
        const ip = getClientIp(request);
        const priorFails = await getAuthFailCount(env, ip);
        if (priorFails >= AUTH_MAX_ATTEMPTS) {
          return jsonResponse(
            request,
            { ok: false, error: "Too many attempts. Locked for 15 minutes." },
            429
          );
        }
        const body = await request.json().catch(() => ({}));
        const pin = String(body?.pin || "");
        const valid = await verifyPinConstantTime(pin, expected);
        if (!valid) {
          const fails = await recordAuthFailure(env, ip);
          const remaining = Math.max(0, AUTH_MAX_ATTEMPTS - fails);
          return jsonResponse(
            request,
            {
              ok: false,
              error:
                remaining > 0
                  ? `Incorrect passcode (${remaining} attempt${remaining === 1 ? "" : "s"} left).`
                  : "Too many attempts. Locked for 15 minutes.",
            },
            remaining > 0 ? 401 : 429
          );
        }
        await clearAuthFailures(env, ip, priorFails);
        return jsonResponse(request, { ok: true, kvBound: Boolean(env?.COOKIES_KV) });
      }

      const authCheck = await checkRequestAuthorization(request, env);
      if (!authCheck.ok) {
        return jsonResponse(request, { ok: false, error: authCheck.error }, authCheck.status);
      }

      if (request.method === "GET" && path === "/api/cookies") {
        const items = (await readVault(env)).sort(compareVaultItems);
        return jsonResponse(request, {
          ok: true,
          cookies: await Promise.all(items.map(sanitizeVaultItem)),
        });
      }

      if (request.method === "POST" && path === "/api/cookies/rename-all") {
        const rawItems = await readVault(env);
        const { items, renamedCount } = normalizeAndSortVault(rawItems);

        if (renamedCount > 0) {
          await writeVault(env, items);
        }

        const sanitized = await Promise.all(items.map(sanitizeVaultItem));
        return jsonResponse(request, {
          ok: true,
          renamedCount,
          totalCount: items.length,
          cookies: sanitized,
        });
      }

      if (request.method === "POST" && path === "/api/cookies") {
        const body = await request.json().catch(() => ({}));
        let requestedName = String(body?.name || "").trim();

        const parsed = parseCookiesInput(body?.rawCookie);
        if (parsed.error) {
          return jsonResponse(request, { ok: false, error: parsed.error }, 400);
        }

        const items = await readVault(env);
        const dup = await findDuplicateCookie(items, parsed.cookies.NetflixId);
        if (dup) {
          return jsonResponse(
            request,
            {
              ok: false,
              duplicate: true,
              existingCookie: await sanitizeVaultItem(dup),
              error: `This cookie is already saved as "${dup.name}".`,
            },
            409
          );
        }

        const now = new Date().toISOString();
        let finalName = requestedName;
        let metaFields = {};

        if (!finalName) {
          const probe = await probeNetflixCookie(parsed.cookies, true);
          const base = probe.alive ? formatSmartBaseName(probe.plan, probe.country) : "Dead";
          finalName = assignUniqueSmartName(items, base);
          metaFields = {
            lastStatus: probe.alive ? "alive" : "dead",
            checkedAt: now,
            plan: probe.alive ? probe.plan : null,
            country: probe.alive ? probe.country : null,
            hasActiveSub: probe.hasActiveSub,
            onHold: Boolean(probe.onHold),
          };
        } else if (items.some((x) => String(x?.name || "").trim().toLowerCase() === finalName.toLowerCase())) {
          const m = finalName.match(/^(.*?)\s+(\d+)$/);
          const base = (m ? m[1] : finalName).trim() || "Account";
          finalName = assignUniqueSmartName(items, base);
        }

        const item = {
          id: crypto.randomUUID(),
          name: finalName,
          cookies: parsed.cookies,
          fingerprint: await hashNetflixId(parsed.cookies.NetflixId),
          updatedAt: now,
          ...metaFields,
        };
        items.unshift(item);
        await writeVault(env, items);

        return jsonResponse(request, { ok: true, cookie: await sanitizeVaultItem(item) }, 201);
      }

      if (request.method === "POST" && path === "/api/cookies/import") {
        const body = await request.json().catch(() => ({}));
        const incoming = Array.isArray(body?.items) ? body.items : [];
        if (incoming.length === 0) {
          return jsonResponse(request, { ok: false, error: "No cookie files provided." }, 400);
        }

        let items = await readVault(env);
        const existingHashes = new Set();
        for (const it of items) {
          const h = it.fingerprint || (await hashNetflixId(it?.cookies?.NetflixId || ""));
          if (h) existingHashes.add(h);
        }

        let addedCount = 0;
        let duplicateCount = 0;
        let invalidCount = 0;
        const now = new Date().toISOString();

        for (let i = incoming.length - 1; i >= 0; i -= 1) {
          const entry = incoming[i];
          const parsed = parseCookiesInput(entry?.rawCookie);
          if (parsed.error) {
            invalidCount += 1;
            continue;
          }
          const h = await hashNetflixId(parsed.cookies.NetflixId);
          if (h && existingHashes.has(h)) {
            duplicateCount += 1;
            continue;
          }
          if (h) existingHashes.add(h);

          const rawPlan = String(entry?.plan || "").trim();
          const normPlan = rawPlan && rawPlan !== "-" ? normalizePlanLabel(rawPlan) : "";
          const rawCountry = String(entry?.country || "").trim().toUpperCase();
          const cleanCountry = rawCountry && rawCountry !== "-" ? rawCountry.slice(0, 8) : null;
          const rawStatus = String(entry?.lastStatus || "").trim().toLowerCase();
          const lastStatus = rawStatus === "alive" || rawStatus === "dead" ? rawStatus : null;
          const hasActiveSub = typeof entry?.hasActiveSub === "boolean" ? entry.hasActiveSub : null;
          const onHold = Boolean(entry?.onHold);
          let checkedAt = null;
          if (entry?.checkedAt && Number.isFinite(Date.parse(String(entry.checkedAt)))) {
            checkedAt = new Date(String(entry.checkedAt)).toISOString();
          } else if (lastStatus) {
            checkedAt = now;
          }

          let finalName = String(entry?.name || "").trim();
          if (!finalName) {
            const base =
              normPlan || cleanCountry
                ? formatSmartBaseName(normPlan, cleanCountry)
                : lastStatus === "dead"
                  ? "Dead"
                  : "Cookie";
            finalName = assignUniqueSmartName(items, base);
          } else if (items.some((x) => String(x?.name || "").trim().toLowerCase() === finalName.toLowerCase())) {
            const m = finalName.match(/^(.*?)\s+(\d+)$/);
            const base = (m ? m[1] : finalName).trim() || "Account";
            finalName = assignUniqueSmartName(items, base);
          }

          items.unshift({
            id: crypto.randomUUID(),
            name: finalName,
            cookies: parsed.cookies,
            fingerprint: h,
            updatedAt: now,
            ...(lastStatus ? { lastStatus } : {}),
            ...(checkedAt ? { checkedAt } : {}),
            ...(normPlan ? { plan: normPlan } : {}),
            ...(cleanCountry ? { country: cleanCountry } : {}),
            ...(hasActiveSub !== null ? { hasActiveSub } : {}),
            ...(onHold ? { onHold: true } : {}),
          });
          addedCount += 1;
        }

        if (addedCount > 0) {
          if (body?.autoNormalize) {
            items = normalizeAndSortVault(items).items;
          } else {
            items.sort(compareVaultItems);
          }
          await writeVault(env, items);
        }

        return jsonResponse(request, {
          ok: true,
          addedCount,
          duplicateCount,
          invalidCount,
          cookies: await Promise.all(items.map(sanitizeVaultItem)),
        });
      }

      if (request.method === "POST" && path === "/api/cookies/prune") {
        const items = await readVault(env);
        const kept = items.filter((item) => !isVaultItemPrunable(item));
        const removedCount = items.length - kept.length;
        if (removedCount > 0) {
          await writeVault(env, kept);
        }
        return jsonResponse(request, {
          ok: true,
          removedCount,
          cookies: await Promise.all(kept.map(sanitizeVaultItem)),
        });
      }

      const cookieMatch = path.match(/^\/api\/cookies\/([^/]+)$/);
      if (cookieMatch) {
        const id = decodeURIComponent(cookieMatch[1]);
        const items = await readVault(env);
        const idx = items.findIndex((x) => x.id === id);
        if (idx === -1) {
          return jsonResponse(request, { ok: false, error: "Saved cookie not found." }, 404);
        }

        if (request.method === "PUT") {
          const body = await request.json().catch(() => ({}));
          const hasNameUpdate = body?.name != null;
          const name = hasNameUpdate ? String(body.name).trim() : items[idx].name;
          if (!name) {
            return jsonResponse(request, { ok: false, error: "Cookie name cannot be empty." }, 400);
          }

          let nextCookies = items[idx].cookies;
          let cookieChanged = false;
          if (body?.rawCookie && String(body.rawCookie).trim()) {
            const parsed = parseCookiesInput(body.rawCookie);
            if (parsed.error) {
              return jsonResponse(request, { ok: false, error: parsed.error }, 400);
            }
            const dup = await findDuplicateCookie(items, parsed.cookies.NetflixId, id);
            if (dup) {
              return jsonResponse(
                request,
                {
                  ok: false,
                  duplicate: true,
                  existingCookie: await sanitizeVaultItem(dup),
                  error: `This cookie is already saved as "${dup.name}".`,
                },
                409
              );
            }
            nextCookies = parsed.cookies;
            cookieChanged = true;
          }

          const favorite =
            body?.favorite !== undefined ? Boolean(body.favorite) : Boolean(items[idx].favorite);

          items[idx] = {
            ...items[idx],
            name,
            favorite,
            cookies: nextCookies,
            fingerprint: await hashNetflixId(nextCookies.NetflixId),
            updatedAt: hasNameUpdate || cookieChanged ? new Date().toISOString() : items[idx].updatedAt,
            ...(cookieChanged
              ? { lastStatus: null, checkedAt: null, plan: null, country: null, hasActiveSub: null, onHold: false }
              : {}),
          };
          await writeVault(env, items);
          return jsonResponse(request, { ok: true, cookie: await sanitizeVaultItem(items[idx]) });
        }

        if (request.method === "DELETE") {
          items.splice(idx, 1);
          await writeVault(env, items);
          return jsonResponse(request, { ok: true });
        }
      }

      if (request.method === "POST" && path === "/api/check") {
        const body = await request.json().catch(() => ({}));
        let cookies = null;
        let items = null;
        let targetIdx = -1;

        if (body?.cookieId) {
          items = await readVault(env);
          targetIdx = items.findIndex((x) => x.id === body.cookieId);
          if (targetIdx === -1) {
            return jsonResponse(request, { ok: false, error: "Selected cookie not found." }, 404);
          }
          cookies = items[targetIdx].cookies;
        } else if (body?.rawCookie) {
          const parsed = parseCookiesInput(body.rawCookie);
          if (parsed.error) {
            return jsonResponse(request, { ok: false, error: parsed.error }, 400);
          }
          cookies = parsed.cookies;
        } else {
          return jsonResponse(request, { ok: false, error: "Provide cookieId or rawCookie." }, 400);
        }

        const probe = await probeNetflixCookie(cookies, true, true);
        const checkedAt = new Date().toISOString();
        const status = probe.alive ? "alive" : "dead";
        let updatedCookie = null;

        if (items && targetIdx !== -1) {
          const curItem = items[targetIdx];
          let nextName = curItem.name;
          const isPlaceholder = /^(Cookie|Account)(\s+\d+)?$/i.test(String(curItem.name || "").trim());
          if (body?.autoName || isPlaceholder) {
            if (probe.alive && (probe.plan || probe.country)) {
              nextName = assignUniqueSmartName(items, formatSmartBaseName(probe.plan, probe.country), curItem.id);
            } else if (!probe.alive && body?.autoName) {
              nextName = assignUniqueSmartName(items, "Dead", curItem.id);
            }
          }

          const nextItem = {
            ...curItem,
            name: nextName,
            lastStatus: status,
            checkedAt,
            plan: probe.alive ? probe.plan : null,
            country: probe.alive ? probe.country : null,
            hasActiveSub: probe.hasActiveSub,
            onHold: Boolean(probe.onHold),
          };
          /* Persist exact checkedAt timestamp on explicit manual check unless transient error */
          if (!probe.transient) {
            items[targetIdx] = nextItem;
            await writeVault(env, items);
          }
          updatedCookie = await sanitizeVaultItem(probe.transient ? curItem : nextItem);
        }

        return jsonResponse(request, {
          ok: true,
          alive: probe.alive,
          status,
          transient: Boolean(probe.transient),
          plan: probe.plan ?? null,
          country: probe.country ?? null,
          hasActiveSub: probe.hasActiveSub ?? null,
          onHold: Boolean(probe.onHold),
          expires: probe.expires ?? null,
          reason: probe.reason ?? null,
          checkedAt,
          cookie: updatedCookie,
        });
      }

      if (request.method === "POST" && path === "/api/check-batch") {
        const body = await request.json().catch(() => ({}));
        const ids = Array.isArray(body?.ids) ? body.ids.map(String).filter(Boolean) : null;
        const autoPrune = body?.autoPrune !== false;
        const autoNormalize = body?.autoNormalize !== false;
        const concurrency = Number(body?.concurrency) || 6;

        const summary = await runBatchMaintenance(env, {
          ids,
          maxCount: 10,
          concurrency,
          autoPrune,
          autoNormalize,
          persistTimestamps: true,
        });

        return jsonResponse(request, { ok: true, ...summary });
      }

      if (request.method === "POST" && path === "/api/generate") {
        const body = await request.json().catch(() => ({}));
        let cookies = null;
        let items = null;
        let targetIdx = -1;

        if (body?.cookieId) {
          items = await readVault(env);
          targetIdx = items.findIndex((x) => x.id === body.cookieId);
          if (targetIdx === -1) {
            return jsonResponse(request, { ok: false, error: "Selected cookie not found." }, 404);
          }
          cookies = items[targetIdx].cookies;
        } else if (body?.rawCookie) {
          const parsed = parseCookiesInput(body.rawCookie);
          if (parsed.error) {
            return jsonResponse(request, { ok: false, error: parsed.error }, 400);
          }
          cookies = parsed.cookies;
        } else {
          return jsonResponse(request, { ok: false, error: "Provide cookieId or rawCookie." }, 400);
        }

        const curItem = items && targetIdx !== -1 ? items[targetIdx] : null;
        const recentlyVerified =
          Boolean(
            curItem?.lastStatus === "alive" &&
              curItem?.plan &&
              curItem?.country &&
              curItem?.checkedAt &&
              !curItem?.onHold &&
              curItem?.hasActiveSub !== false
          ) &&
          Date.now() - Date.parse(curItem.checkedAt) < 6 * 60 * 60 * 1000;

        /* Skip slow HTML scraping on /api/generate when active subscription is already fresh */
        const probe = await probeNetflixCookie(cookies, !recentlyVerified, true);
        const checkedAt = new Date().toISOString();

        if (curItem) {
          const nextItem = {
            ...curItem,
            lastStatus: probe.alive ? "alive" : "dead",
            checkedAt,
            plan: probe.alive ? probe.plan ?? curItem.plan ?? null : null,
            country: probe.alive ? probe.country ?? curItem.country ?? null : null,
            hasActiveSub: probe.alive
              ? probe.hasActiveSub !== null
                ? probe.hasActiveSub
                : curItem.hasActiveSub ?? null
              : false,
            onHold: probe.alive ? (probe.hasActiveSub !== null ? Boolean(probe.onHold) : Boolean(curItem.onHold)) : false,
          };
          /* Avoid burning daily KV write quota when generating a link for an unchanged account */
          if (hasVaultMetadataChanged(curItem, nextItem)) {
            items[targetIdx] = nextItem;
            await writeVault(env, items);
          }
        }

        if (!probe.alive) {
          return jsonResponse(
            request,
            { ok: false, error: "Cookie is dead or expired. Replace it and try again." },
            400
          );
        }
        if (probe.hasActiveSub === false) {
          return jsonResponse(
            request,
            {
              ok: false,
              onHold: Boolean(probe.onHold),
              error: probe.onHold
                ? "Subscription is On Hold (payment issue). Stopped before generating NFToken."
                : "Account has no active paid subscription.",
            },
            400
          );
        }

        return jsonResponse(request, { ok: true, ...probe.result });
      }

      return jsonResponse(request, { ok: false, error: "Not found." }, 404);
    } catch (err) {
      return jsonResponse(
        request,
        { ok: false, error: err instanceof Error ? err.message : "Unexpected server error." },
        500
      );
    }
  },

  async scheduled(controller, env, ctx) {
    if (!env?.COOKIES_KV) return;
    ctx.waitUntil(
      runBatchMaintenance(env, {
        maxCount: 38,
        concurrency: 6,
        autoPrune: true,
        autoNormalize: true,
        persistTimestamps: true,
        verifyToken: false,
      }).catch(() => {})
    );
  },
};
