import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Request, Response } from 'express';

process.env.JWT_SECRET = 'synthetic-test-only-signing-value-2026';
const prisma = {
  trip: { async findFirst() { return null; }, async deleteMany() { return { count: 0 }; } },
  user: { async findFirst() { return null; } },
};
globalThis.prismaGlobal = prisma as unknown as typeof import('../src/db.js').prisma;
const { getTripById, getPublicTrip, deleteTrip } = await import('../src/controllers/tripController.js');
const { getPublicAtlasProfile } = await import('../src/controllers/trackerController.js');

function capture() {
  const reply = { code: 200, body: undefined as any };
  const res = {
    setHeader() {},
    status(code: number) { reply.code = code; return res; },
    sendStatus(code: number) { reply.code = code; },
    json(value: unknown) { reply.body = value; },
  } as unknown as Response;
  return { reply, res };
}
const request = (params: Record<string, string>, query = {}, userId?: string) =>
  ({ params, query, user: userId ? { id: userId } : undefined }) as Request;
const trip = {
  id: 'trip-1',
  userId: 'owner',
  shareSlug: 'public-itinerary',
  memoriesShareSlug: 'private-memories',
  isItineraryPublic: true,
  isMemoriesPublic: false,
  budget: 1000,
  specialInstructions: 'Private planning note',
  days: [{ notes: 'Private day note', activities: [{ name: 'Museum', notes: 'Private activity note', bookings: '[{"ref":"private"}]' }] }],
  expenses: [{ amount: 50 }],
  memories: [{ highlightStory: 'Private story' }],
};

test('private trip database operations are scoped to the authenticated owner', async t => {
  t.mock.method(prisma.trip, 'findFirst', async ({ where }: { where: { id: string; userId: string } }) =>
    where.id === trip.id && where.userId === trip.userId ? trip : null);
  const owner = capture();
  await getTripById(request({ id: trip.id }, {}, 'owner'), owner.res);
  assert.equal(owner.reply.body.trip.specialInstructions, trip.specialInstructions);

  const unrelated = capture();
  await getTripById(request({ id: trip.id }, {}, 'other'), unrelated.res);
  assert.equal(unrelated.reply.code, 404);

  t.mock.method(prisma.trip, 'deleteMany', async ({ where }: { where: { id: string; userId: string } }) => {
    assert.deepEqual(where, { id: trip.id, userId: 'other' });
    return { count: 0 };
  });
  const deletion = capture();
  await deleteTrip(request({ id: trip.id }, {}, 'other'), deletion.res);
  assert.equal(deletion.reply.code, 404);
});

test('a public Triptrail link returns only the explicitly shared view', async t => {
  t.mock.method(prisma.trip, 'findFirst', async ({ where }: { where: Record<string, unknown> }) =>
    where.isItineraryPublic === true ? trip : null);

  const itinerary = capture();
  await getPublicTrip(request({ shareSlug: trip.shareSlug }, { view: 'itinerary' }), itinerary.res);
  const shared = itinerary.reply.body.trip;
  assert.deepEqual(shared.memories, []);
  assert.deepEqual(shared.expenses, []);
  assert.equal(shared.memoriesShareSlug, undefined);
  assert.equal(shared.budget, undefined);
  assert.equal(shared.specialInstructions, undefined);
  assert.equal(shared.days[0].notes, undefined);
  assert.deepEqual(shared.days[0].activities[0].bookings, []);

  const memories = capture();
  await getPublicTrip(request({ shareSlug: trip.memoriesShareSlug }, { view: 'memories' }), memories.res);
  assert.equal(memories.reply.code, 404);
});

test('Atlas public lookup requires explicit publication and the share identifier', async t => {
  t.mock.method(prisma.user, 'findFirst', async ({ where }: { where: Record<string, unknown> }) => {
    assert.deepEqual(where, { atlasShareHash: 'at_fixture', isAtlasPublic: true });
    return null;
  });
  const atlas = capture();
  await getPublicAtlasProfile(request({ identifier: 'at_fixture' }), atlas.res);
  assert.equal(atlas.reply.code, 404);
});
