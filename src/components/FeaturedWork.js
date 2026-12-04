import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "../styles.css";

import SplatGallery from "./SplatGallery";
import { getProject, toolList } from "../data/projects";
// import rabbitPoster from "../assets/poster.png";
import rabbitHoleVideo from "../assets/rabbithole-preview.mp4";
import rabbitHoleEnd from "../assets/rabbithole-preview-end.jpg";

export const FEATURED = [
    { slug: "rabbit-hole", eyebrow: "HCI · User Research", video: rabbitHoleVideo, still: rabbitHoleEnd, imageAlt: "Animated preview: the Rabbit Hole logo and the app on a laptop, showing a moodboard of searched images and color palettes." },
    { slug: "gaussian-splatting", eyebrow: "Graphics · 3D vision" },
    
];

//times the preview clip plays before it rests on its last frame.
const PLAYS = 3;

const FeaturedVideo = ({ src, still, alt }) => {
    const ref = useRef(null);
    const plays = useRef(0);
    const [reduceMotion] = useState(
        () => typeof window !== "undefined" && typeof window.matchMedia === "function"
            && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );

    useEffect(() => {
        const video = ref.current;
        if (!video || reduceMotion || typeof IntersectionObserver === "undefined") {
            return undefined;
        }
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                observer.disconnect();
                const playing = video.play();
                if (playing && playing.catch) playing.catch(() => {}); // autoplay blocked: stays on frame 1
            }
        }, { threshold: 0.5 });
        observer.observe(video);
        return () => observer.disconnect();
    }, [reduceMotion]);

    if (reduceMotion) {
        return <img className="featured-image" src={still} alt={alt} loading="lazy" />;
    }
    return (
        <video
            ref={ref}
            className="featured-image"
            src={src}
            muted
            playsInline
            preload="auto"
            aria-label={alt}
            onEnded={(e) => {
                plays.current += 1;
                if (plays.current < PLAYS) {
                    e.currentTarget.currentTime = 0;
                    const again = e.currentTarget.play();
                    if (again && again.catch) again.catch(() => {});
                }
            }}
        />
    );
};

const Media = ({ project, item }) => {
    if (item.video) {
        return <FeaturedVideo src={item.video} still={item.still} alt={item.imageAlt || project.title} />;
    }
    if (!item.image && project.splats && project.splats.length > 0) {
        return <SplatGallery scenes={project.splats} spin={false} />;
    }
    const first = project.images && project.images[0];
    const src = item.image || (first && first.src) || project.imageUrl;
    const alt = item.imageAlt || (first && first.alt) || project.imageAlt || project.title;
    return src ? <img className="featured-image" src={src} alt={alt} loading="lazy" /> : null;
};

const FeaturedWork = ({ items = FEATURED }) => {
    const location = useLocation();
    const projects = items
        .map((item) => ({ item, project: getProject(item.slug) }))
        .filter(({ project }) => project);

    return (
        <ol className="featured-list">
            {projects.map(({ item, project }) => (
                <li key={project.slug} className="featured-item">
                    <div className="featured-media">
                        <Media project={project} item={item} />
                    </div>
                    <div className="featured-text">
                        <div className="featured-eyebrow">
                            {item.eyebrow}
                        </div>
                        <h3 className="featured-title">{project.title}</h3>
                        <p className="featured-description">{project.description}</p>
                        <p className="featured-tools">{toolList(project).join(" · ")}</p>
                        <div className="featured-links">
                            {/* Opens as the popup over the home page, like a card on /work. */}
                            <Link
                                to={`/work/${project.slug}`}
                                state={{ backgroundLocation: location }}
                                className="featured-cta"
                            >
                                Read More
                            </Link>
                            {project.link && (
                                <a href={project.link} target="_blank" rel="noopener noreferrer">
                                    {project.linkText || "Link"}
                                </a>
                            )}
                            {(project.links || []).map((l) => (
                                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
                                    {l.label}
                                </a>
                            ))}
                        </div>
                    </div>
                </li>
            ))}
        </ol>
    );
};

export default FeaturedWork;
