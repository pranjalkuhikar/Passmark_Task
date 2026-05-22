import dotenv from "dotenv";
import { Mistral } from "@mistralai/mistralai";
import { chromium } from "playwright";

dotenv.config();

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY });

const AIResponse = async (instruction, dom, history) => {
  const response = await client.chat.complete({
    model: "mistral-small",
    messages: [
      {
        role: "user",
        content: `
You are an automation agent.

ONLY return JSON.
DO NOT explain.

Instruction: ${instruction}

Previous actions:
${JSON.stringify(history)}

DOM:
${JSON.stringify(dom)}

Return ONLY one step:
{"tool":"fill_element","id":1,"text":"value"}
{"tool":"click_element","id":2}
{"tool":"task_complete"}
        `,
      },
    ],
  });

  return response.choices[0].message.content.trim();
};

function extractJSON(text) {
  const match = text.match(/\{[\s\S]*?\}/);
  return match ? match[0] : null;
}

const getDOM = async (page) => {
  return await page.evaluate(() => {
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
};

const getLocator = (page, id) => {
  const selectors = [
    'input[placeholder="Username"]',
    'input[placeholder="Password"]',
    'input[type="submit"]',
  ];
  return page.locator(selectors[id - 1]);
};

const agentStep = async (page, instruction) => {
  let history = [];
  let steps = 0;

  while (steps < 5) {
    const dom = await getDOM(page);

    const aiText = await AIResponse(instruction, dom, history);

    let action;
    try {
      const clean = extractJSON(aiText);
      action = JSON.parse(clean);
    } catch {
      console.log("Invalid JSON:", aiText);
      break;
    }

    console.log("AI Action:", action);

    if (action.tool === "task_complete") break;

    const locator = getLocator(page, action.id);

    if (action.tool === "fill_element") {
      await locator.fill(action.text);
    }

    if (action.tool === "click_element") {
      await locator.click();
    }

    history.push(action);
    steps++;
  }
};

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  await page.goto("https://www.saucedemo.com/");

  await agentStep(page, "Login with standard_user and secret_sauce");

  await browser.close();
})();
