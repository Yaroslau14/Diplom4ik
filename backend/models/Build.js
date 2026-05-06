import mongoose from 'mongoose';

const BuildSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  price: { type: Number, required: true },
  rating: { type: Number, default: 0.0 },
  imageUrl: { type: String },
  
  // Посилання на деталі (ObjectId)
  cpu: { type: mongoose.Schema.Types.ObjectId, ref: 'Component' },
  gpu: { type: mongoose.Schema.Types.ObjectId, ref: 'Component' },
  ram: { type: mongoose.Schema.Types.ObjectId, ref: 'Component' },
  motherboard: { type: mongoose.Schema.Types.ObjectId, ref: 'Component' },
  storage: { type: mongoose.Schema.Types.ObjectId, ref: 'Component' },
  psu: { type: mongoose.Schema.Types.ObjectId, ref: 'Component' },
  case: { type: mongoose.Schema.Types.ObjectId, ref: 'Component' },
}, { timestamps: true });

export default mongoose.model('Build', BuildSchema);