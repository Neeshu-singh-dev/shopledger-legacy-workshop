const assert = require('node:assert/strict');
const test = require('node:test');
const invoice = require('./lib/invoice');

test('invoice applies checkout pricing when an older order has no saved amounts', () => {
  const order = {
    coupon: 'SAVE10',
    items: [{ name: 'Rice', hsn: '1006', price: 600, qty: 1 }]
  };

  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    [figures.subtotal, figures.discount, figures.tax, figures.total],
    [600, 60, 27, 567]
  );
});

test('invoice retains recorded amounts and uses the recorded discount for line tax', () => {
  const order = {
    id: 1002,
    subtotal: 600,
    discount: 0,
    tax: 30,
    total: 630,
    coupon: 'SAVE10',
    items: [{ name: 'Rice', hsn: '1006', price: 600, qty: 1 }]
  };

  const figures = invoice.computeInvoiceFigures(order);

  assert.equal(figures.discount, 0);
  assert.equal(figures.rows[0].lineTax, 30);
  assert.equal(figures.cgst, 15);
  assert.equal(figures.sgst, 15);
  assert.equal(figures.total, 630);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('invoice matches checkout GST, discount, and total for a discounted HSN-rated item', () => {
  const order = {
    id: 1001,
    subtotal: 600,
    discount: 60,
    tax: 27,
    total: 567,
    coupon: 'SAVE10',
    items: [{ name: 'Rice', hsn: '1006', price: 600, qty: 1 }]
  };

  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    [figures.subtotal, figures.discount, figures.tax, figures.total],
    [600, 60, 27, 567]
  );
  assert.equal(figures.rows[0].gstPercent, 5);
  assert.equal(figures.rows[0].lineTax, 27);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});
