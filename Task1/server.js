import dotenv from "dotenv";
import { Mistral } from "@mistralai/mistralai";

dotenv.config();

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY });

const response = await client.chat.complete({
  model: "mistral-large-latest",
  messages: [
    { role: "user", content: "What is 234 * 432? just give me final answer" },
  ],
});

console.log(response.choices[0].message.content);
