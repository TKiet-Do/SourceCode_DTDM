const assert = require('assert');
const sessionRoutes = require('../src/routes/sessionRoutes');

async function runSessionExportTests() {
  const mockRecords = [
    {
      mssv: '2324802010001',
      name: 'Nguyen Van A',
      email: 'a@student.tdmu.edu.vn',
      scannedAt: new Date('2026-12-10T01:30:00Z'),
      manualByLecturer: false,
      punctuality: 'on_time',
      distanceMeters: 18,
      riskScore: 0,
      riskLevel: 'low'
    },
    {
      mssv: '2324802010002',
      name: 'Tran Thi B',
      email: '',
      scannedAt: new Date('2026-12-10T01:35:00Z'),
      manualByLecturer: true,
      distanceMeters: null,
      riskScore: null,
      riskLevel: null
    }
  ];

  const mockDb = {
    collection() {
      return {
        find() {
          return {
            sort() {
              return {
                async toArray() {
                  return mockRecords;
                }
              };
            }
          };
        }
      };
    }
  };

  const csv = await sessionRoutes.buildSessionCsv(mockDb, 'mock-session-id');
  const lines = csv.split('\r\n');
  assert.strictEqual(lines.length, 3, 'Expected header + 2 rows in CSV');
  assert(lines[0].includes('Hình thức'), 'CSV header must include Hình thức column');
  assert(lines[1].includes('"Quét QR"') && lines[1].includes('"Đúng giờ"'), 'Row 1 must mark Quét QR & Đúng giờ');
  assert(lines[2].includes('"Thủ công"'), 'Row 2 must mark Thủ công for manualByLecturer record');

  assert.strictEqual(sessionRoutes.isSessionExpired({ endsAt: new Date(Date.now() - 1000) }), true);
  assert.strictEqual(sessionRoutes.isSessionExpired({ endsAt: new Date(Date.now() + 60000) }), false);

  return { csvRows: lines.length, hasMethodColumn: true, sessionExpiryChecked: true };
}

if (require.main === module) {
  runSessionExportTests()
    .then((out) => console.log(JSON.stringify(out, null, 2)))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { runSessionExportTests };
