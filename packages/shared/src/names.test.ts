import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateName } from './names.ts'

test('validateName', () => {
  assert.deepEqual(validateName('  '), { ok: false, error: 'empty' })
  assert.deepEqual(validateName('a'.repeat(13)), { ok: false, error: 'tooLong' })
  assert.deepEqual(validateName('F u c k y'), { ok: false, error: 'banned' })
  assert.deepEqual(validateName('Mickey', ['mickey']), { ok: false, error: 'taken' })
  assert.deepEqual(validateName(' มิกกี้  เมาส์ '), { ok: true, name: 'มิกกี้ เมาส์' })
})
