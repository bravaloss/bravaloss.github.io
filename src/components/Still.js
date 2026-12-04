import "../styles.css";

// GIFs are shipped as MP4s (a quarter of the size); this plays them the same
// way: silently, on a loop, with no controls.
export const isClip = (src) => typeof src === "string" && /\.(mp4|webm)(\?|$)/i.test(src);

const reduceMotion = () =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * An image-list entry: an <img>, or a GIF-like looping clip when `src` is a
 * video. With reduced motion the clip waits on its first frame, with controls.
 */
const Still = ({ src, alt, className = "", ...rest }) => {
    if (!isClip(src)) {
        return <img src={src} alt={alt} className={className || undefined} {...rest} />;
    }
    const still = reduceMotion();
    return (
        <video
            src={src}
            aria-label={alt}
            className={`loop-clip ${className}`.trim()}
            autoPlay={!still}
            controls={still}
            muted
            loop
            playsInline
            preload="metadata"
        />
    );
};

export default Still;
