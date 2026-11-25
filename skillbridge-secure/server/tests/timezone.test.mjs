import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDate, normalizeTime, toMysqlUtc, computeDueAndRemindUtc } from '../utils/timezone.js';
import { parseDueTimestamp, getDefaultDate } from '../../src/utils/timezone.js';

test('normalizeDate accepts only strict UTC calendar dates', () => {
  assert.equal(normalizeDate('2026-11-25T10:00:00Z'), '2026-11-25');
  assert.equal(normalizeDate(' 2026-11-25 '), '2026-11-25');
  assert.equal(normalizeDate('25/11/2026'), null);
  assert.equal(normalizeDate(null), null);
});

test('normalizeTime validates and normalizes time values', () => {
  assert.equal(normalizeTime('18:30'), '18:30:00');
  assert.equal(normalizeTime('18:30:45'), '18:30:45');
  assert.equal(normalizeTime('24:00'), null);
  assert.equal(normalizeTime('18:60'), null);
});

test('toMysqlUtc formats dates without timezone suffix', () => {
  assert.equal(toMysqlUtc(new Date('2026-11-25T01:02:03.456Z')), '2026-11-25 01:02:03');
});

test('computeDueAndRemindUtc stores UTC and subtracts lead time', () => {
  const result = computeDueAndRemindUtc({
    due_at_utc: '2026-11-25T10:30:00Z',
    remind_before_minutes: 30,
  });
  assert.deepEqual(result, {
    dueAtMysql: '2026-11-25 10:30:00',
    remindAtMysql: '2026-11-25 10:00:00',
    leadMinutes: 30,
  });
});

test('computeDueAndRemindUtc treats date and time fallback as UTC', () => {
  const result = computeDueAndRemindUtc({
    due_date: '2026-11-25',
    due_time: '18:00',
    remind_before_minutes: 15,
  });
  assert.equal(result.dueAtMysql, '2026-11-25 18:00:00');
  assert.equal(result.remindAtMysql, '2026-11-25 17:45:00');
});

test('computeDueAndRemindUtc handles midnight boundary across UTC days', () => {
  const result = computeDueAndRemindUtc({
    due_at_utc: '2026-11-25T00:15:00Z',
    remind_before_minutes: 30,
  });
  assert.equal(result.remindAtMysql, '2026-11-24 23:45:00');
});

test('computeDueAndRemindUtc uses absolute time across DST boundary', () => {
  const result = computeDueAndRemindUtc({
    due_at_utc: '2026-03-08T07:00:00Z',
    remind_before_minutes: 60,
  });
  assert.equal(result.remindAtMysql, '2026-03-08 06:00:00');
});

test('client parseDueTimestamp reads due_at as UTC in either supported format', () => {
  const spaced = parseDueTimestamp({ due_at: '2026-03-08 07:00:00' });
  const iso = parseDueTimestamp({ due_at: '2026-03-08T07:00:00Z' });
  assert.equal(spaced.toISOString(), '2026-03-08T07:00:00.000Z');
  assert.equal(iso.getTime(), spaced.getTime());
});

test('getDefaultDate returns a UTC calendar date', () => {
  assert.match(getDefaultDate(), /^\d{4}-\d{2}-\d{2}$/);
});
