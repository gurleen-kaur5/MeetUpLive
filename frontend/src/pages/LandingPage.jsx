import { Link } from "react-router-dom";
import "../App.css";


export default function LandingPage(){
    return (
        <div className="landingPageContainer">
            <nav>
                <div className="navHeader">
                    <h2>MeetUp Live</h2>
                </div>
                <div className="navList">
                    <p>Join as Guest</p>
                    <p>Register</p>
                    <div role="button"><p>Login</p></div>
                </div>
            </nav>

            <div className="landingMainContainer">
                <div className="landingGetStarted merriweather-text">
                    <span>  Your space to meet, </span><br />
                    <span>collaborate </span><br />
                    <span>and thrive.</span>
                    <br />
                    <Link to="/auth" className="btn">Get Started</Link>
                    
                </div>
                <div className="landingImage">
                    <img src="/landingpage.png" alt="" />
                </div>
            </div>
           
        </div>
    )
} 