import argparse
import json
import sys
import time
import urllib.parse
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

try:
    from curl_cffi import requests
except ImportError:
    print("[-] Hata: 'curl_cffi' kütüphanesi yüklü değil.")
    print("[*] Kurmak için şu komutu çalıştırın: pip install curl_cffi")
    sys.exit(1)

API_URL = "https://ios.prod.ftl.netflix.com/iosui/user/15.48"

QUERY_PARAMS = {
    "appVersion": "15.48.1",
    "config": '{"gamesInTrailersEnabled":"false","isTrailersEvidenceEnabled":"false","cdsMyListSortEnabled":"true","kidsBillboardEnabled":"true","addHorizontalBoxArtToVideoSummariesEnabled":"false","skOverlayTestEnabled":"false","homeFeedTestTVMovieListsEnabled":"false","baselineOnIpadEnabled":"true","trailersVideoIdLoggingFixEnabled":"true","postPlayPreviewsEnabled":"false","bypassContextualAssetsEnabled":"false","roarEnabled":"false","useSeason1AltLabelEnabled":"false","disableCDSSearchPaginationSectionKinds":["searchVideoCarousel"],"cdsSearchHorizontalPaginationEnabled":"true","searchPreQueryGamesEnabled":"true","kidsMyListEnabled":"true","billboardEnabled":"true","useCDSGalleryEnabled":"true","contentWarningEnabled":"true","videosInPopularGamesEnabled":"true","avifFormatEnabled":"false","sharksEnabled":"true"}',
    "device_type": "NFAPPL-02-",
    "esn": "NFAPPL-02-IPHONE8=1-PXA-02026U9VV5O8AUKEAEO8PUJETCGDD4PQRI9DEB3MDLEMD0EACM4CS78LMD334MN3MQ3NMJ8SU9O9MVGS6BJCURM1PH1MUTGDPF4S4200",
    "idiom": "phone",
    "iosVersion": "15.8.5",
    "isTablet": "false",
    "languages": "en-US",
    "locale": "en-US",
    "maxDeviceWidth": "375",
    "model": "saget",
    "modelType": "IPHONE8-1",
    "odpAware": "true",
    "path": '["account","token","default"]',
    "pathFormat": "graph",
    "pixelDensity": "2.0",
    "progressive": "false",
    "responseFormat": "json",
}

BASE_HEADERS = {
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
    "x-netflix.client.ftl.esn": "NFAPPL-02-IPHONE8=1-PXA-02026U9VV5O8AUKEAEO8PUJETCGDD4PQRI9DEB3MDLEMD0EACM4CS78LMD334MN3MQ3NMJ8SU9O9MVGS6BJCURM1PH1MUTGDPF4S4200",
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
}

COOKIE_KEYS = ("NetflixId", "SecureNetflixId", "nfvdid", "OptanonConsent")
REQUIRED_COOKIE = "NetflixId"
SCRIPT_DIR = Path(__file__).resolve().parent


def _resolve_cookies_path(dosya_yolu=None):
    """Locate cookies file in the explicit path, current directory, or script directory."""
    if dosya_yolu:
        p = Path(dosya_yolu)
        return p if p.is_file() else None

    for candidate in (Path.cwd() / "cookies.txt", SCRIPT_DIR / "cookies.txt"):
        if candidate.is_file():
            return candidate
    return None


def _parse_json_cookies(icerik):
    """Parse Cookie-Editor/EditThisCookie JSON array or key-value JSON object."""
    try:
        veri = json.loads(icerik)
    except json.JSONDecodeError:
        return None

    cerezler = {}
    if isinstance(veri, dict) and isinstance(veri.get("cookies"), list):
        veri = veri["cookies"]

    if isinstance(veri, list):
        for oge in veri:
            if not isinstance(oge, dict):
                continue
            ad = oge.get("name")
            deger = oge.get("value")
            if ad in COOKIE_KEYS and deger is not None:
                cerezler[ad] = str(deger)
    elif isinstance(veri, dict):
        for ad in COOKIE_KEYS:
            if ad in veri and veri[ad] is not None:
                cerezler[ad] = str(veri[ad])
    return cerezler


def _parse_netscape_cookies(icerik):
    """Parse Netscape HTTP Cookie File format (tab- or space-separated)."""
    cerezler = {}
    for satir in icerik.splitlines():
        temiz = satir.strip()
        if not temiz or temiz.startswith("#"):
            continue
        parcalar = temiz.split("\t")
        if len(parcalar) < 7:
            parcalar = temiz.split(None, 6)
        if len(parcalar) >= 7:
            cerez_adi = parcalar[5]
            cerez_degeri = parcalar[6]
            if cerez_adi in COOKIE_KEYS:
                if "%25" in cerez_degeri:
                    cerez_degeri = urllib.parse.unquote(cerez_degeri)
                cerezler[cerez_adi] = cerez_degeri
    return cerezler


def _parse_header_cookies(icerik):
    """Parse raw Cookie header strings or key=value lines."""
    cerezler = {}
    for satir in icerik.splitlines():
        temiz = satir.strip()
        if not temiz or temiz.startswith("#"):
            continue
        if temiz.lower().startswith("cookie:"):
            temiz = temiz.split(":", 1)[1].strip()
        for parca in temiz.split(";"):
            parca = parca.strip()
            if "=" not in parca:
                continue
            ad, deger = parca.split("=", 1)
            ad = ad.strip()
            if ad in COOKIE_KEYS:
                cerezler[ad] = deger.strip()
    return cerezler


