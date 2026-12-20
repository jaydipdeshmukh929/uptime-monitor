const request = require('supertest');
const app = require('../src/app');
const db = require('./setup');

beforeAll(db.connect);
beforeEach(db.clear);
afterAll(db.close);

async function signup(email) {
  const res = await request(app).post('/api/auth/register').send({ name: 'U', email, password: 'password123' });
  return { Authorization: `Bearer ${res.body.token}` };
}

describe('monitors', () => {
  test('requires authentication', async () => {
    const res = await request(app).get('/api/monitors');
    expect(res.status).toBe(401);
  });

  test('creates and lists a monitor', async () => {
    const h = await signup('a@example.com');
    const created = await request(app).post('/api/monitors').set(h).send({ name: 'Ex', url: 'https://example.com' });
    expect(created.status).toBe(201);
    const list = await request(app).get('/api/monitors').set(h);
    expect(list.body.monitors).toHaveLength(1);
  });

  test('blocks localhost and private IPs', async () => {
    const h = await signup('b@example.com');
    for (const url of ['http://localhost:3000', 'http://192.168.1.1', 'http://169.254.169.254']) {
      const res = await request(app).post('/api/monitors').set(h).send({ name: 'Bad', url });
      expect(res.status).toBe(400);
    }
  });

  test('validates interval range', async () => {
    const h = await signup('c@example.com');
    const res = await request(app).post('/api/monitors').set(h).send({ name: 'X', url: 'https://example.com', intervalMinutes: 999 });
    expect(res.status).toBe(400);
  });

  test("a user cannot access another user's monitor", async () => {
    const a = await signup('d@example.com');
    const b = await signup('e@example.com');
    const created = await request(app).post('/api/monitors').set(a).send({ name: 'Ex', url: 'https://example.com' });
    const id = created.body.monitor._id;
    expect((await request(app).get(`/api/monitors/${id}`).set(b)).status).toBe(404);
    expect((await request(app).delete(`/api/monitors/${id}`).set(b)).status).toBe(404);
  });

  test('ignores fields outside the whitelist (mass assignment)', async () => {
    const h = await signup('f@example.com');
    const res = await request(app).post('/api/monitors').set(h).send({ name: 'Ex', url: 'https://example.com', currentStatus: 'down' });
    expect(res.body.monitor.currentStatus).toBe('unknown');
  });

  test('deletes a monitor', async () => {
    const h = await signup('g@example.com');
    const created = await request(app).post('/api/monitors').set(h).send({ name: 'Ex', url: 'https://example.com' });
    const del = await request(app).delete(`/api/monitors/${created.body.monitor._id}`).set(h);
    expect(del.status).toBe(204);
  });
});