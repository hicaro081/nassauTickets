import React, { useEffect, useState } from 'react';
const API = 'http://localhost:3000/api/tickets';
async function request(path, options={}) {
  const r = await fetch(`${API}${path}`, { headers:{'Content-Type':'application/json'}, ...options });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Erro na solicitação');
  return data;
}
export default function App() {
  const [tab,setTab] = useState('totem');
  const [issued,setIssued] = useState(null);
  const [current,setCurrent] = useState(null);
  const [tickets,setTickets] = useState([]);
  const [latest,setLatest] = useState([]);
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  async function refresh() {
    try {
      const [all, panel] = await Promise.all([request(''),request('/panel/latest')]);
      setTickets(all); setLatest(panel);
      const active = all.find(t => t.status === 'CHAMADA' || t.status === 'CHAMADA_NOVAMENTE' || t.status === 'EM_ATENDIMENTO');
      setCurrent(active || null);
    } catch(e) { setMessage(e.message); }
  }
  useEffect(() => { refresh(); const t=setInterval(refresh,4000); return ()=>clearInterval(t); },[]);
  async function issue(type) {
    setBusy(true); setMessage('');
    try { setIssued(await request('',{method:'POST',body:JSON.stringify({type})})); }
    catch(e) { setMessage(e.message); } finally { setBusy(false); }
  }
  async function act(path, body={}) {
    setBusy(true); setMessage('');
    try { await request(path,{method:'POST',body:JSON.stringify(body)}); await refresh(); }
    catch(e) { setMessage(e.message); } finally { setBusy(false); }
  }
  const active = tickets.find(t => ['CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO'].includes(t.status));
  return <main>
    <header><div><h1>nassauTickets</h1><p>Controle de atendimento · Laboratório de Análises Clínicas</p></div><span className="live">● Sistema</span></header>
    <nav>{[['totem','Totem'],['attendant','Atendente'],['panel','Painel'],['reports','Relatórios']].map(([id,label])=><button className={tab===id?'selected':''} onClick={()=>setTab(id)} key={id}>{label}</button>)}</nav>
    {message && <div className="notice">{message}</div>}
    {tab==='totem' && <section className="card"><h2>Emissão de senha</h2><p>Escolha o tipo de atendimento:</p><div className="choices">
      <button disabled={busy} onClick={()=>issue('SP')}><b>SP</b><span>Senha prioritária</span></button>
      <button disabled={busy} onClick={()=>issue('SE')}><b>SE</b><span>Retirada de exames</span></button>
      <button disabled={busy} onClick={()=>issue('SG')}><b>SG</b><span>Senha geral</span></button>
    </div>{issued && <div className="ticket"><small>SUA SENHA</small><strong>{issued.ticket_code}</strong><span>{issued.label}</span></div>}</section>}
    {tab==='attendant' && <section className="card"><h2>Terminal do atendente</h2><div className="current"><small>Senha em destaque</small><strong>{active?.ticket_code || 'Nenhuma senha chamada'}</strong><span>{active?.status || 'Aguardando chamada'}</span></div>
      <div className="actions"><button disabled={busy} onClick={()=>act('/next',{attendant:'Atendente 1',counter:1})}>Chamar próxima senha</button>
      {active && <><button disabled={busy} onClick={()=>act(`/${active.id}/recall`,{attendant:'Atendente 1',counter:1})}>Chamar novamente</button><button disabled={busy} onClick={()=>act(`/${active.id}/start`,{attendant:'Atendente 1',counter:1})}>Iniciar atendimento</button><button disabled={busy} onClick={()=>act(`/${active.id}/finish`,{attendant:'Atendente 1',counter:1})}>Finalizar atendimento</button></>}</div>
      <h3>Últimas senhas</h3><TicketTable tickets={tickets.slice(0,10)}/></section>}
    {tab==='panel' && <section className="card"><h2>Painel de chamadas</h2><p>Últimas cinco senhas chamadas</p><div className="panel">{latest.map((t,i)=><div className="panelrow" key={i}><strong>{t.ticket_code}</strong><span>Guichê {t.counter_number || '—'}</span></div>)}</div></section>}
    {tab==='reports' && <section className="card"><h2>Relatório diário</h2><p>Resumo de senhas emitidas e atendidas hoje.</p><TicketTable tickets={tickets}/></section>}
    <footer>nassauTickets · Protótipo acadêmico</footer>
  </main>;
}
function TicketTable({tickets}) {
 return <div className="tablewrap"><table><thead><tr><th>Senha</th><th>Tipo</th><th>Status</th><th>Emissão</th></tr></thead><tbody>{tickets.map(t=><tr key={t.id}><td>{t.ticket_code}</td><td>{t.ticket_type}</td><td>{t.status}</td><td>{new Date(t.issued_at).toLocaleString('pt-BR')}</td></tr>)}</tbody></table></div>;
}
