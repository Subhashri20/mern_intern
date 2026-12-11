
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
app.set('trust proxy', 1);
const server = http.createServer(app);

// Database connection
if (process.env.NODE_ENV !== 'test') {
    connectDB();
}

// Socket.IO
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

io.on('connection', (socket) => {
    console.log('A user connected');
    console.log('Socket ID:', socket.id);

    socket.on('send_welcome', () => {
        console.log('Welcome');
    });

    socket.on('disconnect', () => {
        console.log('A user disconnected');
    });
});

// Express middleware
app.use(cors({
    origin: [
        'http://localhost:5173',
        'http://localhost:5174',
        'https://mern-intern-kappa.vercel.app',
        'https://mern-intern-kappa.vercel.app/'
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(helmet());
app.use(cookieParser());
app.use(express.json());

// Routes
app.use('/auth', require('./routes/authRoutes'));
app.use('/tasks', require('./routes/taskRoutes'));
app.use('/api', require('./routes/uploadRoutes'));
app.use('/api/pdf', require('./routes/pdfRoutes'));
app.use('/ai', require('./routes/aiRoutes'));

app.get('/', (req, res) => {
    res.send('Get API working');
});

app.get('/api', (req, res) => {
    res.send('Get API working');
});

// Error handler
app.use(errorHandler);

// Start server only when running directly
const PORT = process.env.PORT || 3000;
if (require.main === module) {
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;
