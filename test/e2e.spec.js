const http = require('http');
const fs = require('fs');
const path = require('path');
const { expect } = require('chai');
const puppeteer = require('puppeteer');

function createStaticServer(root, port = 8000) {
  const server = http.createServer((req, res) => {
    const reqPath = req.url === '/' ? '/index.html' : decodeURIComponent(req.url);
    const filePath = path.join(root, reqPath);
    fs.readFile(filePath, (err, data) => {
      if (err) { res.statusCode = 404; res.end('Not found'); return; }
      const ext = path.extname(filePath).toLowerCase();
      const map = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml' };
      res.setHeader('Content-Type', map[ext] || 'text/plain');
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(port, () => resolve(server)));
}

describe('Task Manager E2E', function () {
  let server, browser, page;
  before(async function () {
    this.timeout(10000);
    server = await createStaticServer(path.resolve(__dirname, '..'), 8000);
    browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    page = await browser.newPage();
  });

  after(async () => {
    if (browser) await browser.close();
    if (server) server.close();
  });

  it('adds, toggles, and deletes a task', async () => {
    await page.goto('http://localhost:8000', { waitUntil: 'networkidle2' });

    // Add
    await page.type('#task-input', 'E2E Task');
    await page.click('#add-btn');
    await page.waitForSelector('.task-item');
    const text = await page.$eval('.task-item .task-text', el => el.textContent.trim());
    expect(text).to.equal('E2E Task');

    // Toggle complete
    await page.click('.task-item .toggle');
    await page.waitForSelector('.task-item.completed');
    const completedNode = await page.$('.task-item.completed');
    expect(completedNode).to.not.be.null;

    // Delete
    await page.click('.task-item .delete');
    await page.waitForFunction(() => !document.querySelector('.task-item'));
    const items = await page.$$('.task-item');
    expect(items.length).to.equal(0);
  });
});
