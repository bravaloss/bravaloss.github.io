import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";

import { AppRoutes } from "./App";
import { projectNeighbors } from "./data/projects";

const Url = () => <div data-testid="url">{useLocation().pathname}</div>;

const at = (...entries) => render(
    <MemoryRouter initialEntries={entries}>
        <AppRoutes />
        <Url />
    </MemoryRouter>
);

const url = () => screen.getByTestId("url").textContent;
const card = (title) => screen.getByRole("link", { name: title }).closest(".card");

test("a click on a card opens the write-up over the work grid", () => {
    at("/work");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(card("Raft Wars"));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector("h1")).toHaveTextContent("Raft Wars");
    // The grid is still mounted behind it, which is the point of the popup.
    expect(screen.getByRole("heading", { level: 1, name: "Projects" })).toBeInTheDocument();
    // And the project has its own address, so it can still be shared.
    expect(url()).toBe("/work/raft-wars");
});

test("closing the popup goes back to the grid", () => {
    at("/work");
    fireEvent.click(card("Raft Wars"));

    fireEvent.keyDown(document, { key: "Escape" });

    expect(url()).toBe("/work");
    expect(screen.getByRole("heading", { level: 1, name: "Projects" })).toBeInTheDocument();
});

// Each card has to open its own project, not whichever one rendered first.
test("each card opens its own project", () => {
    at("/work");

    fireEvent.click(card("UCLA Dining"));
    expect(screen.getByRole("dialog").querySelector("h1")).toHaveTextContent("UCLA Dining");
    expect(url()).toBe("/work/ucla-dining");
});

describe("stepping between write-ups in the popup", () => {
    const step = (direction, project) =>
        screen.getByRole("link", { name: `${direction} project: ${project.title}` });

    test("the next link swaps the popup's contents without leaving the grid", () => {
        at("/work");
        fireEvent.click(card("Raft Wars"));
        const { next } = projectNeighbors("raft-wars");

        fireEvent.click(step("Next", next));

        expect(screen.getByRole("dialog").querySelector("h1")).toHaveTextContent(next.title);
        expect(url()).toBe(`/work/${next.slug}`);
        // Still a popup over the grid, not the standalone page.
        expect(screen.getByRole("heading", { level: 1, name: "Projects" })).toBeInTheDocument();
    });

    // The close button is navigate(-1), so each step has to replace its history
    // entry. Pushing instead would make closing walk back project by project.
    test("closing after several steps still lands on the grid", () => {
        at("/work");
        fireEvent.click(card("Raft Wars"));

        let slug = "raft-wars";
        for (let i = 0; i < 3; i += 1) {
            const { next } = projectNeighbors(slug);
            fireEvent.click(step("Next", next));
            slug = next.slug;
        }
        expect(url()).toBe(`/work/${slug}`);

        fireEvent.keyDown(document, { key: "Escape" });

        // One step out of the popup, not back through the projects visited.
        expect(url()).toBe("/work");
        expect(document.querySelector(".pm-overlay")).toHaveClass("pm-closing");
    });

    test("the arrow keys step through the set", () => {
        at("/work");
        fireEvent.click(card("Raft Wars"));
        const { previous, next } = projectNeighbors("raft-wars");

        fireEvent.keyDown(document, { key: "ArrowRight" });
        expect(url()).toBe(`/work/${next.slug}`);

        fireEvent.keyDown(document, { key: "ArrowLeft" });
        expect(url()).toBe("/work/raft-wars");

        fireEvent.keyDown(document, { key: "ArrowLeft" });
        expect(url()).toBe(`/work/${previous.slug}`);
    });

    // Cmd/Ctrl+Arrow is the browser's own back and forward.
    test("leaves modified arrow presses to the browser", () => {
        at("/work");
        fireEvent.click(card("Raft Wars"));

        fireEvent.keyDown(document, { key: "ArrowRight", metaKey: true });
        expect(url()).toBe("/work/raft-wars");
    });

    // Nothing is open, so the keys belong to the page.
    test("the arrow keys do nothing on the grid itself", () => {
        at("/work");

        fireEvent.keyDown(document, { key: "ArrowRight" });
        expect(url()).toBe("/work");
    });
});

// A shared link or a refresh has no grid to sit on, so it gets the page.
test("a direct visit renders the standalone page, not the popup", () => {
    at("/work/raft-wars");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Raft Wars" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /All projects/ })).toBeInTheDocument();
});

test("an unknown slug explains itself on the page", () => {
    at("/work/not-a-project");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Project not found" })).toBeInTheDocument();
});
