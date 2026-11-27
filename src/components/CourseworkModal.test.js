import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";

import CourseworkModal from "./CourseworkModal";

const noop = () => {};

test("renders nothing while closed", () => {
    const { container } = render(<CourseworkModal open={false} onClose={noop} />);
    expect(container).toBeEmptyDOMElement();
});

test("opens on the calendar for the first term", () => {
    const { container } = render(<CourseworkModal open onClose={noop} />);

    expect(screen.getByRole("dialog", { name: "Coursework" })).toBeInTheDocument();
    // "Fall 2024" is also a term pill, so check the header specifically.
    expect(container.querySelector(".cw-head-title span")).toHaveTextContent("Fall 2024");
    expect(screen.getByRole("button", { name: "Calendar" })).toHaveClass("active");
    // One block per meeting: 2 lectures + 1 discussion each.
    expect(screen.getAllByText("COM SCI 174A")).toHaveLength(3);
    expect(screen.getAllByText("ENGR 186")).toHaveLength(3);
});

describe("calendar/list toggle", () => {
    test("the toggle is pinned to the right of the header", () => {
        const { container } = render(<CourseworkModal open onClose={noop} />);

        const head = container.querySelector(".cw-head");
        // Trailing group holds the note + toggle and takes the free space.
        expect(head.lastElementChild).toHaveClass("cw-head-actions");
        expect(head.lastElementChild.lastElementChild).toHaveClass("cw-view-toggle");

        // Still last once the note is gone, since the group owns the margin.
        fireEvent.click(screen.getByRole("button", { name: "List" }));
        expect(container.querySelector(".cw-head").lastElementChild).toHaveClass("cw-head-actions");
    });

    test("list view shows every term at once", () => {
        const { container } = render(<CourseworkModal open onClose={noop} />);

        fireEvent.click(screen.getByRole("button", { name: "List" }));

        expect(screen.getByRole("button", { name: "List" })).toHaveClass("active");
        expect(container.querySelectorAll(".cw-list-card")).toHaveLength(21);
        // Courses from terms other than the selected one are now present.
        expect(screen.getByText("COM SCI 174A")).toBeInTheDocument();
        expect(screen.getByText("COM SCI 144")).toBeInTheDocument();
        expect(container.querySelector(".cw-calendar")).not.toBeInTheDocument();
    });

    test("list view hides the quarter pickers, which only apply to the calendar", () => {
        const { container } = render(<CourseworkModal open onClose={noop} />);

        fireEvent.click(screen.getByRole("button", { name: "List" }));
        expect(container.querySelector(".cw-sidebar")).toHaveClass("cw-hidden");
        expect(container.querySelector(".cw-termbar")).toHaveClass("cw-hidden");

        fireEvent.click(screen.getByRole("button", { name: "Calendar" }));
        expect(container.querySelector(".cw-sidebar")).not.toHaveClass("cw-hidden");
        expect(container.querySelector(".cw-calendar")).toBeInTheDocument();
    });

    test("list cards show descriptions rather than meeting times", () => {
        const { container } = render(<CourseworkModal open onClose={noop} />);
        fireEvent.click(screen.getByRole("button", { name: "List" }));

        expect(container.querySelectorAll(".cw-list-desc")).toHaveLength(21);
        expect(
            screen.getByText(/Geometric modeling, 3D viewing and projection/)
        ).toBeInTheDocument();
        // No clock times anywhere in the list view.
        expect(container.querySelector(".cw-list")).not.toHaveTextContent(/\d{1,2}:\d{2}\s?(AM|PM)/);
    });

    test("each list card links to that course's UCLA catalog page", () => {
        render(<CourseworkModal open onClose={noop} />);
        fireEvent.click(screen.getByRole("button", { name: "List" }));

        const card = screen.getByText("COM SCI 174A").closest("a");
        expect(card).toHaveAttribute(
            "href",
            "https://catalog.registrar.ucla.edu/course/2025/COMSCI174A?siteYear=2025"
        );
        expect(card).toHaveAttribute("target", "_blank");
        expect(card).toHaveAttribute("rel", expect.stringContaining("noopener"));

        // Every card is a link, not just the first.
        expect(screen.getAllByRole("link")).toHaveLength(21);
    });
});

