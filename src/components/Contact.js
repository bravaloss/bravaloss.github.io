import React from 'react';
import "../styles.css";

import email from '../assets/email.png';
import linkedin from '../assets/linkedin.png'
import github from '../assets/github.png'

const Contact = () => {
    return (
        <>
            <div className="contact">
                <div className="flavor">
                    <p>{/* TODO: add a short, personal blurb here. */}Have a question, an opportunity, or just want to say hi? You're in the right place.</p>
                    <h2>get in touch &#10230;</h2>
                </div>
                <div className="info">
                    <h1>CONTACT</h1>
                    <div className="contactList">
                        <div className="item">
                            <img src={email} alt="email icon"></img>
                            <a href= "mailto:bravalos@ucla.edu">bravalos@ucla.edu</a>
                        </div>
                        <div className="item">
                            <img src={linkedin} alt="linkedin logo"></img>
                            <a href="https://www.linkedin.com/in/bravalos" target="_blank" rel="noopener noreferrer">linkedin.com/in/bravalos</a>
                        </div>
                        <div className="item">
                            <img src={github} alt="github logo"></img>
                            <a href="https://github.com/bravaloss" target="_blank" rel="noopener noreferrer">github.com/bravaloss</a>
                        </div>
                    </div>
                </div>

            </div>
            <h3>&copy; Benjamin Avalos 2025</h3>
        </>
    )
}

export default Contact;