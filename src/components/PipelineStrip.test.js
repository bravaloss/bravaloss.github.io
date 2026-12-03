import { render, screen } from "@testing-library/react";
import PipelineStrip from "./PipelineStrip";
import { getProject } from "../data/projects";

const steps = [
    { src: "/frame.jpg", alt: "a frame", label: "iPhone video", caption: "video caption" },
    { src: "/points.jpg", alt: "points", label: "COLMAP", caption: "colmap caption" },
    { scene: "/static/media/p.csplat", view: "up=-z", alt: "live splat", label: "Gaussian splat", caption: "splat caption" },
];

test("renders each step in order with its label and caption", () => {
    const { container } = render(<PipelineStrip steps={steps} />);
    const items = container.querySelectorAll(".pipeline-step");
    expect(items).toHaveLength(3);
    expect(items[0].textContent).toContain("iPhone video");
    expect(items[2].textContent).toContain("splat caption");
    expect(screen.getByText("How it works")).toBeTruthy();
});

test("stills are images and the splat step is a live viewer", () => {
    const { container } = render(<PipelineStrip steps={steps} />);
    expect(container.querySelectorAll(".pipeline-step img")).toHaveLength(2);
    const frame = container.querySelector(".pipeline-step iframe");
    expect(frame.src).toContain("p.csplat");
    expect(frame.title).toBe("live splat");
    expect(frame.src).not.toContain("spin=1"); // holds its framing
    expect(frame.src).toContain("up=-z");
});

test("the splat project's strip goes video -> COLMAP -> splat", () => {
    const steps = getProject("gaussian-splatting").pipeline;
    expect(steps.map((s) => s.label)).toEqual(["iPhone video", "COLMAP", "Gaussian splat"]);
    expect(steps[2].scene).toBeTruthy();
});

test("Rabbit Hole's features are full-width screen recordings, in order", () => {
    const project = getProject("rabbit-hole");
    expect(project.pipeline.map((s) => s.label)).toEqual([
        "Multimedia search", "Extended search", "Auto-organization", "Color palette generation", "Auto-search + auto-label",
    ]);
    const { container } = render(<PipelineStrip steps={project.pipeline} title={project.pipelineTitle} layout={project.pipelineLayout} />);
    expect(container.querySelector("section").className).toContain("pipeline-stacked");
    expect(screen.getByText(project.pipelineTitle)).toBeTruthy();
    const videos = container.querySelectorAll(".pipeline-frame video");
    expect(videos).toHaveLength(5);
    videos.forEach((v) => {
        expect(v.muted).toBe(true);
        expect(v.getAttribute("preload")).toBe("metadata");
    });
});
