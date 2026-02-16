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

// Custom theme with colors and typography
const defaultTheme = createTheme({
  palette: {
    primary: { main: "#8ca9f8" },
    text: { primary: "#6b7280" }
  },
  typography: {
    fontFamily: ["Roboto", "Merriweather", "serif"].join(","),
    h1: { fontFamily: "Merriweather, serif", fontWeight: 700 },
    h2: { fontFamily: "Merriweather, serif", fontWeight: 700 },
    h3: { fontFamily: "Merriweather, serif", fontWeight: 700 },
    button: { fontFamily: "Merriweather, serif", fontWeight: 700, textTransform: "none" }
  }
});

export default function Authentication() {
  // Form state
  const [username, setUsername] = React.useState("");
  const [name, setName] = React.useState("");
  // const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [formState, setFormState] = React.useState(0); // 0 = login, 1 = signup
  const [error, setError] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [open, setOpen] = React.useState(false);

  // Auth functions from context
  const { handleRegister, handleLogin } = React.useContext(AuthContext);

  // Handle login/signup
  const handleAuth = async () => {
    try {
      if (formState === 0) {
        // LOGIN
        await handleLogin(username, password);
      }
      if (formState === 1) {
        // SIGNUP
        const result = await handleRegister(name, username, password);
        console.log(result);

        // Clear form after signup
        setName(""); setUsername(""); setPassword("");
        setError(""); setFormState(0); setMessage(result); setOpen(true);
      }
    } catch (err) {
      console.error(err);
      let message = "Something went wrong";
      if (err.response && err.response.data && err.response.data.message) {
        message = err.response.data.message;
      } else if (err.message) {
        message = err.message;
      }
      setError(message);
    }
  };

  return (
    <ThemeProvider theme={defaultTheme}>
      <Container component="main" maxWidth="xs">
        <CssBaseline />
        <Box sx={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* Avatar icon */}
          <Avatar sx={{ m: 1, bgcolor: '#8ca9f8' }}>
            <LockOutlinedIcon />
          </Avatar>
          <br />

          {/* Form state toggle buttons */}
          <div>
            <Button variant={formState === 0 ? "contained" : ""} onClick={() => setFormState(0)}>Sign In</Button>
            <Button variant={formState === 1 ? "contained" : ""} onClick={() => setFormState(1)}>Sign Up</Button>
          </div>
          <br />

          {/* Form */}
          <Box component="form" noValidate sx={{ mt: 1 }}>
            {formState === 1 && (
              <TextField
                margin="normal"
                required
                fullWidth
                id="fullname"
                label="Full Name"
                name="fullname"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
            <TextField
              margin="normal"
              required
              fullWidth
              id="username"
              label="Username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p style={{ color: "red" }}>{error}</p>

            <Button
              type="button"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              onClick={handleAuth}
            >
              {formState === 0 ? "Login" : "Register"}
            </Button>
          </Box>
        </Box>
      </Container>

      {/* Snackbar for messages */}
      <Snackbar
        open={open}
        autoHideDuration={4000}
        message={message}
        onClose={() => setOpen(false)}
      />
    </ThemeProvider>
  );
}
