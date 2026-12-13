import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hold, stickInput } from '../src/touch.js'

test('A floating stick ignores jitter, moves proportionally and sprints beyond the rim', () => {
  for (const radius of [48, 62, 77]) {
    assert.deepEqual(stickInput(3, -4, radius), { x: 0, y: 0, sprint: false })
    const walk = stickInput(0, -radius / 2, radius)
    assert.ok(walk.y < 0 && walk.y > -1)
    assert.equal(walk.sprint, false)
    const rim = stickInput(radius, 0, radius)
    assert.equal(rim.x, 1)
    assert.equal(rim.sprint, false)
    const run = stickInput(-radius, radius, radius)
    assert.ok(Math.abs(Math.hypot(run.x, run.y) - 1) < 1e-10)
    assert.equal(run.x, -run.y)
    assert.equal(run.sprint, true)
  }
})

function target() {
  const captured = new Set()
  return {
    setPointerCapture: id => captured.add(id),
    hasPointerCapture: id => captured.has(id),
    releasePointerCapture: id => captured.delete(id)
  }
}

test('A second finger cannot steal a hold, cancel a drag or end another action', () => {
  const move = target(), jump = target()
  const a = { pointerId: 1 }, b = { pointerId: 2 }
  const events = []
  hold(move, () => events.push('move'), () => events.push('stop'), () => events.push('drag'))
  hold(jump, () => events.push('up'), () => events.push('down'))
  move.onpointerdown(a)
  move.onpointerdown(b)
  move.onpointermove(b)
  move.onpointercancel(b)
  jump.onpointerdown(b)
  move.onpointermove(a)
  jump.onpointerup(b)
  jump.onlostpointercapture(b)
  assert.ok(move.hasPointerCapture(a.pointerId))
  move.onpointercancel(a)
  assert.deepEqual(events, ['move', 'up', 'drag', 'down', 'stop'])
})

test('Pausing with a held control releases capture and ignores delayed events', () => {
  const button = target(), first = { pointerId: 9 }, next = { pointerId: 12 }
  let releases = 0
  const reset = hold(button, () => {}, () => releases++)
  button.onpointerdown(first)
  reset()
  reset()
  assert.equal(button.hasPointerCapture(first.pointerId), false)
  button.onpointerdown(next)
  button.onlostpointercapture(first)
  assert.equal(releases, 1)
  button.onlostpointercapture(next)
  assert.equal(releases, 2)
})
