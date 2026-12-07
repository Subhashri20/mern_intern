
const express = require('express');
const connectDB = require('./config/db');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const errorHandler = require('./middleware/errorMiddleware');
const http = require('http');
const { Server } = require('socket.io');
const initializeChatSocket = require('./sockets/chatSocket');

require('dotenv').config();

const app = express();
const server = http.createServer(app);

connectDB();

const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:5173',
      'http://localhost:5174'
    ],
    credentials: true
  }
});

initializeChatSocket(io);

// Socket connection
io.on('connection', (socket) => {
  console.log('A user connected');
  console.log('Socket ID:', socket.id);

  // Send button click
  socket.on('send_welcome', () => {
    console.log('Welcome');
  });

  // Disconnect event
  socket.on('disconnect', () => {
    console.log('A user disconnected');
  });
});

// Express CORS
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174'
  ],
  credentials: true
}));

app.use(helmet());
app.use(cookieParser());
app.use(express.json());

// Routes
app.use('/auth', require('./routes/authRoutes'));
app.use('/tasks', require('./routes/taskRoutes'));
app.use('/api', require('./routes/uploadRoutes'));
app.use('/ai', require('./routes/aiRoutes'));

app.get('/', (req, res) => {
  res.send('Get API working');
});

app.get('/api', (req, res) => {
  res.send('Get API working');
});

// Error handler
app.use(errorHandler);

// Start server
server.listen(3000, () => {
  console.log('Server running on port 3000');
});
