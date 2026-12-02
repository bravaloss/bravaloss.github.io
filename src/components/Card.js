import { Fragment, useRef, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "../styles.css";

import ImageCarousel from "./ImageCarousel";
import SplatGallery from "./SplatGallery";

// Clicks on these do their own thing rather than opening the write-up: the
// carousel's arrows/dots sit inside the card, and the title and description
// carry real links out to GitHub, Figma and the demos.
const INTERACTIVE = "a, button, .carousel";

const Card = ({ slug, link, linkText, title, imageUrl, imageUrlDark, imageAlt, images, video, splats, links, description, tools }) => {
    // Experiment: reveal each card as it scrolls into view.
    const cardRef = useRef(null);
    const [visible, setVisible] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const to = slug ? `/work/${slug}` : null;
    // Routing to the project with the work grid as the background renders it
    // as a popup over this page; without that state the same URL is the
    // standalone page, which is what a shared link or a new tab gets.
    const openState = { backgroundLocation: location };

    useEffect(() => {
        const el = cardRef.current;
        if (!el || typeof IntersectionObserver === "undefined") {
            setVisible(true);
            return undefined;
        }
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.unobserve(el);
                }
            },
            { threshold: 0.15 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const onCardClick = (e) => {
        if (!to || (e.target.closest && e.target.closest(INTERACTIVE))) {
            return;
        }
        // Finishing a drag-select over the description is not a click-through.
        const selection = typeof window.getSelection === "function" ? window.getSelection() : null;
        if (selection && selection.toString()) {
            return;
        }
        navigate(to, { state: openState });
    };

    return (
        <div
            ref={cardRef}
            className={`card${visible ? "" : " card-hidden"}${to ? " card-clickable" : ""}`}
            onClick={onCardClick}
        >
            <h2>
                {to
                    ? <Link to={to} state={openState} className="card-title-detail">{title}</Link>
                    : title}
                <span className="title-separator"> | </span>
                <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="card-title-link"
                    >
                    {linkText}
                </a>
                {links && links.map((l, i) => (
                    <Fragment key={i}>
                        <span className="title-separator"> | </span>
                        <a
                            href={l.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="card-title-link"
                        >
                            {l.label}
                        </a>
                    </Fragment>
                ))}
            </h2>
            {splats && splats.length > 0
                ? <SplatGallery scenes={splats} spin={false} />
                : video
                ? (
                    <div className="card-video">
                        <iframe
                            src={video}
                            title={title}
                            allow="autoplay; fullscreen"
                            allowFullScreen
                        />
                    </div>
                )
                : images && images.length > 1
                    ? <ImageCarousel images={images} />
                    : imageUrlDark
                        ? (
                            <>
                                <img className="theme-light-img" src={imageUrl} alt={imageAlt} />
                                <img className="theme-dark-img" src={imageUrlDark} alt={imageAlt} />
                            </>
                        )
                        : <img src={imageUrl} alt={imageAlt} />}
            <p>{description}</p>
            {tools && (
                <ul className="card-tools" aria-label="Tools used">
                    {tools.split(",").map((t) => t.trim()).filter(Boolean).map((tool) => (
                        <li key={tool} className="card-tool">{tool}</li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default Card;
