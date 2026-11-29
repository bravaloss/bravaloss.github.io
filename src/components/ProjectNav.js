import React, { useCallback, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "../styles.css";

import { projectNeighbors } from "../data/projects";

/**
 * Where the previous/next links lead, and how they get there.
 *
 * The two contexts a write-up renders in want different history behaviour, and
 * both fall out of one signal — `backgroundLocation`, which only the popup
 * sets:
 *
 *  - Carrying that state forward keeps the work grid mounted behind a sibling
 *    write-up. Without it the next project would swap the popup for its
 *    standalone page mid-browse.
 *  - Replacing instead of pushing keeps the popup's close button honest: it
 *    closes with navigate(-1), so a pushed step would send it back to the
 *    previous project rather than out to the grid.
 *
 * On the standalone page there is no background, so links push and lead to
 * pages, and the browser's back button walks back through them as expected.
 */
export const useProjectNavigation = (slug) => {
    const location = useLocation();
    const navigate = useNavigate();

    const { previous, next } = projectNeighbors(slug);
    const background = location.state && location.state.backgroundLocation;

    // Memoised so the object identity is stable between renders — ProjectModal
    // feeds `go` to an effect, and a fresh object each render would re-bind the
    // key listener continuously.
    const options = useMemo(
        () => (background
            ? { state: { backgroundLocation: background }, replace: true }
            : undefined),
        [background]
    );

    const go = useCallback((project) => {
        if (project) {
            navigate(`/work/${project.slug}`, options);
        }
    }, [navigate, options]);

    return { previous, next, options, go };
};

/**
 * Previous/next links at the foot of a project write-up, in both the popup and
 * the standalone page.
 */
const ProjectNav = ({ slug }) => {
    const { previous, next, options } = useProjectNavigation(slug);

    if (!previous && !next) {
        return null;
    }

    // Real <Link>s rather than buttons, so each one keeps an href that
    // middle-click and "open in new tab" can use.
    const step = (project, direction, label) => (
        <Link
            className={`project-nav-link project-nav-${direction}`}
            to={`/work/${project.slug}`}
            state={options && options.state}
            replace={Boolean(options && options.replace)}
            aria-label={`${label} project: ${project.title}`}
        >
            <span className="project-nav-dir">{label}</span>
            <span className="project-nav-title">{project.title}</span>
        </Link>
    );

    // A div with the landmark role rather than a <nav>: styles.css claims the
    // bare `nav` selector for the site header — fixed to the top of the
    // viewport, with `background-color: ... !important` and its own rules for
    // `nav a` and `nav ul`. A <nav> here inherits all of that and lands under
    // the header instead of at the foot of the write-up.
    return (
        <div className="project-nav" role="navigation" aria-label="Other projects">
            {previous && step(previous, "prev", "Previous")}
            {next && step(next, "next", "Next")}
        </div>
    );
};

export default ProjectNav;
