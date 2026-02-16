import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import './App.css';
import { AuthProvider } from './contexts/AuthContext';
import Authentication from './pages/Authentication';
import History from './pages/History';
import HomeComponent from './pages/Home';
import LandingPage from './pages/LandingPage';
import VideoMeetComponent from './pages/VideoMeet';

function App() {
  return (
    <>
      <Router>
        <AuthProvider>
        <Routes>
          <Route path='/' element={<LandingPage />} />

            <Route path='/auth' element={<Authentication />} />

            <Route path='/home's element={<HomeComponent />} />
            <Route path='/history' element={<History />} />
            <Route path='/:url' element={<VideoMeetComponent />} />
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