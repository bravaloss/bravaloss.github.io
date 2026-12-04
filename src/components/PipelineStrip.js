import { useEffect, useRef } from "react";
import "../styles.css";

import SplatGallery from "./SplatGallery";

/**
 * A silent screen recording that loops only while it's on screen, so a page of
 * several clips plays just the one being looked at. preload="metadata" keeps
 * the clips from downloading until they're scrolled to.
 *
 * With `plays`, it stops on its last frame after that many plays instead.
 */
const StepVideo = ({ src, alt, plays }) => {
    const ref = useRef(null);
    const played = useRef(0);
    const done = () => plays && played.current >= plays;
    useEffect(() => {
        const video = ref.current;
        if (!video || typeof IntersectionObserver === "undefined") {
            return undefined;
        }
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !done()) {
                const playing = video.play();
                if (playing && playing.catch) playing.catch(() => {});
            } else if (!entry.isIntersecting) {
                video.pause();
            }
        }, { threshold: 0.4 });
        observer.observe(video);
        return () => observer.disconnect();
    // `done` only reads refs, so the observer can be set up once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return (
        <video
            ref={ref}
            src={src}
            aria-label={alt}
            muted
            loop={!plays}
            playsInline
            preload="metadata"
            onEnded={(e) => {
                played.current += 1;
                if (!done()) {
                    e.currentTarget.currentTime = 0;
                    const again = e.currentTarget.play();
                    if (again && again.catch) again.catch(() => {});
                }
            }}
        />
    );
};

/**
 * "How it works": one subject followed through each stage of a pipeline. A
 * step is a still (`src`), a screen recording (`video`) or a live splat
 * (`scene` + `view`), with a short label and caption.
 *
 * `layout="grid"` is a row of equal portrait panels; `layout="stacked"` gives
 * each step the full width at 16:9, for recordings whose UI needs to be legible.
 */
const PipelineStrip = ({ steps, title = "How it works", layout = "grid" }) => (
    <section className={`pipeline pipeline-${layout}`} aria-label={title}>
        <h2 className="pipeline-title">{title}</h2>
        <ol className="pipeline-steps">
            {steps.map((step, i) => (
                <li key={i} className="pipeline-step">
                    <div className="pipeline-frame">
                        {step.video ? (
                            <StepVideo src={step.video} alt={step.alt} plays={step.plays} />
                        ) : step.scene ? (
                            // No auto-orbit: the panel is narrow, so it holds the framing set in `view`.
                            <SplatGallery scenes={[{ scene: step.scene, view: step.view, caption: step.alt }]} hideCaption spin={false} />
                        ) : (
                            <img src={step.src} alt={step.alt} loading="lazy" />
                        )}
                    </div>
                    <div className="pipeline-label">
                        <span className="pipeline-number">{i + 1}</span>
                        {step.label}
                    </div>
                    <p className="pipeline-caption">{step.caption}</p>
                </li>
            ))}
        </ol>
    </section>
);

export default PipelineStrip;
