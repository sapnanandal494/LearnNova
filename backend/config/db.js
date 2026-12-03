import mongoose from 'mongoose';

export let isDbConnected = false;

const isCloudEnvironment = () =>
  Boolean(
    process.env.RAILWAY_ENVIRONMENT ||
    process.env.RAILWAY_ENVIRONMENT_NAME ||
    process.env.RAILWAY_PROJECT_ID ||
    process.env.RENDER ||
    process.env.NODE_ENV === 'production'
  );

const appendDbName = (uri, dbName = 'learnnova') => {
  if (!uri.includes('mongodb.net')) return uri;
  // Already has a database path like mongodb.net/learnnova or mongodb.net/mydb
  if (/mongodb\.net\/[^?]+/.test(uri)) return uri;
  if (uri.includes('mongodb.net/?')) {
    return uri.replace('mongodb.net/?', `mongodb.net/${dbName}?`);
  }
  if (uri.includes('mongodb.net/')) {
    return uri.replace('mongodb.net/', `mongodb.net/${dbName}`);
  }
  return uri.replace('mongodb.net', `mongodb.net/${dbName}`);
};

export const connectDB = async () => {
  const configuredUri =
    process.env.MONGODB_URI?.trim() ||
    process.env.MONGO_URL?.trim() ||
    process.env.MONGODB_URL?.trim() ||
    process.env.MONGO_URI?.trim() ||
    '';

  if (!configuredUri) {
    if (isCloudEnvironment()) {
      console.warn('[MongoDB] ⚠️  MONGODB_URI is not set in environment variables.');
      console.warn('[MongoDB] 👉 Add MONGODB_URI in Railway → Service → Variables to persist data in MongoDB Atlas.');
      console.warn('[MongoDB] ⚡ Running in in-memory mode with full seed data.');
      isDbConnected = false;
      return false;
    }
  }

  const uri = configuredUri || 'mongodb://localhost:27017/learnnova';

  // Detect if still using placeholder
  if (uri.includes('<db_username>') || uri.includes('<db_password>')) {
    console.warn('[MongoDB] ⚠️  MONGODB_URI contains placeholder values. Update environment variables with real Atlas credentials.');
    console.warn('[MongoDB] ⚡ Operating in in-memory mode with full seed data.');
    isDbConnected = false;
    return false;
  }

  const finalUri = appendDbName(uri);
  const isLocalUri = finalUri.includes('127.0.0.1') || finalUri.includes('localhost');

  try {
    const conn = await mongoose.connect(finalUri, {
      serverSelectionTimeoutMS: isLocalUri ? 3000 : 10000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: isLocalUri ? 3000 : 10000,
      retryWrites: true,
      w: 'majority',
    });

    isDbConnected = true;
    console.log(`[MongoDB] ✅ Connected to MongoDB: ${conn.connection.host}`);
    console.log(`[MongoDB] 📦 Database: ${conn.connection.name}`);

    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] ⚠️  Disconnected from MongoDB.');
      isDbConnected = false;
    });
    mongoose.connection.on('reconnected', () => {
      console.log('[MongoDB] ✅ Reconnected to MongoDB.');
      isDbConnected = true;
    });
    mongoose.connection.on('error', (err) => {
      console.error('[MongoDB] Connection error:', err.message);
    });

    return true;
  } catch (error) {
    isDbConnected = false;

    if (error.message?.includes('Authentication failed') || error.message?.includes('bad auth')) {
      console.error('[MongoDB] ❌ Authentication failed — check your username and password in MONGODB_URI.');
    } else if (error.message?.includes('ENOTFOUND') || error.message?.includes('getaddrinfo')) {
      console.error('[MongoDB] ❌ Could not reach MongoDB cluster — check your cluster hostname in MONGODB_URI.');
    } else if (error.message?.includes('IP') || error.message?.includes('whitelist') || error.message?.includes('not allowed')) {
      console.error('[MongoDB] ❌ IP not whitelisted — go to Atlas → Network Access → Add IP Address → Allow from Anywhere (0.0.0.0/0).');
    } else if (error.message?.includes('timed out') || error.message?.includes('ETIMEDOUT')) {
      console.error('[MongoDB] ❌ Connection timed out — check Network Access in Atlas (allow 0.0.0.0/0).');
    } else if (error.message?.includes('ECONNREFUSED')) {
      console.warn('[MongoDB] ⚠️  No local MongoDB instance running on localhost:27017.');
    } else {
      console.error(`[MongoDB] ❌ Connection failed: ${error.message}`);
    }

    console.warn('[MongoDB] ⚡ Falling back to in-memory mode with full seed data. All features remain functional.');
    return false;
  }
};
