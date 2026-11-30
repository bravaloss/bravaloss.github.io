import "../styles.css";

import Card from "./Card.js";
import { PROJECTS } from "../data/projects";

const CardList = () => {
    return (
        <div className="card-list">
            {PROJECTS.map((item) => (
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
