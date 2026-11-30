
const express = require('express');
const connectDB = require('./config/db');
const helmet = require('helmet');

const app = express();
const errorHandler = require('./middleware/errorMiddleware');

require('dotenv').config();

app.use(helmet());
app.use(express.json());


// Connect to MongoDB
connectDB();

app.use('/tasks', require('./routes/taskRoutes'));

app.get('/', (req, res) => {
    console.log("Helmet Headers:");
    console.log(res.getHeaders());
    res.send("Get api working");
});

app.get('/api', (req, res) => {
    console.log("Helmet Headers:");
    console.log(res.getHeaders());
    res.send("Get api working");
});

app.use(errorHandler);
app.listen(3000, () => {
    console.log('Server running on 3000');
});
