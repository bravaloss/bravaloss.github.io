/**
 * Project data for the Work page and the per-project detail routes.
 *
 * Extracted out of CardList.js so the list is editable without touching a
 * component, matching the pattern in coursework.js.
 *
 * Each entry needs a `slug`: it is the URL at /work/<slug>, so once a project
 * has been shared anywhere the slug has to stay put even if the title changes.
 *
 * `description` is the card blurb and doubles as the detail page's opening
 * paragraph. `details` is optional — an array of longer-form paragraphs shown
 * only on the detail page, for when a project deserves more than the card.
 */

import wordleGui from '../assets/gui2.png';
import wordleLogo from '../assets/Wordle_Logo.svg.webp';
import rabbitHole from '../assets/rabbit_hole.png';
import rabbitPoster from '../assets/poster.png';
import diningDemo from '../assets/demo_gif.gif';
import diningAiAssist from '../assets/ai_assist.png';
import architecture from '../assets/architecture.png';
import raftWars from '../assets/174a.png';
import raftWarsTitle from '../assets/title.png';
import raftWarsPhysics from '../assets/physics.png';
import raftWarsRecording from '../assets/raftwars_recording.webp';
import colmapDemo from '../assets/colmap_demo.gif';
import colmapDemo2 from '../assets/colmap_demo2.gif';
import icp2 from '../assets/icp2.gif';
import barista from '../assets/barista.png';
import baristaDark from '../assets/barista_dark.png';
import bottleScene from '../assets/bottle.csplat';
import killjoyScene from '../assets/killjoy.csplat';
import pochitaScene from '../assets/pochita.csplat';
import pochitaFrame from '../assets/pochita_frame.jpg';
import pochitaColmap from '../assets/pochita_colmap.jpg';

// icp.svg is an Inkscape SVG with namespace tags that break CRA's SVGR loader,
// so it is served as a static file from public/ instead of imported.
// icp_dark.svg is the same diagram with the black arrows recolored white for dark mode.
const icp = `${process.env.PUBLIC_URL}/icp.svg`;
const icpDark = `${process.env.PUBLIC_URL}/icp_dark.svg`;

