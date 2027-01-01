'use strict';

/**
 * Maps PostgreSQL errors caused by request data to HTTP responses. Without it
 * an unknown code, a malformed id or a duplicate ended as 500.
 */
const CLIENT_ERRORS = {
    23505: { status: 409, error: 'Záznam se stejným klíčem už existuje.' },
    23503: { status: 422, error: 'Záznam odkazuje na neexistující položku.' },
    23514: { status: 422, error: 'Hodnota nevyhovuje omezení databáze.' },
    23502: { status: 422, error: 'Chybí povinná hodnota.' },
    22001: { status: 422, error: 'Hodnota je příliš dlouhá.' },
    22003: { status: 422, error: 'Číslo je mimo povolený rozsah.' },
    '22P02': { status: 400, error: 'Neplatný formát hodnoty.' },
    22007: { status: 400, error: 'Neplatné datum.' },
    22008: { status: 400, error: 'Datum je mimo povolený rozsah.' },
};

// An audit_log violation is a defect of the application, not of the request.
const INTERNAL_TABLES = new Set(['audit_log']);

function mapDbError(err) {
    if (!err?.code || INTERNAL_TABLES.has(err.table)) return null;
    return CLIENT_ERRORS[err.code] ?? null;
}

module.exports = { mapDbError };
