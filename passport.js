require('dotenv').config();
const GoogleStrategy = require('passport-google-oauth20').Strategy;

module.exports = (passport) => {
  passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: 'http://localhost:4200/auth/google/callback'
    },
    (accessToken, refreshToken, profile, done) => {
      const email = profile.emails?.[0]?.value ?? null;
      const name = profile.displayName ?? '';
      
      if (!email) {
        return done(null, false, {message: 'Google не вернул email'});
      }

      return done(null, {email, name});
    }
  ));

  passport.serializeUser((user, done) => {
    done(null, {email: user.email, name: user.name});
  });

  passport.deserializeUser((user, done) => {
    if (!user?.email) return done(null, false);
    done(null, user);
  });
};
