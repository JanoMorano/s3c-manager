'use strict';

const MIN_LENGTH = 10;

/** Returns 'too_short', 'policy' or null. Applies to every way of setting a local password. */
function checkPassword(password) {
    const value = String(password ?? '');
    if (value.length < MIN_LENGTH) return 'too_short';
    const classes = [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/];
    return classes.every((pattern) => pattern.test(value)) ? null : 'policy';
}

module.exports = { checkPassword, MIN_LENGTH };
