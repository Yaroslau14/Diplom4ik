import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from './models/User.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ База даних MongoDB успішно підключена!');
  } catch (error) {
    console.error('❌ Помилка підключення:', error.message);
  }
};
connectDB();

// ==========================================
// ШЛЯХ РЕЄСТРАЦІЇ
// ==========================================
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    const newUser = new User({ username, email, passwordHash: hashedPassword });
    await newUser.save();
    
    res.status(201).json({ message: 'Користувач успішно зареєстрований!' });
  } catch (error) {
    res.status(500).json({ error: 'Помилка реєстрації: ' + error.message });
  }
});

// ==========================================
// ШЛЯХ ЛОГІНУ (ВХОДУ)
// ==========================================
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Користувача з таким email не знайдено' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Невірний пароль' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role }, 
      process.env.JWT_SECRET, 
      { expiresIn: '24h' }
    );

    res.json({ message: 'Вхід успішний!', token, username: user.username });
  } catch (error) {
    res.status(500).json({ error: 'Помилка входу: ' + error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Сервер працює на порту ${PORT}`);
});