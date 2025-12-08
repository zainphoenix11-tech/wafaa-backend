const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");
const http = require("http");
const { Server } = require("socket.io");
const db = require("./database"); // Make sure database.js is in the same folder

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" } // allow connections from your Flutter app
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
        format: "text"
      }),
    });
    const data = await res.json();
    return data.translatedText;
  } catch (err) {
    console.error("Translation error:", err);
    return text;
  }
}

// HTTP route for testing
app.get("/", (req, res) => {
  res.send("Server is running!");
});

// Socket.IO connection
io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);

  // Send existing messages on connect
  db.all("SELECT * FROM messages ORDER BY id ASC", [], (err, rows) => {
    if (!err) socket.emit("chatHistory", rows);
  });

  // Handle new messages
  socket.on("sendMessage", async ({ text, targetLang, sender, receiver }) => {
    if (!text || !targetLang || !sender || !receiver) return;

    const translated = await translateText(text, targetLang);

    // Save to DB
    db.run(
      "INSERT INTO messages (sender, receiver, original, translated) VALUES (?, ?, ?, ?)",
      [sender, receiver, text, translated],
      function (err) {
        if (err) return console.error(err);

        const message = {
          id: this.lastID,
          sender,
          receiver,
          original: text,
          translated,
          timestamp: new Date().toISOString()
        };

        // Broadcast to all clients
        io.emit("newMessage", message);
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
