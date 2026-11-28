import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { PreviewPlayerProvider, usePreviewPlayer } from "./PreviewPlayer";

// Minimal stand-in for the widget's play button.
const Trigger = ({ url = "https://example.test/clip.m4a" }) => {
    const player = usePreviewPlayer();
    return (
        <button type="button" onClick={() => player.toggle(url, "Nobody")}>
            toggle
        </button>
    );
};

const renderPlayer = (ui = <Trigger />) =>
    render(<PreviewPlayerProvider>{ui}</PreviewPlayerProvider>);

const dock = () => document.querySelector(".np-volume-dock");

let audioInstances = [];

beforeEach(() => {
    audioInstances = [];
    // jsdom has no media stack, so stand in with something that drives the
    // same play/pause callbacks the provider listens for.
    window.Audio = jest.fn(function FakeAudio(url) {
        this.src = url;
        this.volume = 1;
        this.paused = true;
        this.play = () => {
            this.paused = false;
            if (this.onplay) this.onplay();
            return Promise.resolve();
        };
        this.pause = () => {
            this.paused = true;
            if (this.onpause) this.onpause();
        };
        audioInstances.push(this);
    });
});

afterEach(() => {
    jest.useRealTimers();
    delete window.Audio;
});

test("no dock until something is playing", () => {
    renderPlayer();
    expect(dock()).not.toBeInTheDocument();
});

test("the dock appears when a preview starts", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("toggle"));

    expect(dock()).toBeInTheDocument();
    expect(dock()).not.toHaveClass("np-dock-closing");
    expect(screen.getByLabelText("Preview volume")).toBeInTheDocument();
});

test("pausing fades the dock out before unmounting it", () => {
    jest.useFakeTimers();
    renderPlayer();

    act(() => {
        fireEvent.click(screen.getByText("toggle"));
    });
    expect(dock()).toBeInTheDocument();

    // Pause: still mounted, now flagged for the exit animation.
    act(() => {
        fireEvent.click(screen.getByText("toggle"));
    });
    expect(dock()).toBeInTheDocument();
    expect(dock()).toHaveClass("np-dock-closing");

    act(() => {
        jest.advanceTimersByTime(250);
    });
    expect(dock()).not.toBeInTheDocument();
});

test("resuming mid-fade cancels the exit", () => {
    jest.useFakeTimers();
    renderPlayer();

    act(() => {
        fireEvent.click(screen.getByText("toggle"));
    });
    act(() => {
        fireEvent.click(screen.getByText("toggle"));
    });
    expect(dock()).toHaveClass("np-dock-closing");

    // Play again before the exit timer fires.
    act(() => {
        jest.advanceTimersByTime(100);
        fireEvent.click(screen.getByText("toggle"));
    });
    expect(dock()).not.toHaveClass("np-dock-closing");

    // The cancelled timer must not unmount it later.
    act(() => {
        jest.advanceTimersByTime(500);
    });
    expect(dock()).toBeInTheDocument();
    expect(dock()).not.toHaveClass("np-dock-closing");
});

test("the dock's pause button stops playback", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("toggle"));

    fireEvent.click(screen.getByLabelText(/Pause preview/));
    expect(audioInstances[0].paused).toBe(true);
});

test("volume changes carry to the playing audio element", () => {
    renderPlayer();
    fireEvent.click(screen.getByText("toggle"));

    fireEvent.change(screen.getByLabelText("Preview volume"), { target: { value: "0.25" } });
    expect(audioInstances[0].volume).toBeCloseTo(0.25);
});

test("a chosen volume carries over to the next clip", () => {
    renderPlayer(
        <>
            <Trigger url="https://example.test/one.m4a" />
            <Trigger url="https://example.test/two.m4a" />
        </>
    );
    const [first, second] = screen.getAllByText("toggle");

    fireEvent.click(first);
    fireEvent.change(screen.getByLabelText("Preview volume"), { target: { value: "0.25" } });

    // Switching clips builds a fresh Audio, which should start at 0.25.
    fireEvent.click(second);
    expect(audioInstances).toHaveLength(2);
    expect(audioInstances[1].src).toContain("two.m4a");
    expect(audioInstances[1].volume).toBeCloseTo(0.25);
});

describe("stylesheet", () => {
    const fs = require("fs");
    const path = require("path");
    const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
    const rule = (selector) => {
        const at = css.indexOf(`${selector} {`);
        return at === -1 ? null : css.slice(at, css.indexOf("}", at));
    };

    test("the dock animates in and out", () => {
        expect(rule(".np-volume-dock")).toContain("animation: npVolumeIn 0.2s ease both");
        expect(rule(".np-volume-dock.np-dock-closing")).toContain("animation: npVolumeOut 0.2s ease both");
        expect(css).toContain("@keyframes npVolumeOut");
    });

    // Changing any animation property except the name does not restart a
    // finished animation, so `npVolumeIn ... reverse` never plays: it just
    // re-evaluates the fill and snaps to opacity 0. The exit needs its own name.
    test("the exit uses a separate animation name, not reverse", () => {
        const closing = rule(".np-volume-dock.np-dock-closing");
        expect(closing).not.toContain("reverse");
        expect(closing).not.toContain("npVolumeIn");
    });

    // Without a fill mode the dock snaps back to full opacity for the frames
    // between the animation ending and React unmounting it.
    test("both animations use a fill mode", () => {
        expect(rule(".np-volume-dock")).toMatch(/animation:[^;]*both/);
        expect(rule(".np-volume-dock.np-dock-closing")).toMatch(/animation:[^;]*both/);
    });

    test("a fading dock does not take clicks", () => {
        expect(rule(".np-volume-dock.np-dock-closing")).toContain("pointer-events: none");
    });
});
