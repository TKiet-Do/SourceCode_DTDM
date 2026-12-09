const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const config = require('./env');

const globalState = globalThis._tdmuMongo || (globalThis._tdmuMongo = {
  client: null,
  database: null,
  connectPromise: null,
  indexesCreated: false,
});

async function connectDb(uri) {
  if (globalState.database) return globalState.database;
  if (!uri) throw new Error('Thiếu MONGODB_URI trong biến môi trường (.env hoặc Vercel Env).');

  if (!globalState.connectPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    globalState.connectPromise = client.connect()
      .then(async (connectedClient) => {
        globalState.client = connectedClient;
        const db = connectedClient.db();
        if (!globalState.indexesCreated) {
          await createIndexes(db);
          await ensureDefaultAdmin(db);
          globalState.indexesCreated = true;
        }
        globalState.database = db;
        console.log('Đã kết nối MongoDB Atlas thành công.');
        return db;
      })
      .catch((err) => {
        globalState.connectPromise = null;
        throw err;
      });
  }

  return globalState.connectPromise;
}

async function createIndexes(db) {
  try { await db.collection('users').createIndex({ email: 1 }, { unique: true }); } catch {}
  try { await db.collection('users').createIndex({ role: 1 }); } catch {}
  try { await db.collection('sessions').createIndex({ lecturerEmail: 1, startedAt: -1 }); } catch {}
  try { await db.collection('sessions').createIndex({ classCode: 1, startedAt: -1 }); } catch {}
  try { await db.collection('attendance').createIndex({ sessionId: 1, mssv: 1 }, { unique: true }); } catch {}
  try {
    await db.collection('attendance').createIndex(
      { sessionId: 1, deviceId: 1 },
      { unique: true, partialFilterExpression: { deviceId: { $type: 'string' } } }
    );
  } catch {}
  try { await db.collection('attendance').createIndex({ sessionId: 1, scannedAt: -1 }); } catch {}
  try { await db.collection('attendance').createIndex({ email: 1 }); } catch {}
  try { await db.collection('attendance').createIndex({ mssv: 1, scannedAt: -1 }); } catch {}
  try { await db.collection('attendance').createIndex({ scannedAt: -1 }); } catch {}
  try { await db.collection('password_resets').createIndex({ email: 1 }, { unique: true }); } catch {}
  try { await db.collection('password_resets').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }); } catch {}
  try { await db.collection('classConfig').createIndex({ classCode: 1, lecturerEmail: 1 }, { unique: true }); } catch {}
  try { await db.collection('audit_logs').createIndex({ createdAt: -1 }); } catch {}
}

async function ensureDefaultAdmin(db) {
  try {
    const adminEmail = config.defaultAdminEmail || 'admin@gmail.com';
    const existing = await db.collection('users').findOne({ email: adminEmail }, { projection: { _id: 1 } });
    if (!existing) {
      const hashed = await bcrypt.hash(config.defaultPassword || 'Admin@123', 10);
      await db.collection('users').updateOne(
        { email: adminEmail },
        {
          $setOnInsert: {
            email: adminEmail,
            role: 'admin',
            permission: 'edit',
            name: 'Quản trị viên',
            avatarUrl: null,
            password: hashed,
            disabled: false,
            createdAt: new Date(),
            lastLoginAt: null
          }
        },
        { upsert: true }
      );
    }
  } catch (err) {
    console.error('Không thể khởi tạo tài khoản Admin mặc định:', err.message);
  }
}

function getDb() {
  if (!globalState.database) throw new Error('Database chưa được kết nối.');
  return globalState.database;
}

async function closeDb() {
  if (globalState.client) {
    await globalState.client.close();
    globalState.client = null;
    globalState.database = null;
    globalState.connectPromise = null;
    globalState.indexesCreated = false;
  }
}

module.exports = { connectDb, getDb, closeDb };
