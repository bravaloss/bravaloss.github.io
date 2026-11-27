import React, { useMemo } from "react";
import "../styles.css";

import { DAYS, assignColumns, formatTime, timeToMinutes } from "../data/coursework";

// Pixel height of one hour row. Block geometry is derived from this, and it's
// published to CSS as --cw-hour so the row heights can't drift out of step.
const HOUR_HEIGHT = 78;

const hexToRgb = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
];

const CourseBlock = ({ item, layout, startMinutes }) => {
    const width = 100 / layout.columns;
    const [r, g, b] = hexToRgb(item.course.color);
    const duration = item.endMinutes - item.startMinutes;

    return (
        <div
            className={`cw-block${duration <= 60 ? " cw-block-short" : ""}`}
            style={{
                top: `${((item.startMinutes - startMinutes) / 60) * HOUR_HEIGHT}px`,
                height: `${(duration / 60) * HOUR_HEIGHT}px`,
                left: `${layout.column * width}%`,
                width: `${width}%`,
                borderLeftColor: item.course.color,
                backgroundColor: `rgba(${r}, ${g}, ${b}, 0.16)`,
            }}
        >
            <div className="cw-block-body">
                <div className="cw-block-code">{item.course.code}</div>
                <div className="cw-block-name">{item.course.name}</div>
                <div className="cw-block-type">{item.slot.type}</div>
                <div className="cw-block-time">
                    {formatTime(item.slot.startTime)} – {formatTime(item.slot.endTime)}
                </div>
            </div>
        </div>
    );
};

const DayColumn = ({ day, courses, slots, startMinutes }) => {
    const { items, layout } = useMemo(() => {
        const dayItems = [];
        courses.forEach((course) => {
            course.schedule
                .filter((slot) => slot.day === day)
                .forEach((slot, index) => {
                    dayItems.push({
                        key: `${course.id}-${slot.type}-${index}`,
                        course,
                        slot,
                        startMinutes: timeToMinutes(slot.startTime),
                        endMinutes: timeToMinutes(slot.endTime),
                    });
                });
        });
        return { items: dayItems, layout: assignColumns(dayItems) };
    }, [day, courses]);

    return (
        <div className="cw-day">
            {slots.map((slot) => (
                <div className="cw-hour" key={slot} />
            ))}
            {items.map((item) => (
                <CourseBlock
                    key={item.key}
                    item={item}
                    layout={layout.get(item.key) || { column: 0, columns: 1 }}
                    startMinutes={startMinutes}
                />
            ))}
        </div>
    );
};

const CourseworkCalendar = ({ courses, slots, startMinutes }) => (
    <div className="cw-calendar" style={{ "--cw-hour": `${HOUR_HEIGHT}px` }}>
        <div className="cw-calendar-head">
            <div className="cw-time-gutter" />
            {DAYS.map((day) => (
                <div className="cw-day-head" key={day}>
                    {day.slice(0, 3)}
                </div>
            ))}
        </div>
        <div className="cw-calendar-body">
            <div className="cw-grid" style={{ height: `${slots.length * HOUR_HEIGHT}px` }}>
                <div className="cw-time-gutter">
                    {slots.map((slot) => (
                        <div className="cw-time" key={slot}>
                            <span>{formatTime(slot)}</span>
                        </div>
                    ))}
                </div>
                {DAYS.map((day) => (
                    <DayColumn
                        key={day}
                        day={day}
                        courses={courses}
                        slots={slots}
                        startMinutes={startMinutes}
                    />
                ))}
            </div>
        </div>
    </div>
);

export default CourseworkCalendar;
