'use strict';

const express = require('express');
const http = require('http');
const { trustProxySetting, peerAddress } = require('../utils/client-address');

/** Sends the header as Next.js does (over loopback, TCP peer appended) and returns the seen addresses. */
async function seen(hops, forwarded) {
    const app = express();
    app.set('trust proxy', trustProxySetting(hops));
    app.get('/', (req, res) => res.json({ ip: req.ip, peer: peerAddress(req) }));
    const server = http.createServer(app);
    await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
    try {
        const response = await fetch(`http://127.0.0.1:${server.address().port}/`, { headers: { 'x-forwarded-for': forwarded } });
        return await response.json();
    } finally {
        await new Promise((resolve) => { server.close(resolve); });
    }
}

describe('client address', () => {
    test('without a proxy the address claimed by the client is ignored', async () => {
        expect(await seen(0, '1.1.1.1, 10.0.0.5')).toEqual({ ip: '10.0.0.5', peer: '10.0.0.5' });
    });

    test('behind one proxy the address added by the proxy is used', async () => {
        expect(await seen(1, '1.1.1.1, 10.0.0.5, 10.0.0.1')).toEqual({ ip: '10.0.0.5', peer: '10.0.0.1' });
    });

    test('without the setting it behaves as earlier versions', async () => {
        expect((await seen(null, '10.0.0.5, 10.0.0.1')).ip).toBe('10.0.0.5');
        expect((await seen(null, '10.0.0.1')).ip).toBe('10.0.0.1');
    });
});
