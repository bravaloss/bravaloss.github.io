/**
 * Coursework data and schedule helpers for the calendar popup.
 *
 * Meeting times come from SCHEDULE_OVERRIDES (keyed by "<term>|<code>"),
 * copied from the official enrollment records. A course without an entry
 * falls back to placeholder times and the popup flags them as unconfirmed.
 * Real schedules can overlap; the calendar puts clashing blocks side by side.
 *
 * The descriptions below are short summaries written for this site, not
 * verbatim UCLA catalog text — the catalog renders those client-side, so they
 * can't be pulled automatically. Edit freely.
 */

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const TERMS = [
    {
        term: "Fall 2024",
        courses: [
            {
                code: "COM SCI 174A",
                name: "Introduction to Computer Graphics",
                description: "Geometric modeling, 3D viewing and projection, rasterization, visibility, shading, and texture mapping, with hands-on graphics programming.",
            },
            {
                code: "COM SCI 180",
                name: "Introduction to Algorithms and Complexity",
                description: "Design and analysis of algorithms: divide and conquer, greedy methods, dynamic programming, graph algorithms, and NP-completeness.",
            },
            {
                code: "COM SCI M51A",
                name: "Logic Design of Digital Systems",
                description: "Boolean algebra, combinational and sequential logic, finite state machines, and the design of digital circuits.",
            },
            {
                code: "ENGR 186",
                name: "Ethics for Computer Scientists",
                description: "Ethical and social questions raised by computing: privacy, fairness, accountability, and professional responsibility.",
            },
        ],
    },
    {
        term: "Winter 2025",
        courses: [
            {
                code: "COM SCI 143",
                name: "Data Management Systems",
                description: "Relational data models, SQL, database design and normalization, query processing, transactions, and concurrency control.",
            },
            {
                code: "COM SCI 35L",
                name: "Software Construction",
                description: "Unix tooling, shell scripting, version control, build systems, scripting languages, and low-level debugging.",
            },
            {
                code: "COM SCI M152A",
                name: "Introductory Digital Design Laboratory",
                description: "Hands-on digital design with FPGAs and Verilog, building combinational and sequential modules up to a final project.",
            },
            {
                code: "EC ENGR 131A",
                name: "Probability and Statistics",
                description: "Probability spaces, random variables, expectation, limit theorems, estimation, and hypothesis testing for engineers.",
            },
        ],
    },
    {
        term: "Spring 2025",
        courses: [
            {
                code: "COM SCI 111",
                name: "Operating Systems Principles",
                description: "Processes and threads, scheduling, synchronization, virtual memory, file systems, and an introduction to distributed systems.",
            },
            {
                code: "COM SCI 161",
                name: "Fundamentals of Artificial Intelligence",
                description: "Search, knowledge representation, logical and probabilistic reasoning, planning, and an introduction to machine learning.",
            },
            {
                code: "COM SCI 188",
                name: "Human-Computer Interaction",
                description: "Special topics seminar on user-centered design, prototyping, and the evaluation of interactive systems.",
            },
            {
                code: "EC ENGR M148",
                name: "Introduction to Data Science",
                description: "Data wrangling, exploratory analysis, regression and classification, model validation, and the end-to-end data science workflow.",
            },
        ],
    },
    {
        term: "Summer 2025",
        courses: [
            {
                code: "COM SCI 181",
                name: "Theory of Computing",
                description: "Formal languages, automata, grammars, Turing machines, decidability, and the limits of computation.",
            },
        ],
    },
    {
        term: "Fall 2025",
        courses: [
            {
                code: "COM SCI 131",
                name: "Programming Languages",
                description: "Language paradigms and design tradeoffs: type systems, scoping, functional and logic programming, and concurrency.",
            },
            {
                code: "COM SCI 163",
                name: "Deep Learning for Computer Vision",
                description: "Special topics on convolutional networks, training and regularization, detection and segmentation, and modern vision architectures.",
            },
            {
                code: "ENGR 110",
                name: "Introduction to Technology Management and Economics for Engineers",
                description: "Engineering economics, project evaluation, and the management of technology and innovation.",
            },
        ],
    },
    {
        term: "Winter 2026",
        courses: [
            {
                code: "COM SCI 118",
                name: "Computer Network Fundamentals",
                description: "Layered network architecture, link and transport protocols, routing, congestion control, and wireless networking.",
            },
            {
                code: "COM SCI 130",
                name: "Software Engineering",
                description: "Requirements and specification, design patterns, testing and quality assurance, and team-based development of a substantial project.",
            },
            {
                code: "COM SCI 188",
                name: "Introduction to Robotics",
                description: "Special topics seminar on kinematics, motion planning, perception, and control for robotic systems.",
            },
        ],
    },
    {
        term: "Spring 2026",
        courses: [
            {
                code: "COM SCI 144",
                name: "Web Applications",
                description: "Full-stack web development: HTTP, front-end frameworks, server-side APIs, data storage, and deployment.",
            },
            {
                code: "COM SCI M151B",
                name: "Computer Systems Architecture",
                description: "Instruction set architecture, pipelining and hazards, caches and the memory hierarchy, and an introduction to parallelism.",
            },
        ],
    },
];

