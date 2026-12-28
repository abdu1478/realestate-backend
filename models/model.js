const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Property Schema
const PropertySchema = new Schema({
  images: { type: [String], default: [] },
  featured: { type: Boolean, default: false },
  price: { type: String, required: true },
  location: { type: String, required: true },
  bedrooms: { type: Number, required: true },
  bathrooms: { type: Number, required: true },
  area: { type: String, required: true },
  type: { type: String, required: true },
  yearBuilt: { type: Number, required: true },
  description: String,
  interiorDescription: String,
  features: [String],
  address: String,
  category: { type: String, enum: ["Buy", "Rent"] },
  agentId: { type: mongoose.Schema.Types.ObjectId, ref: "Agent" },
  parking: {
    type: String,
    enum: ["Available", "Not Available"],
    default: "Available",
  },
  propertyType: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

// The order listings are shown in
PropertySchema.index({ featured: -1, createdAt: -1, _id: -1 });

// Agent Schema
const AgentSchema = new Schema({
  name: String,
  title: String,
  experience: String,
  languages: [String],
  phone: String,
  email: String,
  image: String,
});

// Testimonial Schema
const TestimonialSchema = new Schema({
  name: String,
  location: String,
  testimonial: String,
  rating: Number,
});

// User Schema
  const UserSchema = new mongoose.Schema({
  supabaseId: {
    type: String,
    required: true,
    unique: true,
    index: true,      
  },

  
  email: { type: String, required: true, unique: true },
  name:  { type: String, default: "" },

  favourites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Property" }],

}, { timestamps: true });

// User message Schema
const UserMessageSchema = new Schema({
  fullName: { type: String, trim: true, required: [true, "Please enter your name."], maxlength: [120, "That name is too long."] },
  email: {
    type: String,
    trim: true,
    required: [true, "Please enter your email address."],
    maxlength: [254, "That email address is too long."],
    match: [/^\S+@\S+\.\S+$/, "Please check the email address."],
  },
  phone: { type: String, trim: true, required: [true, "Please enter your phone number."], maxlength: [40, "That phone number is too long."] },
  message: { type: String, trim: true, required: [true, "Please write a message."], maxlength: [5000, "That message is too long."] },
  subject: { type: String, required: true, maxlength: [200, "That subject is too long."] },
  status: { type: String, default: "New" },
  sourcePage: {type: String, default: "Contact Us Page"},
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property" }, 
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, 
  createdAt: { type: Date, default: Date.now },
  ipAddress: { type: String },
  userAgent: { type: String }
});

// Models
const Property = mongoose.model("Property", PropertySchema);
const Agent = mongoose.model("Agent", AgentSchema);
const Testimonial = mongoose.model("Testimonial", TestimonialSchema);
const User = mongoose.model("User", UserSchema);
const UserMessage = mongoose.model("UserMessage", UserMessageSchema);

// Export models
module.exports = {
  Property,
  Agent,
  Testimonial,
  User,
  UserMessage,
};