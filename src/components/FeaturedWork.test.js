import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FeaturedWork, { FEATURED } from "./FeaturedWork";
import { getProject } from "../data/projects";

const setup = () => render(<MemoryRouter><FeaturedWork /></MemoryRouter>);

test("every featured slug is a real project", () => {
    FEATURED.forEach(({ slug }) => expect(getProject(slug)).toBeTruthy());
});

test("lists the featured projects in order, with a write-up link each", () => {
    const { container } = setup();
    const titles = [...container.querySelectorAll(".featured-title")].map((h) => h.textContent);
    expect(titles).toEqual(FEATURED.map(({ slug }) => getProject(slug).title));
    const writeUps = [...container.querySelectorAll(".featured-cta")];
    expect(writeUps.map((a) => a.getAttribute("href"))).toEqual(FEATURED.map(({ slug }) => `/work/${slug}`));
});

test("the splat project shows its live viewer, Rabbit Hole its preview clip", () => {
    const { container } = setup();
    const viewer = container.querySelector(".featured-media iframe");
    expect(viewer).toBeTruthy();
    expect(viewer.src).not.toContain("spin=1"); // still until the visitor moves it
    const clip = container.querySelector(".featured-media video.featured-image");
    expect(clip).toBeTruthy();
    expect(clip.muted).toBe(true);
    expect(clip.loop).toBe(false); // replays a few times, then rests on its last frame
});
