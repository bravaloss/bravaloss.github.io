import { Fragment } from "react";
import "../styles.css";

import ImageCarousel from "./ImageCarousel";

const Card = ({ link, linkText, title, imageUrl, imageUrlDark, imageAlt, images, video, links, description, tools }) => {
    return (
        <div className="card">
            <h2>
                {title}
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
            {video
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
            <p>{tools}</p>
        </div>
    );
}

export default Card;