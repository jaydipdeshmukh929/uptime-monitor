require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');
const { startScheduler } = require('./src/services/scheduler');

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server on ${PORT}`));
    if (process.env.NODE_ENV !== 'test') startScheduler();
  })
  .catch((err) => {
    console.error('DB connection failed:', err.message);
    process.exit(1);
  });