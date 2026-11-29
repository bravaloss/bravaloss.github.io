import { PROJECTS, getProject, projectMedia, toolList } from "./projects";

test("every project carries the fields the card and detail page read", () => {
    PROJECTS.forEach((project) => {
        expect(typeof project.slug).toBe("string");
        expect(typeof project.title).toBe("string");
        expect(typeof project.link).toBe("string");
        expect(typeof project.linkText).toBe("string");
        expect(typeof project.tools).toBe("string");
        expect(project.description).toBeTruthy();
        // Something has to show in the gallery, from one shape or another.
        expect(projectMedia(project).length).toBeGreaterThan(0);
    });
});

// A slug is a published URL. A duplicate silently shadows a project (find
// returns the first), and anything outside this character set has to be
// escaped by hand everywhere it is interpolated into a path.
test("slugs are unique and URL-safe", () => {
    const slugs = PROJECTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((slug) => {
        expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });
});

describe("getProject", () => {
    test("looks a project up by slug", () => {
        expect(getProject("raft-wars").title).toBe("Raft Wars");
    });

    // The detail page renders its not-found state off this null, so an
    // unknown slug must not throw or return undefined-ish junk.
    test("returns null for an unknown slug", () => {
        expect(getProject("nope")).toBeNull();
        expect(getProject(undefined)).toBeNull();
    });
});

describe("projectMedia", () => {
    // row/column groups exist only because each group is one carousel slide.
    // The detail page has no slides, so they unpack into standalone images.
    test("unpacks row and column slide groups", () => {
        const media = projectMedia(getProject("camera-pose-estimation"));
        expect(media).toHaveLength(4);
        expect(media.every((item) => item.kind === "image")).toBe(true);
        // The ICP diagram keeps its dark variant through the flattening.
        expect(media.filter((item) => item.srcDark)).toHaveLength(1);
    });

    test("keeps embedded video distinct from stills", () => {
        const media = projectMedia(getProject("cabinet-door-manipulation"));
        expect(media.map((item) => item.kind)).toEqual(["embed", "image"]);
        expect(media[0].src).toContain("drive.google.com");
    });

    // Brewin has no `images` array at all — just the card-level light/dark pair.
    test("falls back to the single card image when there is no image list", () => {
        const media = projectMedia(getProject("brewin-interpreter"));
        expect(media).toHaveLength(1);
        expect(media[0].kind).toBe("image");
        expect(media[0].srcDark).toBeTruthy();
        expect(media[0].alt).toBe("Brewin Interpreter web demo.");
    });

    test("returns nothing for a missing project", () => {
        expect(projectMedia(null)).toEqual([]);
    });
});

describe("toolList", () => {
    test("splits the tools string into trimmed tags", () => {
        expect(toolList(getProject("wordle-solver"))).toEqual([
            "Python", "OpenCV", "PyAutoGUI", "NumPy", "PyQt5",
        ]);
    });

    // Only commas separate tools, so a parenthesised name stays in one piece.
    test("keeps a parenthesised tool intact", () => {
        expect(toolList(getProject("ucla-dining"))).toContain("Kubernetes (GKE)");
    });

    test("handles a project with no tools", () => {
        expect(toolList(null)).toEqual([]);
        expect(toolList({})).toEqual([]);
    });
});
