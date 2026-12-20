import base64
import glob
import json
import mimetypes
import os
import shutil
import ssl
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional

import decky

DEFAULT_SETTINGS: Dict[str, Any] = {
    "language": "fr",  # "fr" | "en"
    "replaceHome": True,
    "replaceLibrary": True,
    "theme": "bento-slate",  # "bento-slate" | "iisu-dark" | "wiiu-light" | "iisu-neon"
    "gridPreset": "5x3",
    "libraryTileFormat": "square",  # "square" | "grid"
    "sortBy": "recent",
    "defaultFilter": "all",
    "installedOnlyHome": False,
    "showEmptySlots": False,
    "enableAnimations": True,
    "enableGlowRing": True,
    "tileRadius": 12,
    "showTileBorders": False,
    "showGameTitlesOnTiles": False,
    "loopPages": True,
    "quickLaunchMode": False,
    "bgmEnabled": False,
    "bgmTrack": "builtin:wiiu-breeze",
    "bgmTrackLabel": "Brise Console",
    "bgmVolume": 40,
    "bgmPauseInGame": True,
    "bgmShuffle": False,
    "bgmFavoriteTracks": [],
    "topSafeArea": 40,
    "pinnedAppIds": [],
    # Library: games / collections hidden by the user
    "hiddenAppIds": [],
    "hiddenCollectionIds": [],
    # Unified 5x3 / 6x3 Bento placements (apps, folders, widgets)
    "tiles": [],
    "pageCount": 1,
    # SteamGridDB integration
    "sgdbApiKey": "",
    "customArtByAppId": {},  # { "<appId>": { "square"?, "grid"?, "wide"?, "hero"?, "logo"?, "icon"?, "logoPosition"? } }
    "schemaVersion": 3,
}

SGDB_API_BASE = "https://www.steamgriddb.com/api/v2"
SGDB_USER_AGENT = "decky-iisu/1.3 (SteamDeck Decky Plugin)"


def _get_home_dir() -> str:
    return os.path.expanduser("~")


def _build_ssl_context() -> ssl.SSLContext:
    """
    Decky Loader's PyInstaller Python bundle often lacks a valid default CA path.
    Load certifi (when bundled) and SteamOS system CA bundles so TLS verification
    succeeds reliably against SteamGridDB.
    """
    ctx = ssl.create_default_context()
    ca_candidates: List[str] = []

    try:
        import certifi  # type: ignore

        certifi_path = certifi.where()
        if certifi_path and os.path.isfile(certifi_path):
            ca_candidates.append(certifi_path)
    except Exception:
        pass

    ca_candidates.extend(
        [
            "/etc/ssl/certs/ca-certificates.crt",
            "/etc/ca-certificates/extracted/tls-ca-bundle.pem",
            "/etc/ssl/cert.pem",
            "/etc/pki/tls/certs/ca-bundle.crt",
        ]
    )

    loaded = False
    for ca_file in ca_candidates:
        if os.path.isfile(ca_file):
            try:
                ctx.load_verify_locations(cafile=ca_file)
                loaded = True
            except Exception:
                pass

    if not loaded and os.path.isdir("/etc/ssl/certs"):
        try:
            ctx.load_verify_locations(capath="/etc/ssl/certs")
        except Exception:
            pass

    return ctx


def _sgdb_get(path: str, api_key: str) -> Dict[str, Any]:
    url = f"{SGDB_API_BASE}{path}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {api_key.strip()}",
            "User-Agent": SGDB_USER_AGENT,
            "Accept": "application/json",
        },
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=12, context=_build_ssl_context()) as resp:
        body = resp.read().decode("utf-8", errors="replace")
        return json.loads(body)


def _find_steam_grid_dirs() -> List[str]:
    candidates = [
        os.path.expanduser("~/.local/share/Steam/userdata/*/config/grid"),
        os.path.expanduser("~/.steam/steam/userdata/*/config/grid"),
        "/home/deck/.local/share/Steam/userdata/*/config/grid",
    ]
    seen = set()
    dirs: List[str] = []
    for pattern in candidates:
        for path in glob.glob(pattern):
            real = os.path.realpath(path)
            if os.path.isdir(real) and real not in seen:
                seen.add(real)
                dirs.append(real)
    return dirs


