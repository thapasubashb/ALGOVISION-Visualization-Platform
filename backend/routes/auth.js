import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import User from '../models/User.js'

const router = express.Router()

// ---------------------------------------------------------------------------
// Debug helper: prints the REAL reason a request failed into the terminal
// (or Render's "Logs" tab) and works out a plain-English hint.
// ---------------------------------------------------------------------------
const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting']

function explain(err) {
  const msg = String(err?.message || '')
  if (msg.includes('secretOrPrivateKey')) {
    return 'JWT_SECRET is missing. Add JWT_SECRET to backend/.env (or to Render > Environment) and restart.'
  }
  if (
    err?.name === 'MongooseServerSelectionError' ||
    msg.includes('buffering timed out') ||
    mongoose.connection.readyState !== 1
  ) {
    return 'MongoDB is not connected. Check MONGO_URI and that Atlas > Network Access allows your IP (0.0.0.0/0).'
  }
  if (err?.code === 11000) {
    return 'Duplicate key: an account with this email already exists.'
  }
  if (err?.name === 'ValidationError') {
    return 'Mongoose validation failed: ' + Object.values(err.errors).map((e) => e.message).join(', ')
  }
  if (msg.includes('Illegal arguments') || msg.includes('data and salt')) {
    return 'bcrypt got a bad password value (undefined or not a string).'
  }
  if (msg.includes('Authentication failed') || msg.includes('bad auth')) {
    return 'MongoDB username/password in MONGO_URI is wrong.'
  }
  return 'Unknown error. Read the stack trace above.'
}

function logFailure(label, err) {
  console.error(`\n========== ${label} FAILED ==========`)
  console.error('Error name   :', err?.name)
  console.error('Error code   :', err?.code)
  console.error('Message      :', err?.message)
  console.error('DB state     :', DB_STATES[mongoose.connection.readyState])
  console.error('JWT_SECRET   :', process.env.JWT_SECRET ? 'set' : 'MISSING')
  console.error('MONGO_URI    :', process.env.MONGO_URI ? 'set' : 'MISSING')
  console.error('LIKELY CAUSE :', explain(err))
  console.error('Stack:\n' + err?.stack)
  console.error('=====================================\n')
}

// Set DEBUG_AUTH=true in .env to ALSO show the hint inside the sign-up popup.
function clientMessage(base, err) {
  return process.env.DEBUG_AUTH === 'true' ? `${base} (${explain(err)})` : base
}

router.post('/signup', async (req, res) => {
  console.log('[signup] request received. DB state:', DB_STATES[mongoose.connection.readyState])
  try {
    const { name, password } = req.body
    // The schema stores emails lowercase + trimmed, so search with the same form.
    const email = String(req.body.email || '').trim().toLowerCase()

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are all required' })
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    const existing = await User.findOne({ email })
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' })
    }

    const hashed = await bcrypt.hash(password, 10)
    const user = await User.create({ name, email, password: hashed })

    const token = jwt.sign(
      { userId: user._id, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    console.log('[signup] success for', email)
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    })
  } catch (err) {
    logFailure('SIGNUP', err)
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists' })
    }
    res.status(500).json({ error: clientMessage('Something went wrong during signup', err) })
  }
})

router.post('/login', async (req, res) => {
  console.log('[login] request received. DB state:', DB_STATES[mongoose.connection.readyState])
  try {
    const { password } = req.body
    const email = String(req.body.email || '').trim().toLowerCase()

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const user = await User.findOne({ email })
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const match = await bcrypt.compare(password, user.password)
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const token = jwt.sign(
      { userId: user._id, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    console.log('[login] success for', email)
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    })
  } catch (err) {
    logFailure('LOGIN', err)
    res.status(500).json({ error: clientMessage('Something went wrong during login', err) })
  }
})

export default router