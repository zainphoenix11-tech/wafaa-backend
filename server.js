const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");
const http = require("http");
const { Server } = require("socket.io");
const db = require("./database"); // your database.js

const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Translate function using LibreTranslate
async function translateText(text, targetLang) {
  try {
    const res = await fetch("https://libretranslate.com/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: text,
        source: "en",
        target: targetLang,
        format: "text",
      }),
    });
    const data = await res.json();
    return data.translatedText;
  } catch (err) {
    console.error("Translation error:", err);
    return text;
  }
}

// Test route
app.get("/", (req, res) => {
  res.send("Server is running!");
});

// Socket.IO connection
io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);

  // Send existing messages
  db.all("SELECT * FROM messages ORDER BY id ASC", [], (err, rows) => {
    if (!err) socket.emit("chatHistory", rows);
  });

  // Handle new messages
  socket.on("sendMessage", async ({ text, targetLang }) => {
    if (!text || !targetLang) return;

    const translated = await translateText(text, targetLang);

    db.run(
      "INSERT INTO messages (text, translated, targetLang) VALUES (?, ?, ?)",
      [text, translated, targetLang],
      function (err) {
        if (err) return console.error(err);

        const message = {
          id: this.lastID,
          text,
          translated,
          targetLang,
          createdAt: new Date().toISOString(),
        };

        io.emit("newMessage", message); // broadcast
      }
    );
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
