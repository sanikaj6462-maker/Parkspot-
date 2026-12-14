const dotenv = require('dotenv');
const { connectDB, disconnectDB } = require('./config/db');
const { seedAll } = require('./utils/seedData');

// Load environment variables
dotenv.config();

const run = async () => {
  try {
    await connectDB();
    await seedAll();
    console.log('✨ Data successfully seeded into ParkSpot MongoDB database.');
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
};

run();
