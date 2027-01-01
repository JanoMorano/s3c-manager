'use strict';

/**
 * Name signed under decisions, reviews and audit entries. Only the user name
 * identifies the account: e-mail and display name are editable in the profile,
 * so a user could sign as somebody else.
 */
function actorFrom(req) {
    return req.user?.username || 'unknown';
}

module.exports = { actorFrom };
