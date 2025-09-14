import {} from 'dotenv/config';
import mongoose, { Schema } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const userSchema = new Schema({

   username: {
      type: String, 
      required: true,
      unique: true, 
      lowercase: true, 
      trim: true, 
      index: true, 
   }, 

   email: {
      type: String, 
      required: true,
      unique: true, 
      lowercase: true, 
      trim: true, 
   },

   fullName: {
      type: String, 
      required: true, 
      trim: true, 
      index: true, 
   },

   contactNumber: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{10,15}$/, 'Please enter a valid contact number']
   },

   avatar: {
      type: String,  // cloudinary url
      default: null,  // optional
   },

   coverImage: {
      type: String,  // cloudinary url
      default: null,  // optional
   },



   password: {
      type: String, 
      required: [true, 'Password is required'], 
   },

   refreshToken: {
      type: String,
   },

   // OTP for verification
   otp: {
      code: String,        // hashed OTP
      expiresAt: Date       // expiration time
   },

   isVerified: {
      type: Boolean,
      default: false      // false until OTP verified
   },

   role: {
      type: String,
      enum: ['user', 'admin', 'moderator', 'conductor', 'driver'],  // role based access
      default: 'user'
   },

   // Secondary approval for privileged operational roles (driver/conductor)
   roleApproved: {
      type: Boolean,
      default: function() {
         // auto true for basic roles; require admin approval for operational roles
         return !['driver', 'conductor'].includes(this.role);
      }
   }

}, { timestamps: true });

// Hash password before saving
userSchema.pre("save", async function(next) {
   if (!this.isModified("password")) return next();
   this.password = await bcrypt.hash(this.password, 10);
   next();
});

// Compare password
userSchema.methods.isPasswordCorrect = async function(password) {
   return await bcrypt.compare(password, this.password);
}

// Compare OTP
userSchema.methods.isOTPValid = async function(otp) {
   if (!this.otp?.code) return false;
   const isMatch = await bcrypt.compare(otp, this.otp.code);
   const notExpired = this.otp.expiresAt > new Date();
   return isMatch && notExpired;
}

// Generate JWT access token
userSchema.methods.generateAccessToken = function() {
   return jwt.sign({
         _id: this._id, 
         email: this.email, 
         username: this.username, 
         fullName: this.fullName,
         role: this.role
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: process.env.ACCESS_TOKEN_EXPIRY }
   );
}

// Generate JWT refresh token
userSchema.methods.generateRefreshToken = function() {
   return jwt.sign({
         _id: this._id, 
         email: this.email, 
         username: this.username, 
         fullName: this.fullName,
         role: this.role
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRY }
   );
}

export const User = mongoose.model("User", userSchema);
