import React from "react";
import "../styles.css";

import { projectMedia, toolList } from "../data/projects";
import SplatGallery from "./SplatGallery";
import PipelineStrip from "./PipelineStrip";

// Google Drive embeds and the recorded clips are all 16:9; the stills are not,
// so only the video frames get a fixed aspect ratio.
const Media = ({ item, title }) => {
    if (item.kind === "splats") {
        return (
            <div className="project-media project-media-splats">
                <SplatGallery scenes={item.scenes} spin={25} />
            </div>
        );
    }

    if (item.kind === "embed") {
        return (
            <div className="project-media project-media-video">
                <iframe
                    src={item.src}
                    title={item.alt || `${title} video`}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                />
            </div>
        );
    }

    if (item.kind === "video") {
        return (
            <div className="project-media project-media-video">
                <video
                    src={item.src}
                    controls
                    playsInline
                    preload="metadata"
                    aria-label={item.alt || `${title} video`}
                />
            </div>
        );
    }

    // A diagram with a dark variant ships both and lets CSS pick, the same way
    // the cards do — swapping on a JS theme read would flash the wrong one.
    if (item.srcDark) {
        return (
            <div className="project-media">
                <img className="theme-light-img" src={item.src} alt={item.alt} loading="lazy" />
                <img className="theme-dark-img" src={item.srcDark} alt={item.alt} loading="lazy" />
            </div>
        );
    }

    return (
        <div className="project-media">
            <img src={item.src} alt={item.alt} loading="lazy" />
        </div>
    );
};

/**
 * The body of a project write-up, shared by the /work/:slug page and the popup
 * that opens from a card. Everything that frames it — the page's back link,
 * the popup's close button — belongs to the caller.
 *
 * `titleId` lets the popup label its dialog with the heading it already renders.
 */
const ProjectDetail = ({ project, titleId }) => {
    const media = projectMedia(project);
    const tools = toolList(project);
    const links = [
        { href: project.link, label: project.linkText },
        ...(project.links || []),
    ].filter((item) => item.href && item.label);

    return (
        <div className="project-detail">
            <h1 id={titleId}>{project.title}</h1>

            {links.length > 0 && (
                <div className="project-links">
                    {links.map((item) => (
                        <a
                            key={item.href}
                            className="project-link"
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {item.label}
                        </a>
                    ))}
                </div>
            )}

            {tools.length > 0 && (
                <ul className="project-tools" aria-label="Tools used">
                    {tools.map((tool) => (
                        <li key={tool} className="project-tool">{tool}</li>
                    ))}
                </ul>
            )}

            <div className="project-body">
                {/* The card's short `description` is replaced here by the longer
                    `details` when a project has them. */}
                {project.details?.length
                    ? project.details.map((paragraph, i) => <p key={i}>{paragraph}</p>)
                    : <p>{project.description}</p>}
            </div>

            {media.length > 0 && (
                <div className="project-gallery">
                    {media.map((item, i) => (
                        <Media key={i} item={item} title={project.title} />
                    ))}
                </div>
            )}

            {project.pipeline && project.pipeline.length > 0 && (
                <PipelineStrip steps={project.pipeline} />
            )}
        </div>
    );
};

export default ProjectDetail;
