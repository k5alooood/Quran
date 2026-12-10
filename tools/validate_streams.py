"""Stream validation & worldwide radio discovery pipeline.
Probes seed URLs with HTTP/TLS + ffprobe and queries MP3Quran + Radio-Browser APIs.
"""
import concurrent.futures
import json
import os
import subprocess
import time
import urllib.error
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DATA_DIR = os.path.join(ROOT, 'data')
os.makedirs(DATA_DIR, exist_ok=True)

SEED_STATIONS = [
    {"id": "eg-quran-cairo", "name_ar": "إذاعة القرآن الكريم من القاهرة", "name_en": "Holy Quran Radio Cairo", "country": "Egypt", "country_code": "EG", "category": "national_quran_radio", "url": "https://stream.radiojar.com/8s5u5tpdtwzuv"},
    {"id": "eg-quran-cairo-bk", "name_ar": "إذاعة القرآن الكريم من القاهرة (احتياطي)", "name_en": "Holy Quran Radio Cairo (Backup)", "country": "Egypt", "country_code": "EG", "category": "national_quran_radio", "url": "https://n8.radiojar.com/8s5u5tpdtwzuv"},
    {"id": "sa-quran-radio", "name_ar": "إذاعة القرآن الكريم من المملكة العربية السعودية", "name_en": "Saudi Holy Quran Radio", "country": "Saudi Arabia", "country_code": "SA", "category": "national_quran_radio", "url": "https://live.kwikmotion.com/sbrksaquranradiolive/srpksaquranradio/playlist.m3u8"},
    {"id": "sa-quran-radio-sba", "name_ar": "إذاعة القرآن الكريم السعودية (احتياطي)", "name_en": "Saudi Holy Quran Radio (SBA Alt)", "country": "Saudi Arabia", "country_code": "SA", "category": "national_quran_radio", "url": "https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8"},
    {"id": "sa-quran-radio-rj", "name_ar": "إذاعة القرآن الكريم السعودية (RadioJar)", "name_en": "Saudi Holy Quran Radio (RadioJar)", "country": "Saudi Arabia", "country_code": "SA", "category": "national_quran_radio", "url": "https://stream.radiojar.com/0tpy1h0kxtzuv"},
    {"id": "jo-quran-radio", "name_ar": "إذاعة القرآن الكريم الأردنية", "name_en": "Jordan Holy Quran Radio", "country": "Jordan", "country_code": "JO", "category": "national_quran_radio", "url": "https://jrtv-live.ercdn.net/jrradio/quranradio.m3u8"},
    {"id": "kw-mp3islam-quran", "name_ar": "إذاعة القرآن الكريم — MP3Islam", "name_en": "Quran Radio — MP3Islam", "country": "Kuwait", "country_code": "KW", "category": "independent_quran_radio", "url": "https://radio.mp3islam.com/listen/quran_radio/radio.mp3"},
    {"id": "ps-quran-nablus", "name_ar": "إذاعة القرآن الكريم من نابلس", "name_en": "Nablus Holy Quran Radio", "country": "Palestine", "country_code": "PS", "category": "national_quran_radio", "url": "http://www.quran-radio.org:8002/"},
    {"id": "ae-quran-sharjah-direct", "name_ar": "إذاعة القرآن الكريم من الشارقة", "name_en": "Sharjah Holy Quran Radio", "country": "United Arab Emirates", "country_code": "AE", "category": "national_quran_radio", "url": "https://l3.itworkscdn.net/smcquranlive/quranradiolive/icecast.audio"},
    {"id": "ae-quran-sharjah-hls", "name_ar": "إذاعة القرآن الكريم من الشارقة (HLS)", "name_en": "Sharjah Holy Quran Radio (HLS)", "country": "United Arab Emirates", "country_code": "AE", "category": "national_quran_radio", "url": "https://live.kwikmotion.com/smcquranlive/quranradiolive/playlist.m3u8"},
    {"id": "dz-quran-radio", "name_ar": "إذاعة القرآن الكريم الجزائرية", "name_en": "Algeria Holy Quran Radio", "country": "Algeria", "country_code": "DZ", "category": "national_quran_radio", "url": "https://webradio1.tda.dz:8001/Coran_64K.mp3"},
    {"id": "rec-abdulbasit", "name_ar": "عبد الباسط عبد الصمد", "name_en": "Abdul Basit Abdus Samad", "country": "Egypt", "country_code": "EG", "category": "reciter_radio", "url": "https://radio.mp3islam.com/listen/abdulbasit/radio.mp3"},
    {"id": "rec-minshawi", "name_ar": "محمد صديق المنشاوي", "name_en": "Muhammad Siddiq Al-Minshawi", "country": "Egypt", "country_code": "EG", "category": "reciter_radio", "url": "https://radio.mp3islam.com/listen/minshawi/radio.mp3"},
    {"id": "rec-sudais", "name_ar": "عبد الرحمن السديس", "name_en": "Abdul Rahman Al-Sudais", "country": "Saudi Arabia", "country_code": "SA", "category": "reciter_radio", "url": "https://radio.mp3islam.com/listen/sudais/radio.mp3"},
    {"id": "rec-yasser", "name_ar": "ياسر الدوسري", "name_en": "Yasser Al-Dosari", "country": "Saudi Arabia", "country_code": "SA", "category": "reciter_radio", "url": "https://qurango.net/radio/yasser_aldosari"},
    {"id": "rec-mustafa", "name_ar": "مصطفى إسماعيل", "name_en": "Mustafa Ismail", "country": "Egypt", "country_code": "EG", "category": "reciter_radio", "url": "https://qurango.net/radio/mustafa_ismail"},
    {"id": "rec-alafasy", "name_ar": "مشاري راشد العفاسي", "name_en": "Mishary Rashid Alafasy", "country": "Kuwait", "country_code": "KW", "category": "reciter_radio", "url": "https://qurango.net/radio/mishary_alafasi"},
    {"id": "rec-ghamdi", "name_ar": "سعد الغامدي", "name_en": "Saad Al-Ghamdi", "country": "Saudi Arabia", "country_code": "SA", "category": "reciter_radio", "url": "https://serverkw.quran-uni.com:8026/;"},
    {"id": "rec-shatri", "name_ar": "أبو بكر الشاطري", "name_en": "Abu Bakr Al-Shatri", "country": "Saudi Arabia", "country_code": "SA", "category": "reciter_radio", "url": "https://radio.xecod.com/station/abubakr-shatri"},
    {"id": "rec-bukhatir", "name_ar": "صلاح بوخاطر", "name_en": "Salah Bukhatir", "country": "United Arab Emirates", "country_code": "AE", "category": "reciter_radio", "url": "https://radio.xecod.com/station/salah-bukhatir"},
]

