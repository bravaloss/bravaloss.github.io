import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";

import Card from "./Card";

const LocationProbe = () => {
    const location = useLocation();
    return (
        <div data-testid="loc" data-background={location.state && location.state.backgroundLocation ? "yes" : "no"}>
            {location.pathname}
        </div>
    );
};

const props = {
    slug: "raft-wars",
    link: "https://github.com/bravaloss/CS-174A-Raft-Wars",
    linkText: "GitHub",
    title: "Raft Wars",
    images: [
        { src: "a.png", alt: "First slide." },
        { src: "b.png", alt: "Second slide." },
    ],
    description: "A 3D artillery game.",
    tools: "JavaScript, Three.js",
};

const setup = (overrides = {}) => render(
    <MemoryRouter initialEntries={["/work"]}>
        <Card {...props} {...overrides} />
        <LocationProbe />
    </MemoryRouter>
);

const at = () => screen.getByTestId("loc");

test("opens the project from a click anywhere on the card body", () => {
    setup();

    fireEvent.click(screen.getByText("A 3D artillery game."));

    expect(at()).toHaveTextContent("/work/raft-wars");
    // The grid stays behind the popup, so the work page is the background.
    expect(at()).toHaveAttribute("data-background", "yes");
});

test("opens it from the tool tags and the card's empty space too", () => {
    const { container } = setup();

    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["JavaScript", "Three.js"]);
    fireEvent.click(screen.getByText("Three.js"));
    expect(at()).toHaveTextContent("/work/raft-wars");

    fireEvent.click(container.querySelector(".card"));
    expect(at()).toHaveTextContent("/work/raft-wars");
});

// The carousel owns its own clicks: its arrows, dots and pause button all sit
// inside the card, and a stray navigation would yank the slide away.
test("leaves the image carousel alone", () => {
    const { container } = setup();

    fireEvent.click(screen.getByLabelText("Next slide"));
    expect(at()).toHaveTextContent("/work");
    expect(at()).toHaveAttribute("data-background", "no");

    fireEvent.click(container.querySelector(".carousel-viewport"));
    expect(at()).toHaveTextContent("/work");

    fireEvent.click(screen.getByLabelText("Pause automatic slideshow"));
    expect(at()).toHaveTextContent("/work");
});

// These go off-site; swallowing them into the popup would strand the visitor.
test("leaves the outbound links alone", () => {
    setup();

    const github = screen.getByRole("link", { name: "GitHub" });
    expect(github).toHaveAttribute("href", props.link);
    fireEvent.click(github);
    expect(at()).toHaveTextContent("/work");
});

// Dragging across the description to copy it ends in a click on the card.
test("does not open while text is selected", () => {
    setup();
    const selection = { toString: () => "A 3D artillery" };
    jest.spyOn(window, "getSelection").mockReturnValue(selection);

    fireEvent.click(screen.getByText("A 3D artillery game."));
    expect(at()).toHaveTextContent("/work");

    window.getSelection.mockRestore();
});

// The title keeps a real href so it can be middle-clicked or opened in a new
// tab, where it lands on the standalone page rather than the popup.
test("the title is a real link to the project", () => {
    setup();

    expect(screen.getByRole("link", { name: "Raft Wars" }))
        .toHaveAttribute("href", "/work/raft-wars");
});

test("a card without a slug is not clickable", () => {
    const { container } = setup({ slug: undefined });

    expect(container.querySelector(".card")).not.toHaveClass("card-clickable");
    fireEvent.click(screen.getByText("A 3D artillery game."));
    expect(at()).toHaveTextContent("/work");
});
