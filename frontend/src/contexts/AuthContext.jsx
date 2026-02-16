import axios from "axios"; // for making HTTP requests to backend
import httpStatus from "http-status";
import { createContext, useContext, useState } from "react"; // React hooks + Context API
import { useNavigate } from "react-router-dom";

// Create an empty context object for authentication
// This will allow us to share authentication-related data across the app
export const AuthContext = createContext({});

// Create a pre-configured axios client
// This avoids writing the base URL repeatedly in every request
const client = axios.create({
    baseURL: "http://localhost:8000/api/v1/users", // backend base URL
});

// AuthProvider component
// This will wrap your app and provide authentication functions + data
// children: components wrapped inside or nested inside AuthProvider in app.js
export const AuthProvider = ({ children }) => {
    // Access existing context value (if any) — usually empty on first load
    const authContext = useContext(AuthContext);

    // Store user data in React state (so we can keep track of logged-in user)
    const [userData, setUserData] = useState(authContext);

    // useNavigate hook from react-router-dom lets us redirect the user
    const router = useNavigate();

    // Register function
    const handleRegister = async (name, username, password) => {
        try {
            // Sends a POST request to backend /register
            let req = await client.post("/register", {
                name: name,
                username: username,
                password: password,
            });
            if (req.status === httpStatus.CREATED) {
                return req.data.message; 
                // req.data.message is passed as: res.status(httpStatus.CREATED).json({message: "User Registered"});
            }
        } catch (e) {
            throw e;
        }
    }

    // Login function
    const handleLogin = async (username, password) => {
        try {
            // Send POST request to backend /login with credentials
            let request = await client.post("/login", {
                username: username,
                password: password,
            });

            // Save token in localStorage (to stay logged in even after refresh)
            if (request.status === httpStatus.OK) {
                localStorage.setItem("token", request.data.token);
                router("/home");  // Navigate user to "/home" page
            }
        } catch (err) {
            throw err;
        }
    }

    // Get user's meeting/activity history
    const getHistoryOfUser = async () => {
        try {
            let request = await client.get("/get_all_activity", {
                params: {
                    token: localStorage.getItem("token"),
                },
            });
            return request.data; // returns array of meetings
        } catch (err) {
            throw err;
        }
    }

    // Add a meeting/activity to user's history
    const addToUserHistory = async (meetingCode) => {
        try {
            let request = await client.post("/add_to_activity", {
                token: localStorage.getItem("token"),
                meeting_code: meetingCode,
            });
            return request.data; // returns confirmation message
        } catch (e) {
            throw e;
        }
    }

    // Data to be passed down via context
    const data = {
        userData,
        setUserData,
        handleRegister,
        handleLogin,
        getHistoryOfUser,
        addToUserHistory,
    }

    // PROVIDER
    // =========================
    // Wraps child components and passes down `data` as value
    // Now, any child can call `useContext(AuthContext)` to access these
    return (
        <AuthContext.Provider value={data}>
            {children}
        </AuthContext.Provider>
    )
}