// One entry per meeting. Builders below keep each course to a line or two:
// `lec(["Monday", "Wednesday"], "12:00", "13:50")` is a twice-weekly lecture.
const meetings = (type) => (days, startTime, endTime) =>
    days.map((day) => ({ type, day, startTime, endTime }));
const lec = meetings("lecture");
const dis = meetings("discussion");
const lab = meetings("lab");

const MW = ["Monday", "Wednesday"];
const TR = ["Tuesday", "Thursday"];
const F = ["Friday"];

// Official times from the enrollment records.
export const SCHEDULE_OVERRIDES = {
    "Fall 2024|COM SCI M51A": [...lec(MW, "12:00", "13:50"), ...dis(F, "08:00", "09:50")],
    "Fall 2024|COM SCI 174A": [...lec(TR, "18:00", "19:50"), ...dis(F, "14:00", "15:50")],
    "Fall 2024|COM SCI 180": [...lec(MW, "08:00", "09:50"), ...dis(F, "10:00", "11:50")],
    "Fall 2024|ENGR 186": [...lec(MW, "16:00", "17:50"), ...dis(["Wednesday"], "14:00", "14:50")],

    "Winter 2025|COM SCI 35L": [...lec(MW, "14:00", "15:50"), ...dis(F, "10:00", "11:50")],
    "Winter 2025|COM SCI 143": [...lec(TR, "18:00", "19:50"), ...lab(F, "14:00", "15:50")],
    "Winter 2025|COM SCI M152A": [...lab(TR, "10:00", "11:50")],
    "Winter 2025|EC ENGR 131A": [...lec(TR, "12:00", "13:50"), ...dis(F, "15:00", "15:50")],

    "Spring 2025|COM SCI 111": [...lec(TR, "14:00", "15:50"), ...lab(F, "12:00", "13:50")],
    "Spring 2025|COM SCI 161": [...lec(MW, "14:00", "15:50"), ...dis(F, "10:00", "10:50")],
    "Spring 2025|COM SCI 188": [...lec(TR, "08:00", "09:50"), ...dis(F, "13:00", "13:50")],
    "Spring 2025|EC ENGR M148": [...lec(TR, "12:00", "13:50"), ...dis(F, "11:00", "11:50")],

    "Summer 2025|COM SCI 181": [...lec(MW, "14:00", "16:00"), ...dis(F, "12:00", "14:00")],

    "Fall 2025|COM SCI 131": [...lec(TR, "12:00", "13:50"), ...lab(F, "12:00", "13:50")],
    "Fall 2025|COM SCI 163": [...lec(TR, "16:00", "17:50"), ...dis(F, "10:00", "11:50")],
    "Fall 2025|ENGR 110": [...lec(TR, "10:00", "11:50"), ...dis(F, "09:00", "09:50")],

    "Winter 2026|COM SCI 118": [...lec(TR, "14:00", "15:50"), ...dis(F, "12:00", "13:50")],
    "Winter 2026|COM SCI 130": [...lec(MW, "10:00", "11:50"), ...lab(F, "14:00", "15:50")],
    "Winter 2026|COM SCI 188": [...lec(TR, "10:00", "11:50"), ...dis(F, "12:00", "13:50")],

    "Spring 2026|COM SCI 144": [...lec(MW, "16:00", "17:50"), ...dis(F, "14:00", "15:50")],
    "Spring 2026|COM SCI M151B": [...lec(MW, "10:00", "11:50"), ...dis(F, "10:00", "11:50")],
};

/**
 * Placeholder slots, cycled by a course's position within its term. Each
 * course lectures twice a week on a Mon/Wed or Tue/Thu pair and holds its
 * discussion on Friday — all three meetings at the SAME start time, so a
 * course reads as one horizontal band across the week. Start times are
 * distinct per slot, which is what keeps a term collision-free (including
 * Friday, where every discussion lands).
 */
const PLACEHOLDER_SLOTS = [
    { startTime: "10:00", lectureEnd: "11:50", discussionEnd: "10:50", lectureDays: ["Monday", "Wednesday"] },
    { startTime: "12:00", lectureEnd: "13:50", discussionEnd: "12:50", lectureDays: ["Tuesday", "Thursday"] },
    { startTime: "14:00", lectureEnd: "15:50", discussionEnd: "14:50", lectureDays: ["Monday", "Wednesday"] },
    { startTime: "16:00", lectureEnd: "17:50", discussionEnd: "16:50", lectureDays: ["Tuesday", "Thursday"] },
    { startTime: "08:00", lectureEnd: "09:50", discussionEnd: "08:50", lectureDays: ["Monday", "Wednesday"] },
];

export const DISCUSSION_DAY = "Friday";

// Same iOS-style palette the reference coursework modal uses.
export const COURSE_COLORS = [
    "#007AFF", // blue
    "#FF3B30", // red
    "#34C759", // green
    "#FF9500", // orange
    "#AF52DE", // purple
    "#FF2D55", // pink
    "#5AC8FA", // light blue
    "#FFCC00", // yellow
];

