import React, { createContext, useContext, useEffect, useRef, useState } from "react";

// One shared <audio> for track previews, mounted above the router so a clip
// keeps playing when you navigate between pages. The widget only starts and
// stops it; the bottom-right dock (pause + volume) lives here so it survives
// leaving the page the widget is on.
const PreviewPlayerContext = createContext(null);

// Keep in step with the npVolumeIn duration in styles.css.
const DOCK_EXIT_MS = 200;

export const usePreviewPlayer = () => useContext(PreviewPlayerContext);

const PauseIcon = () => (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
        <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" />
    </svg>
);

const VolumeIcon = () => (
    <svg className="np-volume-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        <path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

export const PreviewPlayerProvider = ({ children }) => {
    const audioRef = useRef(null);
    const urlRef = useRef(null);
    const [current, setCurrent] = useState(null); // { url, title }
    const [playing, setPlaying] = useState(false);
    // Kept across clips so a chosen level sticks for the next preview.
    const [volume, setVolumeState] = useState(0.5);
    const volumeRef = useRef(volume);
    // The dock outlives `playing` by one animation so it can fade out instead
    // of being unmounted mid-frame.
    const [dockMounted, setDockMounted] = useState(false);
    const [dockClosing, setDockClosing] = useState(false);

    useEffect(() => {
        if (playing) {
            setDockClosing(false);
            setDockMounted(true);
            return undefined;
        }
        if (!dockMounted) {
            return undefined;
        }
        setDockClosing(true);
        const timer = setTimeout(() => {
            setDockMounted(false);
            setDockClosing(false);
        }, DOCK_EXIT_MS);
        // Resuming before it finishes cancels the exit.
        return () => clearTimeout(timer);
    }, [playing, dockMounted]);

    useEffect(() => () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
        }
    }, []);

    const setVolume = (value) => {
        const v = Math.min(1, Math.max(0, Number(value)));
        volumeRef.current = v;
        setVolumeState(v);
        if (audioRef.current) {
            audioRef.current.volume = v;
        }
    };

    const pause = () => {
        if (audioRef.current) {
            audioRef.current.pause();
        }
    };

    // Play/pause `url`; a different url replaces whatever is loaded.
    const toggle = (url, title) => {
        if (!url) {
            return;
        }
        if (!audioRef.current || urlRef.current !== url) {
            urlRef.current = url;
            if (audioRef.current) {
                audioRef.current.pause();
            }
            const audio = new window.Audio(url);
            audio.volume = volumeRef.current;
            audio.onplay = () => setPlaying(true);
            audio.onpause = () => setPlaying(false);
            audio.onended = () => setPlaying(false);
            audioRef.current = audio;
            setCurrent({ url, title });
        }
        const audio = audioRef.current;
        if (audio.paused) {
            const p = audio.play();
            if (p && typeof p.catch === "function") {
                p.catch(() => setPlaying(false));
            }
        } else {
            audio.pause();
        }
    };

    const isPlaying = (url) => playing && Boolean(current) && current.url === url;

    return (
        <PreviewPlayerContext.Provider value={{ toggle, pause, isPlaying, volume, setVolume }}>
            {children}
            {/* Rendered here, outside every page, so no transformed ancestor
                (like the widget's fade-in) can capture position: fixed. */}
            {dockMounted && current && (
                <div
                    className={`np-volume-dock${dockClosing ? " np-dock-closing" : ""}`}
                    role="group"
                    aria-label="Preview player"
                >
                    <button
                        type="button"
                        className="np-dock-pause"
                        onClick={pause}
                        aria-label={`Pause preview${current.title ? ` of ${current.title}` : ""}`}
                        title="Pause preview"
                    >
                        <PauseIcon />
                    </button>
                    <VolumeIcon />
                    <input
                        type="range"
                        className="np-volume"
                        min="0"
                        max="1"
                        step="0.01"
                        value={volume}
                        onChange={(e) => setVolume(e.target.value)}
                        aria-label="Preview volume"
                        style={{ "--np-volume": `${Math.round(volume * 100)}%` }}
                    />
                </div>
            )}
        </PreviewPlayerContext.Provider>
    );
};
