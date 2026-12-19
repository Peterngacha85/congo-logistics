process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-123456';

jest.mock('../src/models/User', () => ({ findOne: () => ({ select: async () => null }) }));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');

const app = createApp();
const login = (email) => request(app).post('/api/v1/auth/login').send({ email, password: 'x' });

test('login limit applies per account, not to everyone behind the same IP', async () => {
  for (let i = 0; i < 5; i += 1) expect((await login('a@test.com')).status).toBe(404);
  expect((await login(' A@test.com ')).status).toBe(429);
  expect((await login('b@test.com')).status).toBe(404);
});

test('general limit is counted per logged-in user, and ignores forged tokens', async () => {
  const remaining = async (token) => {
    const res = await request(app).get('/api/v1/nope').set('Cookie', `auth_token=${token}`);
    return Number(res.headers['ratelimit-remaining']);
  };
  const tokenFor = (userId, secret = process.env.JWT_SECRET) => jwt.sign({ userId }, secret);
  expect(await remaining(tokenFor('u1'))).toBe(999);
  expect(await remaining(tokenFor('u1'))).toBe(998);
  expect(await remaining(tokenFor('u2'))).toBe(999);
  expect(await remaining(tokenFor('u3', 'forged'))).toBeLessThan(999);
});

test('API responses are never cacheable by a CDN', async () => {
  expect((await request(app).get('/api/v1/nope')).headers['cache-control']).toBe('no-store');
});
