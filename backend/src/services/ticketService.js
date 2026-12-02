const db = require('../config/db');

const TYPE_LABEL = { SP: 'Prioritária', SE: 'Retirada de exames', SG: 'Geral' };

async function audit(conn, ticketId, action, attendant, counter, details = {}) {
  await conn.execute(
    'INSERT INTO audit_log (ticket_id, action, attendant_name, counter_number, details) VALUES (?, ?, ?, ?, ?)',
    [ticketId, action, attendant || null, counter || null, JSON.stringify(details)]
  );
}

async function issue(type) {
  if (!['SP', 'SE', 'SG'].includes(type)) throw new Error('Tipo de senha inválido.');
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(
      'SELECT COALESCE(MAX(sequence_number),0)+1 AS next_seq FROM tickets WHERE ticket_type=? AND DATE(issued_at)=CURDATE() FOR UPDATE',
      [type]
    );
    const seq = rows[0].next_seq;
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth()+1).padStart(2,'0');
    const dd = String(now.getDate()).padStart(2,'0');
    const code = `${yy}${mm}${dd}-${type}${String(seq).padStart(3,'0')}`;
    const [result] = await conn.execute(
      "INSERT INTO tickets (ticket_code,ticket_type,sequence_number,status) VALUES (?,?,?,'AGUARDANDO')",
      [code,type,seq]
    );
    await audit(conn, result.insertId, 'SENHA_EMITIDA', null, null, { ticket_code: code });
    await conn.commit();
    return { id: result.insertId, ticket_code: code, ticket_type: type, label: TYPE_LABEL[type], status: 'AGUARDANDO' };
  } catch (e) { await conn.rollback(); throw e; }
  finally { conn.release(); }
}

async function nextTicket(attendant, counter) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [active] = await conn.execute(
      "SELECT id FROM tickets WHERE status='EM_ATENDIMENTO' LIMIT 1 FOR UPDATE"
    );
    if (active.length) throw new Error('Finalize o atendimento em andamento antes de chamar outra senha.');

    // Alternância SP -> (SE antes de SG) -> SP -> (SE antes de SG).
    // Se SP não existir, atende SE antes de SG; filas vazias são ignoradas.
    const [rows] = await conn.execute(
      "SELECT * FROM tickets WHERE status IN ('AGUARDANDO','EMITIDA') ORDER BY issued_at ASC FOR UPDATE"
    );
    if (!rows.length) { await conn.commit(); return null; }
    const sp = rows.find(t => t.ticket_type === 'SP');
    const se = rows.find(t => t.ticket_type === 'SE');
    const sg = rows.find(t => t.ticket_type === 'SG');
    const [last] = await conn.execute(
      "SELECT ticket_type FROM tickets WHERE status IN ('CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO','ATENDIDA') ORDER BY COALESCE(service_started_at, first_called_at, issued_at) DESC LIMIT 1"
    );
    const lastType = last[0]?.ticket_type;
    let chosen;
    if (sp && lastType !== 'SP') chosen = sp;
    else if (se) chosen = se;
    else if (sg) chosen = sg;
    else if (sp) chosen = sp;
    if (!chosen) chosen = rows[0];

    await conn.execute(
      "UPDATE tickets SET status='CHAMADA', first_called_at=NOW(), call_count=1, counter_number=?, attendant_name=? WHERE id=?",
      [counter, attendant, chosen.id]
    );
    await audit(conn, chosen.id, 'PRIMEIRA_CHAMADA', attendant, counter);
    await conn.commit();
    return { ...chosen, status: 'CHAMADA', counter_number: counter, attendant_name: attendant, first_called_at: new Date() };
  } catch (e) { await conn.rollback(); throw e; }
  finally { conn.release(); }
}

async function recall(id, attendant, counter) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.execute("SELECT * FROM tickets WHERE id=? FOR UPDATE", [id]);
    if (!r.length) throw new Error('Senha não encontrada.');
    const t = r[0];
    if (!['CHAMADA','CHAMADA_NOVAMENTE'].includes(t.status)) throw new Error('A senha não está aguardando comparecimento.');
    if (t.call_count >= 2) {
      await conn.execute("UPDATE tickets SET status='NAO_COMPARECEU' WHERE id=?", [id]);
      await audit(conn,id,'NAO_COMPARECEU',attendant,counter);
      await conn.commit();
      return { ...t, status: 'NAO_COMPARECEU' };
    }
    await conn.execute("UPDATE tickets SET status='CHAMADA_NOVAMENTE', second_called_at=NOW(), call_count=2 WHERE id=?", [id]);
    await audit(conn,id,'SEGUNDA_CHAMADA',attendant,counter);
    await conn.commit();
    return { ...t, status: 'CHAMADA_NOVAMENTE' };
  } catch(e) { await conn.rollback(); throw e; }
  finally { conn.release(); }
}

async function startService(id, attendant, counter) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.execute("SELECT * FROM tickets WHERE id=? FOR UPDATE", [id]);
    if (!r.length) throw new Error('Senha não encontrada.');
    if (!['CHAMADA','CHAMADA_NOVAMENTE'].includes(r[0].status)) throw new Error('A senha precisa estar chamada para iniciar.');
    await conn.execute("UPDATE tickets SET status='EM_ATENDIMENTO', service_started_at=NOW(), attendant_name=?, counter_number=? WHERE id=?", [attendant,counter,id]);
    await audit(conn,id,'ATENDIMENTO_INICIADO',attendant,counter);
    await conn.commit();
    return { ...r[0], status:'EM_ATENDIMENTO' };
  } catch(e) { await conn.rollback(); throw e; }
  finally { conn.release(); }
}

async function finishService(id, attendant, counter) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.execute("SELECT * FROM tickets WHERE id=? FOR UPDATE", [id]);
    if (!r.length) throw new Error('Senha não encontrada.');
    if (r[0].status !== 'EM_ATENDIMENTO') throw new Error('A senha não está em atendimento.');
    await conn.execute("UPDATE tickets SET status='ATENDIDA', service_finished_at=NOW() WHERE id=?", [id]);
    await audit(conn,id,'ATENDIMENTO_FINALIZADO',attendant,counter);
    await conn.commit();
    return { ...r[0], status:'ATENDIDA' };
  } catch(e) { await conn.rollback(); throw e; }
  finally { conn.release(); }
}
module.exports = { issue, nextTicket, recall, startService, finishService };
