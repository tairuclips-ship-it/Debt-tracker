const express = require('express');
const cors = require('cors');
const path = require('path');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

const adapter = new FileSync(path.join(__dirname, 'db.json'));
const db = low(adapter);

db.defaults({
  debts: [
    { id: 1, name: 'FlexaPay', balance: 772, original: 772, apr: 0, min: 0 },
    { id: 2, name: 'Synchrony Bank', balance: 755.61, original: 755.61, apr: 0, min: 0 },
    { id: 3, name: 'Xfinity WiFi', balance: 270.96, original: 270.96, apr: 0, min: 0 },
    { id: 4, name: 'Mom', balance: 1500, original: 1500, apr: 0, min: 0 }
  ],
  extraPayment: 0,
  routineHistory: {}
}).write();

const app = express();
app.use(cors());
app.use(express.json());

// ---------- DEBTS ----------
app.get('/api/debts', (req, res) => {
  res.json({
    debts: db.get('debts').value(),
    extraPayment: db.get('extraPayment').value()
  });
});

app.post('/api/debts', (req, res) => {
  const { name, balance, apr, min } = req.body;
  if (!name || typeof balance !== 'number') {
    return res.status(400).json({ error: 'name and numeric balance are required' });
  }
  const debts = db.get('debts');
  const nextId = (debts.map('id').max().value() || 0) + 1;
  const debt = { id: nextId, name, balance, original: balance, apr: apr || 0, min: min || 0 };
  debts.push(debt).write();
  res.status(201).json(debt);
});

app.patch('/api/debts/:id/payment', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { amount } = req.body;
  if (typeof amount !== 'number' || amount <= 0) {
    return res.status(400).json({ error: 'positive numeric amount required' });
  }
  const debt = db.get('debts').find({ id }).value();
  if (!debt) return res.status(404).json({ error: 'debt not found' });
  const newBalance = Math.max(0, debt.balance - amount);
  db.get('debts').find({ id }).assign({ balance: newBalance }).write();
  res.json(db.get('debts').find({ id }).value());
});

app.delete('/api/debts/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  db.get('debts').remove({ id }).write();
  res.status(204).end();
});

app.put('/api/extra-payment', (req, res) => {
  const { amount } = req.body;
  if (typeof amount !== 'number' || amount < 0) {
    return res.status(400).json({ error: 'non-negative numeric amount required' });
  }
  db.set('extraPayment', amount).write();
  res.json({ extraPayment: amount });
});

// ---------- DAILY ROUTINE ----------
app.get('/api/routine', (req, res) => {
  res.json(db.get('routineHistory').value());
});

app.post('/api/routine/:date', (req, res) => {
  const { date } = req.params;
  const { itemId, checked } = req.body;
  if (!itemId || typeof checked !== 'boolean') {
    return res.status(400).json({ error: 'itemId and boolean checked are required' });
  }
  const history = db.get('routineHistory');
  if (!history.has(date).value()) {
    history.set(date, {}).write();
  }
  history.set(`${date}.${itemId}`, checked).write();
  res.json(history.get(date).value());
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Session tracker API running on port ${PORT}`));