HEADERS = {"User-Agent": "QuranKareemLive-Validator/1.0"}


def probe_http(url, timeout=8):
    t0 = time.time()
    info = {
        "url": url,
        "https": url.startswith("https://"),
        "http_status": None,
        "final_url": url,
        "content_type": None,
        "is_html": False,
        "cors_acao": None,
        "latency_ms": None,
        "error": None,
    }
    try:
        req = urllib.request.Request(url, headers=HEADERS, method="GET")
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            info["http_status"] = resp.status
            info["final_url"] = resp.geturl()
            info["content_type"] = resp.headers.get("Content-Type", "")
            info["cors_acao"] = resp.headers.get("Access-Control-Allow-Origin")
            chunk = resp.read(512)
            info["latency_ms"] = round((time.time() - t0) * 1000)
            ct = (info["content_type"] or "").lower()
            if "text/html" in ct or b"<html" in chunk.lower() or b"<!doctype" in chunk.lower():
                info["is_html"] = True
    except urllib.error.HTTPError as e:
        info["http_status"] = e.code
        info["latency_ms"] = round((time.time() - t0) * 1000)
        info["error"] = f"HTTP {e.code}"
    except Exception as e:
        info["latency_ms"] = round((time.time() - t0) * 1000)
        info["error"] = str(e)[:120]
    return info


