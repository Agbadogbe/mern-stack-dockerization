import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import noteRoutes from '../routes/notes.js';
import Note from '../models/Note.js';

process.env.JWT_SECRET = 'secret-reserve-aux-tests-automatiques';

const alice = String(new mongoose.Types.ObjectId());
const bruno = String(new mongoose.Types.ObjectId());
let mongo, server, base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const app = express();
  app.use(express.json());
  app.use('/notes', noteRoutes);
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/notes`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

const call = async (method, path, user, body) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(user && { 'x-auth-token': jwt.sign({ user: { id: user, role: 'user' } }, process.env.JWT_SECRET) }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

test('les notes demandent un jeton', async () => {
  assert.equal((await call('GET', '')).status, 401);
});

test('chacun ne voit que ses notes', async () => {
  await call('POST', '', alice, { title: 'Courses', content: 'Riz' });
  assert.equal((await call('GET', '', alice)).body.length, 1);
  assert.equal((await call('GET', '', bruno)).body.length, 0);
});

test('modifier une note ne change pas son propriétaire', async () => {
  const { body: note } = await call('POST', '', alice, { title: 'Privée', content: 'Texte' });
  const res = await call('PUT', `/${note._id}`, alice, { title: 'Relue', user: bruno });
  assert.equal(res.body.title, 'Relue');
  assert.equal(String((await Note.findById(note._id)).user), alice);
});

test('modifier ou supprimer la note d\'un autre est refusé', async () => {
  const { body: note } = await call('POST', '', alice, { title: 'Privée', content: 'Texte' });
  assert.equal((await call('PUT', `/${note._id}`, bruno, { title: 'Volée' })).status, 401);
  assert.equal((await call('DELETE', `/${note._id}`, bruno)).status, 401);
});

test('une catégorie inconnue est refusée', async () => {
  const { body: note } = await call('POST', '', alice, { title: 'Idée', content: 'Texte' });
  assert.equal((await call('PUT', `/${note._id}`, alice, { category: 'Autre' })).status, 400);
});
