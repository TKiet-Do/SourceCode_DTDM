const { runTokenTests } = require('./token_test');
const { runRateLimitAndRiskTests } = require('./rate_limit_test');
const { runSessionExportTests } = require('./session_export_test');

async function main() {
  const tokenSummary = runTokenTests();
  const rateLimitSummary = await runRateLimitAndRiskTests();
  const sessionExportSummary = await runSessionExportTests();
  console.log(JSON.stringify({ ok: true, tokenSummary, rateLimitSummary, sessionExportSummary }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