export const PROJECTS = [
    {
        slug: "rabbit-hole",
        link: "https://github.com/bravaloss/excalidraw",
        linkText: "GitHub",
        title: "Rabbit Hole",
        links: [
            { href: "https://www.figma.com/design/sUyZc3IFrqvRya9qbmkyU5/cs-188---assisting-artists?node-id=46-29&t=4ojJe1FcqVsJhoBN-1", label: "Figma" },
            { href: "https://www.youtube.com/watch?v=Pe0pbvXv4ao", label: "Demo" },
        ],
        images: [
            { src: rabbitHole, alt: "Screenshot of Rabbit Hole." },
            { src: rabbitPoster, alt: "Rabbit Hole project poster." },
        ],
        description: (
            <>
            An artist search assistant that keeps inspiration, research, and ideation on a
            single canvas. Built on top of <a className="card-content" href="https://excalidraw.com/"
            target="_blank" rel="noopener noreferrer">Excalidraw</a>, it lets artists pull references
            through an embedded image search, organize them visually, sketch directly on the board,
            and trace the "rabbit holes" their ideas travel through instead of juggling scattered
            tabs across Pinterest, Instagram, and YouTube. An HCI course project grounded in surveys
            and interviews with 35+ artists.
            </>
        ),
        tools: "TypeScript, React, Excalidraw, Google Search API"
    },
    {
        slug: "gaussian-splatting",
        link: "https://github.com/bravaloss/Video-to-3D-Gaussian-Splat",
        linkText: "GitHub",
        title: "Video to 3D Gaussian Splat",
        // Live 3D scenes, shown one at a time with their caption (SplatGallery.js).
        // `scene` is an imported .csplat from src/assets; `view` is the string the
        // viewer copies when you press C in it (up axis + starting camera).
        // Placeholders: every slide is the bottle until the real captures exist.
        splats: [
            { scene: pochitaScene, view: "up=-0.3677,-0.451,-0.8133&cam=-3.5225,3.212,2.5223,7.7235,-2.7206,0.0606", caption: "pochita and his 3D-printed friends :)" },
            { scene: killjoyScene, view: "up=0.5076,-0.7371,-0.4461&cam=-0.8979,0.6237,1.6892,4.4315,-2.1436,-0.5521", caption: "popmart killjoy figure" },
            // { scene: bottleScene, view: "up=-z", caption: "spicy tamarindo liqueur" },
        ],
        // "How it works" strip on the detail page (PipelineStrip.js): one capture
        // followed from video frame to point cloud to the trained splat.
        pipeline: [
            {
                src: pochitaFrame,
                alt: "Frame 21 of the iPhone video of the Pochita figure.",
                label: "iPhone video",
                caption: "A 45-second walk-around video, split into 225 frames.",
            },
            {
                src: pochitaColmap,
                alt: "COLMAP sparse point cloud of the Pochita figure.",
                label: "COLMAP",
                caption: "Features matched across frames give every camera's position and 28,304 sparse 3D points.",
            },
            {
                scene: pochitaScene,
                view: "up=-0.3677,-0.451,-0.8133&cam=-3.5225,3.212,2.5223,7.7235,-2.7206,0.0606",
                alt: "Interactive Gaussian splat of the Pochita figure.",
                label: "Gaussian splat",
                caption: "Training grows those points into 205,904 Gaussians that look like the photos. Drag it around!",
            },
        ],
        imageAlt: "Interactive 3D Gaussian Splat reconstructed from an iPhone video. Drag to orbit.",
        description: (
            <>
            An end-to-end pipeline that turns a phone video into an interactive, photorealistic
            3D scene. COLMAP recovers camera poses from the video frames, a 3D Gaussian Splatting
            model is trained on them, and the result is compressed ~15x and rendered by a WebGL2
            splat renderer written from scratch: per-splat covariance projection, GPU instancing,
            and a depth sort running in a Web Worker. Drag the scene above to orbit it.
            </>
        ),
        tools: "JavaScript, WebGL2, GLSL, COLMAP, Gaussian Splatting, Web Workers"
    },
    {
        slug: "wordle-solver",
        link: "https://github.com/bravaloss/Wordle-Calculator",
        linkText: "GitHub",
        title: "Wordle Solver",
        images: [
            { src: wordleLogo, alt: "Wordle Solver logo." },
            { src: wordleGui, alt: "Screenshot of the Wordle Solver GUI." },

        ],
        description: (
            <>
            A Python solver that reads your Wordle board on-screen in real time and
            suggests optimal guesses. It captures a screenshot, detects tile colors
            (green/yellow/gray) with computer vision, filters the word list against the
            accumulated constraints, and ranks candidates by positional letter frequency.
            Includes a GUI with a hands-free auto-monitor mode and Retina/high-DPI support.
            </>
        ),
        tools: "Python, OpenCV, PyAutoGUI, NumPy, PyQt5"
    },
    {
        slug: "ucla-dining",
        link: "https://github.com/bravaloss/ucla-dining-app",
        linkText: "GitHub",
        title: "UCLA Dining",
        links: [
            { href: "https://www.youtube.com/watch?v=FXInkTgA32U", label: "Demo" },
        ],
        images: [
            { src: diningDemo, alt: "UCLA Dining app demo." },
            { src: diningAiAssist, alt: "UCLA Dining AI dining assistant chat." },

        ],
        description: (
            <>
            A full-stack Progressive Web App for browsing UCLA dining hall menus, saving favorite
            dishes, and chatting with an AI dining assistant that answers questions and searches the
            menus via OpenAI tool calling. A daily scraper keeps menus current, while favorite-match
            alerts and live notifications are pushed over Server-Sent Events with Redis fan-out across
            replicas. The React frontend and Node/Express backend run on Cloud Firestore, containerized
            and deployed to Google Kubernetes Engine with managed TLS and a GitHub Actions CI/CD pipeline.
            </>
        ),
        tools: "React, Node.js, Express, Firestore, OpenAI API, Redis, Docker, Kubernetes (GKE)"
    },
    {
        slug: "cabinet-door-manipulation",
        link: "https://github.com/bravaloss/cabinet_door_project",
        linkText: "GitHub",
        title: "Cabinet Door Manipulation",
        images: [

            { video: "https://drive.google.com/file/d/1vLa0e5QCIHDddob7dASooVDvOoPPGxYI/preview", alt: "Demo video of the mobile manipulator opening a cabinet door." },
            { src: architecture, alt: "System architecture diagram for the Cabinet Door Manipulation project." },
        ],
        description: (
            <>
            An autonomous control policy for a mobile manipulator performing the OpenCabinet
            task in the <a className="card-content" href="https://robocasa.ai/" target="_blank"
            rel="noopener noreferrer">RoboCasa</a> simulation environment. The agent locates the
            target cabinet in a kitchen and coordinates its mobile base and arm to manipulate the
            handle and open the door. It drives the PandaOmron robot (a 12-DOF system: an Omron
            mobile base plus a 7-DOF arm with a parallel gripper), processing a high-dimensional
            state vector of robot proprioception and end-effector coordinates, and outputs a
            12-dimensional continuous action vector for the base, arm joints, and gripper.
            </>
        ),
        tools: "Python, MuJoCo, RoboCasa, Reinforcement Learning"
    },
    {
        slug: "raft-wars",
        link: "https://github.com/bravaloss/CS-174A-Raft-Wars",
        linkText: "GitHub",
        title: "Raft Wars",
        images: [
            { src: raftWarsTitle, alt: "Screenshot of Raft Wars title screen." },
            { src: raftWars, alt: "Screenshot of Raft Wars level." },
            { src: raftWarsRecording, alt: "Gameplay recording of Raft Wars." },
            { src: raftWarsPhysics, alt: "Hand-drawn diagram of the projectile-motion math used for enemy aiming" },
        ],
        description: (
            <>
            A 3D artillery game built for UCLA's CS 174A graphics course, where two brothers
            battle waves of seafaring enemies by lobbing cannonballs across the ocean. Players
            tune firing angle and power against shifting wind while enemies fire back using
            projectile-motion math to aim. Features custom GLSL water shaders, AABB collision
            detection with momentum-based knockback and bouncing, health bars, raycasted menus,
            and multiple levels.
            </>
        ),
        tools: "JavaScript, Three.js, GLSL, WebGL"
    },
    {
        slug: "brewin-interpreter",
        link: "https://github.com/bravaloss/CS-131",
        linkText: "GitHub",
        title: "Brewin Interpreter",
        links: [
            { href: "https://cs131-barista.fly.dev/", label: "Demo" },
        ],
        imageUrl: barista,
        imageUrlDark: baristaDark,
        imageAlt: "Brewin Interpreter web demo.",
        description: (
            <>
            A tree-walking interpreter for brewin/brewin++/brewin#, a statically typed language, written from
            scratch for UCLA's CS 131 (Programming Languages) and built up incrementally across
            four versions. Running on top of a provided lexer and parser, it implements lexical
            block scoping, first-class functions and function objects, lambdas with closures
            (variable capture by value), pass-by-reference and pass-by-value parameters, static
            type checking, short-circuit boolean operators, and interfaces/objects with fields
            and methods.
            </>
        ),
        tools: "Python"
    },
    {
        slug: "camera-pose-estimation",
        link: "https://github.com/katieyungchung/CS163-Projects-2025Fall",
        linkText: "GitHub",
        title: "Camera Pose Estimation",
        links: [
            { href: "https://ucladeepvision.github.io/CS163-Projects-2025Fall/2025/12/07/team28-camera-pose-estimation.html", label: "Report" },
        ],
        images: [
            {
                row: [
                    { src: colmapDemo, alt: "COLMAP camera pose estimation demo." },
                    { src: colmapDemo2, alt: "Second COLMAP camera pose estimation demo." },
                ],
            },
            {
                column: [
                    { src: icp, srcDark: icpDark, alt: "Diagram of depth-based ICP camera pose estimation." },
                    { src: icp2, alt: "Depth-based ICP camera pose estimation demo." },
                ],
            },
        ],
        description: (
            <>
            A computer vision project (UCLA CS163) that implements and benchmarks three
            approaches to camera pose estimation: <a className="card-content" href="https://colmap.github.io/"
            target="_blank" rel="noopener noreferrer">COLMAP</a> (classical Structure-from-Motion),
            VGGSfM (a fully differentiable, learning-based SfM pipeline), and depth-based estimation
            with Iterative Closest Point (ICP). Each method's recovered camera trajectory is evaluated
            against ground truth using Absolute Trajectory Error (ATE), Relative Translation Error (RTE),
            and Relative Orientation Error (ROE) to compare accuracy across techniques.
            </>
        ),
        tools: "Python, COLMAP, VGGSfM, Open3D, ICP, NumPy"
    },
];

