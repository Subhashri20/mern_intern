
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();

require('dotenv').config();

// Import middleware
const errorHandler = require('./middleware/errorMiddleware');

// Import database
const connectDB = require('./Config/db');

// Import routes
const taskRoutes = require('./Routes/TaskRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

// Middleware
app.use(cors({
    origin: 'http://localhost:5174',
    credentials: true
}));

app.use(helmet());
app.use(express.json());

// Make uploaded images accessible through browser URLs
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Print response headers
app.use((req, res, next) => {
    res.on('finish', () => {
        console.log(res.getHeaders());
    });
    next();
});

// Database connection
connectDB();

// Task routes
app.use('/task', taskRoutes);

// Upload routes
app.use('/api', uploadRoutes);

// Home routes
app.get('/', (req, res) => {
    res.send('Get API working');
});

app.get('/api', (req, res) => {
    res.send('Get API working');
});

// Global error handler
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