test("renders the official Spring 2026 meetings", () => {
    const { container } = render(<CourseworkModal open onClose={noop} />);
    fireEvent.click(screen.getByRole("button", { name: "Spring 2026" }));

    const types = Array.from(container.querySelectorAll(".cw-block-type")).map((n) => n.textContent);
    // 144 and M151B both lecture Mon/Wed with a Friday discussion.
    expect(types.filter((t) => t === "lecture")).toHaveLength(4);
    expect(types.filter((t) => t === "discussion")).toHaveLength(2);
    expect(container.querySelectorAll(".cw-block")).toHaveLength(6);

    const friday = container.querySelectorAll(".cw-day")[4];
    expect(friday.querySelectorAll(".cw-block")).toHaveLength(2);
});

test("puts clashing meetings side by side", () => {
    const { container } = render(<CourseworkModal open onClose={noop} />);
    // Winter 2026 Friday: 118 and 188 discussions are both 12-1:50pm.
    fireEvent.click(screen.getByRole("button", { name: "Winter 2026" }));

    const friday = container.querySelectorAll(".cw-day")[4];
    const halves = Array.from(friday.querySelectorAll(".cw-block")).filter((b) => b.style.width === "50%");
    expect(halves).toHaveLength(2);
    expect(halves.map((b) => b.style.left).sort()).toEqual(["0%", "50%"]);
});

test("switching terms swaps the courses shown", () => {
    render(<CourseworkModal open onClose={noop} />);

    fireEvent.click(screen.getByRole("button", { name: "Spring 2026" }));

    expect(screen.getAllByText("COM SCI 144")).toHaveLength(3);
    expect(screen.getAllByText("COM SCI M151B")).toHaveLength(3);
    expect(screen.queryByText("COM SCI 174A")).not.toBeInTheDocument();
});

test("marks the active term in the sidebar", () => {
    const { container } = render(<CourseworkModal open onClose={noop} />);

    const active = container.querySelectorAll(".cw-quarter.active");
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveTextContent("Fall");
});

test("drops the placeholder note once every time is official", () => {
    const { container } = render(<CourseworkModal open onClose={noop} />);
    expect(container.querySelector(".cw-note")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(container.querySelector(".cw-note")).not.toBeInTheDocument();
});

test("closes on the close button, Escape, and backdrop click", () => {
    const onClose = jest.fn();
    const { container } = render(<CourseworkModal open onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Close coursework" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(container.querySelector(".cw-overlay"));
    expect(onClose).toHaveBeenCalledTimes(3);
});

test("a click inside the panel does not close it", () => {
    const onClose = jest.fn();
    const { container } = render(<CourseworkModal open onClose={onClose} />);

    fireEvent.click(container.querySelector(".cw-panel"));
    expect(onClose).not.toHaveBeenCalled();
});

test("locks page scroll while open and restores it after", () => {
    const { unmount } = render(<CourseworkModal open onClose={noop} />);
    expect(document.body.style.overflow).toBe("hidden");

    unmount();
    expect(document.body.style.overflow).toBe("");
});

// Jest mocks CSS, so these two regressions are only catchable by reading the
// stylesheet. Both were real: the year read as a centred uppercase caption and
// sat on top of the cards while scrolling.
describe("list view stylesheet", () => {
    const fs = require("fs");
    const path = require("path");
    const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");

    const ruleBody = (selector) => {
        const at = css.indexOf(`${selector} {`);
        if (at === -1) {
            return null;
        }
        return css.slice(at, css.indexOf("}", at));
    };

    test("the year heading overrides the global centred, uppercase h3", () => {
        // The global rule the override exists to beat.
        expect(ruleBody("h3")).toContain("text-align: center");

        const rule = ruleBody(".cw-list .cw-list-year-label");
        expect(rule).not.toBeNull();
        expect(rule).toContain("text-align: left");
        expect(rule).toContain("text-transform: none");
    });

    test("the year heading does not stick over the cards", () => {
        expect(ruleBody(".cw-list .cw-list-year-label")).not.toContain("position: sticky");
    });

    test("popup surfaces use the neutral tokens, not the purple card colour", () => {
        const section = css.slice(
            css.indexOf("/* ========================= Coursework popup"),
            css.indexOf("/* ========================= Work")
        );
        expect(section).not.toContain("var(--card-bg)");
        expect(section).toContain("--cw-card-bg: #ffffff");
    });
});

test("holds the panel briefly so it can animate out", () => {
    jest.useFakeTimers();
    try {
        const { container, rerender } = render(<CourseworkModal open onClose={noop} />);
        rerender(<CourseworkModal open={false} onClose={noop} />);

        // Still mounted, now flagged for the exit animation.
        expect(container.querySelector(".cw-overlay")).toHaveClass("cw-closing");

        act(() => {
            jest.advanceTimersByTime(250);
        });
        expect(container).toBeEmptyDOMElement();
    } finally {
        jest.useRealTimers();
    }
});
