import React, { useState, useEffect } from "react";
import "../styles.css"

import NavBar from '../components/NavBar';
import Contact from '../components/Contact';
import CourseworkModal from '../components/CourseworkModal';

import tennis from '../assets/tennis.jpg';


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
                <img src={tennis} alt="Two white and yellow Tecnifibre tennis rackets on a green court."></img>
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
                        onClick={() => setShowCoursework(true)}
                    >
                        View Coursework <span aria-hidden="true">&rarr;</span>
                    </button>
                </div>
                
                
            </div>
        </div>
        <CourseworkModal open={showCoursework} onClose={() => setShowCoursework(false)} />
        <Contact />
        </>
    )
}

export default About;