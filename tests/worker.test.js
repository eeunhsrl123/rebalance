import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../scripts/worker.mjs';

test('HTTP redirects to HTTPS and preserves the path and query', async () => {
  const request = new Request('http://rebalance.example/learn?q=test');
  const response = await worker.fetch(request, {});
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('location'), 'https://rebalance.example/learn?q=test');
});

test('HTTPS returns the original static response and its headers', async () => {
  const request = new Request('https://rebalance.example/');
  const asset = new Response('응시점', {headers: {'X-Frame-Options': 'DENY'}});
  const response = await worker.fetch(request, {ASSETS: {fetch(input) {
    assert.equal(input, request);
    return asset;
  }}});
  assert.equal(response, asset);
});
