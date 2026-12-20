require('dotenv').config();
const mongoose = require('mongoose');

// Use a separate database so real data is never touched
const testUri = process.env.MONGO_URI.replace(/\/([^/?]+)\?/, '/uptime-monitor-test?');
exports.connect = async () => {
  await mongoose.connect(testUri);
};

exports.clear = async () => {
  for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({});
};

exports.close = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};