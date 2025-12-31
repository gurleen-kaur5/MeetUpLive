import axios from "axios"; // for making HTTP requests to backend
import httpStatus from "http-status";
import { createContext, useContext, useState } from "react"; // React hooks + Context API
import { useNavigate } from "react-router-dom";

// Create an empty context object for authentication
// This will allow us to share authentication-related data across the app
export const AuthContext  = createContext({});

// Create a pre-configured axios client
// This avoids writing the base URL repeatedly in every request
const client= axios.create({
    baseURL:"http://localhost:8000/api/v1/users",
})

// AuthProvider component
// This will wrap your app and provide authentication functions + data
//children: components wrapped inside or nested inside AuthProvider in app.js
export const AuthProvider = ({ children }) => {
    // Access existing context value (if any) — usually empty on first load
    const authContext = useContext(AuthContext);

      // Store user data in React state (so we can keep track of logged-in user)
    const [userData, setUserData] = useState(authContext);

     // useNavigate hook from react-router-dom lets us redirect the user
    const router = useNavigate();

    const handleRegister = async(name, username , email , password)=>{
        try{
            //Sends a POST request to http://localhost:8000/api/v1/users/register
            let req = await client.post("/register",{
                name:name,
                username: username,
                email: email,
                password: password,
            })
            if(req.status === httpStatus.CREATED){
                return req.data.message;
                //req.data.msg is passed as: res.status(httpStatus.CREATED).json({message: "User Registered"});
            }
        }catch(e){
            throw e;
        }
    }

    const handleLogin = async (username, password) => {
        try {
            // Send POST request to backend /login with credentials
            let request = await client.post("/login", {
                username: username,
                password: password
            });

            // console.log(username, password)
            // console.log(request.data)
            // Save token in localStorage (to stay logged in even after refresh)
            if (request.status === httpStatus.OK) {
                localStorage.setItem("token", request.data.token);
                router("/home")  // Navigate user to "/home" page
            }
        } catch (err) {
            throw err;
        }
    }

    const data = {
        userData, setUserData, handleRegister, handleLogin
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