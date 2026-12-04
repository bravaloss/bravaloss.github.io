import { useState, useEffect, useCallback, Fragment } from "react";
import "../styles.css";
import Still from "./Still";

const ImageCarousel = ({ images, interval = 9500 }) => {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const count = images.length;

    const go = useCallback((to) => {
        setIndex((to + count) % count);
    }, [count]);

    useEffect(() => {
        if (count <= 1) return undefined;
        if (paused) return undefined;
        // Don't auto-advance away from a video so playback isn't interrupted.
        if (images[index] && images[index].video) return undefined;
        const id = setTimeout(() => {
            setIndex((i) => (i + 1) % count);
        }, interval);
        return () => clearTimeout(id);
    }, [count, interval, index, images, paused]);

    return (
        <div className="carousel">
            <div className="carousel-viewport">
                {images.map((item, i) => {
                    const className = `carousel-slide${i === index ? " active" : ""}`;
                    if (item.row) {
                        return (
                            <div key={i} className={`${className} carousel-row`}>
                                {item.row.map((sub, j) => (
                                    <Still key={j} src={sub.src} alt={sub.alt} />
                                ))}
                            </div>
                        );
                    }
                    if (item.column) {
                        return (
                            <div key={i} className={`${className} carousel-column`}>
                                {item.column.map((sub, j) => (
                                    sub.srcDark ? (
                                        <Fragment key={j}>
                                            <img className="theme-light-img" src={sub.src} alt={sub.alt} />
                                            <img className="theme-dark-img" src={sub.srcDark} alt={sub.alt} />
                                        </Fragment>
                                    ) : (
                                        <Still key={j} src={sub.src} alt={sub.alt} />
                                    )
                                ))}
                            </div>
                        );
                    }
                    if (item.videoFile) {
                        return (
                            <div key={i} className={className}>
                                <video
                                    src={item.videoFile}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    aria-label={item.alt || "Project video"}
                                />
                            </div>
                        );
                    }
                    return item.video ? (
                        <div key={i} className={className}>
                            <iframe
                                src={item.video}
                                title={item.alt || "Project video"}
                                allow="autoplay; fullscreen"
                                allowFullScreen
                            />
                        </div>
                    ) : (
                        <Still
                            key={i}
                            src={item.src}
                            alt={item.alt}
                            className={className}
                        />
                    );
                })}
                <button
                    type="button"
                    className="carousel-arrow prev"
                    aria-label="Previous slide"
                    onClick={() => go(index - 1)}
                >
                    &#8249;
                </button>
                <button
                    type="button"
                    className="carousel-arrow next"
                    aria-label="Next slide"
                    onClick={() => go(index + 1)}
                >
                    &#8250;
                </button>
            </div>
            <div className="carousel-dots">
                {images.map((_, i) => (
                    <button
                        key={i}
                        type="button"
                        className={`carousel-dot${i === index ? " active" : ""}`}
                        aria-label={`Go to slide ${i + 1}`}
                        onClick={() => setIndex(i)}
                    />
                ))}
                {count > 1 && (
                    <button
                        type="button"
                        className="carousel-pause"
                        aria-label={paused ? "Resume automatic slideshow" : "Pause automatic slideshow"}
                        onClick={() => setPaused((p) => !p)}
                    >
                        {paused ? "▶" : "⏸"}
                    </button>
                )}
            </div>
        </div>
    );
};

export default ImageCarousel;
