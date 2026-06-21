import React from "react";
import "../styles.css"

import NavBar from '../components/NavBar';
import Contact from '../components/Contact';

const About = () => {
    return (
        <>
        <NavBar />
        <div className="content">
            <div className="about-page">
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
                        <li>I interned at <a href="#" target="_blank" rel="noopener noreferrer">Company Name</a>, where I [your impact].</li>
                        <li>I worked on <a href="#" target="_blank" rel="noopener noreferrer">Project Name</a>, where I [what you did].</li>
                        <li>I was involved with <a href="#" target="_blank" rel="noopener noreferrer">Activity / Lab</a>, where I [what you did].</li>
                    </ul>
                    <br></br>
                    <p>{/* TODO: list your hobbies and interests. */}Outside of computer science, you can find me working on my one-handed backhand, trying out different foods, and walking my dogs!</p>
                </div>
                
            </div>
        </div>
        <Contact />
        </>
    )
}

export default About;