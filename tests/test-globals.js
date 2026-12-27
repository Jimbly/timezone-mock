var assert = require('assert');
var vm = require('vm');
var timezone_mock = require('..');

var RealDate = global.Date;
var WindowDate = vm.runInNewContext('Date');
global.window = { Date: WindowDate };

try {
  // Default registration should cover both contexts, even after re-registering.
  timezone_mock.register('US/Eastern');
  assert.notStrictEqual(global.Date, RealDate);
  assert.strictEqual(window.Date, global.Date);
  assert.strictEqual(new Date('2022-01-03T00:00:00Z').getHours(), 19);
  timezone_mock.register('UTC');
  timezone_mock.unregister();
  assert.strictEqual(global.Date, RealDate);
  assert.strictEqual(window.Date, WindowDate);

  // An explicit context should still be the only one affected.
  timezone_mock.register('UTC', window);
  assert.strictEqual(global.Date, RealDate);
  assert.notStrictEqual(window.Date, WindowDate);
  timezone_mock.unregister(window);
  assert.strictEqual(window.Date, WindowDate);

  // A partial window stub must not hide the Node global.
  global.window = {};
  timezone_mock.register('UTC');
  assert.notStrictEqual(global.Date, RealDate);
  assert.strictEqual(window.Date, undefined);
} finally {
  timezone_mock.unregister();
  delete global.window;
}
assert.strictEqual(global.Date, RealDate);

// Another clock can temporarily take over before it restores our mock.
timezone_mock.register('UTC');
var MockDate = global.Date;
global.Date = WindowDate;
timezone_mock.unregister();
assert.strictEqual(global.Date, WindowDate);
global.Date = MockDate;
timezone_mock.unregister();
assert.strictEqual(global.Date, RealDate);

// Explicit globals can be registered together and restored independently.
var first = { Date: RealDate };
var second = { Date: WindowDate };
timezone_mock.register('UTC', first);
timezone_mock.register('UTC', second);
timezone_mock.unregister(first);
assert.strictEqual(first.Date, RealDate);
assert.strictEqual(second.Date, MockDate);
timezone_mock.unregister(second);
assert.strictEqual(second.Date, WindowDate);
