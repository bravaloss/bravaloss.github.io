import { useState } from "react";
import "../styles.css";

/**
 * Builds the URL for the splat viewer, a separate static app built into
 * public/splat/ from the Video-to-3D-Gaussian-Splat repo.
 *
 * `sceneUrl` is an imported asset (src/assets/*.csplat), which CRA turns into a
 * root-absolute URL (/static/media/<name>.<hash>.csplat) that the viewer
 * fetches as-is. `view` is the `up=…&cam=…` string the viewer copies when you
 * press C in it. `spin` slowly orbits the scene when nobody is touching it;
 * turn it off where the framing of `view` matters.
 */
export const splatEmbed = (sceneUrl, view = "", spin = true) =>
    `${process.env.PUBLIC_URL}/splat/index.html?url=${encodeURIComponent(sceneUrl)}&embed=1${spin ? "&spin=1" : ""}${view ? `&${view}` : ""}`;

/**
 * One live 3D viewer with a caption and prev/next controls. Only the current
 * scene is loaded: each is a WebGL context plus a ~15 MB download, so a
 * carousel that kept every slide mounted would load them all at once.
 *
 * The root carries the `carousel` class so a card treats it like the image
 * carousel — clicks and drags inside it don't open the project.
 */
const SplatGallery = ({ scenes, hideCaption = false, spin = true }) => {
    const [index, setIndex] = useState(0);
    const count = scenes.length;
    const go = (to) => setIndex((to + count) % count);
    const scene = scenes[index];

    return (
        <div className="carousel splat-gallery">
            <div className="carousel-viewport splat-viewport">
                {/* Keyed by index so two slides that share a file still reload. */}
                <iframe
                    key={index}
                    src={splatEmbed(scene.scene, scene.view, spin)}
                    title={scene.caption || "Interactive 3D scene"}
                    loading="lazy"
                    allow="fullscreen"
                    allowFullScreen
                />
                {count > 1 && (
                    <>
                        <button
                            type="button"
                            className="carousel-arrow prev"
                            aria-label="Previous scene"
                            onClick={() => go(index - 1)}
                        >
                            &#8249;
                        </button>
                        <button
                            type="button"
                            className="carousel-arrow next"
                            aria-label="Next scene"
                            onClick={() => go(index + 1)}
                        >
                            &#8250;
                        </button>
                    </>
                )}
            </div>
            {scene.caption && !hideCaption && <div className="splat-caption">{scene.caption}</div>}
            {count > 1 && (
                <div className="carousel-dots">
                    {scenes.map((s, i) => (
                        <button
                            key={i}
                            type="button"
                            className={`carousel-dot${i === index ? " active" : ""}`}
                            aria-label={`Show ${s.caption || `scene ${i + 1}`}`}
                            aria-current={i === index ? "true" : undefined}
                            onClick={() => setIndex(i)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default SplatGallery;
