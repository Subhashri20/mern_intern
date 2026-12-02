const express = require('express')
const connectDB = require('./config/db')
const helmet = require('helmet')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const errorHandler = require('./middleware/errorMiddleware')

require('dotenv').config()

const app = express()

connectDB()

// CORS configuration
app.use(
  cors({
    origin: 'http://localhost:5173', // Change according to frontend port
    credentials: true,
  }),
)

app.use(helmet())

app.use(express.json())

// Read cookies from incoming requests
app.use(cookieParser())

// Routes
app.use('/auth', require('./routes/authRoutes'))
app.use('/tasks', require('./routes/taskRoutes'))
app.use('/api', require('./routes/uploadRoutes'))

app.get('/api', (req, res) => {
  res.send('Get api working')
})

// Error handler should be last
app.use(errorHandler)

app.listen(3000, () => {
  console.log('Server running on port 3000')
})
