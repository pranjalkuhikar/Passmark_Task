import { chromium } from "playwright";

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.goto("https://www.saucedemo.com/");

  const elements = await page.evaluate(() => {
    let result = [];
    let id = 1;
    const all = document.querySelectorAll("input,button");

    for (let i = 0; i < all.length; i++) {
      const el = all[i];

      const rect = el.getBoundingClientRect();

      if (rect.width > 0 && rect.height > 0) {
        result.push({
          id: id++,
          tag: el.tagName,
          text: el.innerText || el.value || "",
          placeholder: el.placeholder || "",
        });
      }
    }

    return result;
  });

  console.log(elements);
  await browser.close();
})();
