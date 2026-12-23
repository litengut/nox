/** The part of Node's `assert` that Babel uses. Babel calls the module itself, so this is CommonJS. */
function assert(value, message) {
  if (!value) assert.fail(message);
}
assert.fail = (message) => {
  throw new Error(message || "Assertion failed.");
};
module.exports = assert;