export const getProject = (slug) =>
    PROJECTS.find((project) => project.slug === slug) || null;

/**
 * The projects either side of `slug`, for the previous/next links on a
 * write-up. PROJECTS order is the order shown on /work, so this walks the
 * grid in the order a visitor sees it.
 *
 * Both ends wrap: seven projects is few enough that a loop reads as "keep
 * going" rather than as a jump, and a dead end on the first and last card is
 * more annoying than it is informative.
 */
export const projectNeighbors = (slug) => {
    const index = PROJECTS.findIndex((project) => project.slug === slug);
    if (index === -1 || PROJECTS.length < 2) {
        return { previous: null, next: null };
    }
    const at = (i) => PROJECTS[(i + PROJECTS.length) % PROJECTS.length];
    return { previous: at(index - 1), next: at(index + 1) };
};

/**
 * Flattens a project's media into one list for the detail page gallery.
 *
 * The card packs media into `row`/`column` groups because each group is one
 * carousel slide. A detail page has the full column width and no slides, so
 * those groups are unpacked and every image stands on its own.
 */
export const projectMedia = (project) => {
    if (!project) {
        return [];
    }

    const media = [];
    if (Array.isArray(project.splats) && project.splats.length > 0) {
        media.push({ kind: "splats", scenes: project.splats, alt: project.imageAlt });
    }
    const push = (item) => {
        if (!item) {
            return;
        }
        if (Array.isArray(item.row)) {
            item.row.forEach(push);
            return;
        }
        if (Array.isArray(item.column)) {
            item.column.forEach(push);
            return;
        }
        if (item.videoFile) {
            media.push({ kind: "video", src: item.videoFile, alt: item.alt });
            return;
        }
        if (item.video) {
            media.push({ kind: "embed", src: item.video, alt: item.alt });
            return;
        }
        if (item.src) {
            media.push({ kind: "image", src: item.src, srcDark: item.srcDark, alt: item.alt });
        }
    };

    if (Array.isArray(project.images) && project.images.length > 0) {
        project.images.forEach(push);
    } else if (project.video) {
        media.push({ kind: "embed", src: project.video, alt: project.imageAlt });
    } else if (project.imageUrl) {
        media.push({
            kind: "image",
            src: project.imageUrl,
            srcDark: project.imageUrlDark,
            alt: project.imageAlt,
        });
    }

    return media;
};

/** Splits the comma-separated `tools` string into individual tags. */
export const toolList = (project) =>
    project && project.tools
        ? project.tools.split(",").map((tool) => tool.trim()).filter(Boolean)
        : [];
