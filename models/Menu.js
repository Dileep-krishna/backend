const mongoose = require('mongoose');

const menuSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Menu/Item name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  price: {
    type: String,
    validate: {
      validator: function(v) {
        // Price is only required for items
        if (this.type === 'item') {
          return v && v.trim().length > 0;
        }
        return true;
      },
      message: 'Price is required for items'
    }
  },
  type: {
    type: String,
    enum: ['menu', 'item'],
    required: [true, 'Type must be either "menu" or "item"']
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Menu',
    default: null
  },
  order: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for better query performance
menuSchema.index({ parentId: 1 });
menuSchema.index({ type: 1 });
menuSchema.index({ name: 'text', description: 'text' });

// Pre-save middleware
menuSchema.pre('save', async function () {
  this.updatedAt = Date.now();
});

// Pre-update middleware
menuSchema.pre('findOneAndUpdate', async function () {
  this.set({ updatedAt: Date.now() });
});

const Menu = mongoose.model('Menu', menuSchema);
module.exports = Menu;