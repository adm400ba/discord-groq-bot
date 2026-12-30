class FriendlyError extends Error {
  constructor(message, code = 'friendly') {
    super(message);
    this.name = 'FriendlyError';
    this.code = code;
  }
}

module.exports = { FriendlyError };
