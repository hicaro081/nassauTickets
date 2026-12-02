const router = require('express').Router();
const db = require('../config/db');
const service = require('../services/ticketService');

router.post('/', async (req,res) => {
  try { res.status(201).json(await service.issue(req.body.type)); }
  catch(e) { res.status(400).json({ error: e.message }); }
});
router.get('/', async (req,res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM tickets ORDER BY issued_at DESC LIMIT 100');
    res.json(rows);
  } catch(e) { res.status(500).json({ error:'Falha ao consultar senhas.' }); }
});
router.post('/next', async (req,res) => {
  try {
    const ticket = await service.nextTicket(req.body.attendant || 'Atendente', Number(req.body.counter || 1));
    res.json(ticket);
  } catch(e) { res.status(409).json({ error:e.message }); }
});
router.post('/:id/recall', async (req,res) => {
  try { res.json(await service.recall(req.params.id, req.body.attendant || 'Atendente', Number(req.body.counter || 1))); }
  catch(e) { res.status(400).json({ error:e.message }); }
});
router.post('/:id/start', async (req,res) => {
  try { res.json(await service.startService(req.params.id, req.body.attendant || 'Atendente', Number(req.body.counter || 1))); }
  catch(e) { res.status(400).json({ error:e.message }); }
});
router.post('/:id/finish', async (req,res) => {
  try { res.json(await service.finishService(req.params.id, req.body.attendant || 'Atendente', Number(req.body.counter || 1))); }
  catch(e) { res.status(400).json({ error:e.message }); }
});
router.get('/panel/latest', async (req,res) => {
  try {
    const [rows] = await db.execute(
      "SELECT ticket_code,ticket_type,counter_number,COALESCE(first_called_at,issued_at) AS called_at FROM tickets WHERE status IN ('CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO','ATENDIDA') ORDER BY first_called_at DESC LIMIT 5"
    );
    res.json(rows);
  } catch(e) { res.status(500).json({ error:'Falha ao consultar painel.' }); }
});
router.get('/reports/summary', async (req,res) => {
  try {
    const [rows] = await db.execute(
      "SELECT ticket_type, COUNT(*) issued, SUM(status='ATENDIDA') served FROM tickets WHERE DATE(issued_at)=CURDATE() GROUP BY ticket_type"
    );
    res.json(rows);
  } catch(e) { res.status(500).json({ error:'Falha ao gerar resumo.' }); }
});
module.exports = router;
