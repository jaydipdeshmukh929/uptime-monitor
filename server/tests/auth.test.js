const request = require('supertest');
const app = require('../src/app');
const db = require('./setup');

beforeAll(db.connect);
beforeEach(db.clear);
afterAll(db.close);

const user = { name: 'Test', email: 'test@example.com', password: 'password123' };

describe('auth', () => {
  test('registers a user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(user.email);
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(409);
  });

  test('rejects short password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...user, password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.details).toBeDefined();
  });

  test('login succeeds with the right password and fails with the wrong one', async () => {
    await request(app).post('/api/auth/register').send(user);
    const ok = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(ok.status).toBe(200);
    const bad = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrongpass1' });
    expect(bad.status).toBe(401);
  });

  test('/me requires a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});