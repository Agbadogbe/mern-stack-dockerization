import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import User from '../models/User.js';

process.env.JWT_SECRET = 'secret-reserve-aux-tests-automatiques';

const compte = { username: 'awa', email: 'awa@exemple.fr', password: 'mot-de-passe' };
let mongo, server, base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
  const app = express();
  app.use(express.json());
  app.use('/auth', authRoutes);
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/auth`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

const post = async (path, body) => {
  const res = await fetch(base + path, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

test("l'inscription ignore le rôle demandé et refuse un nom déjà pris", async () => {
  const res = await post('/register', { ...compte, role: 'admin' });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'user');
  assert.equal((await post('/register', { ...compte, email: 'autre@exemple.fr' })).status, 400);
});

test('une connexion incomplète est refusée sans erreur serveur', async () => {
  assert.equal((await post('/login', { email: compte.email })).status, 400);
  assert.equal((await post('/login', { email: compte.email, password: 123 })).status, 400);
});

test('après dix échecs, la connexion est bloquée', async () => {
  let status;
  for (let i = 0; i < 12; i += 1) {
    ({ status } = await post('/login', { email: compte.email, password: 'mauvais' }));
  }
  assert.equal(status, 429);
});
