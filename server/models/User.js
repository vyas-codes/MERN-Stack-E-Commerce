const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      //required: true,
      default:null
    },
    googleId: {
        type:String,
        default:null
    },
    role: {
      type: String,
      enum: ['user', 'seller', 'admin'],
      default: 'user',
    },
  },
  {
    timestamps: true,
  }
);
userSchema.index({
  email:1,
});
module.exports = mongoose.model('User', userSchema);