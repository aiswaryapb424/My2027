import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

const startServer = async () => {
  try {
    await connectDB();
    app.listen(env.PORT, () => {
      console.log(`[Server] Elevate'27 API running on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error('[Server] Failed to start because MongoDB connection failed.');
    console.error('[Server] Check MONGODB_URI in server/.env and ensure MongoDB is running.');
    process.exit(1);
  }
};

startServer();
