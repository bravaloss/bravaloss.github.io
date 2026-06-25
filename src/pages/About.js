import React, { useState, useEffect } from "react";
import "../styles.css"

import NavBar from '../components/NavBar';
import Contact from '../components/Contact';

import grad from '../assets/grad.JPEG';

const COURSEWORK = [
    {
        term: "Fall 2024",
        courses: [
            "COM SCI 174A: Introduction to Computer Graphics",
            "COM SCI 180: Introduction to Algorithms and Complexity",
            "COM SCI M51A: Logic Design of Digital Systems",
        ],
    },
    {
        term: "Winter 2025",
        courses: [
            "COM SCI 143: Data Management Systems",
            "COM SCI 35L: Software Construction",
            "COM SCI M152A: Introductory Digital Design Laboratory",
            "EC ENGR 131A: Probability and Statistics",
        ],
    },
    {
        term: "Spring 2025",
        courses: [
            "COM SCI 111: Operating Systems Principles",
            "COM SCI 161: Fundamentals of Artificial Intelligence",
            "COM SCI 188: Human-Computer Interaction",
            "EC ENGR M148: Introduction to Data Science",
        ],
    },
    {
        term: "Summer 2025",
        courses: [
            "COM SCI 181: Theory of Computing",
        ],
    },
    {
        term: "Fall 2025",
        courses: [
            "COM SCI 131: Programming Languages",
            "COM SCI 163: Deep Learning for Computer Vision",
            "ENGR 110: Introduction to Technology Management and Economics for Engineers",
        ],
    },
    {
        term: "Winter 2026",
        courses: [
            "COM SCI 118: Computer Network Fundamentals",
            "COM SCI 130: Software Engineering",
            "COM SCI 188: Introduction to Robotics",
        ],
    },
    {
        term: "Spring 2026",
        courses: [
            "COM SCI 144: Web Applications",
            "COM SCI M151B: Computer Systems Architecture",
        ],
    },
];

const About = () => {
    // Play the photo animation only once per session; skip it on later visits.
    const [skipPhotoAnim] = useState(() => {
        try {
            return sessionStorage.getItem("aboutPhotoPlayed") === "true";
        } catch (e) {
            return false;
        }
    });

    const [showCoursework, setShowCoursework] = useState(false);

    useEffect(() => {
        try {
            sessionStorage.setItem("aboutPhotoPlayed", "true");
        } catch (e) {
            // ignore storage errors (e.g. private mode)
        }
    }, []);

    return (
        <>
        <NavBar />
        <div className="content">
            <div className={`about-page${skipPhotoAnim ? " no-anim" : ""}`}>
                <img src={grad} alt="Benjamin Avalos at graduation."></img>
                <div className="about-text">
                    <h2>Hi, I'm Benjamin!</h2>
                    <br></br>
                    {/* TODO: update your year/major and the details below. */}
                    <p>I'm a recent <a href="https://www.ucla.edu/" target="_blank" rel="noopener noreferrer">UCLA</a> 2026  graduate studying Computer Science.</p>
                    <ul>
                        {/* <li>I serve as [role] for <a href="#" target="_blank" rel="noopener noreferrer">Organization Name</a>, where I [what you do].</li> */}
                        {/* <li>Additionally, I am a [role] for <a href="#" target="_blank" rel="noopener noreferrer">Organization Name</a>, where I [what you do].</li> */}
                    </ul>
                    <br></br>
                    <p>In the past,</p>
                    <ul>
                        {/* TODO: replace with your own past experiences. */}
                        <li>I interned at <a href="https://www.microsoft.com/en-us" target="_blank" rel="noopener noreferrer">Microsoft</a>, where I utilized agile methodologies to facilitate ideation and prototyping throughout the product lifecycle.</li>
                        <li>I was a top 500 player in <a href="https://overwatch.blizzard.com/en-us/" target="_blank" rel="noopener noreferrer">Overwatch</a> in 2016, where I competed in amateur division leagues and peaked in the top 50 players in North America!  </li>
                        <li>I was involved with <a href="https://www.lspace.asu.edu/" target="_blank" rel="noopener noreferrer">NASA L'SPACE Mission Concept Academy</a>, where I was the Science subteam leader and designed a space mission involving in-situ resources in lunar polar regions.</li>
                    </ul>
                    <br></br>
                    <p>{/* TODO: list your hobbies and interests. */}Outside of computer science, you can find me working on my one-handed backhand, trying out different foods, and walking my dogs!</p>
                                        <button
                        type="button"
                        className="coursework-toggle"
                        aria-expanded={showCoursework}
                        onClick={() => setShowCoursework((v) => !v)}
                    >
                        Coursework <span className="coursework-caret">{showCoursework ? "▾" : "▸"}</span>
                    </button>
                    {showCoursework && (
                        <div className="coursework">
                            {COURSEWORK.map((group) => (
                                <div className="coursework-term" key={group.term}>
                                    <h4>{group.term}</h4>
                                    <ul>
                                        {group.courses.map((course) => (
                                            <li key={course}>{course}</li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                
                
            </div>
        </div>
        <Contact />
        </>
    )
}

export default About;