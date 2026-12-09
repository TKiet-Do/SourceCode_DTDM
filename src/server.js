const { connectDb } = require('./config/db');
const config = require('./config/env');
const app = require('./app');
const { getLocalLanIp } = require('./services/qrService');

async function start() {
  await connectDb(config.mongodbUri);
  app.listen(config.port, '0.0.0.0', () => {
    const lanIp = getLocalLanIp();
    const lanUrl = lanIp ? `http://${lanIp}:${config.port}` : config.appUrl;
    console.log(`\nTDMU Diem Danh QR Dong dang chay tai ${lanUrl}`);
    console.log(`   Moi truong: ${config.nodeEnv}`);
    console.log(`   Admin mac dinh: ${config.defaultAdminEmail} / ${config.defaultPassword}`);
    console.log(`   Dashboard (WiFi/LAN): ${lanUrl}`);
    console.log(`   Dashboard (Local): http://localhost:${config.port}\n`);
  });
}

start().catch(err => { console.error(err.message); process.exit(1); });
