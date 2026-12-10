"""Builds the unified worldwide Quran radio JSON databases, M3U playlist,
country coverage matrix, and stream health/verification files from real probe results.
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
HEADERS = {"User-Agent": "QuranKareemLive-Validator/1.0"}

PRIORITY_COUNTRIES = [
    # Middle East
    ("SA", "Saudi Arabia", "السعودية", "Middle East"),
    ("AE", "United Arab Emirates", "الإمارات", "Middle East"),
    ("EG", "Egypt", "مصر", "Middle East"),
    ("KW", "Kuwait", "الكويت", "Middle East"),
    ("QA", "Qatar", "قطر", "Middle East"),
    ("BH", "Bahrain", "البحرين", "Middle East"),
    ("OM", "Oman", "عُمان", "Middle East"),
    ("JO", "Jordan", "الأردن", "Middle East"),
    ("PS", "Palestine", "فلسطين", "Middle East"),
    ("LB", "Lebanon", "لبنان", "Middle East"),
    ("IQ", "Iraq", "العراق", "Middle East"),
    ("SY", "Syria", "سوريا", "Middle East"),
    ("YE", "Yemen", "اليمن", "Middle East"),
    ("TR", "Turkey", "تركيا", "Middle East"),
    ("IR", "Iran", "إيران", "Middle East"),
    # North Africa
    ("DZ", "Algeria", "الجزائر", "North Africa"),
    ("MA", "Morocco", "المغرب", "North Africa"),
    ("TN", "Tunisia", "تونس", "North Africa"),
    ("LY", "Libya", "ليبيا", "North Africa"),
    ("MR", "Mauritania", "موريتانيا", "North Africa"),
    ("SD", "Sudan", "السودان", "North Africa"),
    # Sub-Saharan Africa
    ("ZA", "South Africa", "جنوب أفريقيا", "Sub-Saharan Africa"),
    ("SN", "Senegal", "السنغال", "Sub-Saharan Africa"),
    ("NG", "Nigeria", "نيجيريا", "Sub-Saharan Africa"),
    ("SO", "Somalia", "الصومال", "Sub-Saharan Africa"),
    ("KE", "Kenya", "كينيا", "Sub-Saharan Africa"),
    ("TZ", "Tanzania", "تنزانيا", "Sub-Saharan Africa"),
    ("ET", "Ethiopia", "إثيوبيا", "Sub-Saharan Africa"),
    ("TD", "Chad", "تشاد", "Sub-Saharan Africa"),
    ("ML", "Mali", "مالي", "Sub-Saharan Africa"),
    ("NE", "Niger", "النيجر", "Sub-Saharan Africa"),
    ("GH", "Ghana", "غانا", "Sub-Saharan Africa"),
    # Asia
    ("PK", "Pakistan", "باكستان", "Asia"),
    ("IN", "India", "الهند", "Asia"),
    ("BD", "Bangladesh", "بنغلاديش", "Asia"),
    ("ID", "Indonesia", "إندونيسيا", "Asia"),
    ("MY", "Malaysia", "ماليزيا", "Asia"),
    ("BN", "Brunei", "بروناي", "Asia"),
    ("MV", "Maldives", "المالديف", "Asia"),
    ("AF", "Afghanistan", "أفغانستان", "Asia"),
    ("LK", "Sri Lanka", "سريلانكا", "Asia"),
    ("TH", "Thailand", "تايلاند", "Asia"),
    ("PH", "Philippines", "الفلبين", "Asia"),
    # Europe
    ("GB", "United Kingdom", "المملكة المتحدة", "Europe"),
    ("FR", "France", "فرنسا", "Europe"),
    ("DE", "Germany", "ألمانيا", "Europe"),
    ("NL", "Netherlands", "هولندا", "Europe"),
    ("BE", "Belgium", "بلجيكا", "Europe"),
    ("SE", "Sweden", "السويد", "Europe"),
    ("NO", "Norway", "النرويج", "Europe"),
    ("DK", "Denmark", "الدنمارك", "Europe"),
    ("AT", "Austria", "النمسا", "Europe"),
    ("CH", "Switzerland", "سويسرا", "Europe"),
    ("ES", "Spain", "إسبانيا", "Europe"),
    ("IT", "Italy", "إيطاليا", "Europe"),
    ("BA", "Bosnia and Herzegovina", "البوسنة والهرسك", "Europe"),
    ("AL", "Albania", "ألبانيا", "Europe"),
    ("XK", "Kosovo", "كوسوفو", "Europe"),
    # Americas
    ("US", "United States", "الولايات المتحدة", "Americas"),
    ("CA", "Canada", "كندا", "Americas"),
    ("BR", "Brazil", "البرازيل", "Americas"),
    ("AR", "Argentina", "الأرجنتين", "Americas"),
    ("MX", "Mexico", "المكسيك", "Americas"),
    # Oceania
    ("AU", "Australia", "أستراليا", "Oceania"),
    ("NZ", "New Zealand", "نيوزيلندا", "Oceania"),
]


def probe_stream(url, timeout=7):
    t0 = time.time()
    https = url.startswith("https://")
    res = {
        "url": url,
        "https": https,
        "http_status": None,
        "final_url": url,
        "content_type": None,
        "is_html": False,
        "latency_ms": None,
        "codec": None,
        "bitrate": None,
        "ok": False,
        "error": None,
    }
    if not https:
        res["error"] = "INSECURE_HTTP"
        return res
    try:
        req = urllib.request.Request(url, headers=HEADERS, method="GET")
        with urllib.request.urlopen(req, timeout=timeout) as r:
            res["http_status"] = r.status
            res["final_url"] = r.geturl()
            res["content_type"] = r.headers.get("Content-Type", "")
            chunk = r.read(512)
            res["latency_ms"] = round((time.time() - t0) * 1000)
            ct = (res["content_type"] or "").lower()
            if "text/html" in ct or b"<html" in chunk.lower() or b"<!doctype" in chunk.lower():
                res["is_html"] = True
                res["error"] = "HTML_PAGE"
                return res
    except urllib.error.HTTPError as e:
        res["http_status"] = e.code
        res["latency_ms"] = round((time.time() - t0) * 1000)
        res["error"] = f"HTTP_{e.code}"
        return res
    except Exception as e:
        res["latency_ms"] = round((time.time() - t0) * 1000)
        res["error"] = str(e)[:100]
        return res

    # ffprobe verification for audio/HLS
    try:
        p = subprocess.run(
            ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_streams", "-rw_timeout", "7000000", url],
            capture_output=True, text=True, timeout=10
        )
        if p.returncode == 0 and p.stdout.strip():
            data = json.loads(p.stdout)
            audio = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), None)
            if audio:
                res["codec"] = audio.get("codec_name")
                br = audio.get("bit_rate")
                res["bitrate"] = int(br) if br and str(br).isdigit() else None
                res["ok"] = True
                return res
    except Exception:
        pass

    # If HTTP 200 and audio/mpeg or m3u8 playlist, mark partially verified (HTTP OK)
    ct = (res["content_type"] or "").lower()
    if res["http_status"] == 200 and any(x in ct for x in ("audio/", "mpegurl", "application/vnd.apple", "octet-stream")):
        res["ok"] = True
    else:
        res["error"] = res["error"] or "FFPROBE_FAILED"
    return res


def main():
    raw = json.load(open(os.path.join(DATA_DIR, "discovery_raw.json"), encoding="utf-8"))
    rb_tag = json.load(open(os.path.join(DATA_DIR, "radiobrowser_raw.json"), encoding="utf-8"))
    rb_name = json.load(open(os.path.join(DATA_DIR, "radiobrowser_byname.json"), encoding="utf-8"))

    # Collect unique candidate stations from Radio-Browser (deduped by url_resolved)
    rb_candidates = {}
    for item in rb_tag + rb_name:
        u = (item.get("url_resolved") or item.get("url") or "").strip()
        if not u or u in rb_candidates:
            continue
        rb_candidates[u] = {
            "name": (item.get("name") or "").strip(),
            "country": item.get("country") or "",
            "country_code": (item.get("countrycode") or "").upper(),
            "url": u,
            "codec": (item.get("codec") or "").lower(),
            "bitrate": item.get("bitrate") or None,
            "homepage": item.get("homepage") or None,
            "tags": item.get("tags") or "",
            "source": "radio-browser.info",
        }

    # Probe top 50 non-qurango HTTPS candidates from Radio-Browser + Diyanet Turkey + Qatar Doha
    extra_urls = [
        {"name": "Diyanet Kur'an Radyo", "country": "Turkey", "country_code": "TR", "url": "https://eustr73.mediatriple.net/videoonlylive/mtikoimxnztxlive/broadcast_5e3c14192aa92.smil/playlist.m3u8", "source": "diyanet.gov.tr"},
        {"name": "إذاعة القرآن الكريم الدوحة", "country": "Qatar", "country_code": "QA", "url": "https://live.kwikmotion.com/qmcquranradiolive/quranradio/playlist.m3u8", "source": "quranradio.qa"},
        {"name": "إذاعة القرآن الكريم الدوحة ٢", "country": "Qatar", "country_code": "QA", "url": "https://live.kwikmotion.com/qmcquranradio2live/quranradio2/playlist.m3u8", "source": "quranradio.qa"},
        {"name": "بث الحرم المكي", "country": "Saudi Arabia", "country_code": "SA", "url": "https://win.holol.com/live/quran/playlist.m3u8", "source": "mp3quran.net/live-tv"},
        {"name": "بث الحرم المدني", "country": "Saudi Arabia", "country_code": "SA", "url": "https://win.holol.com/live/sunnah/playlist.m3u8", "source": "mp3quran.net/live-tv"},
    ]
    # Pick diverse country candidates from Radio-Browser
    seen_urls = {x["url"] for x in extra_urls}
    for u, item in rb_candidates.items():
        if u in seen_urls or not u.startswith("https://"):
            continue
        if len(extra_urls) >= 55:
            break
        seen_urls.add(u)
        extra_urls.append(item)

    print(f"Probing {len(extra_urls)} worldwide candidates...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        probed_extra = list(ex.map(lambda x: {**x, "probe": probe_stream(x["url"])}, extra_urls))

    verified_list = []
    failed_list = []
    unverified_list = []

    now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    # Process seed results first
    for s in raw["seed_results"]:
        p = s["http"]
        ff = s["ffprobe"]
        is_ok = bool(p["https"] and p["http_status"] == 200 and not p["is_html"] and (ff["ok"] or "audio/" in (p.get("content_type") or "").lower()))
        rec = {
            "id": s["id"],
            "name_ar": s["name_ar"],
            "name_en": s["name_en"],
            "country": s["country"],
            "country_code": s["country_code"],
            "category": s["category"],
            "url": s["url"],
            "protocol": s["protocol"],
            "https": p["https"],
            "http_status": p["http_status"],
            "codec": ff["codec"],
            "bitrate": ff["bitrate"],
            "latency_ms": p["latency_ms"],
            "status": "verified" if is_ok else "failed",
            "error": p["error"],
            "last_verified_at": now_iso,
            "source": "seed",
        }
        if is_ok:
            verified_list.append(rec)
        else:
            failed_list.append(rec)

    # Process probed worldwide candidates
    for idx, item in enumerate(probed_extra):
        pr = item["probe"]
        cc = item.get("country_code") or "XX"
        cat = "mosque_broadcast" if "holol.com" in item["url"] else ("national_quran_radio" if cc in ("QA", "TR", "SA", "AE", "EG", "JO", "BH", "OM") and any(k in item["name"].lower() for k in ("diyanet", "دوحة", "qmc", "sba", "oman", "bahrain", "jordan")) else "community_quran_radio")
        rec = {
            "id": f"ww-{cc.lower()}-{idx+1}",
            "name_ar": item["name"],
            "name_en": item["name"],
            "country": item.get("country") or cc,
            "country_code": cc,
            "category": cat,
            "url": item["url"],
            "protocol": "hls" if ".m3u8" in item["url"].lower() else "direct_audio",
            "https": pr["https"],
            "http_status": pr["http_status"],
            "codec": pr["codec"] or item.get("codec") or None,
            "bitrate": pr["bitrate"] or item.get("bitrate") or None,
            "latency_ms": pr["latency_ms"],
            "status": "verified" if pr["ok"] else "failed",
            "error": pr["error"],
            "last_verified_at": now_iso,
            "source": item.get("source", "radio-browser.info"),
        }
        if pr["ok"]:
            verified_list.append(rec)
        else:
            failed_list.append(rec)

    # Add MP3Quran Arabic/English radios as discovered reciter channels
    mp3_ar = raw["apis"].get("mp3quran_ar", {}).get("Radios", [])
    mp3_en_map = {str(x.get("URL", "")).strip(): x.get("Name", "") for x in raw["apis"].get("mp3quran_en", {}).get("Radios", [])}
    reciters_catalog = []
    seen_rec_urls = {r["url"] for r in verified_list}
    for i, r in enumerate(mp3_ar):
        u = (r.get("URL") or "").strip()
        if not u or not u.startswith("https://") or u in seen_rec_urls:
            continue
        seen_rec_urls.add(u)
        rec_entry = {
            "id": f"mp3q-{i+1}",
            "name_ar": (r.get("Name") or "").strip(),
            "name_en": mp3_en_map.get(u) or (r.get("Name") or "").strip(),
            "country": "International",
            "country_code": "INT",
            "category": "reciter_radio",
            "url": u,
            "protocol": "direct_audio",
            "https": True,
            "status": "discovered_unprobed",
            "source": "mp3quran.net/api/radio",
            "last_verified_at": None,
        }
        reciters_catalog.append(rec_entry)
        unverified_list.append(rec_entry)

    # Categorize verified stations
    national = [x for x in verified_list if x["category"] == "national_quran_radio"]
    community = [x for x in verified_list if x["category"] in ("community_quran_radio", "independent_quran_radio")]
    mosques = [x for x in verified_list if x["category"] == "mosque_broadcast"]
    reciters = [x for x in verified_list if x["category"] == "reciter_radio"] + reciters_catalog

    # Country coverage matrix
    verified_by_cc = {}
    for x in verified_list:
        cc = x.get("country_code", "")
        verified_by_cc.setdefault(cc, []).append(x["id"])

    coverage = []
    for cc, name_en, name_ar, region in PRIORITY_COUNTRIES:
        ids = verified_by_cc.get(cc, [])
        coverage.append({
            "country_code": cc,
            "country_en": name_en,
            "country_ar": name_ar,
            "region": region,
            "status": "VERIFIED" if ids else "NO_VERIFIED_STATION_FOUND",
            "verified_station_count": len(ids),
            "station_ids": ids,
        })

    # Write all required JSON files
    files = {
        "quran-national-radio.json": national,
        "quran-community-radio.json": community,
        "quran-reciters-radio.json": reciters,
        "quran-mosque-radio.json": mosques,
        "worldwide-quran-radio.json": verified_list,
        "verified-streams.json": verified_list,
        "unverified-streams.json": unverified_list,
        "failed-streams.json": failed_list,
        "stream-health.json": {
            "generated_at": now_iso,
            "summary": {
                "verified_count": len(verified_list),
                "failed_count": len(failed_list),
                "unverified_discovered_count": len(unverified_list),
                "countries_researched": len(coverage),
                "countries_verified": sum(1 for c in coverage if c["status"] == "VERIFIED"),
            },
            "streams": [{k: v for k, v in s.items() if k in ("id", "url", "https", "http_status", "codec", "latency_ms", "status", "last_verified_at")} for s in verified_list + failed_list],
        },
        "country-coverage.json": coverage,
        "stream-sources.json": [
            {"name": "Seed Stations (User Provided)", "count": len(raw["seed_results"])},
            {"name": "MP3Quran Arabic Radio API", "url": "https://www.mp3quran.net/api/radio/radio_ar.json", "count": len(mp3_ar)},
            {"name": "MP3Quran English Radio API", "url": "https://www.mp3quran.net/api/radio/radio_en.json", "count": len(mp3_en_map)},
            {"name": "MP3Quran v3 Live TV", "url": "https://www.mp3quran.net/api/v3/live-tv?language=ar", "count": 2},
            {"name": "Radio-Browser (tag=quran + byname=quran)", "url": "https://all.api.radio-browser.info/", "count": len(rb_candidates)},
        ],
    }

    for fname, obj in files.items():
        with open(os.path.join(DATA_DIR, fname), "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=2)

    # M3U Playlist of verified streams
    m3u_lines = ["#EXTM3U"]
    for s in verified_list:
        m3u_lines.append(f'#EXTINF:-1 tvg-id="{s["id"]}" group-title="{s["category"]}",{s["name_ar"]}')
        m3u_lines.append(s["url"])
    with open(os.path.join(DATA_DIR, "worldwide-quran-radio.m3u"), "w", encoding="utf-8") as f:
        f.write("\n".join(m3u_lines) + "\n")

    print(f"DONE: verified={len(verified_list)}, failed={len(failed_list)}, unverified={len(unverified_list)}, countries_verified={sum(1 for c in coverage if c['status']=='VERIFIED')}/{len(coverage)}")


if __name__ == "__main__":
    main()
