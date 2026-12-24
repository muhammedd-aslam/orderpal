import { test, expect } from '@playwright/test';
const API = process.env.API_URL || 'http://localhost:5000/api';
const uid = () => Date.now() + Math.floor(Math.random() * 1000);
const reg = async (request, tag = 'u') => {
  const email = `${tag}${uid()}@test.com`;
  const r = await request.post(`${API}/auth/register`, { data: { name: tag, email, password: 'password123' } });
  return { email, token: (await r.json()).token, res: r };
};
const auth = (t) => ({ Authorization: 'Bearer ' + t });

test('TC-01 register valid', async ({ request }) => {
  const { res, token } = await reg(request);
  expect(res.ok()).toBeTruthy(); expect(token).toBeTruthy();
});
test('TC-02 short password rejected', async ({ request }) => {
  const r = await request.post(`${API}/auth/register`, { data: { name: 'a', email: `a${uid()}@t.com`, password: '1234567' } });
  expect(r.status()).toBe(400);
});
test('TC-03 bad email rejected', async ({ request }) => {
  const r = await request.post(`${API}/auth/register`, { data: { name: 'a', email: 'abc', password: 'password123' } });
  expect(r.status()).toBe(400);
});
test('TC-04 duplicate email', async ({ request }) => {
  const { email } = await reg(request);
  const r = await request.post(`${API}/auth/register`, { data: { name: 'a', email, password: 'password123' } });
  expect(r.status()).toBe(409);
});
test('TC-05/06/07 login', async ({ request }) => {
  const { email } = await reg(request);
  expect((await request.post(`${API}/auth/login`, { data: { email, password: 'password123' } })).ok()).toBeTruthy();
  const bad = await request.post(`${API}/auth/login`, { data: { email, password: 'wrongpass1' } });
  const unknown = await request.post(`${API}/auth/login`, { data: { email: `no${uid()}@t.com`, password: 'password123' } });
  expect(bad.status()).toBe(401);
  expect(await unknown.json()).toEqual(await bad.json()); // same generic error
});
test('TC-08 no token', async ({ request }) => {
  expect((await request.get(`${API}/orders`)).status()).toBe(401);
});
test('TC-10 seller B cannot read seller A order', async ({ request }) => {
  const A = await reg(request, 'A'), B = await reg(request, 'B');
  const item = await (await request.post(`${API}/items`, { headers: auth(A.token), data: { name: 'Cake', price: 2400 } })).json();
  const order = await (await request.post(`${API}/orders`, { headers: auth(A.token), data: {
    customerName: 'Amal', phone: '0771234567', fulfilment: 'pickup', pickupDate: '2027-01-20',
    lines: [{ item: item._id, quantity: 2 }] } })).json();
  const r = await request.put(`${API}/orders/${order._id}`, { headers: auth(B.token), data: { paymentStatus: 'paid' } });
  expect(r.status()).toBe(404);
});
test('TC-17 price change does not alter old order', async ({ request }) => {
  const A = await reg(request, 'A');
  const item = await (await request.post(`${API}/items`, { headers: auth(A.token), data: { name: 'Box', price: 2400 } })).json();
  const order = await (await request.post(`${API}/orders`, { headers: auth(A.token), data: {
    customerName: 'Amal', phone: '0771234567', fulfilment: 'pickup', pickupDate: '2027-01-20',
    lines: [{ item: item._id, quantity: 2 }] } })).json();
  await request.put(`${API}/items/${item._id}`, { headers: auth(A.token), data: { price: 3000 } });
  const list = await (await request.get(`${API}/orders`, { headers: auth(A.token) })).json();
  const arr = Array.isArray(list) ? list : list.orders;
  expect(arr.find((o) => o._id === order._id).total).toBe(4800);
});