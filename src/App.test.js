import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";

import { AppRoutes } from "./App";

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
