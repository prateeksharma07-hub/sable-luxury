import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { once } from 'node:events';

export async function checkProduction(run) {
 const server = await preview({preview:{host:'127.0.0.1',port:0,open:false}});
 const address = server.httpServer.address();
 let browser;
 try {
  browser = await chromium.launch({
   executablePath:process.env.CHROME_PATH || undefined,
   args:['--disable-dev-shm-usage']
  });
  await run(browser, 'http://127.0.0.1:' + address.port);
 } finally {
  await browser?.close();
  const closed = once(server.httpServer, 'close');
  server.httpServer.close();
  server.httpServer.closeAllConnections();
  await closed;
 }
}
