const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataPath = path.join(__dirname, 'schedule.json');
const raw = fs.readFileSync(dataPath, 'utf8');
const data = JSON.parse(raw);

const db = new DatabaseSync(path.join(__dirname, 'schedule.db'));

db.exec(
    `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL
    )`
);

db.exec(
    `CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    number TEXT NOT NULL,
    time TEXT NOT NULL,
    discipline TEXT NOT NULL,
    type TEXT NOT NULL,
    room TEXT NOT NULL,
    professor TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )`
);

const insertUser = db.prepare(
  `INSERT OR IGNORE INTO users (email, name) VALUES (?, ?)`
);

const deleteLessons = db.prepare(
  `DELETE FROM lessons WHERE user_id = (SELECT id FROM users WHERE email = ?)`
);

const insertLesson = db.prepare(
  `INSERT INTO lessons
    (user_id, day, number, time, discipline, type, room, professor)
   VALUES (
    (SELECT id FROM users WHERE email = ?),
    ?, ?, ?, ?, ?, ?, ?
   )`
);

let usersCount = 0;
let lessonsCount = 0;

for (const [email, user] of Object.entries(data)) {
  insertUser.run(email, user.name);
  usersCount++;

  deleteLessons.run(email);

  for (const lesson of user.lessons) {
    insertLesson.run(
      email,
      lesson.day,
      lesson.number,
      lesson.time,
      lesson.discipline,
      lesson.type,
      lesson.room,
      lesson.professor
    );
    lessonsCount++;
  }
}

db.close();

console.log(`Готово: ${usersCount} пользователей, ${lessonsCount} пар.`);
console.log('База schedule.db создана и заполнена.');