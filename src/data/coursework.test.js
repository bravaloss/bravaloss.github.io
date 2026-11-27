import {
    DAYS,
    SCHEDULE_OVERRIDES,
    TERMS,
    assignColumns,
    buildCourses,
    buildTimeSlots,
    catalogLink,
    formatTime,
    groupByYear,
    timeToMinutes,
} from "./coursework";

const courses = buildCourses();

test("flattens every term entry into a course", () => {
    const expected = TERMS.reduce((sum, t) => sum + t.courses.length, 0);
    expect(courses).toHaveLength(expected);
    expect(expected).toBe(21);
});

test("carries each course's term, title and description", () => {
    const graphics = courses.find((c) => c.code === "COM SCI 174A");
    expect(graphics.name).toBe("Introduction to Computer Graphics");
    expect(graphics.quarter).toBe("Fall");
    expect(graphics.year).toBe(2024);
    expect(graphics.term).toBe("Fall 2024");
    expect(graphics.description).toMatch(/rasterization/);
});

test("every course has a description", () => {
    courses.forEach((course) => {
        expect(typeof course.description).toBe("string");
        expect(course.description.length).toBeGreaterThan(20);
    });
});

describe("catalogLink", () => {
    // Verified live: the slug strips spaces, and the catalog is keyed by the
    // academic year it ends in, so Fall rolls forward.
    test("rolls Fall terms into the next academic year", () => {
        expect(catalogLink("COM SCI 174A", "Fall", 2024)).toBe(
            "https://catalog.registrar.ucla.edu/course/2025/COMSCI174A?siteYear=2025"
        );
    });

    test("leaves Winter, Spring and Summer on their own year", () => {
        expect(catalogLink("COM SCI 143", "Winter", 2025)).toContain("/course/2025/COMSCI143");
        expect(catalogLink("COM SCI 181", "Summer", 2025)).toContain("/course/2025/COMSCI181");
    });

    test("strips spaces from multi-word subject codes", () => {
        expect(catalogLink("EC ENGR M148", "Spring", 2025)).toContain("/ECENGRM148?");
        expect(catalogLink("ENGR 110", "Fall", 2024)).toContain("/ENGR110?");
    });

    // The 2026 catalog isn't published and returns HTTP 500, so later terms
    // have to fall back to the newest live year.
    test("clamps terms beyond the newest published catalog", () => {
        expect(catalogLink("COM SCI M151B", "Spring", 2026)).toBe(
            "https://catalog.registrar.ucla.edu/course/2025/COMSCIM151B?siteYear=2025"
        );
        expect(catalogLink("COM SCI 131", "Fall", 2025)).toContain("/course/2025/");
    });

    test("gives every built course a link to a published catalog year", () => {
        courses.forEach((course) => {
            expect(course.catalogLink).toMatch(
                /^https:\/\/catalog\.registrar\.ucla\.edu\/course\/\d{4}\/[A-Z0-9]+\?siteYear=\d{4}$/
            );
            const [, year] = course.catalogLink.match(/\/course\/(\d{4})\//);
            expect(Number(year)).toBeLessThanOrEqual(2025);
        });
    });
});

test("every course uses its official times, not placeholders", () => {
    courses.forEach((course) => {
        expect(SCHEDULE_OVERRIDES[course.id]).toBeDefined();
        expect(course.isPlaceholder).toBe(false);
    });
});

test("every meeting is a valid weekday slot", () => {
    courses.forEach((course) => {
        expect(course.schedule.length).toBeGreaterThan(0);
        course.schedule.forEach((slot) => {
            expect(DAYS).toContain(slot.day);
            expect(["lecture", "discussion", "lab"]).toContain(slot.type);
            expect(slot.startTime).toMatch(/^\d{2}:\d{2}$/);
            expect(timeToMinutes(slot.endTime)).toBeGreaterThan(timeToMinutes(slot.startTime));
        });
    });
});

test("matches the enrollment records for a few spot checks", () => {
    const find = (term, code) => courses.find((c) => c.id === `${term}|${code}`).schedule;

    // Lab-only course: two lab meetings, nothing else.
    expect(find("Winter 2025", "COM SCI M152A")).toEqual([
        { type: "lab", day: "Tuesday", startTime: "10:00", endTime: "11:50" },
        { type: "lab", day: "Thursday", startTime: "10:00", endTime: "11:50" },
    ]);
    // Mid-week discussion rather than the usual Friday one.
    expect(find("Fall 2024", "ENGR 186")).toContainEqual(
        { type: "discussion", day: "Wednesday", startTime: "14:00", endTime: "14:50" }
    );
    // Summer session runs on the hour.
    expect(find("Summer 2025", "COM SCI 181")).toContainEqual(
        { type: "lecture", day: "Monday", startTime: "14:00", endTime: "16:00" }
    );
});

// Real schedules clash (Spring 2025 Friday: the 111 lab runs into the 188
// discussion), and the calendar should split those blocks, not stack them.
test("overlapping official meetings are laid out side by side", () => {
    const friday = courses
        .filter((c) => c.term === "Spring 2025")
        .flatMap((c) => c.schedule
            .filter((s) => s.day === "Friday")
            .map((s) => ({
                key: `${c.code} ${s.type}`,
                startMinutes: timeToMinutes(s.startTime),
                endMinutes: timeToMinutes(s.endTime),
            })));
    const layout = assignColumns(friday);

    const lab = layout.get("COM SCI 111 lab");
    const dis = layout.get("COM SCI 188 discussion");
    expect(lab.columns).toBe(2);
    expect(dis.columns).toBe(2);
    expect(lab.column).not.toBe(dis.column);
});

test("distinct courses in a term get distinct colours", () => {
    TERMS.forEach(({ term }) => {
        const colors = courses.filter((c) => c.term === term).map((c) => c.color);
        expect(new Set(colors).size).toBe(colors.length);
    });
});

test("groups years oldest-first with quarters in academic order", () => {
    const grouped = groupByYear(courses);
    expect(grouped.map((g) => g.year)).toEqual([2024, 2025, 2026]);
    expect(grouped[0].quarters).toEqual(["Fall"]);
    expect(grouped[1].quarters).toEqual(["Winter", "Spring", "Summer", "Fall"]);
    expect(grouped[2].quarters).toEqual(["Winter", "Spring"]);
});

test("builds hour rows covering the term's earliest and latest class", () => {
    const fall2024 = courses.filter((c) => c.term === "Fall 2024");
    const { slots, startMinutes } = buildTimeSlots(fall2024);

    const starts = fall2024.flatMap((c) => c.schedule.map((s) => timeToMinutes(s.startTime)));
    const ends = fall2024.flatMap((c) => c.schedule.map((s) => timeToMinutes(s.endTime)));

    expect(startMinutes).toBeLessThanOrEqual(Math.min(...starts));
    expect(timeToMinutes(slots[slots.length - 1]) + 60).toBeGreaterThanOrEqual(Math.max(...ends));
    // M51A discussion and 180 lecture start at 8am; 174A runs to 7:50pm.
    expect(slots[0]).toBe("08:00");
    expect(slots[slots.length - 1]).toBe("19:00");
});

test("falls back to a default range with no courses", () => {
    const { slots, startMinutes } = buildTimeSlots([]);
    expect(startMinutes).toBe(9 * 60);
    expect(slots[0]).toBe("09:00");
    expect(slots.length).toBeGreaterThan(0);
});

test("formats 24-hour times for display", () => {
    expect(formatTime("09:00")).toBe("9:00 AM");
    expect(formatTime("12:00")).toBe("12:00 PM");
    expect(formatTime("13:50")).toBe("1:50 PM");
    expect(formatTime("00:30")).toBe("12:30 AM");
});

describe("assignColumns", () => {
    const item = (key, start, end) => ({ key, startMinutes: start, endMinutes: end });

    test("gives non-overlapping blocks the full width", () => {
        const layout = assignColumns([item("a", 600, 660), item("b", 700, 760)]);
        expect(layout.get("a")).toEqual({ column: 0, columns: 1 });
        expect(layout.get("b")).toEqual({ column: 0, columns: 1 });
    });

    test("splits overlapping blocks into side-by-side columns", () => {
        const layout = assignColumns([item("a", 600, 700), item("b", 650, 750)]);
        expect(layout.get("a")).toEqual({ column: 0, columns: 2 });
        expect(layout.get("b")).toEqual({ column: 1, columns: 2 });
    });

    test("only the clashing blocks are narrowed, not the whole day", () => {
        const layout = assignColumns([
            item("clash1", 600, 700),
            item("clash2", 650, 750),
            item("alone", 800, 860),
        ]);
        expect(layout.get("clash1").columns).toBe(2);
        expect(layout.get("clash2").columns).toBe(2);
        expect(layout.get("alone")).toEqual({ column: 0, columns: 1 });
    });

    test("reuses a column once its earlier block has ended", () => {
        // a overlaps b; c starts after a ends, so it can sit back in column 0.
        const layout = assignColumns([
            item("a", 600, 660),
            item("b", 630, 780),
            item("c", 660, 720),
        ]);
        expect(layout.get("a").column).toBe(0);
        expect(layout.get("b").column).toBe(1);
        expect(layout.get("c").column).toBe(0);
        expect(layout.get("c").columns).toBe(2);
    });

    test("treats back-to-back blocks as non-overlapping", () => {
        const layout = assignColumns([item("a", 600, 660), item("b", 660, 720)]);
        expect(layout.get("a")).toEqual({ column: 0, columns: 1 });
        expect(layout.get("b")).toEqual({ column: 0, columns: 1 });
    });
});
