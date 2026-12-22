const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const helloRouter = require('./routes/hello');
const usersRouter = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/api/hello', helloRouter);
app.use('/api/users', usersRouter);
app.use(express.static(path.join(__dirname, 'public')));

async function startServer() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/backend_db'
    );
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`Frontend and API server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exitCode = 1;
  }
}

startServer();

module.exports = app;
