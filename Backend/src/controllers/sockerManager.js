import { Server } from "socket.io";

// connections = {
//     "/room1": ["A123", "B456"],
//     "/room2": ["C789"]
// };

let connections = {};   // keeps track of rooms and which socket IDs are inside
let timeOnline = {};    // keeps track of when a socket (user) joined
let messages = {};      // stores chat messages per room

export const connectToSocket = (server)=> {
    const io = new Server(server, {
        cors: {
            origin: "*",  // allowed URL
            methods: ["GET", "POST"],        // allowed methods
            allowedHeaders: ["*"],
            credentials: true                // if you use cookies/auth
        }
    });

    io.on("connection", (socket)=> {
        console.log("USER CONNECTED")
        // When a user joins a call (room)
        socket.on("join-call", (path)=>{ 
            //path is a room
            //each connection is a room 
            //if room doesnot already exist, we create a new room
            //if it exist, we simply put the socket.id in the room
            // socket.id uniquely identifies a user
            if(connections[path]===undefined){
                connections[path]=[];
            }

            //Add this user (socket.id) to the room
            connections[path].push(socket.id);

            //Track the time this user connected
            timeOnline[socket.id] =  new Date();
            
            //Notify everyone in the room that a new user(socket.id) joined
            for(let a=0; a<connections[path].length;a++){
                io.to(connections[path][a]).emit("user-joined", socket.id, connections[path]);
            }

            //If there are old messages in this room, send them to the new user
            if(messages[path]!==undefined){
                for(let  a= 0;a<messages[path].length;a++){
                    io.to(socket.id).emit(
                        "chat-message",                            // event name
                        messages[path][a]['data'],                // actual text message
                        messages[path][a]['sender'],              // who sent it (username maybe)
                        messages[path][a]['socket-id-sender']     // the sender’s socket.id
                    );
                }
            }
        })

        //for msg
        socket.on("signal", (toId, message)=> {
            io.to(toId).emit("signal", socket.id, message);
        })

        socket.on("chat-message", (data, sender)=> {

            //Object.entries(connections) → gives [roomKey, roomValue] pairs.
            // let matchingRoom = "";
            // let isFound = false;
            // for (const [roomKey, roomValue] of Object.entries(connections)) {
            //     if (roomValue.includes(socket.id)) {
            //         matchingRoom = roomKey;
            //         isFound = true;
            //         break; // stop once we find the room
            //     }
            // }
            const [matchingRoom, isFound] = Object.entries(connections)
                .reduce(([room, found], [roomKey, roomValue]) => {
                    if (!found && roomValue.includes(socket.id)) {
                        return [roomKey, true];
                    }
                    return [room, found];
                }, ["", false]);
            
            //reduce(accumulator, fxn , initial val)
            //array.reduce((accumulator, currentValue) => {
            //     // logic
            //     return newAccumulator;
            // }, initialValue);

            //push the message to the correct room and broadcast it only to sockets in that room
            if (isFound) {

                // 1. Save message in history
                if (messages[matchingRoom] === undefined) {
                    messages[matchingRoom] = []; // initialize if room has no history
                }
                messages[matchingRoom].push({
                    "data": data,                     // message content
                    "sender": sender,                 // username
                    "socket-id-sender": socket.id     // unique ID of sender's socket
                });

                // 2. Broadcast to everyone in the room
                connections[matchingRoom].forEach(id => {
                    io.to(id).emit("chat-message", data, sender, socket.id);//Everyone in the room (including the sender) receives the message.
                });
            }
            // User sends a message → "chatMessage" event triggers.

            // Server finds the room the user is in (matchingRoom).

            // Save the message in the room’s chat history (messages[matchingRoom]).

            // Broadcast the message to all sockets in that room (connections[matchingRoom]).

        })

        socket.on("disconnect", ()=> {
            const disconnectTime = new Date();

            // Calculate the time difference (optional, if you track online duration)
            const diffTime = Math.abs(disconnectTime - timeOnline[socket.id]);

            // Deep clone connections to safely iterate while modifying
            const clonedConnections = JSON.parse(JSON.stringify(Object.entries(connections)));

            for (const [roomKey, roomValue] of clonedConnections) {
                if (roomValue.includes(socket.id)) {

                    // 1 Notify all users in this room that this user left
                    // for (let i = 0; i < roomValue.length; i++) {
                    //     const otherSocketId = roomValue[i];
                    //     io.to(otherSocketId).emit("user-left", socket.id);
                    // }
                    roomValue.forEach(id => io.to(id).emit("user-left", socket.id));

                    // 2 Remove the socket from the room
                    const index = connections[roomKey].indexOf(socket.id);
                    if (index !== -1) {
                        connections[roomKey].splice(index, 1);
                    }
                    if (connections[roomKey].length === 0) {
                        delete connections[roomKey];
                        // Optional: clear message history when room is empty
                        delete messages[roomKey];
                    }

                    // 3 Clean up time tracking
                    delete timeOnline[socket.id];

                    console.log(`Socket ${socket.id} disconnected from room ${roomKey}. Time online: ${diffTime} ms`);
                    break; // stop after finding the room
                }
            }
        })

    })

    return io;
}