const QUARTER_ORDER = { Winter: 1, Spring: 2, Summer: 3, Fall: 4 };

const placeholderSchedule = (index) => {
    const slot = PLACEHOLDER_SLOTS[index % PLACEHOLDER_SLOTS.length];
    return [
        ...slot.lectureDays.map((day) => ({
            type: "lecture",
            day,
            startTime: slot.startTime,
            endTime: slot.lectureEnd,
        })),
        {
            type: "discussion",
            day: DISCUSSION_DAY,
            startTime: slot.startTime,
            endTime: slot.discussionEnd,
        },
    ];
};

// The catalog is published per academic year and labelled by the year it ends
// in, so Fall rolls forward. Nothing past this is live yet — bump it when the
// next catalog goes up, otherwise those URLs 500.
const LATEST_CATALOG_YEAR = 2025;

/** e.g. "COM SCI 174A" in Fall 2024 -> .../course/2025/COMSCI174A?siteYear=2025 */
export const catalogLink = (code, quarter, year) => {
    const academicYear = Math.min(quarter === "Fall" ? year + 1 : year, LATEST_CATALOG_YEAR);
    const slug = code.replace(/\s+/g, "");
    return `https://catalog.registrar.ucla.edu/course/${academicYear}/${slug}?siteYear=${academicYear}`;
};

/** Flattens TERMS into calendar-ready course objects. */
export const buildCourses = () =>
    TERMS.flatMap(({ term, courses }) => {
        const [quarter, yearText] = term.split(" ");
        const year = Number(yearText);
        return courses.map(({ code, name, description }, index) => {
            const override = SCHEDULE_OVERRIDES[`${term}|${code}`];
            return {
                id: `${term}|${code}`,
                code,
                name,
                description,
                term,
                quarter,
                year,
                catalogLink: catalogLink(code, quarter, year),
                schedule: override || placeholderSchedule(index),
                isPlaceholder: !override,
                color: COURSE_COLORS[index % COURSE_COLORS.length],
            };
        });
    });

/** Years oldest-first, each with its quarters in academic order. */
export const groupByYear = (courses) => {
    const byYear = new Map();
    courses.forEach((course) => {
        if (!byYear.has(course.year)) {
            byYear.set(course.year, new Set());
        }
        byYear.get(course.year).add(course.quarter);
    });

    return Array.from(byYear.keys())
        .sort((a, b) => a - b)
        .map((year) => ({
            year,
            quarters: Array.from(byYear.get(year)).sort(
                (a, b) => (QUARTER_ORDER[a] || 99) - (QUARTER_ORDER[b] || 99)
            ),
        }));
};

export const timeToMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
};

export const formatTime = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    const period = hours >= 12 ? "PM" : "AM";
    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
};

/** Hour rows spanning the day's courses, with an hour of padding each side. */
export const buildTimeSlots = (courses) => {
    let earliest = Infinity;
    let latest = -Infinity;

    courses.forEach((course) => {
        course.schedule.forEach((slot) => {
            earliest = Math.min(earliest, timeToMinutes(slot.startTime));
            latest = Math.max(latest, timeToMinutes(slot.endTime));
        });
    });

    if (!Number.isFinite(earliest)) {
        earliest = 9 * 60;
        latest = 17 * 60;
    }

    const startHour = Math.floor(earliest / 60);
    // A block ending exactly on the hour shouldn't open another row.
    const endHour = latest % 60 === 0 ? latest / 60 - 1 : Math.floor(latest / 60);

    const slots = [];
    for (let hour = startHour; hour <= endHour; hour += 1) {
        slots.push(`${String(hour).padStart(2, "0")}:00`);
    }
    return { slots, startMinutes: startHour * 60 };
};

/**
 * Lays out a day's blocks into side-by-side columns. Overlapping blocks are
 * grouped into a cluster and each takes the first column it fits in, so a
 * clash splits only the blocks involved rather than the whole day.
 */
export const assignColumns = (items) => {
    const sorted = [...items].sort((a, b) =>
        a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes
    );

    const layout = new Map();
    let cluster = [];
    let clusterEnd = -Infinity;

    const flush = () => {
        const columnEnds = [];
        cluster.forEach((item) => {
            let column = columnEnds.findIndex((end) => end <= item.startMinutes);
            if (column === -1) {
                column = columnEnds.length;
            }
            columnEnds[column] = item.endMinutes;
            layout.set(item.key, { column, columns: 1 });
        });
        cluster.forEach((item) => {
            layout.get(item.key).columns = columnEnds.length;
        });
        cluster = [];
        clusterEnd = -Infinity;
    };

    sorted.forEach((item) => {
        if (cluster.length && item.startMinutes >= clusterEnd) {
            flush();
        }
        cluster.push(item);
        clusterEnd = Math.max(clusterEnd, item.endMinutes);
    });
    flush();

    return layout;
};
