const { webkit } = require(process.env.SETLIST_PLAYWRIGHT);
const launch = webkit.launch.bind(webkit);
webkit.launch = options => launch({
  ...options,
  executablePath: process.env.PLAYWRIGHT_BROWSERS_PATH + '/webkit-2368/Playwright.exe'
});
