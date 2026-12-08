const path = require('path');
const { execFileSync, spawn } = require('child_process');
const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri('bangalore_game');
  console.log('In-memory MongoDB started at', uri);

  const serverRoot = path.resolve(__dirname, '..');
  const env = { ...process.env, MONGO_URI: uri };

  execFileSync(process.execPath, ['src/seed.js'], { cwd: serverRoot, env, stdio: 'inherit' });

  const api = spawn(process.execPath, ['src/index.js'], { cwd: serverRoot, env, stdio: 'inherit' });
  const shutdown = async () => {
    api.kill();
    await mongod.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  api.on('exit', async (code) => {
    await mongod.stop();
    process.exit(code ?? 0);
  });
})();
