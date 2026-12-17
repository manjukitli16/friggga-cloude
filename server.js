const express = require('express');
const mongoose = require('mongoose');
const helloRouter = require('./routes/hello');
const usersRouter = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/api/hello', helloRouter);
app.use('/api/users', usersRouter);

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/backend_db')
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

module.exports = app;
