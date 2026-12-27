import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/world.js';

const A = 'alice', B = 'bob';

test('un monde neuf offre les tickets de bienvenue', () => {
  assert.equal(W.tickets(W.newWorld()), W.START_TICKETS);
});

test('installer une borne coûte des tickets, et le prix monte', () => {
  const w = W.newWorld();
  const c1 = W.cabCost(w, 'course');
  assert.ok(W.place(w, A, 'course', 2, 3, 1).ok);
  assert.equal(W.tickets(w), W.START_TICKETS - c1);
  assert.ok(W.cabCost(w, 'course') > c1);
  assert.equal(W.place(w, A, 'rythme', 2, 3, 2).ok, false, 'case occupée');
});

test('la porte et son allée restent libres', () => {
  const w = W.newWorld(); const d = W.doorTile(w);
  assert.equal(W.canPlace(w, d.x, d.y - 1), false);
});

test('les bornes avancées demandent une salle plus grande', () => {
  const w = W.newWorld();
  w.earned[A] = 10000;
  assert.equal(W.place(w, A, 'saut', 5, 4, 1).ok, false);
  assert.ok(W.extend(w, A).ok);
  assert.ok(W.place(w, A, 'saut', 5, 4, 2).ok);
  assert.ok(W.roomSize(w).w > W.ROOM_BASE.w);
});

test('un reflet exige 3 parties, puis rapporte selon le record', () => {
  const w = W.newWorld();
  const { id } = W.place(w, A, 'course', 2, 3, 1);
  assert.equal(W.reflect(w, A, id, 2).ok, false);
  for (const q of [0.5, 0.8, 0.6]) W.played(w, A, 'course', q);
  assert.equal(W.best(w, A, 'course'), 0.8);
  assert.ok(W.reflect(w, A, id, 3).ok);
  const before = W.tickets(w);
  W.accrue(w, A, 0, 10 * 60e3); // 10 minutes
  assert.ok(Math.abs(W.tickets(w) - before - 10 * W.GAMES.course.rate * 0.8) < 1e-9);
  assert.equal(W.accrue(w, B, 0, 10 * 60e3), 0, 'Bob ne compte pas les gains du reflet d’Alice');
});

test('les gains hors ligne sont plafonnés', () => {
  const w = W.newWorld();
  const { id } = W.place(w, A, 'course', 2, 3, 1);
  for (let i = 0; i < 3; i++) W.played(w, A, 'course', 1);
  W.reflect(w, A, id, 2);
  const g = W.accrue(w, A, 0, 100 * 3600e3);
  assert.equal(g, W.OFFLINE_CAP_H * 60 * W.GAMES.course.rate);
});

test('fusion : commutative, idempotente, et rien ne se perd', () => {
  const base = W.newWorld();
  const a = W.clone(base), b = W.clone(base);
  W.place(a, A, 'course', 2, 3, 10);
  W.played(a, A, 'course', 0.7);
  W.place(b, B, 'rythme', 5, 4, 11);
  W.played(b, B, 'rythme', 0.9);
  const ab = W.merge(a, b), ba = W.merge(b, a);
  assert.deepEqual(ab, ba);
  assert.deepEqual(W.merge(ab, ab), ab);
  assert.deepEqual(W.merge(W.merge(a, b), b), ab);
  assert.equal(W.cabinets(ab).length, 3, 'la borne offerte + une borne chacun');
  // les deux dépenses et les deux gains sont comptés
  const expected = W.START_TICKETS - W.cabCost(base, 'course') - W.cabCost(base, 'rythme')
    + Math.round(W.GAMES.course.pay * 0.95) + Math.round(W.GAMES.rythme.pay * 1.15);
  assert.equal(W.tickets(ab), expected);
});

test('fusion : la modification la plus récente d’une borne gagne', () => {
  const w = W.newWorld(); w.earned[A] = 1000;
  const { id } = W.place(w, A, 'course', 2, 3, 1);
  const a = W.clone(w), b = W.clone(w);
  W.move(a, A, id, 4, 4, 5);
  W.remove(b, B, id, 7);
  const m = W.merge(a, b);
  assert.equal(W.cabinets(m).length, 1, 'le rangement (plus récent) l’emporte ; reste la borne offerte');
});

test('on ne peut pas congédier le reflet de son partenaire', () => {
  const w = W.newWorld();
  const { id } = W.place(w, A, 'course', 2, 3, 1);
  for (let i = 0; i < 3; i++) W.played(w, A, 'course', 0.5);
  W.reflect(w, A, id, 2);
  assert.equal(W.dismiss(w, B, id, 3).ok, false);
  assert.ok(W.dismiss(w, A, id, 4).ok);
});
