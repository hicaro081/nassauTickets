require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const tickets = require('./routes/tickets');
const app = express();
app.use(cors());
app.use(express.json());
app.get('/', (req,res) => res.json({ name:'nassauTickets API', status:'online' }));
app.get('/health', async (req,res) => {
  try { await db.query('SELECT 1'); res.json({ api:'online', database:'online' }); }
  catch(e) { res.status(503).json({ api:'online', database:'offline' }); }
});
app.use('/api/tickets', tickets);
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Servidor rodando na porta ${port}`));
