const express = require('express');
const path = require('path');
const {DatabaseSync} = require('node:sqlite');

const app = express();
const PORT = 4201;

const DELAY_MS = Number(process.env.DELAY_MS ?? 400);

const db = new DatabaseSync(path.join(__dirname, 'schedule.db'));

try {
  db.prepare('SELECT 1 FROM users LIMIT 1').get();
  console.log('[api] База schedule.db подключена');
} catch (err) {
  console.error('[api] Не удалось открыть базу:', err.message);
  process.exit(1);
}

app.get('/schedule', async (req, res) => {
  const email = req.query.email;

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: 'Введите email' });
  }

  try {
    if (DELAY_MS > 0) {
      await new Promise(r => setTimeout(r, DELAY_MS));
    }
    
    const user = db.prepare(
      `SELECT id, name FROM users WHERE email = ?`
    ).get(email);

    if (!user) {
      return res.status(404).json({error: 'Пользователь не найден'});
    }

    const lessons = db.prepare(
      `SELECT day, number, time, discipline, type, room, professor
       FROM lessons
       WHERE user_id = ?
       ORDER BY number`
    ).all(user.id);

    return res.json({
      name: user.name,
      lessons: lessons
    });
  } catch (err) {
    console.error('[api] Ошибка запроса:', err);
    return res.status(500).json({error: 'Внутренняя ошибка сервиса'});
  }
});

app.listen(PORT, () => {
  console.log(`[api] Сервис расписания запущен на http://localhost:${PORT}`);
});
