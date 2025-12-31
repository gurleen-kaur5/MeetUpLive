import bcrypt from "bcrypt";
import crypto from "crypto";
import httpStatus from "http-status";
import { User } from "../models/users.model.js";

const login = async (req, res)=>{
    const {username, password} = req.body;
    if(!username|| !password){
        return res.status(400).json({message:"Please provide"});
    }
    try{
        const user = await User.findOne({username});
        if(!user){
            return res.status(httpStatus.NOT_FOUND).json({message: "User Not Found, Please register"});
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if(isMatch){
            let token = crypto.randomBytes(20).toString("hex");
            user.token = token;
            await user.save();
            return res.status(httpStatus.OK).json({token: token});
        }else{
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid password"});
        }

    }catch(e){
        return res.status(500).json({message: `Something went wrong ${e}`});
    }
}
// Backend receives request (req.body) from frontend.
// Checks if username/email already exists.
// If not, hashes password and saves user to DB.
// Returns 201 Created with message "User Registered".
const register  = async(req, res)=>{
    const {name, username,email, password} = req.body;
    try{
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if(existingUser){
            return res.status(httpStatus.FOUND).json({message: "User already exists." });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({
            name: name,
            username : username,
            email:email,
            password : hashedPassword
        })
        await newUser.save();
        res.status(httpStatus.CREATED).json({message: "User Registered"});
    }catch(e){
        res.json({message: `Something went wrong ${e}`});
    }
}

export { login, register };
