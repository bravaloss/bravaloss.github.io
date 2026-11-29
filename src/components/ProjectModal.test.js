import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import ProjectModal from "./ProjectModal";
import { getProject } from "../data/projects";

const project = getProject("raft-wars");
const noop = () => {};

// The popup's previous/next links are router links, so it needs a router
// around it even in the tests that only exercise the frame.
const wrap = (ui) => <MemoryRouter initialEntries={["/work/raft-wars"]}>{ui}</MemoryRouter>;
const renderModal = (ui) => render(wrap(ui));

test("renders nothing while closed", () => {
    const { container } = renderModal(<ProjectModal project={null} open={false} onClose={noop} />);
    expect(container).toBeEmptyDOMElement();
});

test("shows the project's write-up in a labelled dialog", () => {
    renderModal(<ProjectModal project={project} open={true} onClose={noop} />);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    // The same heading the standalone page renders, via ProjectDetail.
    expect(screen.getByRole("heading", { level: 1, name: "Raft Wars" })).toBeInTheDocument();
    expect(screen.getByText(/3D artillery game/)).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Tools used" })).toBeInTheDocument();
    expect(dialog.querySelectorAll(".project-gallery .project-media")).toHaveLength(4);
});

test("closes on the close button", () => {
    const onClose = jest.fn();
    renderModal(<ProjectModal project={project} open={true} onClose={onClose} />);

    fireEvent.click(screen.getByLabelText("Close Raft Wars"));
    expect(onClose).toHaveBeenCalled();
});

test("closes on Escape", () => {
    const onClose = jest.fn();
    renderModal(<ProjectModal project={project} open={true} onClose={onClose} />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
});

// Clicking the dimmed area closes; clicking the write-up itself must not, or
// selecting text and following links inside would dismiss it.
test("closes on the backdrop but not on the panel", () => {
    const onClose = jest.fn();
    const { container } = renderModal(<ProjectModal project={project} open={true} onClose={onClose} />);

    fireEvent.click(container.querySelector(".pm-panel"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(container.querySelector(".pm-overlay"));
    expect(onClose).toHaveBeenCalledTimes(1);
});

test("stops the page behind it from scrolling, and restores it after", () => {
    document.body.style.overflow = "visible";
    const { rerender } = renderModal(<ProjectModal project={project} open={true} onClose={noop} />);

    expect(document.body.style.overflow).toBe("hidden");

    rerender(wrap(<ProjectModal project={project} open={false} onClose={noop} />));
    expect(document.body.style.overflow).toBe("visible");
});

test("returns focus to whatever opened it", () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();

    const { rerender } = renderModal(<ProjectModal project={project} open={true} onClose={noop} />);
    expect(screen.getByLabelText("Close Raft Wars")).toHaveFocus();

    rerender(wrap(<ProjectModal project={project} open={false} onClose={noop} />));
    expect(opener).toHaveFocus();
    opener.remove();
});

// Closing navigates away, which takes the project with it. The popup has to
// keep drawing the old one until the exit animation is done.
test("keeps the write-up on screen through the exit animation", () => {
    jest.useFakeTimers();
    const { rerender, container } = renderModal(
        <ProjectModal project={project} open={true} onClose={noop} />
    );

    rerender(wrap(<ProjectModal project={null} open={false} onClose={noop} />));

    expect(container.querySelector(".pm-overlay")).toHaveClass("pm-closing");
    expect(screen.getByRole("heading", { level: 1, name: "Raft Wars" })).toBeInTheDocument();

    act(() => { jest.advanceTimersByTime(250); });
    expect(container.querySelector(".pm-overlay")).toBeNull();
    jest.useRealTimers();
});
