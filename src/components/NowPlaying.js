import React, { useEffect, useMemo, useRef, useState } from "react";
// The package's main entry is the Node build, which pulls in native `sharp`.
// Point at the browser bundle so both webpack and Jest get the canvas version.
import ColorThief from "colorthief/dist/color-thief.umd.js";
import "../styles.css";
import { usePreviewPlayer } from "./PreviewPlayer";

// ListenBrainz: free, keyless and CORS-enabled, so a static site can call it
// straight from the browser. (Last.fm moved user.getrecenttracks behind Pro.)
const API_URL = "https://api.listenbrainz.org/1/user";
const USERNAME = process.env.REACT_APP_LISTENBRAINZ_USER;
const PROFILE_URL = USERNAME ? `https://listenbrainz.org/user/${encodeURIComponent(USERNAME)}/` : null;

// Poll faster while something is actually playing.
const POLL_PLAYING = 30000;
const POLL_IDLE = 90000;

// Visualizer geometry: 32 columns of 4 dots that light bottom-up.
const VIS_COLUMNS = 32;
const VIS_DOTS = 4;

const formatPlayedAt = (uts) => {
    const seconds = Math.floor(Date.now() / 1000) - Number(uts);
    if (!Number.isFinite(seconds) || seconds < 0) {
        return null;
    }
    if (seconds < 60) {
        return "just now";
    }
    if (seconds < 3600) {
        return `${Math.floor(seconds / 60)}m ago`;
    }
    if (seconds < 86400) {
        return `${Math.floor(seconds / 3600)}h ago`;
    }
    if (seconds < 2592000) {
        return `${Math.floor(seconds / 86400)}d ago`;
    }
    if (seconds < 31536000) {
        return `${Math.floor(seconds / 2592000)}mo ago`;
    }
    return `${Math.floor(seconds / 31536000)}y ago`;
};

// Cover Art Archive, when ListenBrainz has matched the listen to a release.
// Playing-now listens usually aren't matched yet; iTunes fills in for those.
const coverArt = (mapping) => {
    if (!mapping || !mapping.caa_release_mbid) {
        return null;
    }
    const release = mapping.caa_release_mbid;
    return mapping.caa_id
        ? `https://coverartarchive.org/release/${release}/${mapping.caa_id}-500.jpg`
        : `https://coverartarchive.org/release/${release}/front-500`;
};

const trackLink = (meta) => {
    const info = meta.additional_info || {};
    const mapping = meta.mbid_mapping || {};
    if (info.origin_url) {
        return info.origin_url;
    }
    const spotify = (mapping.url_rels || []).find((rel) => /open\.spotify\.com/.test(rel.url));
    if (spotify) {
        return spotify.url;
    }
    const recording = mapping.recording_mbid || info.recording_mbid;
    return recording ? `https://musicbrainz.org/recording/${recording}` : PROFILE_URL;
};

const parseListen = (data, nowPlaying) => {
    const listen = data && data.payload && Array.isArray(data.payload.listens) && data.payload.listens[0];
    const meta = listen && listen.track_metadata;
    if (!meta || !meta.track_name) {
        return null;
    }
    return {
        name: meta.track_name,
        artist: meta.artist_name || "",
        album: meta.release_name || "",
        url: trackLink(meta),
        art: coverArt(meta.mbid_mapping),
        nowPlaying,
        playedAt: !nowPlaying && listen.listened_at ? formatPlayedAt(listen.listened_at) : null,
    };
};

const getJson = async (url, signal) => {
    const res = await fetch(url, { signal });
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
};

const darkenColor = ([r, g, b], amount) => [
    Math.max(0, Math.floor(r * amount)),
    Math.max(0, Math.floor(g * amount)),
    Math.max(0, Math.floor(b * amount)),
];

