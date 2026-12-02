import { useEffect, useRef } from "react";
import "../styles.css";

import SplatGallery from "./SplatGallery";

/**
 * A silent screen recording that loops only while it's on screen, so a page of
 * several clips plays just the one being looked at. preload="metadata" keeps
 * the clips from downloading until they're scrolled to.
 */
const StepVideo = ({ src, alt }) => {
    const ref = useRef(null);
    useEffect(() => {
        const video = ref.current;
        if (!video || typeof IntersectionObserver === "undefined") {
            return undefined;
        }
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                const playing = video.play();
                if (playing && playing.catch) playing.catch(() => {});
            } else {
                video.pause();
            }
        }, { threshold: 0.4 });
        observer.observe(video);
        return () => observer.disconnect();
    }, []);
    return <video ref={ref} src={src} aria-label={alt} muted loop playsInline preload="metadata" />;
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
                            <StepVideo src={step.video} alt={step.alt} />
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
