const db = require('./setup');
const Monitor = require('../src/models/Monitor');
const Incident = require('../src/models/Incident');
const User = require('../src/models/User');
const { recordResult } = require('../src/services/scheduler');
const { isPrivateIp } = require('../src/utils/urlSafety');

beforeAll(db.connect);
beforeEach(db.clear);
afterAll(db.close);

async function makeMonitor() {
  const user = await User.create({ name: 'U', email: 'u@example.com', passwordHash: 'x' });
  return Monitor.create({ user: user._id, name: 'M', url: 'https://example.com' });
}

const down = { status: 'down', statusCode: 500, responseTimeMs: 50, error: 'Expected 200, got 500' };
const up = { status: 'up', statusCode: 200, responseTimeMs: 50, error: null };

describe('incident logic', () => {
  test('opens one incident on up->down and does not duplicate on repeated failures', async () => {
    let m = await makeMonitor();
    await recordResult(m, down);
    m = await Monitor.findById(m._id);
    await recordResult(m, down);
    expect(await Incident.countDocuments({ monitor: m._id })).toBe(1);
    expect(m.currentStatus).toBe('down');
  });

  test('closes the incident and records duration on down->up', async () => {
    let m = await makeMonitor();
    await recordResult(m, down);
    m = await Monitor.findById(m._id);
    await recordResult(m, up);
    const incident = await Incident.findOne({ monitor: m._id });
    expect(incident.resolvedAt).not.toBeNull();
    expect(incident.durationMs).toBeGreaterThanOrEqual(0);
  });
});

describe('isPrivateIp', () => {
  test.each(['127.0.0.1', '10.0.0.5', '192.168.0.1', '172.16.0.1', '169.254.169.254', '::1'])('%s is private', (ip) => {
    expect(isPrivateIp(ip)).toBe(true);
  });
  test.each(['8.8.8.8', '93.184.216.34', '172.32.0.1'])('%s is public', (ip) => {
    expect(isPrivateIp(ip)).toBe(false);
  });
});
