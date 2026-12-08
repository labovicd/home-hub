const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");

const PIN = process.env.PIN || "1234";
const DB_FILE = process.env.DB_FILE || "home.db";
const db = new Database(DB_FILE);
db.pragma("journal_mode = WAL");
db.exec(`CREATE TABLE IF NOT EXISTS items(
  id TEXT PRIMARY KEY, sec TEXT, text TEXT,
  done INTEGER DEFAULT 0, due TEXT DEFAULT '', ts INTEGER, doneAt INTEGER DEFAULT 0)`);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// shared PIN check for all API routes
app.use("/api", (req, res, next) =>
  req.get("x-pin") === PIN
    ? next()
    : res.status(401).json({ error: "bad pin" }),
);

app.get("/api/items", (_, res) =>
  res.json(db.prepare("SELECT * FROM items").all()),
);

app.put("/api/items/:id", (req, res) => {
  const i = req.body;
  db.prepare(
    `INSERT INTO items(id,sec,text,done,due,ts,doneAt)
    VALUES(@id,@sec,@text,@done,@due,@ts,@doneAt)
    ON CONFLICT(id) DO UPDATE SET text=@text,done=@done,due=@due,doneAt=@doneAt`,
  ).run({
    id: req.params.id,
    sec: i.sec,
    text: i.text,
    done: i.done ? 1 : 0,
    due: i.due || "",
    ts: i.ts || Date.now(),
    doneAt: i.doneAt || 0,
  });
  res.json({ ok: true });
});

app.delete("/api/items/:id", (req, res) => {
  db.prepare("DELETE FROM items WHERE id=?").run(req.params.id);
  res.json({ ok: true });
});

app.listen(process.env.PORT || 3000, () => console.log("Home Hub running"));
