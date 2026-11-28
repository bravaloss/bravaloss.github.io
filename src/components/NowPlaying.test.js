import "@testing-library/jest-dom";
import { act, render, screen, waitFor } from "@testing-library/react";

// NowPlaying reads these at module load, so they must be set before the require
// below (ES imports are hoisted, so this file can't use `import` for it).
process.env.REACT_APP_LASTFM_API_KEY = "test-key";
process.env.REACT_APP_LASTFM_USER = "testuser";

const NowPlaying = require("./NowPlaying").default;
const { PreviewPlayerProvider } = require("./PreviewPlayer");

const renderWithPlayer = (ui) => render(ui, { wrapper: PreviewPlayerProvider });

const PLACEHOLDER = "https://lastfm.freetls.fastly.net/i/u/300x300/2a96cbd8b46e442fc41c2b86b821562f.png";

const artwork = (base) => [
    { size: "small", "#text": `${base}/34s/art.png` },
    { size: "medium", "#text": `${base}/64s/art.png` },
    { size: "large", "#text": `${base}/174s/art.png` },
    { size: "extralarge", "#text": `${base}/300x300/art.png` },
];

const trackFixture = (overrides = {}) => ({
    artist: { mbid: "", "#text": "Mitski" },
    streamable: "0",
    image: artwork("https://lastfm.freetls.fastly.net/i/u"),
    mbid: "",
    album: { mbid: "", "#text": "Be the Cowboy" },
    name: "Nobody",
    url: "https://www.last.fm/music/Mitski/_/Nobody",
    ...overrides,
});

const response = (track) => ({
    recenttracks: {
        track: [track],
        "@attr": { user: "testuser", totalPages: "10", page: "1", perPage: "1", total: "10" },
    },
});

const mockFetch = (body, ok = true) => {
    global.fetch = jest.fn(() => Promise.resolve({ ok, json: () => Promise.resolve(body) }));
};

// Let the fetch promise chain settle. The widget renders nothing on the error
// and empty paths, so there's no DOM change to wait on there.
const flush = () => act(async () => { await Promise.resolve(); });

afterEach(() => {
    delete global.fetch;
    jest.restoreAllMocks();
});

test("requests the signed-in user's recent tracks", async () => {
    mockFetch(response(trackFixture({ date: { uts: "1700000000", "#text": "" } })));
    render(<NowPlaying />);

    await flush();
    expect(global.fetch).toHaveBeenCalled();
    const url = global.fetch.mock.calls[0][0];
    expect(url).toContain("method=user.getrecenttracks");
    expect(url).toContain("user=testuser");
    expect(url).toContain("api_key=test-key");
    expect(url).toContain("format=json");
});

test("shows a live visualizer while a track is now playing", async () => {
    mockFetch(response(trackFixture({ "@attr": { nowplaying: "true" } })));
    const { container } = render(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    expect(screen.getByText("Mitski")).toBeInTheDocument();
    expect(screen.getByText("Be the Cowboy")).toBeInTheDocument();
    expect(screen.getByText("NOW PLAYING")).toBeInTheDocument();
    // The visualizer only renders on the live branch: 32 columns of 4 dots.
    expect(container.querySelectorAll(".np-vis-col")).toHaveLength(32);
    expect(container.querySelectorAll(".np-vis-dot")).toHaveLength(128);
    expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        "https://lastfm.freetls.fastly.net/i/u/300x300/art.png"
    );
    expect(screen.getByRole("link")).toHaveAttribute(
        "href",
        "https://www.last.fm/music/Mitski/_/Nobody"
    );
});

test("falls back to a relative last-played time when nothing is playing", async () => {
    const fiveMinutesAgo = String(Math.floor(Date.now() / 1000) - 300);
    mockFetch(response(trackFixture({ date: { uts: fiveMinutesAgo, "#text": "" } })));
    const { container } = render(<NowPlaying />);

    expect(await screen.findByText("LAST PLAYED • 5m ago")).toBeInTheDocument();
    expect(container.querySelector(".np-visualizer")).not.toBeInTheDocument();
});

test("reports coarser units for older scrobbles, matching the reference widget", async () => {
    const fortyDaysAgo = String(Math.floor(Date.now() / 1000) - 40 * 86400);
    mockFetch(response(trackFixture({ date: { uts: fortyDaysAgo, "#text": "" } })));
    render(<NowPlaying />);

    expect(await screen.findByText("LAST PLAYED • 1mo ago")).toBeInTheDocument();
});

