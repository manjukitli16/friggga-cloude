const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.send('Hello, backend!');
});

module.exports = router;
