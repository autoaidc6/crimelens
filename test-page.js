import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
  page.on('requestfailed', request => console.log('REQUEST FAILED:', request.url(), request.failure().errorText));

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  
  const bodySize = await page.evaluate(() => {
    return {
      html: [document.documentElement.clientWidth, document.documentElement.clientHeight],
      body: [document.body.clientWidth, document.body.clientHeight],
      root: [document.getElementById('root').clientWidth, document.getElementById('root').clientHeight]
    };
  });
  console.log('SIZES:', bodySize);
  
  await browser.close();
})();