const rgbToHex = ([r, g, b]) =>
    `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;

// Standard luminance formula; above ~180 the swatch needs dark text.
const getLuminance = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

// ThemeToggle writes system/light/dark to the root element, so resolve the
// effective theme from that plus the media query.
const useIsDark = () => {
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        const media = typeof window.matchMedia === "function"
            ? window.matchMedia("(prefers-color-scheme: dark)")
            : null;
        const resolve = () => {
            const theme = document.documentElement.getAttribute("data-theme");
            setIsDark(theme === "dark" || (theme !== "light" && Boolean(media && media.matches)));
        };

        resolve();
        const observer = new MutationObserver(resolve);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        // Safari below 14 only has the deprecated listener API.
        if (media && media.addEventListener) {
            media.addEventListener("change", resolve);
        } else if (media && media.addListener) {
            media.addListener(resolve);
        }

        return () => {
            observer.disconnect();
            if (media && media.removeEventListener) {
                media.removeEventListener("change", resolve);
            } else if (media && media.removeListener) {
                media.removeListener(resolve);
            }
        };
    }, []);

    return isDark;
};

const useDominantColor = (artUrl) => {
    const [color, setColor] = useState(null);

    useEffect(() => {
        if (!artUrl) {
            setColor(null);
            return undefined;
        }

        let cancelled = false;
        // Separate from the rendered <img> so a CORS failure costs us the
        // background colour, not the artwork itself.
        const img = new window.Image();
        img.crossOrigin = "Anonymous";
        img.onload = () => {
            if (cancelled) {
                return;
            }
            try {
                setColor(new ColorThief().getColor(img));
            } catch (e) {
                setColor(null);
            }
        };
        img.onerror = () => {
            if (!cancelled) {
                setColor(null);
            }
        };
        img.src = artUrl;

        return () => {
            cancelled = true;
        };
    }, [artUrl]);

    return color;
};

const ITUNES_SEARCH_URL = "https://itunes.apple.com/search";

const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Look up a 30-second preview clip, and artwork for listens Cover Art Archive
// can't cover, on the iTunes Search API (no key needed). Both stay null when
// nothing matches the artist closely enough.
const useItunesMatch = (artist, name) => {
    const [match, setMatch] = useState({ previewUrl: null, art: null });

    useEffect(() => {
        setMatch({ previewUrl: null, art: null });
        if (!artist || !name) {
            return undefined;
        }

        let cancelled = false;
        const controller = new AbortController();
        const params = new URLSearchParams({
            term: `${artist} ${name}`,
            media: "music",
            entity: "song",
            limit: "5",
        });

        (async () => {
            try {
                const res = await fetch(`${ITUNES_SEARCH_URL}?${params.toString()}`, { signal: controller.signal });
                const data = await res.json();
                if (cancelled || !data || !Array.isArray(data.results)) {
                    return;
                }
                // Search is fuzzy, so require the artist to match before
                // trusting a result — a wrong song is worse than no button.
                const wanted = normalize(artist);
                const hit = data.results.find((r) => r.previewUrl && r.artistName && (
                    normalize(r.artistName).includes(wanted) || wanted.includes(normalize(r.artistName))
                ));
                setMatch({
                    previewUrl: hit ? hit.previewUrl : null,
                    // The 100px thumbnail URL serves any size on request.
                    art: hit && hit.artworkUrl100 ? hit.artworkUrl100.replace(/\/\d+x\d+bb\./, "/600x600bb.") : null,
                });
            } catch (e) {
                // No preview is a fine outcome; the widget works without it.
            }
        })();

        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [artist, name]);

    return match;
};

const PlayIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <path d="M8 5v14l11-7z" fill="currentColor" />
    </svg>
);

const PauseIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" />
    </svg>
);

const NowPlaying = ({ introDelay = 0 }) => {
    const [track, setTrack] = useState(null);
    // The art URL that has finished loading, so a new cover fades in afresh.
    const [loadedArt, setLoadedArt] = useState(null);
    const timerRef = useRef(null);
    const fadeDelayRef = useRef(null);
    const isDark = useIsDark();
    const itunes = useItunesMatch(track && track.artist, track && track.name);
    const previewUrl = itunes.previewUrl;
    const art = (track && track.art) || itunes.art;
    const dominantColor = useDominantColor(art);
    // Null when rendered outside PreviewPlayerProvider; the button just hides.
    const player = usePreviewPlayer();

    // Fixed per mount so the columns don't re-randomise on every render.
    const columns = useMemo(
        () => Array.from({ length: VIS_COLUMNS }, () => ({
            delay: -Math.random() * 4,
            duration: 0.8 + Math.random() * 1.2,
        })),
        []
    );

    useEffect(() => {
        if (!USERNAME) {
            return undefined;
        }

        let cancelled = false;
        const controller = new AbortController();

        const load = async () => {
            const base = `${API_URL}/${encodeURIComponent(USERNAME)}`;
            try {
                const [playing, recent] = await Promise.all([
                    getJson(`${base}/playing-now`, controller.signal),
                    getJson(`${base}/listens?count=1`, controller.signal),
                ]);
                if (cancelled) {
                    return;
                }
                // Playing-now is only set while a player is reporting it; fall
                // back to the latest finished listen.
                const next = parseListen(playing, true) || parseListen(recent, false);
                setTrack(next);
                schedule(next && next.nowPlaying ? POLL_PLAYING : POLL_IDLE);
            } catch (e) {
                if (cancelled || e.name === "AbortError") {
                    return;
                }
                // Leave any previously loaded track in place rather than
                // blanking the widget, and try again on the next tick.
                schedule(POLL_IDLE);
            }
        };

        const schedule = (delay) => {
            clearTimeout(timerRef.current);
            timerRef.current = setTimeout(load, delay);
        };

        load();

        // Don't poll a hidden tab; refresh on return so it isn't stale.
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                load();
            } else {
                clearTimeout(timerRef.current);
            }
        };
        document.addEventListener("visibilitychange", onVisibilityChange);

        return () => {
            cancelled = true;
            controller.abort();
            clearTimeout(timerRef.current);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, []);

    // Stay invisible unless there's something real to show.
    if (!track) {
        return null;
    }

    // Join the landing page's intro sequence. The CSS delay would otherwise
    // run from mount, which is whenever ListenBrainz answers, so hold only the time
    // still left until introDelay has elapsed since page load — and nothing at
    // all if the response already arrived later than that.
    if (fadeDelayRef.current === null) {
        const elapsed = typeof performance !== "undefined" && performance.now
            ? performance.now()
            : introDelay;
        fadeDelayRef.current = Math.max(0, introDelay - elapsed);
    }

    const swatch = dominantColor
        ? (isDark ? darkenColor(dominantColor, 0.4) : dominantColor)
        : null;
    const cardStyle = {
        animationDelay: `${fadeDelayRef.current}ms`,
        ...(swatch && {
            background: rgbToHex(swatch),
            "--np-fg": getLuminance(swatch) > 180 ? "#111827" : "#ffffff",
        }),
    };

    const label = track.nowPlaying
        ? "NOW PLAYING"
        : `LAST PLAYED${track.playedAt ? ` • ${track.playedAt}` : ""}`;

    return (
        <div className="now-playing">
            <div
                className={`np-card fadein${swatch ? "" : " np-card-plain"}`}
                style={cardStyle}
                role="group"
                aria-label={`${label}: ${track.name}${track.artist ? ` by ${track.artist}` : ""}`}
            >
                <div className="np-art-panel">
                    {art && (
                        <img
                            className={`np-art${loadedArt === art ? " np-art-loaded" : ""}`}
                            src={art}
                            alt={`${track.name} album art`}
                            onLoad={() => setLoadedArt(art)}
                        />
                    )}
                    {previewUrl && player && (() => {
                        const playing = player.isPlaying(previewUrl);
                        return (
                            <button
                                type="button"
                                className={`np-play${playing ? " np-play-active" : ""}`}
                                onClick={() => player.toggle(previewUrl, track.name)}
                                aria-label={playing ? `Pause preview of ${track.name}` : `Play 30-second preview of ${track.name}`}
                                aria-pressed={playing}
                                title={playing ? "Pause preview" : "Play 30s preview"}
                            >
                                {playing ? <PauseIcon /> : <PlayIcon />}
                            </button>
                        );
                    })()}
                </div>
                <div className="np-meta">
                    <div className="np-status">{label}</div>
                    <a
                        className="np-title"
                        href={track.url || PROFILE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={track.name}
                    >
                        {track.name}
                    </a>
                    <div className="np-artist" title={track.artist}>{track.artist}</div>
                    {track.album && <div className="np-album" title={track.album}>{track.album}</div>}
                </div>
                {track.nowPlaying && (
                    <div className="np-visualizer" aria-hidden="true">
                        {columns.map((col, i) => (
                            <div className="np-vis-col" key={i}>
                                {Array.from({ length: VIS_DOTS }, (_, j) => (
                                    <span
                                        key={j}
                                        className="np-vis-dot"
                                        style={{
                                            animation: `npVisualizer${VIS_DOTS - j} ${col.duration}s steps(1) infinite`,
                                            animationDelay: `${col.delay}s`,
                                        }}
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default NowPlaying;
