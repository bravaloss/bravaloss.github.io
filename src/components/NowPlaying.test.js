import "@testing-library/jest-dom";
import { act, render, screen, waitFor } from "@testing-library/react";

// NowPlaying reads this at module load, so it must be set before the require
// below (ES imports are hoisted, so this file can't use `import` for it).
process.env.REACT_APP_LISTENBRAINZ_USER = "testuser";

const NowPlaying = require("./NowPlaying").default;
const { PreviewPlayerProvider } = require("./PreviewPlayer");

const renderWithPlayer = (ui) => render(ui, { wrapper: PreviewPlayerProvider });

const SPOTIFY_URL = "https://open.spotify.com/track/abc";

// A ListenBrainz listen. `meta` overrides fields of track_metadata.
const listenFixture = (overrides = {}, meta = {}) => ({
    listened_at: 1700000000,
    track_metadata: {
        track_name: "Nobody",
        artist_name: "Mitski",
        release_name: "Be the Cowboy",
        additional_info: { origin_url: SPOTIFY_URL },
        mbid_mapping: { caa_release_mbid: "rel-1", caa_id: 42 },
        ...meta,
    },
    ...overrides,
});

const payload = (listens) => ({ payload: { count: listens.length, listens } });

// Route the two ListenBrainz endpoints and iTunes to separate bodies.
const mockListens = ({
    playing = null,
    recent = null,
    itunes = {}, // no `results`, so the iTunes hook stays idle
    ok = true,
} = {}) => {
    global.fetch = jest.fn((url) => {
        let body;
        if (url.startsWith("https://itunes.apple.com/")) {
            body = itunes;
        } else if (url.endsWith("/playing-now")) {
            body = payload(playing ? [playing] : []);
        } else {
            body = payload(recent ? [recent] : []);
        }
        return Promise.resolve({ ok, status: ok ? 200 : 500, json: () => Promise.resolve(body) });
    });
};

const fetchedUrls = () => global.fetch.mock.calls.map((c) => c[0]);

// Let the fetch promise chain settle. The widget renders nothing on the error
// and empty paths, so there's no DOM change to wait on there.
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

afterEach(() => {
    delete global.fetch;
    jest.restoreAllMocks();
});

test("asks ListenBrainz for the user's playing-now and latest listen", async () => {
    mockListens({ recent: listenFixture() });
    render(<NowPlaying />);

    await flush();
    const urls = fetchedUrls();
    expect(urls).toContain("https://api.listenbrainz.org/1/user/testuser/playing-now");
    expect(urls).toContain("https://api.listenbrainz.org/1/user/testuser/listens?count=1");
});

test("shows a live visualizer while a track is now playing", async () => {
    // Playing-now listens carry no timestamp and usually no release match.
    const live = listenFixture({ listened_at: undefined }, { mbid_mapping: undefined });
    mockListens({ playing: live, recent: listenFixture({}, { track_name: "Older" }) });
    const { container } = render(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    expect(screen.getByText("Mitski")).toBeInTheDocument();
    expect(screen.getByText("Be the Cowboy")).toBeInTheDocument();
    expect(screen.getByText("NOW PLAYING")).toBeInTheDocument();
    expect(screen.queryByText("Older")).not.toBeInTheDocument();
    // The visualizer only renders on the live branch: 32 columns of 4 dots.
    expect(container.querySelectorAll(".np-vis-col")).toHaveLength(32);
    expect(container.querySelectorAll(".np-vis-dot")).toHaveLength(128);
    expect(screen.getByRole("link")).toHaveAttribute("href", SPOTIFY_URL);
});

test("uses Cover Art Archive art when the listen is matched to a release", async () => {
    mockListens({ recent: listenFixture() });
    render(<NowPlaying />);

    expect(await screen.findByRole("img")).toHaveAttribute(
        "src",
        "https://coverartarchive.org/release/rel-1/42-500.jpg"
    );
});

test("falls back to iTunes artwork, upsized, for unmatched listens", async () => {
    mockListens({
        recent: listenFixture({}, { mbid_mapping: undefined }),
        itunes: itunesResult({ artworkUrl100: "https://is1-ssl.mzstatic.com/image/thumb/x/cover.jpg/100x100bb.jpg" }),
    });
    render(<NowPlaying />);

    expect(await screen.findByRole("img")).toHaveAttribute(
        "src",
        "https://is1-ssl.mzstatic.com/image/thumb/x/cover.jpg/600x600bb.jpg"
    );
});

test("shows no artwork when neither source has any", async () => {
    mockListens({ recent: listenFixture({}, { mbid_mapping: undefined }) });
    render(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    await flush();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
});

test("links to the ListenBrainz profile when a listen has no track link", async () => {
    mockListens({ recent: listenFixture({}, { additional_info: {}, mbid_mapping: undefined }) });
    render(<NowPlaying />);

    expect(await screen.findByRole("link")).toHaveAttribute("href", "https://listenbrainz.org/user/testuser/");
});

test("falls back to a relative last-played time when nothing is playing", async () => {
    const fiveMinutesAgo = Math.floor(Date.now() / 1000) - 300;
    mockListens({ recent: listenFixture({ listened_at: fiveMinutesAgo }) });
    const { container } = render(<NowPlaying />);

    expect(await screen.findByText("LAST PLAYED • 5m ago")).toBeInTheDocument();
    expect(container.querySelector(".np-visualizer")).not.toBeInTheDocument();
});

test("reports coarser units for older listens, matching the reference widget", async () => {
    const fortyDaysAgo = Math.floor(Date.now() / 1000) - 40 * 86400;
    mockListens({ recent: listenFixture({ listened_at: fortyDaysAgo }) });
    render(<NowPlaying />);

    expect(await screen.findByText("LAST PLAYED • 1mo ago")).toBeInTheDocument();
});

test("holds its fade until the intro sequence reaches it", async () => {
    mockListens({ recent: listenFixture() });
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
    mockListens({ recent: listenFixture() });
    const { container } = render(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    expect(parseFloat(container.querySelector(".np-card").style.animationDelay)).toBe(0);
});

test("falls back to the plain card until a dominant colour resolves", async () => {
    // jsdom never fires the probe image's load event, so ColorThief never runs.
    mockListens({ recent: listenFixture() });
    const { container } = render(<NowPlaying />);

    expect(await screen.findByText("Nobody")).toBeInTheDocument();
    const card = container.querySelector(".np-card");
    expect(card).toHaveClass("np-card-plain");
    // No swatch yet, so the card must not carry an inline background.
    expect(card.style.background).toBe("");
});

test("renders nothing when ListenBrainz returns an error", async () => {
    mockListens({ recent: listenFixture(), ok: false });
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

test("renders nothing when the user has no listens yet", async () => {
    mockListens();
    const { container } = render(<NowPlaying />);

    await flush();
    expect(global.fetch).toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
});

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
    mockListens({ recent: listenFixture(), itunes: itunesResult() });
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

    mockListens({ recent: listenFixture(), itunes: itunesResult() });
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
    mockListens({ recent: listenFixture(), itunes: itunesResult({ artistName: "Someone Else" }) });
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

    mockListens({ recent: listenFixture(), itunes: itunesResult() });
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

    mockListens({ recent: listenFixture(), itunes: itunesResult() });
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
