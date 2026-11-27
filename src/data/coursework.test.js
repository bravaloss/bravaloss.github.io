import {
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
    expect(expected).toBe(20);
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

test("gives every course two weekly lectures and one discussion", () => {
    courses.forEach((course) => {
        const types = course.schedule.map((s) => s.type).sort();
        expect(types).toEqual(["discussion", "lecture", "lecture"]);
        course.schedule.forEach((slot) => {
            expect(timeToMinutes(slot.endTime)).toBeGreaterThan(timeToMinutes(slot.startTime));
        });
    });
});

test("lectures meet on two different days", () => {
    courses.forEach((course) => {
        const days = course.schedule.filter((s) => s.type === "lecture").map((s) => s.day);
        expect(new Set(days).size).toBe(2);
        // Mon/Wed or Tue/Thu, never Friday — that's reserved for discussions.
        expect(days).not.toContain("Friday");
    });
});

test("every discussion is on Friday", () => {
    courses.forEach((course) => {
        const discussions = course.schedule.filter((s) => s.type === "discussion");
        expect(discussions).toHaveLength(1);
        expect(discussions[0].day).toBe("Friday");
    });
});

// The placeholder slots are cycled by index specifically so a term's blocks
// never land on top of each other; a bad cycle would silently stack them.
test("placeholder times never collide within a term", () => {
    const collisions = [];

    TERMS.forEach(({ term }) => {
        const byDay = {};
        courses
            .filter((c) => c.term === term)
            .forEach((course) => {
                course.schedule.forEach((slot) => {
                    byDay[slot.day] = byDay[slot.day] || [];
                    byDay[slot.day].push({
                        start: timeToMinutes(slot.startTime),
                        end: timeToMinutes(slot.endTime),
                        label: `${course.code} ${slot.type}`,
                    });
                });
            });

        Object.entries(byDay).forEach(([day, slots]) => {
            slots.sort((a, b) => a.start - b.start);
            for (let i = 1; i < slots.length; i += 1) {
                if (slots[i].start < slots[i - 1].end) {
                    collisions.push(`${term} ${day}: ${slots[i - 1].label} / ${slots[i].label}`);
                }
            }
        });
    });

    expect(collisions).toEqual([]);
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

// A class should read as one class: every meeting at the same time of day,
// differing only in which day it falls on.
test("all of a course's meetings share one start time", () => {
    courses.forEach((course) => {
        const starts = new Set(course.schedule.map((s) => s.startTime));
        expect(starts.size).toBe(1);

        const days = course.schedule.map((s) => s.day);
        expect(new Set(days).size).toBe(days.length);
    });
});

test("every course in a term starts at a different hour", () => {
    TERMS.forEach(({ term }) => {
        const starts = courses
            .filter((c) => c.term === term)
            .map((c) => c.schedule[0].startTime);
        expect(new Set(starts).size).toBe(starts.length);
    });
});

test("builds hour rows covering the term's earliest and latest class", () => {
    const fall2024 = courses.filter((c) => c.term === "Fall 2024");
    const { slots, startMinutes } = buildTimeSlots(fall2024);

    const starts = fall2024.flatMap((c) => c.schedule.map((s) => timeToMinutes(s.startTime)));
    const ends = fall2024.flatMap((c) => c.schedule.map((s) => timeToMinutes(s.endTime)));

    expect(startMinutes).toBeLessThanOrEqual(Math.min(...starts));
    expect(timeToMinutes(slots[slots.length - 1]) + 60).toBeGreaterThanOrEqual(Math.max(...ends));
    expect(slots[0]).toBe("10:00");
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
