require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Monitor = require('../src/models/Monitor');
const Check = require('../src/models/Check');
const Incident = require('../src/models/Incident');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Monitor, Check, Incident].map((m) => m.syncIndexes()));
  const u = await User.create({ name: 'Test', email: 'Test@Example.com', passwordHash: 'x' });
  console.log('email stored as:', u.email);
  try {
    await User.create({ name: 'Dup', email: 'test@example.com', passwordHash: 'x' });
  } catch (e) {
    console.log('duplicate rejected, code:', e.code);
  }
  await User.deleteOne({ _id: u._id });
  await mongoose.disconnect();
})();
