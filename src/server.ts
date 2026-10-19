import { createApp } from './app.js';
import { config } from './config/index.js';

const app = createApp();

app.listen(config.port, config.host, () => {
  console.log(`====================================================`);
  console.log(`🚀 PulseEngine démarré avec succès sur ${config.host}:${config.port}`);
  console.log(`📦 Modules disponibles : PulsePay, PulseStock, PulseEvents, PulseNotify`);
  console.log(`🔗 Endpoint de santé : http://${config.host}:${config.port}/health`);
  console.log(`====================================================`);
});