test("holds its fade until the intro sequence reaches it", async () => {
    mockFetch(response(trackFixture({ date: { uts: "1700000000", "#text": "" } })));
    const { container } = render(<NowPlaying introDelay={4500} />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    const card = container.querySelector(".np-card");
    // Counted from page load, not mount, so it's whatever is left of the 4.5s.
    const delay = parseFloat(card.style.animationDelay);
    expect(delay).toBeGreaterThan(0);
    expect(delay).toBeLessThanOrEqual(4500);
    expect(card).toHaveClass("fadein");
});

test("fades in immediately when there is no intro to wait for", async () => {
    mockFetch(response(trackFixture({ date: { uts: "1700000000", "#text": "" } })));
    const { container } = render(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    expect(parseFloat(container.querySelector(".np-card").style.animationDelay)).toBe(0);
});

test("falls back to the plain card until a dominant colour resolves", async () => {
    // jsdom never fires the probe image's load event, so ColorThief never runs.
    mockFetch(response(trackFixture({ date: { uts: "1700000000", "#text": "" } })));
    const { container } = render(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    const card = container.querySelector(".np-card");
    expect(card).toHaveClass("np-card-plain");
    // No swatch yet, so the card must not carry an inline background.
    expect(card.style.background).toBe("");
});

test("ignores Last.fm's missing-artwork placeholder", async () => {
    mockFetch(response(trackFixture({
        image: [{ size: "extralarge", "#text": PLACEHOLDER }],
        date: { uts: "1700000000", "#text": "" },
    })));
    render(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
});

test("renders nothing when Last.fm returns an error body", async () => {
    // Last.fm reports errors like this with a 200 status.
    mockFetch({ error: 6, message: "User not found" });
    const { container } = render(<NowPlaying />);

    await flush();
    expect(global.fetch).toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
});

// The album art sits inside .home-page, so `.home-page img` (the landing
// photo's rule, which sets height: 28vw) also matches it. If the artwork rule
// ever loses that specificity fight the thumbnail renders hugely zoomed inside
// its overflow-hidden panel. Jest mocks CSS, so assert the invariant directly.
test("artwork sizing outranks the landing photo's img rule", () => {
    const fs = require("fs");
    const path = require("path");
    const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");

    // [classes, elements] — ids aren't used anywhere in this stylesheet.
    const specificity = (selector) => [
        (selector.match(/\./g) || []).length,
        (selector.match(/(^|[\s>+~])[a-z]+/g) || []).length,
    ];
    const outranks = (a, b) => (a[0] !== b[0] ? a[0] > b[0] : a[1] > b[1]);

    const artRule = specificity(".np-art-panel .np-art");
    expect(css).toContain(".np-art-panel .np-art {");
    expect(outranks(artRule, specificity(".home-page img"))).toBe(true);

    // The wrapper rules must stay direct-child so they skip the nested artwork.
    expect(css).toContain(".home-page .home-photo > img {");
    expect(css).not.toMatch(/\.home-page \.home-photo img \{/);
});

test("renders nothing when the user has never scrobbled", async () => {
    mockFetch({ recenttracks: { track: [], "@attr": { user: "testuser", total: "0" } } });
    const { container } = render(<NowPlaying />);

    await flush();
    expect(global.fetch).toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
});

// Route Last.fm and iTunes requests to separate bodies.
const mockFetchByHost = (lastfmBody, itunesBody) => {
    global.fetch = jest.fn((url) => Promise.resolve({
        ok: true,
        json: () => Promise.resolve(url.startsWith("https://itunes.apple.com/") ? itunesBody : lastfmBody),
    }));
};

const itunesResult = (overrides = {}) => ({
    resultCount: 1,
    results: [{
        artistName: "Mitski",
        trackName: "Nobody",
        previewUrl: "https://audio-ssl.itunes.apple.com/preview.m4a",
        ...overrides,
    }],
});

test("offers a preview button when iTunes has a matching clip", async () => {
    mockFetchByHost(response(trackFixture({ date: { uts: "1700000000", "#text": "" } })), itunesResult());
    renderWithPlayer(<NowPlaying />);

    const button = await screen.findByRole("button", { name: /play 30-second preview of nobody/i });
    expect(button).toBeInTheDocument();
    const itunesUrl = global.fetch.mock.calls.map((c) => c[0]).find((u) => u.startsWith("https://itunes.apple.com/"));
    expect(itunesUrl).toContain("term=Mitski+Nobody");
});

test("toggles preview playback", async () => {
    const play = jest.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(function () {
        this.dispatchEvent(new Event("play"));
        return Promise.resolve();
    });
    const pause = jest.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(function () {
        this.dispatchEvent(new Event("pause"));
    });
    jest.spyOn(window.HTMLMediaElement.prototype, "paused", "get").mockImplementation(() => pause.mock.calls.length >= play.mock.calls.length);

    mockFetchByHost(response(trackFixture({ date: { uts: "1700000000", "#text": "" } })), itunesResult());
    renderWithPlayer(<NowPlaying />);

    const button = await screen.findByRole("button", { name: /play 30-second preview/i });
    act(() => { button.click(); });
    expect(play).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", { name: /pause preview/i, pressed: true })).toHaveAttribute("aria-pressed", "true");

    act(() => { screen.getByRole("button", { name: /pause preview/i, pressed: true }).click(); });
    expect(pause).toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: /play 30-second preview/i })).toBeInTheDocument();
});

test("hides the preview button when iTunes only has other artists", async () => {
    mockFetchByHost(
        response(trackFixture({ date: { uts: "1700000000", "#text": "" } })),
        itunesResult({ artistName: "Someone Else" })
    );
    renderWithPlayer(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    await flush();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("shows a volume slider only while the preview plays", async () => {
    const { fireEvent } = require("@testing-library/react");
    let isPaused = true;
    jest.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(function () {
        isPaused = false;
        this.dispatchEvent(new Event("play"));
        return Promise.resolve();
    });
    jest.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(function () {
        isPaused = true;
        this.dispatchEvent(new Event("pause"));
    });
    jest.spyOn(window.HTMLMediaElement.prototype, "paused", "get").mockImplementation(() => isPaused);

    mockFetchByHost(response(trackFixture({ date: { uts: "1700000000", "#text": "" } })), itunesResult());
    renderWithPlayer(<NowPlaying />);

    const button = await screen.findByRole("button", { name: /play 30-second preview/i });
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();

    act(() => { button.click(); });
    const slider = await screen.findByRole("slider", { name: /preview volume/i });
    expect(slider).toHaveValue("0.5");
    // Docked to the viewport corner, not inside the widget card.
    expect(slider.closest(".np-volume-dock")).toBeInTheDocument();
    expect(slider.closest(".np-card")).toBeNull();

    fireEvent.change(slider, { target: { value: "0.2" } });
    expect(screen.getByRole("slider")).toHaveValue("0.2");

    act(() => { screen.getByRole("button", { name: /pause preview/i, pressed: true }).click(); });
    // The dock is held briefly so it can fade out, then unmounts.
    expect(screen.getByRole("slider").closest(".np-volume-dock")).toHaveClass("np-dock-closing");
    await waitFor(() => expect(screen.queryByRole("slider")).not.toBeInTheDocument());
});

test("keeps playing after the widget unmounts, with the dock still in control", async () => {
    let isPaused = true;
    jest.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(function () {
        isPaused = false;
        this.dispatchEvent(new Event("play"));
        return Promise.resolve();
    });
    const pause = jest.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(function () {
        isPaused = true;
        this.dispatchEvent(new Event("pause"));
    });
    jest.spyOn(window.HTMLMediaElement.prototype, "paused", "get").mockImplementation(() => isPaused);

    mockFetchByHost(response(trackFixture({ date: { uts: "1700000000", "#text": "" } })), itunesResult());
    // Stand-in for navigating away: the provider stays, the widget goes.
    const { rerender } = render(<PreviewPlayerProvider><NowPlaying /></PreviewPlayerProvider>);

    const button = await screen.findByRole("button", { name: /play 30-second preview/i });
    act(() => { button.click(); });
    await screen.findByRole("slider", { name: /preview volume/i });

    rerender(<PreviewPlayerProvider><div>About page</div></PreviewPlayerProvider>);
    expect(screen.queryByText("Nobody")).not.toBeInTheDocument();
    expect(pause).not.toHaveBeenCalled();
    expect(screen.getByRole("slider", { name: /preview volume/i })).toBeInTheDocument();

    act(() => { screen.getByRole("button", { name: /pause preview of nobody/i }).click(); });
    expect(pause).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("slider")).not.toBeInTheDocument());
});
