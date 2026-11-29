import fs from "fs";
import path from "path";

const css = fs.readFileSync(path.join(__dirname, "styles.css"), "utf8");

// The `*` reset assigns `background-color: var(--bg)` to every element, which
// silently turns inline SVG icons into solid page-coloured squares. This bit
// the album art, the preview play button and the volume dock before the
// blanket `svg` rule was added; without it each new icon needs its own patch.
test("the universal reset still paints backgrounds", () => {
    const reset = css.slice(css.indexOf("* {"), css.indexOf("}", css.indexOf("* {")));
    expect(reset).toContain("background-color: var(--bg)");
});

// An exit animation written as `<entranceName> ... reverse` never plays. The
// entrance has already finished, and changing animation-direction does not
// restart it — the browser just re-evaluates the fill, so the element snaps
// straight to its hidden state. Every exit needs its own @keyframes.
test("no exit animation replays an entrance in reverse", () => {
    const offenders = css
        .split("\n")
        .filter((line) => line.includes("animation:") && line.includes("reverse"));
    expect(offenders).toEqual([]);
});

test("every animation referenced is actually defined", () => {
    const defined = new Set(
        Array.from(css.matchAll(/@keyframes\s+([\w-]+)/g)).map((m) => m[1])
    );
    const used = Array.from(css.matchAll(/animation:\s*([\w-]+)/g))
        .map((m) => m[1])
        .filter((name) => name !== "none");

    expect([...new Set(used)].filter((name) => !defined.has(name))).toEqual([]);
});

test("a global svg rule clears it for every icon", () => {
    const at = css.search(/^svg \{/m);
    expect(at).toBeGreaterThan(-1);
    const rule = css.slice(at, css.indexOf("}", at));

    expect(rule).toContain("background-color: transparent");
    // Every icon draws with fill/stroke="currentColor", so without this the
    // reset's colour wins over the colour the icon's button sets — which is
    // only obvious in light theme, where --text-secondary is dark.
    expect(rule).toContain("color: inherit");

    // It has to come after the reset to win the same-specificity tie.
    expect(at).toBeGreaterThan(css.indexOf("* {"));
});

// Each icon is painted by its parent control, so that parent must state a
// colour; otherwise `color: inherit` walks up to the reset's default.
test("every control holding an icon sets its own colour", () => {
    const owners = [
        ".np-volume-dock",
        ".np-dock-pause",
        ".np-play",
        ".cw-close",
        ".pm-close",
        ".theme-switch button",
    ];
    owners.forEach((selector) => {
        const at = css.indexOf(`${selector} {`);
        expect(at).toBeGreaterThan(-1);
        expect(css.slice(at, css.indexOf("}", at))).toMatch(/^\s+color:/m);
    });
});

// The system-dark theme repeats the dark theme's variables by hand (CSS can't
// share one block between a [data-theme] selector and a media query). A
// variable added to one block but not the other makes system mode fall back
// to the light value — that's how the mobile menu rendered beige on a dark
// page. Keep the two blocks in lockstep.
test("system-dark defines exactly the same variables as explicit dark", () => {
    const blockAfter = (marker) => {
        const start = css.indexOf("{", css.indexOf(marker)) + 1;
        return css.slice(start, css.indexOf("}", start));
    };
    const declarations = (block) => Object.fromEntries(
        Array.from(block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g), ([, name, value]) => [name, value.trim()])
    );

    const dark = declarations(blockAfter(':root[data-theme="dark"] {'));
    const systemDark = declarations(blockAfter('@media (prefers-color-scheme: dark) {\n    :root[data-theme="system"]'));

    expect(Object.keys(dark).length).toBeGreaterThan(10);
    expect(systemDark).toEqual(dark);
});

// `h1 { margin-top: 10% }` is a percentage, so it resolves against the
// container's WIDTH, not its height. In the 1200px-wide popup panel that is
// ~120px of blank space above the title, growing with every screen size. The
// popup owns its own top spacing and has to cancel it.
test("the popup's title cancels the global percentage margin", () => {
    const at = css.indexOf(".pm-scroll .project-detail h1 {");
    expect(at).toBeGreaterThan(-1);
    expect(css.slice(at, css.indexOf("}", at))).toMatch(/margin-top:\s*0;/);
});
