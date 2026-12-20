import { useEffect, useRef } from "react";
import { call } from "@decky/api";

export interface LocalMusicTrack {
  path: string;
  name: string;
  title: string;
  source: string;
  mtime: number;
}

export interface YtMusicTrack {
  videoId: string;
  title: string;
  artist: string;
  duration: string;
  thumbnail: string;
}

export function extractYouTubeVideoId(input: string): string | null {
  const s = (input || "").trim();
  if (!s) return null;
  if (s.startsWith("ytm:")) {
    const id = s.slice(4).trim();
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|\/v\/|\/embed\/|\/shorts\/|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export async function searchYtMusic(
  query: string
): Promise<{ ok: boolean; items: YtMusicTrack[]; error?: string }> {
  try {
    const res = await call<
      [string],
      { ok?: boolean; items?: YtMusicTrack[]; error?: string }
    >("ytmusic_search", query);
    if (res?.ok && Array.isArray(res.items)) {
      return { ok: true, items: res.items };
    }
    return {
      ok: false,
      items: [],
      error: res?.error || "Aucun résultat trouvé sur YouTube Music.",
    };
  } catch (e) {
    return {
      ok: false,
      items: [],
      error: e instanceof Error ? e.message : "Erreur de connexion YouTube Music.",
    };
  }
}

export async function resolveYtMusicStream(
  videoId: string,
  forceRefresh = false
): Promise<{
  ok: boolean;
  url?: string;
  directUrl?: string;
  title?: string;
  error?: string;
}> {
  try {
    const res = await call<
      [string, boolean],
      {
        ok?: boolean;
        url?: string;
        directUrl?: string;
        title?: string;
        error?: string;
      }
    >("ytmusic_get_stream", videoId, forceRefresh);
    if (res?.ok && res.url) {
      return {
        ok: true,
        url: res.url,
        directUrl: res.directUrl,
        title: res.title,
      };
    }
    return {
      ok: false,
      error: res?.error || "Flux YouTube Music indisponible.",
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Erreur YouTube Music.",
    };
  }
}

type BgmStatusListener = (status: string | null) => void;
let currentBgmStatus: string | null = null;
const bgmStatusListeners = new Set<BgmStatusListener>();

function setBgmStatus(status: string | null) {
  if (currentBgmStatus === status) return;
  currentBgmStatus = status;
  bgmStatusListeners.forEach((fn) => fn(status));
}

export function getBgmStatus(): string | null {
  return currentBgmStatus;
}

export function subscribeBgmStatus(listener: BgmStatusListener): () => void {
  bgmStatusListeners.add(listener);
  return () => {
    bgmStatusListeners.delete(listener);
  };
}

export interface BuiltinTrackDef {
  id: string;
  title: string;
  subtitle: string;
}

export const BUILTIN_BGM_TRACKS: BuiltinTrackDef[] = [
  {
    id: "builtin:wiiu-breeze",
    title: "Brise Console",
    subtitle: "Ambiance douce intégrée",
  },
  {
    id: "builtin:midnight-lofi",
    title: "Nuit Calme",
    subtitle: "Synthé nocturne intégré",
  },
];

export async function fetchLocalMusicTracks(): Promise<LocalMusicTrack[]> {
  try {
    const res = await call<[], { ok?: boolean; items?: LocalMusicTrack[] }>(
      "list_local_music"
    );
    if (res?.ok && Array.isArray(res.items)) {
      return res.items;
    }
  } catch {
    // ignore
  }
  return [];
}

interface SynthSession {
  ctx: AudioContext;
  master: GainNode;
  timerId: number;
  stop: () => void;
  setVolume: (vol: number) => void;
}

function startBuiltinSynth(
  trackId: string,
  initialVol: number
): SynthSession | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.connect(ctx.destination);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = trackId === "builtin:midnight-lofi" ? 950 : 1450;
  filter.Q.value = 0.7;
  filter.connect(master);

  const clampedVol = Math.max(0, Math.min(1, initialVol)) * 0.28;
  master.gain.exponentialRampToValueAtTime(
    Math.max(0.0001, clampedVol),
    ctx.currentTime + 0.75
  );

  // Soft, pleasant console-menu chord progressions (frequencies in Hz)
  const chords =
    trackId === "builtin:midnight-lofi"
      ? [
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [164.81, 196.0, 246.94, 293.66], // Em7
          [146.83, 174.61, 220.0, 261.63], // Dm7
          [130.81, 164.81, 196.0, 246.94], // Cmaj7
        ]
      : [
          [261.63, 329.63, 392.0, 493.88], // Cmaj7
          [220.0, 261.63, 329.63, 392.0], // Am7
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [196.0, 246.94, 293.66, 392.0], // G6
        ];

  const shimmer =
    trackId === "builtin:midnight-lofi"
      ? [523.25, 493.88, 440.0, 392.0]
      : [659.25, 783.99, 587.33, 523.25];

  let step = 0;
  let stopped = false;

  const scheduleChord = () => {
    if (stopped || ctx.state === "closed") return;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const chord = chords[step % chords.length];
    const dur = 4.2;

    chord.forEach((freq, idx) => {
      try {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now);
        // Very subtle detune for warm pad width
        osc.detune.setValueAtTime((idx - 1.5) * 4, now);

        const peak = idx === 0 ? 0.24 : 0.14;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peak, now + 0.9);
        env.gain.linearRampToValueAtTime(peak * 0.72, now + dur - 0.8);
        env.gain.linearRampToValueAtTime(0.0001, now + dur);

        osc.connect(env);
        env.connect(filter);
        osc.start(now);
        osc.stop(now + dur + 0.05);
      } catch {
        // ignore
      }
    });

    // Gentle bell shimmer note halfway through the bar
    try {
      const bell = ctx.createOscillator();
      const bellEnv = ctx.createGain();
      bell.type = "sine";
      bell.frequency.setValueAtTime(shimmer[step % shimmer.length], now + 1.6);
      bellEnv.gain.setValueAtTime(0.0001, now + 1.6);
      bellEnv.gain.linearRampToValueAtTime(0.09, now + 1.75);
      bellEnv.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
      bell.connect(bellEnv);
      bellEnv.connect(filter);
      bell.start(now + 1.6);
      bell.stop(now + 3.9);
    } catch {
      // ignore
    }

    step += 1;
  };

  scheduleChord();
  const timerId = window.setInterval(scheduleChord, 3800);

  return {
    ctx,
    master,
    timerId,
    setVolume: (vol: number) => {
      if (stopped || ctx.state === "closed") return;
      const target = Math.max(0.0001, Math.max(0, Math.min(1, vol)) * 0.28);
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      } catch {
        // ignore
      }
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timerId);
      try {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setTargetAtTime(0.0001, now, 0.08);
        window.setTimeout(() => {
          void ctx.close().catch(() => {});
        }, 250);
      } catch {
        try {
          void ctx.close();
        } catch {
          // ignore
        }
      }
    },
  };
}

