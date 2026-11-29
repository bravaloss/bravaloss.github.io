import React, { useCallback, useEffect, useRef, useState } from "react";
import "../styles.css";

import ProjectDetail from "./ProjectDetail";

// Keep in step with the pmPanelOut/pmOverlayOut animations in styles.css.
const EXIT_MS = 200;

const CloseIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
);

/**
 * The project write-up as a popup over the work grid, built on the same
 * mechanics as CourseworkModal: the node is held through its exit animation,
 * Escape and a backdrop click close it, the page behind stops scrolling, and
 * focus returns to whatever opened it.
 */
const ProjectModal = ({ project, open, onClose }) => {
    const [rendered, setRendered] = useState(false);
    const [closing, setClosing] = useState(false);
    const closeRef = useRef(null);
    const restoreFocusRef = useRef(null);
    const scrollRef = useRef(null);
    // Held so the exit animation still has something to draw after the project
    // goes away (closing clears the route that supplies it).
    const shownRef = useRef(project);

    if (project) {
        shownRef.current = project;
    }
    const shown = project || shownRef.current;

    // Hold the node through its exit animation instead of unmounting at once.
    useEffect(() => {
        if (open) {
            setClosing(false);
            setRendered(true);
            return undefined;
        }
        if (!rendered) {
            return undefined;
        }
        setClosing(true);
        const timer = setTimeout(() => {
            setRendered(false);
            setClosing(false);
        }, EXIT_MS);
        return () => clearTimeout(timer);
    }, [open, rendered]);

    // Waits for `rendered`: on the first open the panel is not in the DOM yet,
    // so closeRef is still null and the focus move would be dropped.
    useEffect(() => {
        if (!open || !rendered) {
            return undefined;
        }

        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                onClose();
            }
        };
        document.addEventListener("keydown", onKeyDown);

        // Stop the page behind the popup from scrolling.
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        restoreFocusRef.current = document.activeElement;
        if (closeRef.current) {
            closeRef.current.focus();
        }

        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = previousOverflow;
            if (restoreFocusRef.current && restoreFocusRef.current.focus) {
                restoreFocusRef.current.focus();
            }
        };
    }, [open, rendered, onClose]);

    // Reopening on another card must not inherit the last one's scroll offset.
    useEffect(() => {
        if (open && scrollRef.current) {
            scrollRef.current.scrollTop = 0;
        }
    }, [open, shown]);

    const onOverlayClick = useCallback((e) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    }, [onClose]);

    if (!rendered || !shown) {
        return null;
    }

    return (
        <div
            className={`pm-overlay${closing ? " pm-closing" : ""}`}
            onClick={onOverlayClick}
            role="presentation"
        >
            <div
                className="pm-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="pm-title"
            >
                <button
                    type="button"
                    className="pm-close"
                    onClick={onClose}
                    ref={closeRef}
                    aria-label={`Close ${shown.title}`}
                >
                    <CloseIcon />
                </button>
                <div className="pm-scroll" ref={scrollRef}>
                    <ProjectDetail project={shown} titleId="pm-title" />
                </div>
            </div>
        </div>
    );
};

export default ProjectModal;
