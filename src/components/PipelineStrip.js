import "../styles.css";

import SplatGallery from "./SplatGallery";

/**
 * "How it works": one subject followed through each stage of a pipeline, as a
 * row of equal panels (stacked on narrow screens). A step is either a still
 * (`src`) or a live splat (`scene` + `view`), with a short label and caption.
 */
const PipelineStrip = ({ steps, title = "How it works" }) => (
    <section className="pipeline" aria-label={title}>
        <h2 className="pipeline-title">{title}</h2>
        <ol className="pipeline-steps">
            {steps.map((step, i) => (
                <li key={i} className="pipeline-step">
                    <div className="pipeline-frame">
                        {step.scene ? (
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
