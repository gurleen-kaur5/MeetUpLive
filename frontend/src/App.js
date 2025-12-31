import { Route, BrowserRouter as Router, Routes } from "react-router-dom";
import './App.css';
import { AuthProvider } from "./contexts/AuthContext.jsx";
import Authentication from './pages/Authentication.jsx';
import LandingPage from './pages/LandingPage.jsx';
import VideoMeet from "./pages/VideoMeet.jsx";

function App() {
  return (
    <>
      <Router>
        <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage/>} />
          <Route path="/auth" element={<Authentication/>}/>
          <Route path='/:url' element={<VideoMeet />} />
        </Routes>
        </AuthProvider>
      </Router>

    </>
  );
}

export default App;

//authprovider is written inside router because
// we are using useNavigate in inside AuthProvider which will work only inside router
//if we write it outside router which we usually do,
// useNavigate() wont work 

//: means dynamic parameter (placeholder). url is the parameter name.