def _get_image_dimensions(path: str) -> Optional[tuple]:
    """Fast pure-Python dimension reader (PNG / JPEG / WebP)."""
    try:
        with open(path, "rb") as fh:
            head = fh.read(64)
        # PNG: 8-byte signature + IHDR chunk (width @ 16..20, height @ 20..24)
        if len(head) >= 24 and head[:8] == b"\x89PNG\r\n\x1a\n":
            w = int.from_bytes(head[16:20], "big")
            h = int.from_bytes(head[20:24], "big")
            if w > 0 and h > 0:
                return (w, h)
        # WebP VP8X / VP8
        if len(head) >= 30 and head[:4] == b"RIFF" and head[8:12] == b"WEBP":
            chunk = head[12:16]
            if chunk == b"VP8X":
                w = int.from_bytes(head[24:27], "little") + 1
                h = int.from_bytes(head[27:30], "little") + 1
                if w > 0 and h > 0:
                    return (w, h)
            if chunk == b"VP8 " and len(head) >= 30:
                w = int.from_bytes(head[26:28], "little") & 0x3FFF
                h = int.from_bytes(head[28:30], "little") & 0x3FFF
                if w > 0 and h > 0:
                    return (w, h)
        # JPEG: scan SOF0/SOF1/SOF2 markers
        if head[:2] == b"\xff\xd8":
            with open(path, "rb") as fh:
                data = fh.read(65536)
            i = 2
            while i + 9 < len(data):
                if data[i] != 0xFF:
                    i += 1
                    continue
                marker = data[i + 1]
                if marker in (0xC0, 0xC1, 0xC2):
                    h = int.from_bytes(data[i + 5 : i + 7], "big")
                    w = int.from_bytes(data[i + 7 : i + 9], "big")
                    if w > 0 and h > 0:
                        return (w, h)
                if marker in (0xD8, 0xD9, 0x01) or 0xD0 <= marker <= 0xD7:
                    i += 2
                else:
                    seg_len = int.from_bytes(data[i + 2 : i + 4], "big")
                    if seg_len < 2:
                        break
                    i += 2 + seg_len
    except Exception:
        pass
    return None


def _is_square_image_file(path: str) -> bool:
    dims = _get_image_dimensions(path)
    if not dims:
        return False
    w, h = dims
    return abs(w - h) <= 2


def _is_portrait_image_file(path: str) -> bool:
    dims = _get_image_dimensions(path)
    if not dims:
        return False
    w, h = dims
    return h > w + 2


def _file_to_data_url(path: str) -> Optional[str]:
    try:
        size = os.path.getsize(path)
        if size <= 0 or size > 6 * 1024 * 1024:
            return None
        mime, _ = mimetypes.guess_type(path)
        if not mime:
            ext = os.path.splitext(path)[1].lower()
            mime = {
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".webp": "image/webp",
                ".gif": "image/gif",
                ".ico": "image/x-icon",
            }.get(ext, "image/png")
        with open(path, "rb") as fh:
            b64 = base64.b64encode(fh.read()).decode("ascii")
        return f"data:{mime};base64,{b64}"
    except Exception:
        return None


