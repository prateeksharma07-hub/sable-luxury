import assert from 'node:assert/strict';
import { checkProduction } from './production-check.mjs';

await checkProduction(async (browser, url) => {
 const page = await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(url);
 await page.locator('.hero[data-phase=end]').waitFor();
 for (const width of [360,390,768,1024,1440,1920]) {
  await page.setViewportSize({width,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow at '+width);
 }
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:/size guide/i}).click();
 await page.getByRole('button',{name:'Close size guide'}).click();
 await page.getByRole('group',{name:'Product colorway'}).getByRole('button',{name:'Bone',exact:true}).click();
 await page.getByRole('button',{name:'40',exact:true}).click();
 await page.getByRole('group',{name:'Quantity',exact:true}).getByRole('button',{name:'Increase quantity'}).click();
 await page.getByRole('button',{name:/add to bag/i}).click();
 const bag=page.getByRole('dialog',{name:'Shopping bag'});
 await bag.getByText('BONE',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sable-bag'))[0].qty),2);
 await bag.getByRole('button',{name:/proceed to checkout/i}).click();
 const checkout=page.getByRole('dialog',{name:'SABLE checkout'});
 await checkout.locator('[type=submit]').click();
 await checkout.locator('#chk-email[aria-invalid=true]').waitFor();
 await checkout.locator('.checkout-demo-btn').click();
 await checkout.locator('[type=submit]').click();
 await checkout.getByText(/allocation confirmed/i).waitFor();
 await checkout.getByRole('button',{name:'Close checkout'}).click();
 await page.locator('#email').fill('reader@example.test');
 await page.getByRole('button',{name:/join/i}).click();
 await page.getByText('Registered locally on this device.').waitFor();
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.reload();
 await page.locator('[data-wake]').click();
 await page.locator('[data-skip]').click();
 await page.locator('.hero[data-phase=end]').waitFor();
 await page.locator('[data-replay]').click();
 await page.locator('[data-skip]').click();
 await page.locator('.hero[data-phase=end]').waitFor();
 assert.deepEqual(errors,[]);
 console.log('Passed viewport checks, reduced motion, film skip/replay, size guide, colorway, quantity, bag, checkout and newsletter.');
});
