import express from 'express';
//instance of express and server of socket are different 
//to connect them we need createServer 
import cors from 'cors';
import mongoose from 'mongoose';
import { createServer } from "node:http";
import { connectToSocket } from './controllers/sockerManager.js';
import userRoutes from "./routes/users.routes.js";

//connecting app and io using createServer's server
const app = express();
const server = createServer(app);
const io = connectToSocket(server);

app.set("port", (process.env.PORT || 8000));
app.use(cors());
// Limit request body size to 40 KB
app.use(express.json({ limit: "40kb" }));
//form data
app.use(express.urlencoded({ extended: true, limit: "40kb" }));
//for multiple versions , we use v1 v2... for routes of different versions 
app.use("/api/v1/users", userRoutes);




app.get('/home', (req, res) => {
    res.send('Hello World');
})


const start = async()=> {
    const connectionDb = await mongoose.connect('mongodb+srv://gurleen-kaur5:%40geenu5K@cluster0.z6w5lun.mongodb.net/');



    //server handles both app and io so we dont need to write app.listen, server will handle it
    server.listen(app.get("port"),()=>{
        console.log("App Listening on port 8000");
    })
}
start();