def probe_ffprobe(url, timeout=12):
    cmd = [
        "ffprobe", "-v", "quiet", "-print_format", "json",
        "-show_streams", "-show_format", "-rw_timeout", "8000000", url
    ]
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        if p.returncode != 0 or not p.stdout.strip():
            return {"ok": False, "codec": None, "bitrate": None, "sample_rate": None}
        data = json.loads(p.stdout)
        streams = data.get("streams", [])
        audio = next((s for s in streams if s.get("codec_type") == "audio"), None)
        if not audio:
            return {"ok": False, "codec": None, "bitrate": None, "sample_rate": None}
        br = audio.get("bit_rate") or data.get("format", {}).get("bit_rate")
        return {
            "ok": True,
            "codec": audio.get("codec_name"),
            "bitrate": int(br) if br and str(br).isdigit() else None,
            "sample_rate": int(audio["sample_rate"]) if audio.get("sample_rate") else None,
        }
    except Exception:
        return {"ok": False, "codec": None, "bitrate": None, "sample_rate": None}


def validate_one(entry):
    http = probe_http(entry["url"])
    ff = {"ok": False, "codec": None, "bitrate": None, "sample_rate": None}
    if http["http_status"] and http["http_status"] < 400 and not http["is_html"]:
        ff = probe_ffprobe(entry["url"])
    protocol = "hls" if ".m3u8" in entry["url"].lower() else "direct_audio"
    browser_ok = bool(http["https"] and http["http_status"] and http["http_status"] < 400 and not http["is_html"] and ff["ok"])
    return {
        **entry,
        "protocol": protocol,
        "http": http,
        "ffprobe": ff,
        "browser_compatible": browser_ok,
        "verified_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }


def fetch_json(url, timeout=12):
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8", errors="replace"))
    except Exception as e:
        return {"_error": str(e)}


def main():
    print("Probing 20 seed stations/reciters...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        seed_results = list(ex.map(validate_one, SEED_STATIONS))

    for r in seed_results:
        st = "OK" if r["browser_compatible"] else ("HTTP_INSECURE" if not r["http"]["https"] else "FAIL")
        print(f"  [{st:13}] {r['id']:26} | http={r['http']['http_status']} | codec={r['ffprobe']['codec']} | {r['http']['latency_ms']}ms | err={r['http']['error']}")

    print("\nFetching discovery APIs...")
    apis = {
        "mp3quran_ar": fetch_json("https://www.mp3quran.net/api/radio/radio_ar.json"),
        "mp3quran_en": fetch_json("https://www.mp3quran.net/api/radio/radio_en.json"),
        "mp3quran_v3_radios": fetch_json("https://www.mp3quran.net/api/v3/radios?language=ar"),
        "mp3quran_v3_livetv": fetch_json("https://www.mp3quran.net/api/v3/live-tv?language=ar"),
        "radio_browser_quran": fetch_json("https://de1.api.radio-browser.info/json/stations/bytag/quran?hidebroken=true&limit=250"),
    }
    for k, v in apis.items():
        if isinstance(v, list):
            print(f"  {k}: {len(v)} items")
        elif isinstance(v, dict):
            keys = [kk for kk in v.keys() if kk != "_error"]
            count = sum(len(v[kk]) for kk in keys if isinstance(v[kk], list))
            print(f"  {k}: keys={keys} count={count} err={v.get('_error')}")

    out = {"seed_results": seed_results, "apis": apis, "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    with open(os.path.join(DATA_DIR, "discovery_raw.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print("\nSaved data/discovery_raw.json")


if __name__ == "__main__":
    main()
