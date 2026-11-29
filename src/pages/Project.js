import React, { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import "../styles.css";

import NavBar from '../components/NavBar';
import Contact from '../components/Contact';
import ProjectDetail from '../components/ProjectDetail';
import ProjectNav from '../components/ProjectNav';
import { getProject } from '../data/projects';

const SITE_TITLE = "Benjamin Avalos";

/**
 * The standalone page for a project, which is what a shared link or a refresh
 * lands on. Clicking a card from /work opens the same write-up in a popup
 * instead (see ProjectModal) and never reaches this.
 */
const Project = () => {
    const { slug } = useParams();
    const project = getProject(slug);

    useEffect(() => {
        document.title = project ? `${project.title} — ${SITE_TITLE}` : `Project not found — ${SITE_TITLE}`;
        try {
            // Arriving from a scrolled-down card would otherwise land mid-page.
            window.scrollTo(0, 0);
        } catch (e) {
            // ignore (jsdom and older browsers)
        }
        return () => {
            document.title = SITE_TITLE;
        };
    }, [project]);

    return (
        <>
        <NavBar />
        <div className="content">
            <div className="project-page">
                <Link className="project-back" to="/work">
                    <span aria-hidden="true">&larr;</span> All projects
                </Link>

                {project ? (
                    <>
                        <ProjectDetail project={project} />
                        <ProjectNav slug={project.slug} />
                    </>
                ) : (
                    <div className="project-missing">
                        <h1>Project not found</h1>
                        <p>There's nothing here under "{slug}" — it may have been renamed.</p>
                    </div>
                )}
            </div>
        </div>
        <Contact />
        </>
    );
};

export default Project;
