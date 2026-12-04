import React, { useState, useEffect } from "react";
import "../styles.css"

import { Link } from 'react-router-dom';
import NavBar from '../components/NavBar';
import Contact from '../components/Contact';
import NowPlaying from '../components/NowPlaying';
import FeaturedWork from '../components/FeaturedWork';

import msft from '../assets/msft.png';


const Home = () => {
    // Play the intro animation only once per session; skip it on later visits.
    const [skipIntro] = useState(() => {
        try {
            return sessionStorage.getItem("introPlayed") === "true";
        } catch (e) {
            return false;
        }
    });

    useEffect(() => {
        try {
            sessionStorage.setItem("introPlayed", "true");
        } catch (e) {
            // ignore storage errors (e.g. private mode)
        }
    }, []);

    return (
        <>
        <NavBar />
        <div className="content">
            <div className={`home-page${skipIntro ? " no-anim" : ""}`}>
                <div className="intro-text">
                    <h1 className="typed">Hi, I'm Benjamin!</h1>
                    <h2 className="fadein frame2">Welcome to my personal site.</h2>
                    <br></br>
                    <p className="fadein frame2">I'm a recent <a href="https://www.ucla.edu/" target="_blank" rel="noopener noreferrer">UCLA</a> Computer Science graduate interested in full-stack web development, computer graphics, and 3D vision.</p>
                    <br></br>
                    <p className="fadein frame2">I'm also a</p>
                    <ul className="fadein frame2">
                        <li>previous intern at <a href="https://microsoft.com" target="_blank" rel="noopener noreferrer">Microsoft</a> &  <a href="https://www.cyborgmobile.com/" target="_blank" rel="noopener noreferrer">Cyborg Mobile</a></li>
                        <li>member of <a href="https://www.ieeebruins.com/" target="_blank" rel="noopener noreferrer">UCLA IEEE </a> and 
                        <a href="https://www.instagram.com/bruinclubtennis/" target="_blank" rel="noopener noreferrer"> Bruin Club Tennis</a></li>
                        <li>and a video game & food enthusiast!</li>
                    </ul>
                    <br></br>
                    {/* <p className="fadein frame2">While you're here, feel free to check out what I've been up to, from <Link to='/work'>professional projects</Link> to <Link to='/about'>personal passions</Link>.</p>*/}
                </div>
                <div className="home-photo">
                    <img className="fadein" src={msft} alt="Benjamin Avalos."></img>
                    {/* The photo finishes fading at 4.5s; leave a beat after it. */}
                    <NowPlaying introDelay={skipIntro ? 0 : 5400} />
                </div>
            </div>
            <section className={`featured${skipIntro ? "" : " featured-intro"}`} aria-labelledby="featured-title">
                <div className="featured-header">
                    <h2 id="featured-title">Featured projects</h2>
                    <Link to="/work" className="featured-all">All projects &rarr;</Link>
                </div>
                <FeaturedWork />
            </section>
        </div>
        <Contact />
        </>
    )
}

export default Home;