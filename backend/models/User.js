import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, default: 'user' }, // 'user' або 'admin'
}, { timestamps: true }); 
// timestamps: true автоматично додасть поля createdAt та updatedAt!

export default mongoose.model('User', UserSchema);