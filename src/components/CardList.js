import "../styles.css";

import Card from "./Card.js";
import { PROJECTS } from "../data/projects";

/**
 * The project cards. `slugs` picks and orders a subset (the home page's
 * featured projects); without it, every project in PROJECTS order.
 */
const CardList = ({ slugs }) => {
    const items = slugs
        ? slugs.map((slug) => PROJECTS.find((p) => p.slug === slug)).filter(Boolean)
        : PROJECTS;
    return (
        <div className="card-list">
            {items.map((item) => (
                <Card
                    key={item.slug}
                    slug={item.slug}
                    link={item.link}
                    linkText={item.linkText}
                    title={item.title}
                    imageUrl={item.imageUrl}
                    imageUrlDark={item.imageUrlDark}
                    imageAlt={item.imageAlt}
                    images={item.images}
                    video={item.video}
                    splats={item.splats}
                    links={item.links}
                    description={item.description}
                    tools={item.tools}
                />
            ))}
        </div>
    );
};

export default CardList;
