require('dotenv').config();
const express = require('express');
const {LRUCache} = require('lru-cache');
const path = require('path');
const session = require('express-session');
const passport = require('passport');

const app = express();
const PORT = 4200;
const API_URL = 'http://localhost:4201';

const cache = new LRUCache({
  max: 100,
  ttl: 5 * 60 * 1000,
  allowStale: false,
});

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));

app.use(passport.initialize());
app.use(passport.session());

require('./passport')(passport);

app.use(express.static(path.join(__dirname, 'visual')));

app.get('/auth/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account'
  })
);

app.get('/auth/google/callback',
  passport.authenticate('google', {failureRedirect: '/'}),
  (req, res) => {res.redirect('/');}
);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'visual', 'index.html'));
});

app.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy((destroyErr) => {
      if (destroyErr) return next(destroyErr);
      res.clearCookie('connect.sid');
      res.redirect('/');
    });
  });
});

app.get('/api/my_schedule', async (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({error: 'Ошибка авторизации. Войдите через Google'});
  }

  const userEmail = req.user.emails[0].value;
  const cached = cache.get(userEmail);
  if (cached !== undefined) {
    console.log(`[CACHE HIT] для ${userEmail}`);
    if (cached === null) {
      return res.status(404).json({error: 'Расписание не найдено'});
    }
    return res.json(cached);
  }

  console.log(`[CACHE MISS] для ${userEmail}`);

  try {
    const response = await fetch(
      `${API_URL}/schedule?email=${encodeURIComponent(userEmail)}`,
      {signal: AbortSignal.timeout(3000)}
    );

    if (response.status === 404) {
      cache.set(userEmail, null);
      return res.status(404).json({error: 'Расписание не найдено'});
    }
    if (!response.ok) {
      throw new Error(`API responded ${response.status}`);
    }
    
    const data = await response.json();
    cache.set(userEmail, data);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

app.use((err, req, res, next) => {
  console.error('[ERROR]', err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({error: 'Внутренняя ошибка сервера'});
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
