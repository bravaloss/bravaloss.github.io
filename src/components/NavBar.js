import React from 'react';
import { useState } from 'react';
import "../styles.css";

import { Link } from 'react-router-dom'

import ThemeToggle from './ThemeToggle';

import logo from '../assets/siggy.png'
import resume from '../assets/Benjamin_Avalos_Resume.pdf'

function Hamburger() {
  return (
    <>
      <div className="hamburger">
        <div className="line" />
        <div className="line" />
        <div className="line" />
      </div>
    </>
  )
}

const NavBar = () => {  
  const [hamburgerOpen, setHamburgerOpen] = useState(false);

  const toggleHamburger = () => {
    setHamburgerOpen(!hamburgerOpen);
  }

  return (
    <>
     <nav>
      <Link to='/'>
             <img
             src={logo}
             alt='Site logo.'/></Link>
      <div className="navbar-container">
         <ul>
           <li><Link to='/about'>About</Link></li>
           <li><Link to='/work'>Work</Link></li>
           <li><ThemeToggle /></li>
           <li><a href={resume} target="_blank"
                rel="noopener noreferrer">Resume</a></li>
         </ul>
       </div>
       <div className="hamburger" onClick={toggleHamburger}>
        < Hamburger />
       </div>
     </nav>
    <div className={`nav-links ${hamburgerOpen ? 'open' : ''}`}>
          <ul>  
            <li><Link to='/about'>About</Link></li>
            <li><Link to='/work'>Work</Link></li>
            <li><ThemeToggle /></li>
            <li><a href={resume} target="_blank"
                  rel="noopener noreferrer">Resume</a></li>
          </ul>
    </div>
    </>
    
  );
};


export default NavBar;

    

