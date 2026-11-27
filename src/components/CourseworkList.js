import React, { useMemo } from "react";
import "../styles.css";

import { groupByYear } from "../data/coursework";

const CourseworkList = ({ courses }) => {
    const years = useMemo(() => groupByYear(courses), [courses]);

    return (
        <div className="cw-list">
            {years.map(({ year, quarters }) => (
                <section className="cw-list-year" key={year}>
                    <h3 className="cw-list-year-label">{year}</h3>
                    {quarters.map((quarter) => {
                        const quarterCourses = courses.filter(
                            (c) => c.year === year && c.quarter === quarter
                        );
                        return (
                            <div className="cw-list-quarter" key={quarter}>
                                <h4 className="cw-list-quarter-label">{quarter}</h4>
                                <div className="cw-list-grid">
                                    {quarterCourses.map((course) => (
                                        <a
                                            className="cw-list-card"
                                            key={course.id}
                                            href={course.catalogLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            // Drives the hover border via CSS.
                                            style={{
                                                borderLeftColor: course.color,
                                                "--cw-card-color": course.color,
                                            }}
                                        >
                                            <div className="cw-list-code" style={{ color: course.color }}>
                                                {course.code}
                                            </div>
                                            <div className="cw-list-name">{course.name}</div>
                                            {course.description && (
                                                <div className="cw-list-desc">{course.description}</div>
                                            )}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </section>
            ))}
        </div>
    );
};

export default CourseworkList;