def _cerezleri_oku_ve_yol(dosya_yolu=None):
    """Resolve cookies file and parse Netflix cookies from JSON, Netscape, or raw header formats."""
    hedef = _resolve_cookies_path(dosya_yolu)
    if hedef is None:
        aranan = dosya_yolu or "cookies.txt"
        print(f"[-] Hata: '{aranan}' dosyası bulunamadı!")
        return None, None

    with open(hedef, "r", encoding="utf-8-sig", errors="replace") as f:
        icerik = f.read().strip()

    if not icerik:
        print(f"[-] Hata: '{hedef}' dosyası boş!")
        return None, hedef

    cerezler = _parse_json_cookies(icerik)
    if cerezler is None:
        cerezler = _parse_netscape_cookies(icerik)
        if not cerezler:
            cerezler = _parse_header_cookies(icerik)

    if not cerezler:
        print(
            f"[-] Hata: '{hedef}' içinde geçerli Netflix çerezi bulunamadı "
            "(JSON, Netscape veya key=value formatı desteklenir)."
        )
        return None, hedef

    return cerezler, hedef


def cerezleri_oku(dosya_yolu=None):
    """Read Netflix cookies from JSON, Netscape, or raw Cookie-header files."""
    cerezler, _ = _cerezleri_oku_ve_yol(dosya_yolu)
    return cerezler


netscape_cerezlerini_oku = cerezleri_oku


def nftoken_uret(cookies_path=None, output_path=None):
    print("Netflix NFToken Generator by QwaZz :)")
    print("[*] QwaZz Netflix NFToken Generator (API) Starting")

    cerez_havuzu, resolved_cookies = _cerezleri_oku_ve_yol(cookies_path)
    if not cerez_havuzu:
        return False

    netflix_id = cerez_havuzu.get(REQUIRED_COOKIE)
    if not netflix_id:
        print(f"[-] Required cookie missing: {REQUIRED_COOKIE}")
        return False

    print("[+] NetflixId cookie found.")
    print("-" * 50)

    headers = dict(BASE_HEADERS)
    cookie_parts = [f"{k}={cerez_havuzu[k]}" for k in COOKIE_KEYS if k in cerez_havuzu]
    headers["Cookie"] = "; ".join(cookie_parts)

    try:
        print("[*] Sending request to API...")
        time.sleep(1)  # Just a small delay idk why
        response = requests.get(
            API_URL,
            params=QUERY_PARAMS,
            headers=headers,
            impersonate="chrome",
            timeout=30,
        )
        if not response.ok:
            print(f"[-] API HTTP hatası: {response.status_code}")
            print(f"[-] Yanıt: {response.text[:1000]}")
            return False

        data = response.json()

        token_data = (
            (((data.get("value") or {}).get("account") or {}).get("token") or {}).get("default")
            or {}
        )
        token = token_data.get("token")
        expires = token_data.get("expires")

        if not token:
            print("[-] Token yanıtta bulunamadı.")
            print(f"[-] Yanıt: {json.dumps(data, indent=2)[:2000]}")
            return False

        login_url = f"https://netflix.com/?nftoken={token}"  # works completely fine
        login_url_phone = f"https://netflix.com/unsupported?nftoken={token}"  # works completely fine
        login_url_tv = f"https://netflix.com/tv8?nftoken={token}"  # i dont think its gonna work but try it anyway %50 %50

        print("\n[+] BAŞARILI! NFToken oluşturuldu.")
        if expires is not None:
            print(f"[*] Expires: {expires}")
        print(f"-> Giriş Linki: {login_url}\n")
        print(f"-> Telefon Giriş Linki: {login_url_phone}\n")
        print(f"-> TV Giriş Linki: {login_url_tv}\n")

        hedef_cikti = Path(output_path) if output_path else (resolved_cookies.parent / "link.txt" if resolved_cookies else SCRIPT_DIR / "link.txt")
        with open(hedef_cikti, "w", encoding="utf-8") as f:
            f.write("Netflix NFToken Generator by QwaZz :)\n")
            f.write("=============== PC LOGIN =========================\n")
            f.write(login_url + "\n")
            f.write("=============== PHONE LOGIN ======================\n")
            f.write(login_url_phone + "\n")
            f.write("=============== TV LOGIN =========================\n")
            f.write(login_url_tv + "\n")
            f.write("=========================================\n")
            f.write("Thanks for using the Netflix NFToken Generator!\n")
        print(f"[*] Login link wrote to '{hedef_cikti}' file. enjoy!")
        return True

    except Exception as e:
        print(f"[-] Hata oluştu: {e}")
        return False


def main():
    parser = argparse.ArgumentParser(description="Netflix NFToken Generator")
    parser.add_argument(
        "cookies_pos",
        nargs="?",
        help="Path to cookies file (defaults to cookies.txt)",
    )
    parser.add_argument(
        "-c",
        "--cookies",
        dest="cookies_opt",
        help="Path to cookies file (defaults to cookies.txt)",
    )
    parser.add_argument(
        "-o",
        "--output",
        help="Path to output file (defaults to link.txt next to cookies.txt)",
    )
    args = parser.parse_args()
    cookies_arg = args.cookies_opt or args.cookies_pos
    basarili = nftoken_uret(cookies_path=cookies_arg, output_path=args.output)
    sys.exit(0 if basarili else 1)


if __name__ == "__main__":
    main()
