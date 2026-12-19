process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-123456';

const mockModel = () => ({
  find: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
  updateOne: jest.fn()
});

jest.mock('../src/models/Image', () => mockModel());
jest.mock('../src/models/Trip', () => mockModel());
jest.mock('../src/models/Truck', () => mockModel());
jest.mock('../src/models/Transporter', () => mockModel());
jest.mock('../src/models/User', () => mockModel());
jest.mock('../src/utils/session', () => ({
  getSessionUser: async (token) => require('jsonwebtoken').verify(token, process.env.JWT_SECRET)
}));
jest.mock('../src/services/auditService', () => ({ log: jest.fn() }));
jest.mock('../src/services/imageService', () => ({
  uploadBuffer: jest.fn(),
  destroyFile: jest.fn(),
  fetchFile: jest.fn(),
  removeImage: jest.fn(),
  removeAllFor: jest.fn()
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');
const Image = require('../src/models/Image');
const Trip = require('../src/models/Trip');
const Truck = require('../src/models/Truck');
const Transporter = require('../src/models/Transporter');
const User = require('../src/models/User');
const imageService = require('../src/services/imageService');

const app = createApp();
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

const tokenFor = (payload) => `Bearer ${jwt.sign(payload, process.env.JWT_SECRET)}`;
const admin = tokenFor({ userId: 'admin', role: 'SUPER_ADMIN', branchId: null });
const manager = tokenFor({ userId: 'm1', role: 'BRANCH_MANAGER', branchId: 'b1' });
const outsider = tokenFor({ userId: 'm2', role: 'BRANCH_MANAGER', branchId: 'b2' });
const branchless = tokenFor({ userId: 'm3', role: 'BRANCH_MANAGER', branchId: null });

const send = (method, url, token) => request(app)[method](`/api/v1/images${url}`).set('Authorization', token);
const upload = (url, token, file = PNG) => send('post', url, token).attach('image', file, 'photo.png');

const storedImage = (overrides = {}) => ({
  _id: 'i1',
  entityType: 'TRIP',
  entityId: 't1',
  category: 'FUEL_RECEIPT',
  uploadedBy: 'm1',
  ...overrides
});

beforeEach(() => {
  jest.resetAllMocks();
  Trip.findById.mockResolvedValue({ _id: 't1', branchId: 'b1', status: 'PENDING' });
  Image.find.mockReturnValue({ sort: async () => [storedImage()] });
  Image.countDocuments.mockResolvedValue(0);
  Image.create.mockImplementation(async (doc) => ({ _id: 'new', ...doc }));
  imageService.uploadBuffer.mockResolvedValue({ public_id: 'p1', version: 1, format: 'png', bytes: 70 });
  imageService.fetchFile.mockResolvedValue({ contentType: 'image/png', body: PNG });
});

test('requires login', async () => {
  expect((await request(app).get('/api/v1/images/i1/file')).status).toBe(401);
});

test.each([
  ['own branch manager', manager, 200],
  ['super admin', admin, 200],
  ['other branch manager', outsider, 403],
  ['manager without a branch', branchless, 403]
])('trip images: %s', async (_name, token, status) => {
  Image.findById.mockResolvedValue(storedImage());
  expect((await send('get', '/TRIP/t1', token)).status).toBe(status);
  expect((await send('get', '/i1/file', token)).status).toBe(status);
});

test('uploads a valid image', async () => {
  const res = await upload('/TRIP/t1/FUEL_RECEIPT', manager);
  expect(res.status).toBe(201);
  expect(res.body.data.publicId).toBeUndefined();
});

test.each([
  ['another branch', outsider, '/TRIP/t1/FUEL_RECEIPT', PNG, 403],
  ['payment proof before invoicing', manager, '/TRIP/t1/PAYMENT_PROOF', PNG, 400],
  ['a category from another record type', manager, '/TRIP/t1/DRIVER_LICENCE', PNG, 400],
  ['an unknown record type', manager, '/constructor/t1/FUEL_RECEIPT', PNG, 400],
  ['a fake image', manager, '/TRIP/t1/FUEL_RECEIPT', Buffer.from('<script>alert(1)</script>'), 400],
  ['an oversized image', manager, '/TRIP/t1/FUEL_RECEIPT', Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]), 400]
])('rejects upload: %s', async (_name, token, url, file, status) => {
  expect((await upload(url, token, file)).status).toBe(status);
  expect(imageService.uploadBuffer).not.toHaveBeenCalled();
});

test('rejects uploads over the per-category limit', async () => {
  Image.countDocuments.mockResolvedValue(10);
  expect((await upload('/TRIP/t1/FUEL_RECEIPT', manager)).body.error.code).toBe('TOO_MANY_IMAGES');
});

test('cleans up the stored file when saving its record fails', async () => {
  Image.create.mockRejectedValue(new Error('db down'));
  imageService.destroyFile.mockResolvedValue();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  expect((await upload('/TRIP/t1/FUEL_RECEIPT', manager)).status).toBe(500);
  expect(imageService.destroyFile).toHaveBeenCalledWith('p1');
});

test.each([
  ['own upload', manager, 'PENDING', 'm1', 200],
  ["someone else's upload", manager, 'PENDING', 'm9', 403],
  ['own upload on a paid trip', manager, 'PAID', 'm1', 403],
  ['admin on a paid trip', admin, 'PAID', 'm1', 200]
])('delete: %s', async (_name, token, status, uploadedBy, expected) => {
  Trip.findById.mockResolvedValue({ _id: 't1', branchId: 'b1', status });
  Image.findById.mockResolvedValue(storedImage({ uploadedBy }));
  expect((await send('delete', '/i1', token)).status).toBe(expected);
  expect(imageService.removeImage).toHaveBeenCalledTimes(expected === 200 ? 1 : 0);
});

test('company-wide trucks and drivers are viewable but not editable by managers', async () => {
  Truck.findById.mockResolvedValue({ _id: 'k1', branchId: null, approvalStatus: 'APPROVED', createdBy: 'admin' });
  Transporter.findById.mockResolvedValue({ _id: 'd1', branchIds: [], approvalStatus: 'APPROVED', createdBy: 'admin' });
  expect((await send('get', '/TRUCK/k1', manager)).status).toBe(200);
  expect((await upload('/TRUCK/k1/TRUCK_PHOTO', manager)).status).toBe(403);
  expect((await send('get', '/TRANSPORTER/d1', manager)).status).toBe(200);
  expect((await upload('/TRANSPORTER/d1/DRIVER_LICENCE', manager)).status).toBe(403);
});

test('a new profile photo replaces the old one, and only on your own account', async () => {
  User.findById.mockResolvedValue({ _id: 'm1', branchId: 'b1' });
  const old = storedImage({ _id: 'old', entityType: 'USER', entityId: 'm1', category: 'PROFILE_PHOTO' });
  Image.find.mockResolvedValue([old]);
  expect((await upload('/USER/m1/PROFILE_PHOTO', manager)).status).toBe(201);
  expect(User.updateOne).toHaveBeenCalledWith({ _id: 'm1' }, { profileImageId: 'new' });
  expect(imageService.removeImage.mock.calls[0][0]).toBe(old);
  expect((await upload('/USER/m1/PROFILE_PHOTO', outsider)).status).toBe(403);
});
