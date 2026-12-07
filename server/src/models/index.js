import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const { Schema } = mongoose;

/* ----------------------------- User ----------------------------- */
const addressSchema = new Schema({
  label: { type: String, default: 'Home' },
  line: { type: String, required: true },
  city: String,
  lat: Number,
  lng: Number,
});

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer', index: true },
    avatar: String,
    addresses: [addressSchema],
    isBlocked: { type: Boolean, default: false },
    settings: {
      emailNotifications: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
      smsNotifications: { type: Boolean, default: false },
    },
    // ---- provider-only fields ----
    provider: {
      category: { type: Schema.Types.ObjectId, ref: 'Service' },
      headline: String,
      bio: String,
      experience: { type: Number, default: 0 }, // years
      hourlyRate: { type: Number, default: 0 },
      isOnline: { type: Boolean, default: false },
      isVerified: { type: Boolean, default: false },
      verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
      rating: { type: Number, default: 0 },
      reviewCount: { type: Number, default: 0 },
      jobsCompleted: { type: Number, default: 0 },
      earnings: { type: Number, default: 0 },
      location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [77.5946, 12.9716] }, // [lng, lat]
      },
      locationUpdatedAt: Date,
    },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);
userSchema.index({ 'provider.location': '2dsphere' });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};
userSchema.methods.toSafe = function () {
  const o = this.toObject();
  delete o.password; delete o.resetPasswordToken; delete o.resetPasswordExpires; delete o.__v;
  if (o.role !== 'provider') delete o.provider;
  return o;
};

export const User = mongoose.model('User', userSchema);

/* ----------------------------- Service ----------------------------- */
const serviceSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, unique: true },
    description: String,
    icon: { type: String, default: 'Wrench' }, // lucide icon name
    color: { type: String, default: 'teal' },
    basePrice: { type: Number, default: 499 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
serviceSchema.pre('validate', function (next) {
  if (this.name) this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  next();
});
export const Service = mongoose.model('Service', serviceSchema);

/* ----------------------------- Booking ----------------------------- */
export const BOOKING_STATUSES = ['confirmed', 'assigned', 'on_the_way', 'arrived', 'in_progress', 'completed', 'rejected', 'cancelled'];

const bookingSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    address: { line: { type: String, required: true }, lat: Number, lng: Number },
    scheduledAt: { type: Date, required: true },
    notes: String,
    status: { type: String, enum: BOOKING_STATUSES, default: 'confirmed', index: true },
    timeline: [{ status: String, at: { type: Date, default: Date.now } }],
    price: { type: Number, default: 0 },
    commission: { type: Number, default: 0 },
    paymentMethod: { type: String, enum: ['cash', 'online'], default: 'cash' },
    review: { rating: Number, comment: String, createdAt: Date },
  },
  { timestamps: true }
);
export const Booking = mongoose.model('Booking', bookingSchema);

/* ----------------------------- Notification ----------------------------- */
const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: String,
    type: { type: String, default: 'info' },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const Notification = mongoose.model('Notification', notificationSchema);
