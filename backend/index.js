const express = require("express");

const app = express();
app.use(express.json({ limit: "16kb" }));
const clients = new Set();
const history = [];
let nextId = 1;

function writeMessage(client, message) {
  client.write(`id: ${message.id}\nevent: message\ndata: ${JSON.stringify(message)}\n\n`);
}

app.post("/api/messages", (req, res) => {
  const { author, text } = req.body ?? {};
  if (typeof author !== "string" || !author.trim() || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "Auteur et message requis." });
  }
  const message = { id: nextId++, author: author.trim(), text: text.trim(), at: new Date().toISOString() };
  history.push(message);
  if (history.length > 500) history.shift();
  for (const client of clients) writeMessage(client, message);
  res.status(201).json(message);
});

app.get("/api/stream", (req, res) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" });
  res.flushHeaders();
  const lastId = Number(req.get("Last-Event-ID"));
  if (Number.isSafeInteger(lastId) && lastId > 0) {
    for (const message of history) if (message.id > lastId) writeMessage(res, message);
  }
  clients.add(res);
  res.on("close", () => clients.delete(res));
});

app.listen(Number(process.env.PORT ?? 3001));
