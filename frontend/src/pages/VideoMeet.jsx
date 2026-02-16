import CallEndIcon from '@mui/icons-material/CallEnd';
import ChatIcon from '@mui/icons-material/Chat';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import { Badge, Button, IconButton, TextField } from "@mui/material";
import { useEffect, useRef, useState } from 'react';
import io from "socket.io-client";
import styles from "../styles/videoComponent.module.css";


const server_url = "http://localhost:8000";

var connections = {};  
// connections = {}: global object mapping socketId -> RTCPeerConnection.
//connections acts like a map where keys = identifiers (like userId or socket.id) and values = connection objects.

//STUN SERVER //Session Traversal Utilities for NAT
//STUN servers are lightweight servers running on the public
//internet which return the IP address of the requester's device.
//A STUN server tells a client its public IP and port, so peers can connect directly. 
const peerConfigConnections = {
    "iceServers": [//ICE (Interactive Connectivity Establishment)
        { "urls": "stun:stun.l.google.com:19302" }
    ]
}


// peerConfigConnections: config passed when creating RTCPeerConnection — includes STUN server(s) to discover public IP/port.
// Note: for reliability add TURN servers too.


//useref : useRef stores values that should persist but don’t need to cause a re-render.(like socket object, video DOM nodes, etc.)
export default function VideoMeet(){
    var socketRef = useRef();//socket.io """connection""" instance.(room)
    let socketIdRef = useRef();//unique socket ID assigned to a user (user/socket)
    let localVideoref = useRef(); //with it will be able to see our own video for other users video, we will declare a array   
  
    // Whether camera permission/stream is available //hardware wise
    let [videoAvailable, setVideoAvailable] = useState(true);

    // Whether microphone permission/stream is available
    let [audioAvailable, setAudioAvailable] = useState(true);

    // Current user’s video ON/OFF state (true/false)
    let [video, setVideo] = useState([]);

    // Current user’s audio ON/OFF state (true/false)
    let [audio, setAudio] = useState();

    // Whether screen sharing is active
    let [screen, setScreen] = useState();

    // Show/Hide the chat modal window
    let [showModal, setModal] = useState(true);

    // Whether screen sharing feature is supported in browser
    let [screenAvailable, setScreenAvailable] = useState();

    // All messages in the group chat
    let [messages, setMessages] = useState([]);

    // The text user is typing before sending
    let [message, setMessage] = useState("");

    // Unread message counter for chat badge
    let [newMessages, setNewMessages] = useState(3);

    // Whether to show username input before joining call
    let [askForUsername, setAskForUsername] = useState(true);

    // The username chosen by the participant
    let [username, setUsername] = useState("");

    // Ref to keep track of all remote participant videos
    // Unlike state, this doesn’t trigger re-renders on change
    const videoRef = useRef([]);

    // State to actually render video elements of participants
    let [videos, setVideos] = useState([]);
    //webrtc works in chromium based browsers(done later)
    //  if(isChrome() === false) {

    // }

        useEffect(() => {
        console.log("HELLO")
        getPermissions();

    })

    // let getDislayMedia = () => {
    //     if (screen) {
    //         if (navigator.mediaDevices.getDisplayMedia) {
    //             navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
    //                 .then(getDislayMediaSuccess)
    //                 .then((stream) => { })
    //                 .catch((e) => console.log(e))
    //         }
    //     }
    // }

     const getPermissions = async () => {
        try {
            //navigator.mediaDevices → browser API that gives access to connected media devices
            const videoPermission = await navigator.mediaDevices.getUserMedia({ video: true });// (camera, mic, screen). .getUserMedia() → asks the user for permission to use camera/mic.//only vid as vid:true 
            if (videoPermission) {
                setVideoAvailable(true);
                console.log('Video permission granted');
            } else {
                setVideoAvailable(false);
                console.log('Video permission denied');
            }

            const audioPermission = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (audioPermission) {
                setAudioAvailable(true);
                console.log('Audio permission granted');
            } else {
                setAudioAvailable(false);
                console.log('Audio permission denied');
            }
            //no permission is needed for screen share
            if (navigator.mediaDevices.getDisplayMedia) {
                setScreenAvailable(true);
            } else {
                setScreenAvailable(false);
            }

            if (videoAvailable || audioAvailable) {
                //webrtc stream
                const userMediaStream = await navigator.mediaDevices.getUserMedia({ video: videoAvailable, audio: audioAvailable });
                if (userMediaStream) {
                    //Stores the stream in a global variable (window.localStream).
                    window.localStream = userMediaStream;
                    //localVideoref.current points to the actual <video> DOM element once it is rendered.
                    if (localVideoref.current) {
                        //srcObject is a property of <video>/<audio> elements 
                        localVideoref.current.srcObject = userMediaStream;
                    }
                }
            }
        } catch (error) {
            console.log(error);
        }
    };
    useEffect(() => {
        if (video !== undefined && audio !== undefined) {
            getUserMedia();
            console.log("SET STATE HAS ", video, audio);

        }


    }, [video, audio])
    
    //function that is responsible that if my video is off, all servers or sockets connected should see my video as off.
    //if i turn off my camera or audio, my video shouldnot be accessible to anyone in the meeting
    let getUserMediaSuccess = (stream) => {
        try {
            //Stop any previously active tracks (camera/mic) to avoid multiple streams.
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }
        //Store the new stream globally (window.localStream) so it can be added to all peers.
        // Set the srcObject of the local <video> element so you can see yourself.
        window.localStream = stream
        localVideoref.current.srcObject = stream

        for (let id in connections) {
            //Skip your own connection (no need to send your stream to yourself).
            if (id === socketIdRef.current) continue

            // Add your local stream to the peer’s RTCPeerConnection.
            connections[id].addStream(window.localStream)

            //Create an SDP offer to tell the peer about your stream.
            connections[id].createOffer().then((description) => {
                console.log(description)
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                    })
                    .catch(e => console.log(e))
            })
        }
        //Add an event listener for each track.
        //Triggered when the user stops the camera/mic.
        stream.getTracks().forEach(track => track.onended = () => {
            //Update the React state to reflect that video/audio is no longer active.
            setVideo(false);
            setAudio(false);

            //Stop all tracks in the video element to fully disable media.
            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }

            //Create a dummy “black screen + silent audio” stream to replace the stopped media.
            // Set it as the new localStream and attach it to the video element.

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream  

            //Re-add the dummy stream to all peers.
            // Create new SDP offers so peers know your stream is replaced.
            for (let id in connections) {
                connections[id].addStream(window.localStream)

                connections[id].createOffer().then((description) => {
                    connections[id].setLocalDescription(description)
                        .then(() => {
                            socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                        })
                        .catch(e => console.log(e))
                })
            }
        })
    }

    let silence = () => {
        let ctx = new AudioContext()
        let oscillator = ctx.createOscillator()
        let dst = oscillator.connect(ctx.createMediaStreamDestination())
        oscillator.start()
        ctx.resume()
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false })
    }
    let black = ({ width = 640, height = 480 } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height })
        canvas.getContext('2d').fillRect(0, 0, width, height)
        let stream = canvas.captureStream()
        return Object.assign(stream.getVideoTracks()[0], { enabled: false })
    }


    //this is not for lobby, (AFTER CONNECT COMPONENT)
    let getUserMedia = () => {
        if ((video && videoAvailable) || (audio && audioAvailable)) {
            navigator.mediaDevices.getUserMedia({ video: video, audio: audio })
                .then(getUserMediaSuccess)
                .then((stream) => { })
                .catch((e) => console.log(e))
        } else {
            try {
                let tracks = localVideoref.current.srcObject.getTracks() //.getTracks()A MediaStream consists of tracks (audio + video).
                tracks.forEach(track => track.stop())//tells the browser to turn off the camera/mic.
                                                    // Without .stop(), the camera might stay on even though you’re not showing video.
            } catch (e) { }
        }
    }

    useEffect(()=>{
        getPermissions();
    },[])

    useEffect(() => {
        if (video !== undefined && audio !== undefined) {
            getUserMedia();
            console.log("SET STATE HAS ", video, audio);

        }


    }, [video, audio])


    let gotMessageFromServer = (fromId, message) => {
        var signal = JSON.parse(message)

        if (fromId !== socketIdRef.current) {
            //signal.sdp exists → it’s an SDP offer or answer.
            //setRemoteDescription tells your RTCPeerConnection what the other peer wants to send/receiv
            if (signal.sdp) {
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                    //If it’s an offer, you need to create an answer so the connection can be established.
                    // createAnswer() → generates your SDP answer.
                    // setLocalDescription(description) → stores your SDP locally.
                    // socketRef.current.emit('signal', ...) → sends your SDP answer back to the peer via the signaling server.
                    if (signal.sdp.type === 'offer') {
                        connections[fromId].createAnswer().then((description) => {
                            connections[fromId].setLocalDescription(description).then(() => {
                                socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }))
                            }).catch(e => console.log(e))
                        }).catch(e => console.log(e))
                    }
                }).catch(e => console.log(e))
            }
            //If the signal contains an ICE candidate(new connextion), add it to the peer connection.
            // This helps the peers find the best network path (IP + port) for direct communication.
            if (signal.ice) {
                connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log(e))
            }
        }
    }
    



    let connectToSocketServer = () => {
        
        //1st-> SIGNALLING sdp (SDP = “Here’s how I speak and what I can understand.” //ICE candidates = “Here are the possible addresses where you can reach me.”)


        socketRef.current = io.connect(server_url, { secure: false }) //(room)socketRef.current->el/property in which this value is stored
        //io.connect-> establishes a Socket.IO connection to your backend server at server_url 

        socketRef.current.on('signal', gotMessageFromServer) //Whenever the server emits a signal event to this client, immediately call the function gotMessageFromServer

        socketRef.current.on('connect', () => {
            //signalling
            socketRef.current.emit('join-call', window.location.href)//href->link of the web page we are on
            socketIdRef.current = socketRef.current.id ; //socketRef.current.id is that unique socket ID for this particular client.

            socketRef.current.on('chat-message', addMessage);

            socketRef.current.on('user-left', (id) => {
                setVideos((videos) => videos.filter((video) => video.socketId !== id))
            })

            socketRef.current.on('user-joined', (id, clients) => {
                //for each user in a room :
                clients.forEach((socketListId) => {
                    //2. Connecting – “Set up a private channel”
                    // Establish RTCPeerConnection between every pair of peers.
                    //IT ACTS AS A “bridge” that directly connects your browser to another browser
                    connections[socketListId] = new RTCPeerConnection(peerConfigConnections);

                    // Set up an event handler for when the WebRTC engine discovers an ICE candidate.->possible network routes (like IP:port) that might be used to connect peers
                    //ICE candidates = “Here are the possible addresses where you can reach me.”)
                    //Each time your browser finds a new candidate route, it sends it via signaling so the other peer can try to connect through that path.
                    //3. Securing – “Find a route and secure it”
                    connections[socketListId].onicecandidate = function (event) {
                    // Check if the event actually contains a candidate.
                        if (event.candidate != null) {
                        // Send (signal) this ICE candidate to the signaling server (via socket).
                            socketRef.current.emit(
                                'signal',
                                socketListId,
                                JSON.stringify({ 'ice': event.candidate })
                            );
                        }
                    }


                    // Wait for their video stream
                    //This code ensures that for every remote peer in the call, their video stream is correctly added or updated in your app so you can see everyone’s video in real time.
                //   Listens for a new remote stream from a peer
                    connections[socketListId].onaddstream = (event) => {
                        console.log("BEFORE:", videoRef.current);
                        console.log("FINDING ID: ", socketListId);

                        //Checks if this peer’s video already exists in your app’s state:
                        // If it exists → updates the existing video stream.
                        // If it doesn’t exist → creates a new video entry.

                        let videoExists = videoRef.current.find(video => video.socketId === socketListId);

                        if (videoExists) {
                            console.log("FOUND EXISTING");

                            // Update the stream of the existing video
                            //setVideo-> useState-> return required
                            setVideos(videos => {
                                const updatedVideos = videos.map(video =>
                                    video.socketId === socketListId ? { ...video, stream: event.stream } : video
                                );
                                //videoRef.current = updatedVideos keeps the mutable reference updated without causing re-renders.
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        } else {
                            // Create a new video
                            console.log("CREATING NEW");
                            let newVideo = {
                                socketId: socketListId,
                                stream: event.stream,
                                autoplay: true,
                                playsinline: true
                            };
                            
                            setVideos(videos => {
                                const updatedVideos = [...videos, newVideo];
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        }
                    };


                    // Add the local video stream
                    //This block is about adding your own video/audio to the peer connection so that the remote users can see/hear you
                    if (window.localStream !== undefined && window.localStream !== null) {
                        connections[socketListId].addStream(window.localStream)
                    } else {
                        //Sometimes, if a user doesn’t have a camera/mic or denies permission, you might want to send a dummy stream (black video + silent audio). 
                        let blackSilence = (...args) => new MediaStream([black(...args), silence()])
                        window.localStream = blackSilence()
                        connections[socketListId].addStream(window.localStream)
                    } 
                })

                if (id === socketIdRef.current) {
                    for (let id2 in connections) {
                        if (id2 === socketIdRef.current) continue

                        try {
                            //Adds your local media stream (camera + mic) to the peer connection with the other user.
                            connections[id2].addStream(window.localStream)
                        } catch (e) { }
                        //Creates an SDP(session description p) offer for the peer connection.
                        connections[id2].createOffer().then((description) => {
                            //Sets the SDP offer you just created as your local description in the WebRTC engine.
                            connections[id2].setLocalDescription(description)
                                .then(() => {
                                    socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }))
                                })
                                .catch(e => console.log(e))
                        }) 
                    }
                }
            })
        })
    }

    let getMedia = () => {
        setVideo(videoAvailable);
        setAudio(audioAvailable);
        //if getusermedia was written here instead of in useEffect 
        //getUserMedia() would run before video and audio are updated, meaning it may still see old values.
        //It happens because React batches and delays state updates to make rendering efficient. State updates are not immediate — they only reflect in the next render.
        connectToSocketServer();

    }

    let connect = () => {
        setAskForUsername(false);
        getMedia();
    }
    let handleVideo = () => {
        setVideo(!video);
        // getUserMedia();
    }
    let handleAudio = () => {
        setAudio(!audio)
        // getUserMedia();
    }
// This runs only when screen is true (i.e., when you click the “Share Screen” button).
// It uses the browser API navigator.mediaDevices.getDisplayMedia() to capture your screen (not your camera).
// It requests both video (your screen) and audio.
// When successful, it calls getDislayMediaSuccess(stream).
    let getDislayMedia = () => {
        if (screen) {
            if (navigator.mediaDevices.getDisplayMedia) {
                navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                    .then(getDislayMediaSuccess)
                    .then((stream) => { })
                    .catch((e) => console.log(e))
            }
        }
    }
    let getDislayMediaSuccess = (stream) => {
        // First, it stops your previous camera tracks to replace them with screen tracks.
        // Then it sets window.localStream = stream and updates your local video preview to show the shared screen instead of your webcam.
        console.log("HERE")
        try {
            window.localStream.getTracks().forEach(track => track.stop())
        } catch (e) { console.log(e) }

        window.localStream = stream
        localVideoref.current.srcObject = stream

        //This loop re-sends your new screen stream to every connected peer.
        // // It creates a new WebRTC offer to update what others see.
        for (let id in connections) {
            if (id === socketIdRef.current) continue

            connections[id].addStream(window.localStream)

            connections[id].createOffer().then((description) => {
                connections[id].setLocalDescription(description)
                    .then(() => {
                        socketRef.current.emit('signal', id, JSON.stringify({ 'sdp': connections[id].localDescription }))
                    })
                    .catch(e => console.log(e))
            })
        }

        //Handle when screen sharing stops
        stream.getTracks().forEach(track => track.onended = () => {
            setScreen(false)

            try {
                let tracks = localVideoref.current.srcObject.getTracks()
                tracks.forEach(track => track.stop())
            } catch (e) { console.log(e) }

            let blackSilence = (...args) => new MediaStream([black(...args), silence()])
            window.localStream = blackSilence()
            localVideoref.current.srcObject = window.localStream

            getUserMedia()

        })
        //Turns off the screen mode (setScreen(false)).
        // Stops any active screen tracks.
        // Temporarily replaces the stream with a silent black stream (blackSilence()).
        // Then calls getUserMedia() to restore your webcam feed.
    }
    useEffect(() => {
        if (screen === true) {
            getDislayMedia();
        } else if (screen === false) {
            // Stop screen sharing manually
            try {
            let tracks = localVideoref.current?.srcObject?.getTracks();
            tracks?.forEach(track => track.stop());
            } catch (e) {
            console.log(e);
            }

            getUserMedia();
        }
    }, [screen])
    let handleScreen = () => {
        setScreen(!screen);
    }
        let handleEndCall = () => {
        try {
            let tracks = localVideoref.current.srcObject.getTracks()
            tracks.forEach(track => track.stop())
        } catch (e) { }
        window.location.href = "/"
    }

    let openChat = () => {
        setModal(true);
        setNewMessages(0);
    }
    let closeChat = () => {
        setModal(false);
    }
    let handleMessage = (e) => {
        setMessage(e.target.value);
    }

    const addMessage = (data, sender, socketIdSender) => {
        setMessages((prevMessages) => [
            ...prevMessages,
            { sender: sender, data: data }
        ]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages((prevNewMessages) => prevNewMessages + 1);
        }
    };



    let sendMessage = () => {
        console.log(socketRef.current);
        socketRef.current.emit('chat-message', message, username)
        setMessage("");

        // this.setState({ message: "", sender: username })
    }


    return (
        <div>
            {askForUsername===true?
            <div>
                <h2>Enter into Lobby</h2>
                <TextField id="outlined-basic" label="Username" value={username} onChange={(e)=>{setUsername(e.target.value)}} variant="outlined" />
                <Button variant="contained" onClick={connect}>Connect</Button>
                <div>
                    <video ref={localVideoref} muted autoPlay></video>
                </div>

            </div>:
            <div className={styles.meetVideoContainer}>

                    {showModal ? <div className={styles.chatRoom}>

                        <div className={styles.chatContainer}>
                            <h1>Chat</h1>

                            <div className={styles.chattingDisplay}>

                                {messages.length !== 0 ? messages.map((item, index) => {

                                    console.log(messages)
                                    return (
                                        <div style={{ marginBottom: "20px" }} key={index}>
                                            <p style={{ fontWeight: "bold" }}>{item.sender}</p>
                                            <p>{item.data}</p>
                                        </div>
                                    )
                                }) : <p>No Messages Yet</p>}


                            </div>

                            <div className={styles.chattingArea}>
                                <TextField value={message} onChange={(e) => setMessage(e.target.value)} id="outlined-basic" label="Enter Your chat" variant="outlined" />
                                <Button variant='contained' onClick={sendMessage}>Send</Button>
                            </div>


                        </div>
                    </div> : <></>}

                <div className={styles.buttonContainers}>
                    <IconButton onClick={handleVideo} style={{ color: "black" }}>
                            {(video === true) ? <VideocamIcon /> : <VideocamOffIcon />}
                        </IconButton>
                        <IconButton  style={{ color: "red" }}>
                            <CallEndIcon  />
                        </IconButton>
                        <IconButton onClick={handleAudio} style={{ color: "black" }}>
                            {audio === true ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>

                        {screenAvailable === true ?
                            <IconButton onClick={handleScreen} style={{ color: "black" }}>
                                {screen === true ? <ScreenShareIcon /> : <StopScreenShareIcon />}
                            </IconButton> : <></>}

                        <Badge badgeContent={newMessages} max={999} color="secondary">
                            <IconButton onClick={() => setModal(!showModal)} style={{ color: "black" }}>
                                <ChatIcon />                        </IconButton>
                        </Badge>
                </div>



                {/* displays your own webcam stream */}
                <video className={styles.meetUserVideo} ref={localVideoref} muted autoPlay></video>
                <div className={styles.conferenceView}>

                {videos.map((video) =>(
                    <div key={video.socketId}>
                        {/* <h2> {video.socketId}</h2> */}
                        {/* we dont use src or srcObject , 
                        instead we have ref variable  
                        (as for links we use srcObject and for stream we use ref)
                        data-socket={video.socketId} — this is just a custom HTML 
                        attribute to identify which peer this video belongs to */}
                        <video
                            data-socket={video.socketId}
                            ref={ref=>{
                                if(ref && video.stream){
                                    ref.srcObject = video.stream
                                }
                            }}
                            autoPlay
                        >

                        </video>
                    </div>
                ))}
                </div>
            </div>
            } 
        </div>
    )
}