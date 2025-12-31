import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Snackbar } from '@mui/material';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import CssBaseline from '@mui/material/CssBaseline';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import React from 'react';
import { AuthContext } from '../contexts/AuthContext';

//some personalisations
const defaultTheme = createTheme({
  palette: {
    primary: {
      main: "#8ca9f8",   // your custom color
    },
    text: {
      // primary: "#000000",  // default text
      primary: "#6b7280", // custom gray
    },
  },typography: {
    fontFamily: [
      "Roboto", // fallback
      "Merriweather",
      "serif",
    ].join(","),
    h1: {
      fontFamily: "Merriweather, serif",
      fontWeight: 700,
    },
    h2: {
      fontFamily: "Merriweather, serif",
      fontWeight: 700,
    },
    h3: {
      fontFamily: "Merriweather, serif",
      fontWeight: 700,
    },
    button: {
      fontFamily: "Merriweather, serif",
      fontWeight: 700,
      textTransform: "none", // keep original casing (no ALL CAPS)
    },
  },
});

export default function Authentication() {
  
  const [username, setUsername] = React.useState();
  const [name, setName] = React.useState();
  const [email, setEmail] = React.useState();
  const [password, setPassword] = React.useState();
  //form State:0 login , 1 sign up
  const[formState, setFormState] = React.useState(0);

  const[error, setError] = React.useState();
  const[message, setMessage] = React.useState();
  const [open, setOpen] = React.useState(false);

   const { handleRegister, handleLogin } = React.useContext(AuthContext);

    let handleAuth = async () => {
        try {
            if (formState === 0) {

              let result = await handleLogin(username, password)
              console.log(result);

            }
            if (formState === 1) {
                let result = await handleRegister(name, username, email,password);
                console.log(result);
                setEmail("")
                setUsername("");
                setName("")
                setPassword("")
                setError("")
                setFormState(0)
                setMessage(result);
                setOpen(true);
                
                
            }
        } catch (err) {

            console.log(err);
            let message = "Something went wrong";
           if (err.response && err.response.data && err.response.data.message) {
                message = err.response.data.message;
            } else if (err.message) {
                message = err.message; // fallback to generic JS error
            }
            setError(message);
        }
    }


  return (
    <ThemeProvider theme={defaultTheme}>
      <Container component="main" maxWidth="xs">
        <CssBaseline />
        <Box
          sx={{
            marginTop: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {/* Icon */}
          <Avatar sx={{ m: 1, bgcolor: '#8ca9f8' }}>
            <LockOutlinedIcon />
          </Avatar>
<br />

          <div >
            <Button variant={formState===0?"contained":""}  onClick={()=> setFormState(0)}>Sign In</Button>
            <Button variant={formState===1?"contained":""}  onClick={()=> setFormState(1)}>Sign Up</Button>
          </div>
<br />

          {/* Form */}
          <Box component="form" noValidate sx={{ mt: 1 }}>
            {formState===1?
              <TextField
                margin="normal"
                required
                fullWidth
                id="fullname"
                label="Fullname"
                name="fullname"
                value={name}
                onChange={(e)=> setName(e.target.value)}
               
              />              
            : <></>}     
            <TextField
              margin="normal"
              required
              fullWidth
              id="username"
              label="Username"
              name="username"
              value={username}
              onChange={(e)=> setUsername(e.target.value)}
             
            />
            {formState===1? 
            <TextField
                margin="normal"
                required
                fullWidth
                id="email"
                label="Email Address"
                name="email"
                value={email}
                onChange={(e)=> setEmail(e.target.value)}
       
              />:<></>}
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password" 
              type="password"
              id="password"
              value={password}
              onChange={(e)=> setPassword(e.target.value)}
            />
            <p style={{color:"red"}}> {error} </p>
            <Button
        
              type="button"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
               onClick={handleAuth}
            >
              {formState===0?"Login": "Register"}
            </Button>
          </Box>
        </Box>
      </Container>
          <Snackbar

                open={open}
                autoHideDuration={4000}
                message={message}
            />
    </ThemeProvider>
  );
}
