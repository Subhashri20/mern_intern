const express = require('express')
const connectDB = require('./config/db')
const helmet = require('helmet')
const cors = require('cors')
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

// Read cookies from incoming requests without an external parser dependency.
app.use((req, res, next) => {
  req.cookies = Object.create(null)
  const cookieHeader = req.headers.cookie

  if (cookieHeader) {
    for (const cookie of cookieHeader.split(';')) {
      const separatorIndex = cookie.indexOf('=')
      if (separatorIndex < 1) continue

      const name = cookie.slice(0, separatorIndex).trim()
      const value = cookie.slice(separatorIndex + 1).trim()

      try {
        req.cookies[name] = decodeURIComponent(value)
      } catch (error) {
        return next(error)
      }
    }
  }

  next()
})

// Routes
app.use('/auth', require('./routes/authRoutes'))
app.use('/tasks', require('./routes/taskRoutes'))
app.use('/api', require('./routes/uploadRoutes'))
app.use('/ai', require('./routes/aiRoutes'))

app.get('/api', (req, res) => {
  res.send('Get api working')
})

// Error handler should be last
app.use(errorHandler)

app.listen(3000, () => {
  console.log('Server running on port 3000')
})
