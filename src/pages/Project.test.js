import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import Project from "./Project";
import CardList from "../components/CardList";
import { PROJECTS, projectMedia } from "../data/projects";

// jsdom has no layout, so its scrollTo only logs "Not implemented".
beforeEach(() => {
    window.scrollTo = jest.fn();
});

const renderAt = (slug) => render(
    <MemoryRouter initialEntries={[`/work/${slug}`]}>
        <Routes>
            <Route path="/work/:slug" element={<Project />} />
        </Routes>
    </MemoryRouter>
);

test("renders the project named by the slug", () => {
    renderAt("raft-wars");

    expect(screen.getByRole("heading", { level: 1, name: "Raft Wars" })).toBeInTheDocument();
    expect(screen.getByText(/3D artillery game/)).toBeInTheDocument();
});

// The tab title is the only per-route label a browser history entry gets.
test("titles the tab after the project and restores it on leaving", () => {
    const { unmount } = renderAt("raft-wars");
    expect(document.title).toBe("Raft Wars — Benjamin Avalos");

    unmount();
    expect(document.title).toBe("Benjamin Avalos");
});

test("lists each tool as its own tag", () => {
    renderAt("raft-wars");

    const tools = screen.getByRole("list", { name: "Tools used" });
    expect(Array.from(tools.children, (li) => li.textContent))
        .toEqual(["JavaScript", "Three.js", "GLSL", "WebGL"]);
});

// The primary link and the extra ones are separate fields on the project, and
// both have to reach the page.
test("shows the primary link alongside the extra ones", () => {
    renderAt("camera-pose-estimation");

    expect(screen.getByRole("link", { name: /GitHub/ }))
        .toHaveAttribute("href", "https://github.com/katieyungchung/CS163-Projects-2025Fall");
    expect(screen.getByRole("link", { name: /Report/ }))
        .toHaveAttribute("href", expect.stringContaining("team28-camera-pose-estimation"));
});

test("renders every flattened media item in the gallery", () => {
    const { container } = renderAt("camera-pose-estimation");

    // Four images, one of which ships a dark variant as a second <img>.
    expect(container.querySelectorAll(".project-gallery img")).toHaveLength(5);
});

test("frames an embedded video instead of treating it as an image", () => {
    const { container } = renderAt("cabinet-door-manipulation");

    expect(container.querySelectorAll(".project-media-video iframe")).toHaveLength(1);
    expect(container.querySelectorAll(".project-gallery img")).toHaveLength(1);
});

// Gallery images are below the fold by definition, and the project GIFs are
// several megabytes each.
test("defers gallery images", () => {
    const { container } = renderAt("wordle-solver");

    container.querySelectorAll(".project-gallery img").forEach((img) => {
        expect(img).toHaveAttribute("loading", "lazy");
    });
});

// /work/:slug matches anything, so the page itself owns the not-found state.
test("explains an unknown slug instead of rendering blank", () => {
    renderAt("not-a-project");

    expect(screen.getByRole("heading", { level: 1, name: "Project not found" })).toBeInTheDocument();
    expect(screen.getByText(/not-a-project/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /All projects/ })).toHaveAttribute("href", "/work");
});

test("every card on the work page links to its detail route", () => {
    render(<MemoryRouter><CardList /></MemoryRouter>);

    PROJECTS.forEach((project) => {
        const links = screen.getAllByRole("link", { name: project.title });
        expect(links.length).toBeGreaterThan(0);
        expect(links[0]).toHaveAttribute("href", `/work/${project.slug}`);
    });
});

// The order of PROJECTS is the order shown on /work, and it is deliberate
// (most recent work first), so the page must not re-sort or reverse it.
test("renders cards in the order the data lists them", () => {
    const { container } = render(<MemoryRouter><CardList /></MemoryRouter>);

    const rendered = Array.from(
        container.querySelectorAll(".card .card-title-detail"),
        (link) => link.textContent
    );
    expect(rendered).toEqual(PROJECTS.map((project) => project.title));
});

// Guards the data/page contract: a new project with an unhandled media shape
// would render an empty gallery rather than failing anywhere visible.
test("renders a gallery for every project", () => {
    PROJECTS.forEach((project) => {
        const { container, unmount } = renderAt(project.slug);
        const expected = projectMedia(project);
        expect(container.querySelectorAll(".project-gallery > .project-media"))
            .toHaveLength(expected.length);
        unmount();
    });
});
