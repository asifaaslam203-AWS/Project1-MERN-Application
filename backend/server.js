import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';

const { MONGO_URL, JWT_SECRET, ADMIN_USER, ADMIN_PASSWORD } = process.env;
if (!MONGO_URL || !JWT_SECRET || !ADMIN_USER || !ADMIN_PASSWORD) {
  throw new Error('Set MONGO_URL, JWT_SECRET, ADMIN_USER, and ADMIN_PASSWORD');
}

const User = mongoose.model('User', new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true }
}));

const app = express();
app.set('trust proxy', 1);
app.use(express.json());

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

app.post('/api/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body ?? {};
  // Strings only. An object like {"$ne": null} is a NoSQL injection attempt.
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Enter username and password' });
  }
  const user = await User.findOne({ username });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Wrong username or password' });
  }
  res.json({ token: jwt.sign({ sub: username }, JWT_SECRET, { expiresIn: '1h' }) });
});

app.get('/api/home', (req, res) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const { sub } = jwt.verify(token, JWT_SECRET);
    res.json({ message: `Welcome, ${sub}` });
  } catch {
    res.status(401).json({ message: 'Please log in' });
  }
});

async function connect() {
  try {
    await mongoose.connect(MONGO_URL);
  } catch {
    console.log('Waiting for MongoDB');
    return setTimeout(connect, 3000);
  }
  if (!(await User.exists({ username: ADMIN_USER }))) {
    await User.create({
      username: ADMIN_USER,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12)
    });
    console.log('Created admin user');
  }
  app.listen(5000, () => console.log('API on 5000'));
}

connect();
