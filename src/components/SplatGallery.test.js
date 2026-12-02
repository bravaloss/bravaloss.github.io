import { render, screen, fireEvent } from "@testing-library/react";
import SplatGallery, { splatEmbed } from "./SplatGallery";
import { getProject, projectMedia } from "../data/projects";

const scenes = [
    { scene: "/static/media/a.csplat", view: "up=-z", caption: "my dog olly :)" },
    { scene: "/static/media/a.csplat", view: "up=-z", caption: "popmart killjoy figure" },
    { scene: "/static/media/b.csplat", caption: "third" },
];

const frame = (container) => container.querySelector("iframe");

test("builds a viewer URL with the scene, embed flags and view", () => {
    const url = splatEmbed("/static/media/a.csplat", "up=-z&cam=1,2,3,4,5,6");
    expect(url).toContain("/splat/index.html?url=%2Fstatic%2Fmedia%2Fa.csplat");
    expect(url).toContain("embed=1&spin=1&up=-z&cam=1,2,3,4,5,6");
    expect(splatEmbed("/x.csplat")).not.toMatch(/&$/);
});

test("shows one scene at a time with its caption", () => {
    const { container } = render(<SplatGallery scenes={scenes} />);
    expect(container.querySelectorAll("iframe")).toHaveLength(1);
    expect(screen.getByText("my dog olly :)")).toBeTruthy();
    expect(screen.queryByText("popmart killjoy figure")).toBeNull();
});

test("arrows and dots switch scenes and wrap around", () => {
    const { container } = render(<SplatGallery scenes={scenes} />);
    const first = frame(container);

    fireEvent.click(screen.getByLabelText("Next scene"));
    expect(screen.getByText("popmart killjoy figure")).toBeTruthy();
    // Same file as slide 1, but it must be a fresh viewer, not the old one.
    expect(frame(container)).not.toBe(first);

    fireEvent.click(screen.getByLabelText("Previous scene"));
    fireEvent.click(screen.getByLabelText("Previous scene"));
    expect(screen.getByText("third")).toBeTruthy();
    expect(frame(container).src).toContain("b.csplat");

    fireEvent.click(screen.getByLabelText("Show my dog olly :)"));
    expect(screen.getByText("my dog olly :)")).toBeTruthy();
});

test("a single scene has no controls", () => {
    render(<SplatGallery scenes={[scenes[0]]} />);
    expect(screen.queryByLabelText("Next scene")).toBeNull();
    expect(screen.queryByLabelText(/^Show /)).toBeNull();
});

test("the splat project's detail media is the gallery", () => {
    const project = getProject("gaussian-splatting");
    const media = projectMedia(project);
    expect(media[0].kind).toBe("splats");
    expect(media[0].scenes).toBe(project.splats);
});

test("hideCaption keeps the caption out of the gallery", () => {
    render(<SplatGallery scenes={[scenes[0]]} hideCaption />);
    expect(screen.queryByText("my dog olly :)")).toBeNull();
});

test("spin: off, default idle, or a custom idle before the orbit resumes", () => {
    expect(splatEmbed("/a.csplat", "", false)).not.toContain("spin=");
    expect(splatEmbed("/a.csplat")).toContain("&spin=1");
    expect(splatEmbed("/a.csplat")).not.toContain("idle=");
    expect(splatEmbed("/a.csplat", "", 25)).toContain("&spin=1&idle=25");
});
