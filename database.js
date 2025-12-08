const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./chat.db');

// Create tables if they don't exist
db.serialize(() => {
    // Messages table
    db.run(`
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender TEXT NOT NULL,
            receiver TEXT NOT NULL,
            original TEXT NOT NULL,
            translated TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Users table
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL
        )
    `);
});

// Function to save a message to the database
function saveMessage(sender, receiver, original, translated) {
    const stmt = db.prepare(`
        INSERT INTO messages (sender, receiver, original, translated) 
        VALUES (?, ?, ?, ?)
    `);
    stmt.run(sender, receiver, original, translated);
    stmt.finalize();
}

// Function to get all messages
function getAllMessages(callback) {
    db.all(`SELECT * FROM messages ORDER BY timestamp ASC`, [], (err, rows) => {
        if (err) {
            console.error(err);
            callback([]);
        } else {
            callback(rows);
        }
    });
}

module.exports = {
    db,
    saveMessage,
    getAllMessages
};
