import "../styles.css";

import Card from "./Card.js";

import wordleGui from '../assets/gui2.png';
import wordleLogo from '../assets/wordle.png';
import rabbitHole from '../assets/rabbit_hole.png';
import rabbitPoster from '../assets/poster.png';
import architecture from '../assets/architecture.png';
import raftWars from '../assets/174a.png';
import raftWarsFly from '../assets/fly.png';
import raftWarsTitle from '../assets/title.png';
import raftWarsPhysics from '../assets/physics.png';

const CardList = () => {
    const projects = [
        {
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
            link: "https://github.com/bravaloss/excalidraw",
            linkText: "GitHub",
            title: "Rabbit Hole",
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
            link: "https://github.com/bravaloss/CS-174A-Raft-Wars",
            linkText: "GitHub",
            title: "Raft Wars",
            images: [
                { src: raftWarsTitle, alt: "Screenshot of Raft Wars title screen." },
                { src: raftWars, alt: "Screenshot of Raft Wars level." },
                { src: raftWarsFly, alt: "Screenshot of enemy falling off pirate ship after being hit with cannonball" },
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
    ]

    return (
        <div className="card-list">
            {projects.map((item, index) => (
                <Card key={index} link={item.link} linkText={item.linkText} title={item.title} imageUrl={item.imageUrl} imageAlt={item.imageAlt} images={item.images} video={item.video} description={item.description} tools={item.tools}/>
            )) }
        </div>
    );

}

export default CardList;
