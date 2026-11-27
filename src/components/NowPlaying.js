import React, { useEffect, useMemo, useRef, useState } from "react";
// The package's main entry is the Node build, which pulls in native `sharp`.
// Point at the browser bundle so both webpack and Jest get the canvas version.
import ColorThief from "colorthief/dist/color-thief.umd.js";
import "../styles.css";

const API_URL = "https://ws.audioscrobbler.com/2.0/";
const API_KEY = process.env.REACT_APP_LASTFM_API_KEY;
const USERNAME = process.env.REACT_APP_LASTFM_USER;

// Last.fm serves this placeholder image for tracks with no album art.
const PLACEHOLDER_ART = "2a96cbd8b46e442fc41c2b86b821562f";

// Poll faster while something is actually playing.
const POLL_PLAYING = 30000;
const POLL_IDLE = 90000;

// Visualizer geometry: 32 columns of 4 dots that light bottom-up.
const VIS_COLUMNS = 32;
const VIS_DOTS = 4;

const pickArt = (images) => {
    if (!Array.isArray(images)) {
        return null;
    }
    for (const size of ["extralarge", "large", "medium"]) {
        const match = images.find((img) => img.size === size && img["#text"]);
        if (match && !match["#text"].includes(PLACEHOLDER_ART)) {
            return match["#text"];
        }
    }
    return null;
};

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

const parseTrack = (data) => {
    // With limit=1 the API returns an array, but it collapses to an object for
    // single-scrobble accounts, so handle both.
    const raw = data && data.recenttracks && data.recenttracks.track;
    const track = Array.isArray(raw) ? raw[0] : raw;
    if (!track || !track.name) {
        return null;
    }
    return {
        name: track.name,
        artist: (track.artist && (track.artist["#text"] || track.artist.name)) || "",
        album: (track.album && track.album["#text"]) || "",
        url: track.url,
        art: pickArt(track.image),
        nowPlaying: Boolean(track["@attr"] && track["@attr"].nowplaying === "true"),
        playedAt: track.date && track.date.uts ? formatPlayedAt(track.date.uts) : null,
    };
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

const NowPlaying = ({ introDelay = 0 }) => {
    const [track, setTrack] = useState(null);
    const [artLoaded, setArtLoaded] = useState(false);
    const timerRef = useRef(null);
    const fadeDelayRef = useRef(null);
    const isDark = useIsDark();
    const dominantColor = useDominantColor(track && track.art);

    // Fixed per mount so the columns don't re-randomise on every render.
    const columns = useMemo(
        () => Array.from({ length: VIS_COLUMNS }, () => ({
            delay: -Math.random() * 4,
            duration: 0.8 + Math.random() * 1.2,
        })),
        []
    );

    useEffect(() => {
        if (!API_KEY || !USERNAME) {
            return undefined;
        }

        let cancelled = false;
        const controller = new AbortController();

        const load = async () => {
            const params = new URLSearchParams({
                method: "user.getrecenttracks",
                user: USERNAME,
                api_key: API_KEY,
                format: "json",
                limit: "1",
            });
            try {
                const res = await fetch(`${API_URL}?${params.toString()}`, { signal: controller.signal });
                const data = await res.json();
                if (cancelled) {
                    return;
                }
                // Last.fm reports its own errors in the body, sometimes with a 200.
                if (!res.ok || data.error) {
                    throw new Error(data.message || `HTTP ${res.status}`);
                }
                const next = parseTrack(data);
                setTrack((prev) => {
                    if (prev && next && prev.art !== next.art) {
                        setArtLoaded(false);
                    }
                    return next;
                });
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
    // run from mount, which is whenever Last.fm answers, so hold only the time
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
                    {track.art && (
                        <img
                            className={`np-art${artLoaded ? " np-art-loaded" : ""}`}
                            src={track.art}
                            alt={`${track.name} album art`}
                            onLoad={() => setArtLoaded(true)}
                        />
                    )}
                </div>
                <div className="np-meta">
                    <div className="np-status">{label}</div>
                    <a
                        className="np-title"
                        href={track.url || `https://www.last.fm/user/${USERNAME}`}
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
