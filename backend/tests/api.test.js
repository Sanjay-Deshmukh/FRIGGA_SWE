const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-jwt-secret-for-jest-only';
process.env.NODE_ENV = 'test';

const app = require('../server');
const User = require('../models/User');
const Event = require('../models/Event');
const RSVP = require('../models/RSVP');

let mongoServer;

const futureDate = (daysAhead = 14) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().split('T')[0];
};

const pastDate = (daysAgo = 10) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().split('T')[0];
};

const buildValidEvent = (overrides = {}) => ({
  title: 'Test Cloud Native Conference',
  description:
    'A comprehensive technical conference covering Kubernetes, observability, and distributed systems architecture.',
  category: 'Technology',
  date: futureDate(14),
  startTime: '10:00',
  endTime: '17:00',
  location: 'Main Auditorium, Tech Park',
  city: 'Bengaluru',
  image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
  capacity: 2,
  ...overrides,
});

const registerUser = async (payload) => {
  const res = await request(app).post('/api/auth/register').send(payload);
  return res;
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await Promise.all([RSVP.deleteMany({}), Event.deleteMany({}), User.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Authentication API', () => {
  test('registers a new user, hashes password, and returns JWT', async () => {
    const res = await registerUser({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.password).toBeUndefined();

    const dbUser = await User.findOne({ email: 'alice@example.com' }).select('+password');
    expect(dbUser.password).not.toBe('Password123!');
  });

  test('rejects duplicate email registration with 409', async () => {
    await registerUser({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });

    const dup = await registerUser({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
  });

  test('validates password length and confirmPassword mismatch', async () => {
    const shortPwd = await registerUser({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'short',
      confirmPassword: 'short',
    });
    expect(shortPwd.status).toBe(400);

    const mismatch = await registerUser({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
      confirmPassword: 'DifferentPassword!',
    });
    expect(mismatch.status).toBe(400);
  });

  test('prevents self-registering as admin', async () => {
    const res = await registerUser({
      name: 'Sneaky User',
      email: 'sneaky@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('logs in with valid credentials and rejects invalid login', async () => {
    await registerUser({
      name: 'Carol',
      email: 'carol@example.com',
      password: 'Password123!',
    });

    const ok = await request(app).post('/api/auth/login').send({
      email: 'carol@example.com',
      password: 'Password123!',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();

    const wrongPwd = await request(app).post('/api/auth/login').send({
      email: 'carol@example.com',
      password: 'WrongPassword!',
    });
    expect(wrongPwd.status).toBe(401);

    const noUser = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'Password123!',
    });
    expect(noUser.status).toBe(401);
  });

  test('protects /api/auth/me route', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await registerUser({
      name: 'Dave',
      email: 'dave@example.com',
      password: 'Password123!',
    });

    const authed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(authed.status).toBe(200);
    expect(authed.body.data.user.email).toBe('dave@example.com');
  });
});

describe('Events Management & Authorization API', () => {
  let organizer1Token;
  let organizer2Token;
  let userToken;
  let adminToken;

  beforeEach(async () => {
    const org1 = await registerUser({
      name: 'Org One',
      email: 'org1@example.com',
      password: 'Password123!',
      role: 'organizer',
    });
    organizer1Token = org1.body.data.token;

    const org2 = await registerUser({
      name: 'Org Two',
      email: 'org2@example.com',
      password: 'Password123!',
      role: 'organizer',
    });
    organizer2Token = org2.body.data.token;

    const user = await registerUser({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123!',
    });
    userToken = user.body.data.token;

    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: admin.email,
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.token;
  });

  test('allows organizer to create, fetch, update, and delete events', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .send(buildValidEvent());

    expect(created.status).toBe(201);
    const eventId = created.body.data.event._id;
    expect(created.body.data.event.availableSeats).toBe(2);

    const list = await request(app).get('/api/events?search=Cloud&category=Technology');
    expect(list.status).toBe(200);
    expect(list.body.data.events).toHaveLength(1);

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${organizer1Token}`)
      .send({ title: 'Updated Cloud Native Summit', capacity: 50 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.event.title).toBe('Updated Cloud Native Summit');
    expect(updated.body.data.event.capacity).toBe(50);

    // Add an RSVP to verify cascade cleanup on delete
    await request(app)
      .post(`/api/rsvps/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(await RSVP.countDocuments({ event: eventId })).toBe(1);

    const del = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${organizer1Token}`);
    expect(del.status).toBe(200);
    expect(await RSVP.countDocuments({ event: eventId })).toBe(0);
  });

  test('prevents regular user from creating events or accessing organizer routes', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(buildValidEvent());
    expect(createRes.status).toBe(403);

    const mineRes = await request(app)
      .get('/api/events/mine')
      .set('Authorization', `Bearer ${userToken}`);
    expect(mineRes.status).toBe(403);
  });

  test('prevents organizer from editing or deleting another organizer event, but allows admin', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .send(buildValidEvent());
    const eventId = created.body.data.event._id;

    const otherEdit = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${organizer2Token}`)
      .send({ title: 'Hijacked Title' });
    expect(otherEdit.status).toBe(403);

    const otherDel = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${organizer2Token}`);
    expect(otherDel.status).toBe(403);

    const adminEdit = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Admin Updated Title' });
    expect(adminEdit.status).toBe(200);
    expect(adminEdit.body.data.event.title).toBe('Admin Updated Title');
  });

  test('handles invalid event data and malformed MongoDB IDs', async () => {
    const badData = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizer1Token}`)
      .send(buildValidEvent({ startTime: '18:00', endTime: '10:00' }));
    expect(badData.status).toBe(400);

    const badId = await request(app).get('/api/events/not-a-valid-id');
    expect(badId.status).toBe(400);

    const missingId = await request(app).get(`/api/events/${new mongoose.Types.ObjectId()}`);
    expect(missingId.status).toBe(404);
  });
});

describe('RSVP & Concurrency API', () => {
  let organizer;
  let organizerToken;
  let user1Token;
  let user2Token;
  let eventId;

  beforeEach(async () => {
    const orgRes = await registerUser({
      name: 'Host',
      email: 'host@example.com',
      password: 'Password123!',
      role: 'organizer',
    });
    organizer = orgRes.body.data.user;
    organizerToken = orgRes.body.data.token;

    const u1 = await registerUser({
      name: 'Attendee One',
      email: 'a1@example.com',
      password: 'Password123!',
    });
    user1Token = u1.body.data.token;

    const u2 = await registerUser({
      name: 'Attendee Two',
      email: 'a2@example.com',
      password: 'Password123!',
    });
    user2Token = u2.body.data.token;

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send(buildValidEvent({ capacity: 1 }));
    eventId = created.body.data.event._id;
  });

  test('supports full RSVP lifecycle: register, duplicate reject, full reject, cancel, re-register', async () => {
    // 1. Successful RSVP
    const first = await request(app)
      .post(`/api/rsvps/${eventId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(first.status).toBe(201);
    expect(first.body.data.event.availableSeats).toBe(0);
    expect(first.body.data.event.userRsvpStatus).toBe('confirmed');

    // 2. Duplicate RSVP rejected
    const dup = await request(app)
      .post(`/api/rsvps/${eventId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(dup.status).toBe(409);

    // 3. Full event rejected for second user
    const full = await request(app)
      .post(`/api/rsvps/${eventId}`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(full.status).toBe(400);
    expect(full.body.message).toMatch(/capacity/i);

    // 4. Cannot lower capacity below registered count
    const lowerCap = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ capacity: 0 });
    expect(lowerCap.status).toBe(400);

    // 5. Organizer can view attendees
    const attendees = await request(app)
      .get(`/api/events/${eventId}/attendees`)
      .set('Authorization', `Bearer ${organizerToken}`);
    expect(attendees.status).toBe(200);
    expect(attendees.body.data.attendees).toHaveLength(1);
    expect(attendees.body.data.attendees[0].user.email).toBe('a1@example.com');

    // 6. Regular user denied attendee list
    const forbiddenAttendees = await request(app)
      .get(`/api/events/${eventId}/attendees`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(forbiddenAttendees.status).toBe(403);

    // 7. Cancel RSVP releases seat
    const cancelled = await request(app)
      .delete(`/api/rsvps/${eventId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.event.availableSeats).toBe(1);

    // 8. User dashboard stats reflect cancelled RSVP
    const myEvents = await request(app)
      .get('/api/rsvps/my-events')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(myEvents.status).toBe(200);
    expect(myEvents.body.data.stats.cancelledRsvps).toBe(1);
    expect(myEvents.body.data.stats.totalRegistered).toBe(0);

    // 9. Re-register after cancel works cleanly
    const reReg = await request(app)
      .post(`/api/rsvps/${eventId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(reReg.status).toBe(201);
    expect(reReg.body.data.event.availableSeats).toBe(0);
  });

  test('prevents overbooking under concurrent RSVP requests for the last seat', async () => {
    const [res1, res2] = await Promise.all([
      request(app).post(`/api/rsvps/${eventId}`).set('Authorization', `Bearer ${user1Token}`),
      request(app).post(`/api/rsvps/${eventId}`).set('Authorization', `Bearer ${user2Token}`),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 400]);

    const dbEvent = await Event.findById(eventId);
    expect(dbEvent.registeredCount).toBe(1);
    expect(await RSVP.countDocuments({ event: eventId, status: 'confirmed' })).toBe(1);
  });

  test('prevents RSVP to past events', async () => {
    const pastEvent = await Event.create({
      title: 'Past Meetup',
      description: 'An event that already took place in the past for verification.',
      category: 'Networking',
      date: new Date(pastDate(10)),
      startTime: '10:00',
      endTime: '12:00',
      location: 'Old Hall',
      city: 'Mumbai',
      capacity: 20,
      registeredCount: 0,
      organizer: organizer._id,
    });

    const res = await request(app)
      .post(`/api/rsvps/${pastEvent._id}`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already ended/i);
  });
});

describe('User Profile API', () => {
  test('reads and updates user profile and password', async () => {
    const reg = await registerUser({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'OldPassword123!',
    });
    const token = reg.body.data.token;

    const getRes = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.user.name).toBe('Grace Hopper');

    const badPwd = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Admiral Grace', currentPassword: 'Wrong!', newPassword: 'NewPassword123!' });
    expect(badPwd.status).toBe(400);

    const updateOk = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Admiral Grace',
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123!',
      });
    expect(updateOk.status).toBe(200);
    expect(updateOk.body.data.user.name).toBe('Admiral Grace');

    const relogin = await request(app).post('/api/auth/login').send({
      email: 'grace@example.com',
      password: 'NewPassword123!',
    });
    expect(relogin.status).toBe(200);
  });
});