class Plugin:
    settings_path: str = ""
    settings: Dict[str, Any] = {}

    def _get_settings_path(self) -> str:
        settings_dir = os.environ.get(
            "DECKY_PLUGIN_SETTINGS_DIR",
            getattr(decky, "DECKY_PLUGIN_SETTINGS_DIR", "/tmp"),
        )
        os.makedirs(settings_dir, exist_ok=True)
        return os.path.join(settings_dir, "settings.json")

    def _load_from_disk(self) -> Dict[str, Any]:
        merged = dict(DEFAULT_SETTINGS)
        try:
            if os.path.exists(self.settings_path):
                with open(self.settings_path, "r", encoding="utf-8") as fh:
                    raw = json.load(fh)
                    if isinstance(raw, dict):
                        merged.update(raw)
                        # One-time migrations for schema updates
                        schema_v = int(raw.get("schemaVersion", 1) or 1)
                        if schema_v < 2:
                            if raw.get("tileRadius") in (20, 22):
                                merged["tileRadius"] = 12
                        if schema_v < 3:
                            merged["replaceLibrary"] = True
                            merged["schemaVersion"] = 3
        except Exception as exc:
            decky.logger.error(f"[decky-iisu] Failed to load settings: {exc}")
        return merged

    def _write_to_disk(self) -> None:
        try:
            tmp_path = f"{self.settings_path}.tmp"
            with open(tmp_path, "w", encoding="utf-8") as fh:
                json.dump(self.settings, fh, indent=2, ensure_ascii=False)
            os.replace(tmp_path, self.settings_path)
        except Exception as exc:
            decky.logger.error(f"[decky-iisu] Failed to save settings: {exc}")

    async def _main(self) -> None:
        self.settings_path = self._get_settings_path()
        self.settings = self._load_from_disk()
        decky.logger.info(
            f"[decky-iisu] Plugin loaded. Settings path: {self.settings_path}"
        )

    async def _unload(self) -> None:
        decky.logger.info("[decky-iisu] Plugin unloaded.")

    async def _uninstall(self) -> None:
        decky.logger.info("[decky-iisu] Plugin uninstalled.")

    async def get_settings(self) -> Dict[str, Any]:
        if not self.settings:
            self.settings_path = self._get_settings_path()
            self.settings = self._load_from_disk()
        return dict(self.settings)

    async def save_settings(self, partial: Dict[str, Any]) -> Dict[str, Any]:
        if not isinstance(partial, dict):
            return dict(self.settings)
        if not self.settings:
            self.settings_path = self._get_settings_path()
            self.settings = self._load_from_disk()
        for key, value in partial.items():
            if key in DEFAULT_SETTINGS:
                self.settings[key] = value
        self._write_to_disk()
        return dict(self.settings)

    async def reset_settings(self) -> Dict[str, Any]:
        self.settings = dict(DEFAULT_SETTINGS)
        self._write_to_disk()
        return dict(self.settings)

    async def get_local_grid_art(
        self, app_ids: List[int]
    ) -> Dict[str, Dict[str, str]]:
        """
        Reads custom artwork placed in Steam's userdata/*/config/grid/
        (capsule, header/banner, hero, logo, icon).
        """
        result: Dict[str, Dict[str, str]] = {}
        if not isinstance(app_ids, list) or not app_ids:
            return result

        grid_dirs = _find_steam_grid_dirs()
        if not grid_dirs:
            return result

        exts = (".png", ".jpg", ".jpeg", ".webp")
        slot_patterns = [
            ("square", ("p",)),
            ("grid", ("p",)),
            ("wide", ("",)),
            ("hero", ("_hero",)),
            ("logo", ("_logo",)),
            ("icon", ("_icon",)),
        ]

        for raw_id in app_ids:
            try:
                aid = str(int(raw_id))
            except Exception:
                continue

            entry: Dict[str, str] = {}
            for gdir in grid_dirs:
                for key, suffixes in slot_patterns:
                    if key in entry:
                        continue
                    for suffix in suffixes:
                        for ext in exts:
                            cand = os.path.join(gdir, f"{aid}{suffix}{ext}")
                            if os.path.isfile(cand):
                                # Square slot only accepts genuine 1:1 square artwork
                                if key == "square" and not _is_square_image_file(cand):
                                    continue
                                # Grid slot only accepts vertical portrait artwork
                                if key == "grid" and not _is_portrait_image_file(cand):
                                    continue
                                data_url = _file_to_data_url(cand)
                                if data_url:
                                    entry[key] = data_url
                                    break
                        if key in entry:
                            break
                if len(entry) >= len(slot_patterns):
                    break

            if entry:
                result[aid] = entry

        return result

    async def sgdb_search_art(
        self,
        app_id: int,
        app_name: str,
        media_type: str = "capsule",
        custom_query: str = "",
    ) -> Dict[str, Any]:
        """
        Queries SteamGridDB API v2 for any game media type:
        - "capsule" (vertical / square grids: 600x900, 512x512, 1024x1024)
        - "header"  (wide / banner grids: 920x430, 460x215)
        - "hero"    (game details hero banners)
        - "logo"    (transparent game logos)
        - "icon"    (square game icons)
        """
        if not self.settings:
            self.settings_path = self._get_settings_path()
            self.settings = self._load_from_disk()

        api_key = str(self.settings.get("sgdbApiKey", "") or "").strip()
        if not api_key:
            return {
                "ok": False,
                "error": "NO_API_KEY",
                "message": "Ajoutez votre clé API SteamGridDB (gratuite sur steamgriddb.com) pour parcourir les médias.",
                "items": [],
            }

        # Normalize legacy aliases
        if media_type == "square":
            media_type = "capsule"
        elif media_type == "wide":
            media_type = "header"

        try:
            sgdb_game_id: Optional[int] = None
            resolved_name = app_name

            if (
                not custom_query.strip()
                and isinstance(app_id, int)
                and 0 < app_id <= 0x7FFFFFFF
            ):
                try:
                    game_resp = _sgdb_get(f"/games/steam/{app_id}", api_key)
                    if game_resp.get("success") and isinstance(
                        game_resp.get("data"), dict
                    ):
                        sgdb_game_id = int(game_resp["data"]["id"])
                        resolved_name = str(
                            game_resp["data"].get("name") or app_name
                        )
                except urllib.error.HTTPError as he:
                    if he.code == 401:
                        return {
                            "ok": False,
                            "error": "INVALID_KEY",
                            "message": "Clé API SteamGridDB invalide (erreur 401).",
                            "items": [],
                        }
                except Exception:
                    pass

            if sgdb_game_id is None:
                term = custom_query.strip() or app_name.strip()
                if not term:
                    return {
                        "ok": False,
                        "error": "EMPTY_QUERY",
                        "message": "Aucun terme de recherche.",
                        "items": [],
                    }
                encoded = urllib.parse.quote(term, safe="")
                search_resp = _sgdb_get(
                    f"/search/autocomplete/{encoded}", api_key
                )
                candidates = search_resp.get("data") or []
                if not candidates:
                    return {
                        "ok": True,
                        "gameName": term,
                        "items": [],
                    }
                sgdb_game_id = int(candidates[0]["id"])
                resolved_name = str(candidates[0].get("name") or term)

            endpoints: List[str] = []
            if media_type == "grid":
                # Vertical portrait grids (600x900, 342x482)
                endpoints = [
                    f"/grids/game/{sgdb_game_id}?dimensions=600x900,342x482&limit=36"
                ]
            elif media_type == "header":
                endpoints = [
                    f"/grids/game/{sgdb_game_id}?dimensions=920x430,460x215&limit=36"
                ]
            elif media_type == "hero":
                endpoints = [f"/heroes/game/{sgdb_game_id}?limit=36"]
            elif media_type == "logo":
                endpoints = [f"/logos/game/{sgdb_game_id}?limit=36"]
            elif media_type == "icon":
                endpoints = [f"/icons/game/{sgdb_game_id}?limit=36"]
            else:
                # Square: strictly 1:1 ratio grids (512x512, 1024x1024)
                endpoints = [
                    f"/grids/game/{sgdb_game_id}?dimensions=512x512,1024x1024&limit=36",
                ]

            items: List[Dict[str, Any]] = []
            for endpoint in endpoints:
                try:
                    resp = _sgdb_get(endpoint, api_key)
                    for entry in resp.get("data") or []:
                        url = entry.get("url")
                        thumb = entry.get("thumb") or url
                        w = int(entry.get("width") or 0)
                        h = int(entry.get("height") or 0)
                        # Strictly enforce 1:1 square ratio for Square ("capsule")
                        if media_type == "capsule" and (w <= 0 or h <= 0 or w != h):
                            continue
                        # Strictly enforce vertical portrait ratio for Grid ("grid")
                        if media_type == "grid" and (w <= 0 or h <= 0 or h <= w):
                            continue
                        if url:
                            items.append(
                                {
                                    "id": entry.get("id"),
                                    "url": url,
                                    "thumb": thumb,
                                    "width": w,
                                    "height": h,
                                    "style": entry.get("style", ""),
                                    "mime": entry.get("mime", ""),
                                }
                            )
                except Exception:
                    pass

            seen_urls = set()
            unique_items = []
            for item in items:
                if item["url"] not in seen_urls:
                    seen_urls.add(item["url"])
                    unique_items.append(item)

            return {
                "ok": True,
                "gameId": sgdb_game_id,
                "gameName": resolved_name,
                "items": unique_items[:36],
            }
        except urllib.error.HTTPError as he:
            if he.code == 401:
                return {
                    "ok": False,
                    "error": "INVALID_KEY",
                    "message": "Clé API SteamGridDB invalide (erreur 401).",
                    "items": [],
                }
            return {
                "ok": False,
                "error": f"HTTP_{he.code}",
                "message": f"Erreur SteamGridDB HTTP {he.code}.",
                "items": [],
            }
        except Exception as exc:
            decky.logger.error(f"[decky-iisu] SteamGridDB error: {exc}")
            return {
                "ok": False,
                "error": "NETWORK_ERROR",
                "message": f"Impossible de contacter SteamGridDB : {exc}",
                "items": [],
            }

    async def sgdb_lookup_first_assets(
        self,
        app_id: int,
        app_name: str,
        media_types: List[str],
    ) -> Dict[str, Any]:
        """
        Resolves the SteamGridDB game ID once and returns the top matching URL
        for each requested missing media type ('capsule', 'grid', 'icon', 'hero', 'logo').
        """
        if not self.settings:
            self.settings_path = self._get_settings_path()
            self.settings = self._load_from_disk()

        api_key = str(self.settings.get("sgdbApiKey", "") or "").strip()
        if not api_key:
            return {
                "ok": False,
                "error": "NO_API_KEY",
                "message": "Clé API SteamGridDB non configurée.",
                "assets": {},
            }

        if not isinstance(media_types, list) or not media_types:
            return {"ok": True, "assets": {}}

        try:
            sgdb_game_id: Optional[int] = None
            if isinstance(app_id, int) and 0 < app_id <= 0x7FFFFFFF:
                try:
                    game_resp = _sgdb_get(f"/games/steam/{app_id}", api_key)
                    if game_resp.get("success") and isinstance(
                        game_resp.get("data"), dict
                    ):
                        sgdb_game_id = int(game_resp["data"]["id"])
                except urllib.error.HTTPError as he:
                    if he.code == 401:
                        return {
                            "ok": False,
                            "error": "INVALID_KEY",
                            "message": "Clé API SteamGridDB invalide (401).",
                            "assets": {},
                        }
                except Exception:
                    pass

            if sgdb_game_id is None:
                term = (app_name or "").strip()
                if not term:
                    return {"ok": True, "assets": {}}
                encoded = urllib.parse.quote(term, safe="")
                search_resp = _sgdb_get(
                    f"/search/autocomplete/{encoded}", api_key
                )
                candidates = search_resp.get("data") or []
                if not candidates:
                    return {"ok": True, "assets": {}}
                sgdb_game_id = int(candidates[0]["id"])

            endpoint_map = {
                "capsule": f"/grids/game/{sgdb_game_id}?dimensions=512x512,1024x1024&limit=8",
                "grid": f"/grids/game/{sgdb_game_id}?dimensions=600x900,342x482&limit=8",
                "hero": f"/heroes/game/{sgdb_game_id}?limit=6",
                "logo": f"/logos/game/{sgdb_game_id}?limit=6",
                "icon": f"/icons/game/{sgdb_game_id}?limit=6",
            }

            found_assets: Dict[str, str] = {}
            for mt in media_types:
                ep = endpoint_map.get(mt)
                if not ep:
                    continue
                try:
                    resp = _sgdb_get(ep, api_key)
                    for entry in resp.get("data") or []:
                        url = entry.get("url")
                        if not url:
                            continue
                        w = int(entry.get("width") or 0)
                        h = int(entry.get("height") or 0)
                        if mt == "capsule" and (w <= 0 or h <= 0 or w != h):
                            continue
                        if mt == "grid" and (w <= 0 or h <= 0 or h <= w):
                            continue
                        found_assets[mt] = url
                        break
                except urllib.error.HTTPError as he:
                    if he.code == 401:
                        return {
                            "ok": False,
                            "error": "INVALID_KEY",
                            "message": "Clé API SteamGridDB invalide (401).",
                            "assets": {},
                        }
                except Exception:
                    pass

            return {"ok": True, "gameId": sgdb_game_id, "assets": found_assets}
        except urllib.error.HTTPError as he:
            if he.code == 401:
                return {
                    "ok": False,
                    "error": "INVALID_KEY",
                    "message": "Clé API SteamGridDB invalide (401).",
                    "assets": {},
                }
            return {
                "ok": False,
                "error": f"HTTP_{he.code}",
                "message": f"Erreur SteamGridDB HTTP {he.code}.",
                "assets": {},
            }
        except Exception as exc:
            decky.logger.error(f"[decky-iisu] SGDB batch lookup error: {exc}")
            return {
                "ok": False,
                "error": "NETWORK_ERROR",
                "message": str(exc),
                "assets": {},
            }

    async def sgdb_download_media(self, url: str) -> Dict[str, Any]:
        """
        Downloads a SteamGridDB media URL and returns base64 + imageType ('png'|'jpg')
        so the frontend can apply it directly to Steam via SetCustomArtworkForApp.
        """
        if not url or not isinstance(url, str):
            return {"ok": False, "message": "URL invalide."}
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": SGDB_USER_AGENT},
                method="GET",
            )
            with urllib.request.urlopen(
                req, timeout=20, context=_build_ssl_context()
            ) as resp:
                raw = resp.read()
                content_type = (resp.headers.get("Content-Type") or "").lower()

            if not raw or len(raw) > 12 * 1024 * 1024:
                return {"ok": False, "message": "Fichier image vide ou trop volumineux."}

            lower_url = url.lower()
            is_jpg = (
                "jpeg" in content_type
                or "jpg" in content_type
                or lower_url.endswith(".jpg")
                or lower_url.endswith(".jpeg")
            )
            image_type = "jpg" if is_jpg else "png"
            b64 = base64.b64encode(raw).decode("ascii")
            return {
                "ok": True,
                "base64": b64,
                "imageType": image_type,
            }
        except Exception as exc:
            decky.logger.error(f"[decky-iisu] Failed to download SGDB media: {exc}")
            return {"ok": False, "message": f"Téléchargement impossible : {exc}"}

    async def get_system_storage(self) -> Dict[str, Any]:
        """Returns internal disk and optional microSD storage usage in GB."""
        disks: List[Dict[str, Any]] = []
        try:
            home_usage = shutil.disk_usage(os.path.expanduser("~"))
            disks.append(
                {
                    "label": "SSD",
                    "totalGb": round(home_usage.total / (1024**3), 1),
                    "usedGb": round(home_usage.used / (1024**3), 1),
                    "freeGb": round(home_usage.free / (1024**3), 1),
                    "percent": round(
                        (home_usage.used / max(1, home_usage.total)) * 100
                    ),
                }
            )
        except Exception:
            pass

        for sd_root in ("/run/media/mmcblk0p1", "/run/media/deck"):
            if os.path.isdir(sd_root):
                targets = (
                    [sd_root]
                    if sd_root.endswith("mmcblk0p1")
                    else [
                        os.path.join(sd_root, d)
                        for d in os.listdir(sd_root)
                        if os.path.isdir(os.path.join(sd_root, d))
                    ]
                )
                for path in targets[:1]:
                    try:
                        sd_usage = shutil.disk_usage(path)
                        if sd_usage.total > 0:
                            disks.append(
                                {
                                    "label": "SD",
                                    "totalGb": round(
                                        sd_usage.total / (1024**3), 1
                                    ),
                                    "usedGb": round(
                                        sd_usage.used / (1024**3), 1
                                    ),
                                    "freeGb": round(
                                        sd_usage.free / (1024**3), 1
                                    ),
                                    "percent": round(
                                        (
                                            sd_usage.used
                                            / max(1, sd_usage.total)
                                        )
                                        * 100
                                    ),
                                }
                            )
                    except Exception:
                        pass
                if len(disks) >= 2:
                    break

        return {"disks": disks}

    async def list_local_images(self) -> Dict[str, Any]:
        """Scan common Steam Deck image folders and Steam screenshots for the Image widget."""
        home = _get_home_dir()
        exts = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
        found: List[Dict[str, Any]] = []
        seen_paths = set()

        def scan_dir(root_dir: str, source_label: str, max_depth: int = 2) -> None:
            if not os.path.isdir(root_dir):
                return
            base_depth = root_dir.rstrip(os.sep).count(os.sep)
            for cur_root, dirs, files in os.walk(root_dir):
                depth = cur_root.rstrip(os.sep).count(os.sep) - base_depth
                # Skip thumbnails and hidden dirs
                dirs[:] = [
                    d
                    for d in dirs
                    if not d.startswith(".") and d.lower() != "thumbnails"
                ]
                if depth >= max_depth:
                    dirs[:] = []
                for fname in files:
                    ext = os.path.splitext(fname)[1].lower()
                    if ext not in exts:
                        continue
                    fpath = os.path.join(cur_root, fname)
                    if fpath in seen_paths:
                        continue
                    try:
                        st = os.stat(fpath)
                        if st.st_size <= 0 or st.st_size > 12 * 1024 * 1024:
                            continue
                        seen_paths.add(fpath)
                        found.append(
                            {
                                "path": fpath,
                                "name": fname,
                                "source": source_label,
                                "mtime": st.st_mtime,
                            }
                        )
                    except Exception:
                        pass

        scan_dir(os.path.join(home, "Pictures"), "Images", 2)
        scan_dir(os.path.join(home, "Downloads"), "Téléchargements", 1)
        scan_dir(os.path.join(home, "Desktop"), "Bureau", 1)

        # Steam screenshots
        for steam_root in (
            os.path.join(home, ".local", "share", "Steam", "userdata"),
            os.path.join(home, ".steam", "steam", "userdata"),
        ):
            if not os.path.isdir(steam_root):
                continue
            try:
                for uid in os.listdir(steam_root):
                    remote_dir = os.path.join(steam_root, uid, "760", "remote")
                    if os.path.isdir(remote_dir):
                        scan_dir(remote_dir, "Captures Steam", 2)
            except Exception:
                pass

        found.sort(key=lambda item: item.get("mtime", 0), reverse=True)
        return {"ok": True, "items": found[:48]}

    async def read_local_image_data_url(self, path: str) -> Dict[str, Any]:
        """Read a local image file and return a base64 data URL for safe rendering in CEF."""
        try:
            if not path or not isinstance(path, str):
                return {"ok": False, "error": "Chemin vide."}
            real_path = os.path.realpath(path)
            home = os.path.realpath(_get_home_dir())
            if not (real_path.startswith(home + os.sep) or real_path.startswith("/run/media/")):
                return {"ok": False, "error": "Chemin non autorisé."}
            if not os.path.isfile(real_path):
                return {"ok": False, "error": "Fichier introuvable."}
            ext = os.path.splitext(real_path)[1].lower()
            mime_map = {
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".webp": "image/webp",
                ".gif": "image/gif",
            }
            mime = mime_map.get(ext)
            if not mime:
                return {"ok": False, "error": "Format d'image non supporté."}
            if os.path.getsize(real_path) > 10 * 1024 * 1024:
                return {"ok": False, "error": "Image trop lourde (> 10 Mo)."}
            with open(real_path, "rb") as f:
                raw = f.read()
            b64 = base64.b64encode(raw).decode("ascii")
            return {"ok": True, "dataUrl": f"data:{mime};base64,{b64}"}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    async def list_local_music(self) -> Dict[str, Any]:
        """Scan common Steam Deck audio folders for background music files."""
        home = _get_home_dir()
        exts = {".mp3", ".ogg", ".wav", ".flac", ".m4a", ".webm", ".opus"}
        found: List[Dict[str, Any]] = []
        seen_paths = set()

        def scan_dir(root_dir: str, source_label: str, max_depth: int = 2) -> None:
            if not os.path.isdir(root_dir):
                return
            base_depth = root_dir.rstrip(os.sep).count(os.sep)
            for cur_root, dirs, files in os.walk(root_dir):
                depth = cur_root.rstrip(os.sep).count(os.sep) - base_depth
                dirs[:] = [d for d in dirs if not d.startswith(".")]
                if depth >= max_depth:
                    dirs[:] = []
                for fname in files:
                    ext = os.path.splitext(fname)[1].lower()
                    if ext not in exts:
                        continue
                    fpath = os.path.join(cur_root, fname)
                    if fpath in seen_paths:
                        continue
                    try:
                        st = os.stat(fpath)
                        if st.st_size <= 0 or st.st_size > 25 * 1024 * 1024:
                            continue
                        seen_paths.add(fpath)
                        title = os.path.splitext(fname)[0].replace("_", " ").strip() or fname
                        found.append(
                            {
                                "path": fpath,
                                "name": fname,
                                "title": title,
                                "source": source_label,
                                "mtime": st.st_mtime,
                            }
                        )
                    except Exception:
                        pass

        scan_dir(os.path.join(home, "Music"), "Musique", 2)
        scan_dir(os.path.join(home, "Downloads"), "Téléchargements", 1)
        scan_dir(os.path.join(home, "Desktop"), "Bureau", 1)
        scan_dir(os.path.join(home, "homebrew", "sounds"), "Audio Loader", 2)

        found.sort(key=lambda item: item.get("title", "").lower())
        return {"ok": True, "items": found[:60]}

    async def read_local_audio_data_url(self, path: str) -> Dict[str, Any]:
        """Read a local audio file and return a base64 data URL for CEF HTML5 Audio."""
        try:
            if not path or not isinstance(path, str):
                return {"ok": False, "error": "Chemin audio vide."}
            real_path = os.path.realpath(path)
            home = os.path.realpath(_get_home_dir())
            if not (real_path.startswith(home + os.sep) or real_path.startswith("/run/media/")):
                return {"ok": False, "error": "Chemin non autorisé."}
            if not os.path.isfile(real_path):
                return {"ok": False, "error": "Fichier audio introuvable."}
            ext = os.path.splitext(real_path)[1].lower()
            mime_map = {
                ".mp3": "audio/mpeg",
                ".ogg": "audio/ogg",
                ".wav": "audio/wav",
                ".flac": "audio/flac",
                ".m4a": "audio/mp4",
                ".webm": "audio/webm",
                ".opus": "audio/opus",
            }
            mime = mime_map.get(ext)
            if not mime:
                return {"ok": False, "error": "Format audio non supporté."}
            if os.path.getsize(real_path) > 25 * 1024 * 1024:
                return {"ok": False, "error": "Fichier audio trop lourd (> 25 Mo)."}
            with open(real_path, "rb") as f:
                raw = f.read()
            b64 = base64.b64encode(raw).decode("ascii")
            return {"ok": True, "dataUrl": f"data:{mime};base64,{b64}"}
        except Exception as e:
            return {"ok": False, "error": str(e)}

