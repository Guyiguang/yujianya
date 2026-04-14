process.env.DATABASE_URL ??=
  'postgresql://yuer:yuer_dev@localhost:5432/yuer?schema=public';
process.env.JWT_SECRET ??=
  'e2e-jwt-secret-key-at-least-32-characters-long!!';