interface EmbedSession {
  iframe: HTMLIFrameElement;
  setVolume: (volPct: number) => void;
  play: () => void;
  stop: () => void;
}

function startYouTubeEmbed(
  videoId: string,
  initialVolPct: number
): EmbedSession | null {
  if (typeof document === "undefined" || !document.body) return null;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  iframe.allow = "autoplay; encrypted-media";
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.style.position = "fixed";
  iframe.style.width = "1px";
  iframe.style.height = "1px";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  iframe.style.border = "0";
  iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(
    videoId
  )}?autoplay=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&loop=1&playlist=${encodeURIComponent(
    videoId
  )}&enablejsapi=1`;

  let currentVol = Math.max(0, Math.min(100, Math.round(initialVolPct)));
  let disposed = false;

  const postCmd = (func: string, args: unknown[] = []) => {
    if (disposed) return;
    try {
      iframe.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func, args }),
        "*"
      );
    } catch {
      // ignore
    }
  };

  const syncPlayback = () => {
    if (disposed) return;
    try {
      iframe.contentWindow?.postMessage(
        JSON.stringify({ event: "listening" }),
        "*"
      );
    } catch {
      // ignore
    }
    postCmd("unMute");
    postCmd("setVolume", [currentVol]);
    postCmd("playVideo");
  };

  const timers: number[] = [];
  iframe.addEventListener("load", () => {
    syncPlayback();
    timers.push(window.setTimeout(syncPlayback, 600));
    timers.push(window.setTimeout(syncPlayback, 1400));
  });

  document.body.appendChild(iframe);

  return {
    iframe,
    setVolume: (volPct: number) => {
      currentVol = Math.max(0, Math.min(100, Math.round(volPct)));
      if (currentVol === 0) {
        postCmd("mute");
      } else {
        postCmd("unMute");
        postCmd("setVolume", [currentVol]);
      }
    },
    play: () => {
      syncPlayback();
    },
    stop: () => {
      if (disposed) return;
      disposed = true;
      timers.forEach((t) => window.clearTimeout(t));
      try {
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: "stopVideo", args: [] }),
          "*"
        );
      } catch {
        // ignore
      }
      try {
        iframe.remove();
      } catch {
        // ignore
      }
    },
  };
}

interface UseBackgroundMusicOptions {
  enabled: boolean;
  track: string;
  volume: number; // 0..100
  pauseInGame: boolean;
  shuffle: boolean;
  isGameRunning: boolean;
  onSelectTrack?: (path: string, title: string) => void;
}

export function useBackgroundMusic({
  enabled,
  track,
  volume,
  pauseInGame,
  shuffle,
  isGameRunning,
  onSelectTrack,
}: UseBackgroundMusicOptions): void {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<SynthSession | null>(null);
  const embedRef = useRef<EmbedSession | null>(null);
  const loadedTrackRef = useRef<string>("");
  const dataUrlCacheRef = useRef<Map<string, string>>(new Map());
  const volumeRef = useRef(volume);
  const shuffleRef = useRef(shuffle);
  const onSelectTrackRef = useRef(onSelectTrack);

  volumeRef.current = volume;
  shuffleRef.current = shuffle;
  onSelectTrackRef.current = onSelectTrack;

  const shouldPlay = enabled && !(pauseInGame && isGameRunning);

  // Live volume updates without restarting playback
  useEffect(() => {
    const v = Math.max(0, Math.min(1, volume / 100));
    if (audioRef.current) {
      audioRef.current.volume = v;
    }
    if (synthRef.current) {
      synthRef.current.setVolume(v);
    }
    if (embedRef.current) {
      embedRef.current.setVolume(volume);
    }
  }, [volume]);

  // Live loop mode toggle for HTML5 audio
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = !shuffle;
    }
  }, [shuffle]);

  // Main play / switch / stop lifecycle
  useEffect(() => {
    let cancelled = false;
    let gestureRetryAttached = false;

    const stopAll = () => {
      if (synthRef.current) {
        synthRef.current.stop();
        synthRef.current = null;
      }
      if (embedRef.current) {
        embedRef.current.stop();
        embedRef.current = null;
      }
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.onended = null;
        } catch {
          // ignore
        }
      }
    };

    const removeGestureRetry = () => {
      if (!gestureRetryAttached) return;
      gestureRetryAttached = false;
      window.removeEventListener("pointerdown", retryPlay, true);
      window.removeEventListener("keydown", retryPlay, true);
    };

    const retryPlay = () => {
      removeGestureRetry();
      if (cancelled) return;
      if (synthRef.current && synthRef.current.ctx.state === "suspended") {
        void synthRef.current.ctx.resume().catch(() => {});
      }
      if (audioRef.current && audioRef.current.paused) {
        void audioRef.current.play().catch(() => {});
      }
      if (embedRef.current) {
        embedRef.current.play();
      }
    };

    const attachGestureRetry = () => {
      if (gestureRetryAttached) return;
      gestureRetryAttached = true;
      window.addEventListener("pointerdown", retryPlay, true);
      window.addEventListener("keydown", retryPlay, true);
    };

    if (!shouldPlay || !track.trim()) {
      setBgmStatus(null);
      stopAll();
      return () => {
        cancelled = true;
        removeGestureRetry();
      };
    }

    const volNorm = Math.max(0, Math.min(1, volumeRef.current / 100));

    // Built-in ambient Web Audio tracks
    if (track.startsWith("builtin:")) {
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // ignore
        }
      }
      if (synthRef.current) {
        synthRef.current.stop();
        synthRef.current = null;
      }
      const session = startBuiltinSynth(track, volNorm);
      synthRef.current = session;
      if (session && session.ctx.state === "suspended") {
        void session.ctx.resume().catch(() => attachGestureRetry());
      }
      return () => {
        cancelled = true;
        removeGestureRetry();
        if (synthRef.current) {
          synthRef.current.stop();
          synthRef.current = null;
        }
      };
    }

    // Local audio file, YouTube Music, or direct URL
    if (synthRef.current) {
      synthRef.current.stop();
      synthRef.current = null;
    }
    if (embedRef.current) {
      embedRef.current.stop();
      embedRef.current = null;
    }

    const startEmbedFallback = (videoId: string) => {
      if (cancelled) return;
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // ignore
        }
      }
      if (embedRef.current) {
        embedRef.current.stop();
        embedRef.current = null;
      }
      const sess = startYouTubeEmbed(videoId, volumeRef.current);
      if (sess) {
        embedRef.current = sess;
        setBgmStatus(null);
      } else {
        setBgmStatus("Impossible de lancer le lecteur YouTube.");
      }
    };

    const startAudio = async () => {
      let src = track;
      let directFallbackUrl: string | undefined;
      const ytVideoId =
        track.startsWith("ytm:") ||
        track.includes("youtube.com") ||
        track.includes("youtu.be")
          ? extractYouTubeVideoId(track)
          : null;

      if (ytVideoId) {
        setBgmStatus("Chargement YouTube Music...");
        const resolved = await resolveYtMusicStream(ytVideoId, false);
        if (cancelled) return;
        if (resolved.ok && resolved.url) {
          src = resolved.url;
          directFallbackUrl = resolved.directUrl;
        } else {
          // Seamless fallback to official YouTube IFrame Player (avoids 403/500)
          startEmbedFallback(ytVideoId);
          return;
        }
      } else {
        setBgmStatus(null);
        const isRemote =
          track.startsWith("http://") ||
          track.startsWith("https://") ||
          track.startsWith("data:");

        if (!isRemote) {
          const cached = dataUrlCacheRef.current.get(track);
          if (cached) {
            src = cached;
          } else {
            try {
              const res = await call<
                [string],
                { ok?: boolean; dataUrl?: string }
              >("read_local_audio_data_url", track);
              if (cancelled) return;
              if (res?.ok && res.dataUrl) {
                if (dataUrlCacheRef.current.size >= 3) {
                  const firstKey = dataUrlCacheRef.current.keys().next().value;
                  if (firstKey) dataUrlCacheRef.current.delete(firstKey);
                }
                dataUrlCacheRef.current.set(track, res.dataUrl);
                src = res.dataUrl;
              } else {
                setBgmStatus("Fichier audio illisible.");
                return;
              }
            } catch {
              setBgmStatus("Fichier audio introuvable.");
              return;
            }
          }
        }
      }

      if (cancelled) return;

      let audio = audioRef.current;
      if (!audio) {
        audio = new Audio();
        audioRef.current = audio;
      }

      if (loadedTrackRef.current !== track || (ytVideoId && audio.src !== src)) {
        audio.src = src;
        loadedTrackRef.current = track;
      }

      audio.loop = !shuffleRef.current;
      audio.volume = volNorm;
      audio.onended = () => {
        if (cancelled) return;
        if (shuffleRef.current && onSelectTrackRef.current && !ytVideoId) {
          void fetchLocalMusicTracks().then((list) => {
            if (cancelled || list.length === 0) return;
            const others = list.filter((item) => item.path !== track);
            const pool = others.length > 0 ? others : list;
            const picked = pool[Math.floor(Math.random() * pool.length)];
            if (picked) {
              onSelectTrackRef.current?.(picked.path, picked.title);
            }
          });
        } else if (audio) {
          audio.currentTime = 0;
          void audio.play().catch(() => {});
        }
      };

      try {
        await audio.play();
        if (!cancelled) setBgmStatus(null);
      } catch {
        // Fallback 1: direct URL if proxy failed
        if (directFallbackUrl && directFallbackUrl !== src && !cancelled && audioRef.current) {
          audioRef.current.src = directFallbackUrl;
          try {
            await audioRef.current.play();
            if (!cancelled) setBgmStatus(null);
            return;
          } catch {
            // continue to refresh
          }
        }
        // Fallback 2: seamless official YouTube IFrame Player if direct/proxy audio fails
        if (ytVideoId && !cancelled) {
          startEmbedFallback(ytVideoId);
          return;
        }
        attachGestureRetry();
      }
    };

    void startAudio();

    return () => {
      cancelled = true;
      removeGestureRetry();
      if (embedRef.current) {
        embedRef.current.stop();
        embedRef.current = null;
      }
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // ignore
        }
      }
    };
  }, [shouldPlay, track]);

  // Final cleanup on unmount (leaving launcher to Store / Library / Game View)
  useEffect(() => {
    return () => {
      if (synthRef.current) {
        synthRef.current.stop();
        synthRef.current = null;
      }
      if (embedRef.current) {
        embedRef.current.stop();
        embedRef.current = null;
      }
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.src = "";
        } catch {
          // ignore
        }
        audioRef.current = null;
      }
    };
  }, []);
}
