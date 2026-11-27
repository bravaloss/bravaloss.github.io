import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../styles.css";

import CourseworkCalendar from "./CourseworkCalendar";
import CourseworkList from "./CourseworkList";
import { buildCourses, buildTimeSlots, groupByYear } from "../data/coursework";

// Keep in step with the cwPanelOut/cwOverlayOut animations in styles.css.
const EXIT_MS = 200;

const CloseIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
);

const CourseworkModal = ({ open, onClose }) => {
    const [rendered, setRendered] = useState(false);
    const [closing, setClosing] = useState(false);
    const [selected, setSelected] = useState(null);
    const [view, setView] = useState("calendar");
    const closeRef = useRef(null);
    const restoreFocusRef = useRef(null);

    const courses = useMemo(() => buildCourses(), []);
    const years = useMemo(() => groupByYear(courses), [courses]);

    // Years are listed oldest-first, so the most recent term is the last
    // year's last quarter in academic order.
    const latest = useMemo(() => {
        if (!years.length) {
            return null;
        }
        const { year, quarters } = years[years.length - 1];
        return { year, quarter: quarters[quarters.length - 1] };
    }, [years]);

    const active = selected || latest;

    const termCourses = useMemo(() => {
        if (!active) {
            return [];
        }
        return courses.filter((c) => c.year === active.year && c.quarter === active.quarter);
    }, [courses, active]);

    const { slots, startMinutes } = useMemo(() => buildTimeSlots(termCourses), [termCourses]);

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

    // Reset to the calendar on the newest term each time it's reopened.
    useEffect(() => {
        if (open) {
            setSelected(null);
            setView("calendar");
        }
    }, [open]);

    useEffect(() => {
        if (!open) {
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
    }, [open, onClose]);

    const onOverlayClick = useCallback((e) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    }, [onClose]);

    if (!rendered) {
        return null;
    }

    const isCalendar = view === "calendar";
    // The list spans every term, so check the whole set there.
    const hasPlaceholders = (isCalendar ? termCourses : courses).some((c) => c.isPlaceholder);

    return (
        <div
            className={`cw-overlay${closing ? " cw-closing" : ""}`}
            onClick={onOverlayClick}
            role="presentation"
        >
            <div className="cw-panel" role="dialog" aria-modal="true" aria-label="Coursework">
                <div className="cw-head">
                    <button
                        type="button"
                        className="cw-close"
                        onClick={onClose}
                        ref={closeRef}
                        aria-label="Close coursework"
                    >
                        <CloseIcon />
                    </button>
                    <div className="cw-head-title">
                        <h4>Coursework</h4>
                        {isCalendar && active && <span>{`${active.quarter} ${active.year}`}</span>}
                    </div>
                    {/* Trailing controls, kept in one group so the toggle stays
                        pinned right whether or not the note is showing. */}
                    <div className="cw-head-actions">
                        {hasPlaceholders && <span className="cw-note">times to be updated soon</span>}
                        <div className="cw-view-toggle" role="group" aria-label="View">
                            <button
                                type="button"
                                className={isCalendar ? "active" : ""}
                                onClick={() => setView("calendar")}
                                aria-pressed={isCalendar}
                            >
                                Calendar
                            </button>
                            <button
                                type="button"
                                className={isCalendar ? "" : "active"}
                                onClick={() => setView("list")}
                                aria-pressed={!isCalendar}
                            >
                                List
                            </button>
                        </div>
                    </div>
                </div>

                {/* Narrow screens get a scrolling term bar instead of the sidebar. */}
                <div className={`cw-termbar${isCalendar ? "" : " cw-hidden"}`}>
                    {years.map(({ year, quarters }) =>
                        quarters.map((quarter) => {
                            const isActive = active && active.year === year && active.quarter === quarter;
                            return (
                                <button
                                    type="button"
                                    key={`${year}-${quarter}`}
                                    className={`cw-term-pill${isActive ? " active" : ""}`}
                                    onClick={() => setSelected({ year, quarter })}
                                >
                                    {`${quarter} ${year}`}
                                </button>
                            );
                        })
                    )}
                </div>

                <div className="cw-body">
                    <div className={`cw-sidebar${isCalendar ? "" : " cw-hidden"}`}>
                        {years.map(({ year, quarters }) => (
                            <div className="cw-year" key={year}>
                                <div className="cw-year-label">{year}</div>
                                {quarters.map((quarter) => {
                                    const isActive = active && active.year === year && active.quarter === quarter;
                                    return (
                                        <button
                                            type="button"
                                            key={quarter}
                                            className={`cw-quarter${isActive ? " active" : ""}`}
                                            onClick={() => setSelected({ year, quarter })}
                                            aria-pressed={Boolean(isActive)}
                                        >
                                            <span className="cw-radio" aria-hidden="true" />
                                            {quarter}
                                        </button>
                                    );
                                })}
                            </div>
                        ))}
                    </div>

                    <div className="cw-content">
                        {!isCalendar ? (
                            <CourseworkList courses={courses} />
                        ) : termCourses.length ? (
                            <CourseworkCalendar
                                courses={termCourses}
                                slots={slots}
                                startMinutes={startMinutes}
                            />
                        ) : (
                            <div className="cw-empty">
                                <p>Select a quarter</p>
                                <span>Choose a year and quarter to see that term's schedule.</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CourseworkModal;
