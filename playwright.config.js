// Браузерные проверки демо. Только локально: на страницу не влияют.
// Запуск: npm run test:e2e (нужен установленный Google Chrome).
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.js',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1',
    url: 'http://127.0.0.1:4173/',
    stdout: 'ignore',
    stderr: 'ignore',
    reuseExistingServer: true,
  },
});
