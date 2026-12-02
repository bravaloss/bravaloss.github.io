import { Link, useLocation } from "react-router-dom";
import "../styles.css";

import SplatGallery from "./SplatGallery";
import { getProject, toolList } from "../data/projects";
import rabbitPoster from "../assets/poster.png";

export const FEATURED = [
  { slug: "gaussian-splatting", eyebrow: "Graphics · 3D vision" },
  { slug: "rabbit-hole", eyebrow: "HCI · Creative tools", image: rabbitPoster, imageAlt: "Rabbit Hole project poster showing its search, palette and auto-organization features." },
    
];

const Media = ({ project, item }) => {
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
                                Read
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
