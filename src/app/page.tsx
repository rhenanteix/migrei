import Link from "next/link";
import { Truck, Play, Check, X, Wand2, Paperclip, ShieldCheck, Clock3, FileCheck2, ArrowRight } from "lucide-react";
import WaitlistForm from "@/web/WaitlistForm";

const chip = (label: string, soon = false) => (
  <span key={label} style={{ border: "1px solid #2c2c33", borderRadius: 999, padding: "7px 16px", background: "#141417", fontWeight: 600 }}>
    {label}{soon && <small className="muted"> · em breve</small>}
  </span>
);

export default function Landing() {
  return (
    <main>
      <header style={{ position: "sticky", top: 0, zIndex: 10, background: "rgba(10,10,10,.88)", backdropFilter: "blur(10px)", borderBottom: "1px solid #1e1e23" }}>
        <div className="wrap" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 24px", gap: 16, flexWrap: "wrap" }}>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 900, fontSize: 22 }}>
            <span style={{ background: "linear-gradient(135deg,#8b5cf6,#14b8a6)", borderRadius: 10, padding: 7, display: "grid", placeItems: "center" }}><Truck size={20} color="#fff" /></span>
            Migrei
          </Link>
          <nav style={{ display: "flex", gap: 26, flexWrap: "wrap" }} className="muted">
            <a href="#como-funciona">Como funciona</a><a href="#comparativo">Comparativo</a><a href="#precos">Preços</a><a href="#duvidas">Dúvidas</a>
          </nav>
          <a className="btn" href="#lista">Entrar na lista</a>
        </div>
      </header>

      <section style={{ position: "relative", overflow: "hidden", padding: "96px 0 72px", textAlign: "center" }}>
        <div aria-hidden style={{ position: "absolute", inset: 0, background: "radial-gradient(600px 320px at 30% 20%, rgba(139,92,246,.28), transparent), radial-gradient(600px 320px at 75% 30%, rgba(20,184,166,.20), transparent)" }} />
        <div className="wrap fade" style={{ position: "relative" }}>
          <p style={{ display: "inline-flex", gap: 8, alignItems: "center", border: "1px solid #2c2c33", borderRadius: 999, padding: "7px 16px", background: "#141417" }}>
            <span style={{ width: 9, height: 9, borderRadius: 99, background: "#22c55e", display: "inline-block" }} />
            Vagas abertas para os primeiros 50 pilotos
          </p>
          <h1 style={{ fontSize: "clamp(40px,6.5vw,72px)", lineHeight: 1.05, margin: "26px auto 18px", maxWidth: 860, letterSpacing: -1.5 }}>
            Troque de ferramenta de projetos <span className="grad">sem perder nada</span>
          </h1>
          <p className="muted" style={{ fontSize: 20, maxWidth: 680, margin: "0 auto 34px" }}>
            Veja exatamente o que migra, o que muda e o que se perde, antes de mover um único dado.
          </p>
          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            <a className="btn btn-primary" href="#lista">Simular minha migração grátis</a>
            <a className="btn" href="#como-funciona"><Play size={17} /> Ver como funciona</a>
          </div>
          <p className="muted" style={{ marginTop: 18 }}>Simulação grátis · Sem cartão · Seus dados apagados após a migração</p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", alignItems: "center", flexWrap: "wrap", marginTop: 34 }}>
            {chip("Trello")}{chip("Asana")}{chip("Jira", true)}
            <ArrowRight className="muted" />
            {chip("ClickUp")}{chip("Notion")}{chip("Monday", true)}
          </div>

          <div className="card" style={{ textAlign: "left", maxWidth: 880, margin: "52px auto 0", padding: 0, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 20px", borderBottom: "1px solid #26262b" }}>
              <span style={{ width: 11, height: 11, borderRadius: 99, background: "#ef4444" }} /><span style={{ width: 11, height: 11, borderRadius: 99, background: "#f59e0b" }} /><span style={{ width: 11, height: 11, borderRadius: 99, background: "#22c55e" }} />
              <strong style={{ marginLeft: 10 }}>Pré-visualização · Trello → ClickUp</strong>
              <small className="muted" style={{ marginLeft: "auto", border: "1px solid #333", borderRadius: 99, padding: "2px 10px" }}>exemplo ilustrativo</small>
            </div>
            <div style={{ padding: 26 }}>
              <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))" }}>
                <div><p className="muted" style={{ margin: 0 }}>Migram fielmente</p><strong style={{ fontSize: 30, color: "#22c55e" }}>435 itens</strong></div>
                <div><p className="muted" style={{ margin: 0 }}>Adaptados</p><strong style={{ fontSize: 30, color: "#a78bfa" }}>33 itens</strong></div>
                <div><p className="muted" style={{ margin: 0 }}>Fidelidade estimada</p><strong style={{ fontSize: 30 }}>93% do histórico</strong></div>
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: "26px 0", display: "grid", gap: 14 }}>
                <li style={{ display: "flex", gap: 10 }}><Check color="#22c55e" /> Comentários migrados com autor e data original — <strong>Fiel</strong></li>
                <li style={{ display: "flex", gap: 10 }}><Wand2 color="#a78bfa" /> Status “Em revisão” → “Review” sugerido pela IA — <strong>Adaptado</strong></li>
                <li style={{ display: "flex", gap: 10 }}><Paperclip color="#a1a1aa" /> 342 anexos preservados com o nome original — <strong>Fiel</strong></li>
              </ul>
              <p className="muted" style={{ margin: "0 0 8px" }}>Simulando…</p>
              <div style={{ background: "#222228", borderRadius: 99 }}><div className="progressbar" /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ padding: "72px 24px" }}>
        <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", textAlign: "center", margin: "0 0 10px" }}>Migrar hoje é um <span className="grad">salto no escuro</span></h2>
        <p className="muted" style={{ textAlign: "center", fontSize: 18, marginBottom: 40 }}>Você só descobre o que quebrou depois que já mudou.</p>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(290px,1fr))" }}>
          <div className="card"><h3 className="muted">DO JEITO DE SEMPRE</h3>
            {["CSV raso, sem subtarefas", "Comentários perdidos", "Datas viram “hoje”", "Semanas de trabalho manual"].map((t) => <p key={t} style={{ display: "flex", gap: 10 }}><X color="#ef4444" />{t}</p>)}
          </div>
          <div className="card" style={{ borderColor: "#6d28d9", background: "linear-gradient(160deg, rgba(139,92,246,.16), #141417 55%)" }}><h3>COM MIGREI</h3>
            {["Prévia antes de migrar", "Tudo junto: tarefas, comentários, anexos", "Mapeamento sugerido por IA", "Relatório de fidelidade item por item"].map((t) => <p key={t} style={{ display: "flex", gap: 10 }}><Check color="#22c55e" />{t}</p>)}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="wrap" style={{ padding: "72px 24px" }}>
        <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", textAlign: "center", marginBottom: 44 }}>Cinco passos. <span className="grad">Zero surpresa.</span></h2>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(290px,1fr))" }}>
          {[
            ["Conecte", "Autorize a origem e o destino. Só leitura na origem."],
            ["Veja o inventário", "Contamos tarefas, comentários, anexos e pessoas."],
            ["Confirme o mapeamento", "A IA sugere status, campos e usuários. Você decide."],
            ["Simule", "Pré-visualização completa do que migra, muda ou se perde."],
            ["Migre e acompanhe", "Movimentação determinística, com progresso em tempo real."],
          ].map(([t, d], i) => (
            <div className="card" key={t}>
              <span style={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 99, fontWeight: 900, color: "#fff", background: "linear-gradient(135deg,#8b5cf6,#14b8a6)" }}>{i + 1}</span>
              <h3>{t}</h3><p className="muted">{d}</p>
            </div>
          ))}
          <div className="card" style={{ background: "linear-gradient(150deg,#5b21b6,#0f766e)", border: "none" }}>
            <h3 style={{ marginTop: 6 }}>Relatório final</h3>
            <p>Fidelidade item por item, pronto para mostrar ao seu cliente.</p>
          </div>
        </div>
        <p style={{ textAlign: "center", marginTop: 40 }}><a className="btn btn-primary" href="#lista">Simular minha migração grátis</a></p>
      </section>

      <section id="comparativo" className="wrap" style={{ padding: "72px 24px" }}>
        <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", textAlign: "center", marginBottom: 40 }}>Por que não usar <span className="grad">outra coisa?</span></h2>
        <div className="card" style={{ overflowX: "auto", padding: 8 }}>
          <table>
            <thead><tr><th></th><th>Importador nativo</th><th>Zapier/Make</th><th>Consultoria</th><th style={{ background: "#2e1065", borderRadius: 12 }}>Migrei</th></tr></thead>
            <tbody>
              {[
                ["Comentários e anexos", "Parcial", "Limitado", "Sim, manual", "Completo"],
                ["Prévia antes de migrar", "Não", "Não", "Raramente", "Sim"],
                ["Mapeamento de campos", "Básico", "Você monta", "Manual", "Sugerido por IA"],
                ["Relatório do que foi perdido", "Não", "Não", "Às vezes", "Item por item"],
                ["Prazo", "Minutos", "Dias", "Semanas", "Horas"],
                ["Custo", "Grátis", "Mensal + horas", "Alto", "Por migração"],
              ].map((row) => (
                <tr key={row[0]}><td><strong>{row[0]}</strong></td>{row.slice(1, 4).map((c) => <td key={c} className="muted">{c}</td>)}
                  <td style={{ background: "rgba(109,40,217,.22)", fontWeight: 700 }}><Check size={16} color="#22c55e" style={{ verticalAlign: -3, marginRight: 6 }} />{row[4]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="wrap" style={{ padding: "72px 24px" }}>
        <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", textAlign: "center", margin: "0 0 10px" }}>Seus dados, <span className="grad">sob controle</span></h2>
        <p className="muted" style={{ textAlign: "center", marginBottom: 40 }}>Segurança e LGPD desde o primeiro dia.</p>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
          {[
            [ShieldCheck, "Criptografia", "Dados criptografados em trânsito e em repouso."],
            [Clock3, "Retenção curta", "Tudo é apagado após a migração. Sem cópias escondidas."],
            [FileCheck2, "Contrato e auditoria", "Contrato de operador de dados e log de auditoria de cada ação."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof ShieldCheck;
            return <div className="card" key={t as string}><I color="#a78bfa" size={30} /><h3>{t as string}</h3><p className="muted">{d as string}</p></div>;
          })}
        </div>
      </section>

      <section id="precos" className="wrap" style={{ padding: "72px 24px" }}>
        <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", textAlign: "center", margin: "0 0 10px" }}>Pague <span className="grad">por migração</span></h2>
        <p className="muted" style={{ textAlign: "center", marginBottom: 44 }}>Sem assinatura. A simulação é sempre grátis.</p>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(270px,1fr))", alignItems: "stretch" }}>
          <div className="card"><h3>Pequeno</h3><p className="muted">Até 500 tarefas</p><p><strong style={{ fontSize: 38 }}>R$ 99</strong>/migração</p>
            {["Simulação completa", "Mapeamento com IA", "Relatório de fidelidade"].map((f) => <p key={f} style={{ display: "flex", gap: 8 }}><Check color="#22c55e" />{f}</p>)}
            <a className="btn" href="#lista" style={{ marginTop: 14 }}>Entrar na lista</a></div>
          <div className="card" style={{ borderColor: "#8b5cf6", position: "relative" }}>
            <span style={{ position: "absolute", top: -14, left: 24, background: "linear-gradient(92deg,#8b5cf6,#14b8a6)", borderRadius: 999, padding: "4px 14px", fontWeight: 800, fontSize: 13 }}>Mais escolhido</span>
            <h3>Time</h3><p className="muted">Até 5.000 tarefas</p><p><strong style={{ fontSize: 38 }}>R$ 399</strong>/migração</p>
            {["Tudo do plano Pequeno", "Anexos e checklists", "Suporte prioritário"].map((f) => <p key={f} style={{ display: "flex", gap: 8 }}><Check color="#22c55e" />{f}</p>)}
            <a className="btn btn-primary" href="#lista" style={{ marginTop: 14 }}>Simular grátis</a></div>
          <div className="card"><h3>Agências</h3><p className="muted">Migrações ilimitadas</p><p><strong style={{ fontSize: 38 }}>Sob consulta</strong></p>
            {["Painel multi-cliente", "Relatórios com sua marca", "Contrato dedicado"].map((f) => <p key={f} style={{ display: "flex", gap: 8 }}><Check color="#22c55e" />{f}</p>)}
            <a className="btn" href="#lista" style={{ marginTop: 14 }}>Falar com a gente</a></div>
        </div>
      </section>

      <section id="duvidas" className="wrap" style={{ padding: "72px 24px", maxWidth: 820 }}>
        <h2 style={{ fontSize: "clamp(30px,4.5vw,46px)", textAlign: "center", marginBottom: 40 }}>Dúvidas comuns</h2>
        <div style={{ display: "grid", gap: 14 }}>
          {[
            ["Vocês alteram algo na origem?", "Não. Lemos os dados em modo somente leitura. Sua ferramenta atual continua intacta."],
            ["As datas e os autores originais são mantidos?", "Quando o destino permite gravar autor e data originais, mantemos. Quando não permite — caso comum em comentários — preservamos como prefixo “[autor, data]” no texto, e o relatório mostra isso item por item."],
            ["E se a migração for interrompida?", "Você retoma de onde parou. Cada item tem um marcador de idempotência: nada é duplicado e nada se perde na retomada."],
            ["A IA mexe nos meus dados?", "Não. A IA nunca move dados e só recebe metadados de estrutura — nomes de status, campos, labels e usuários. Nunca descrições, comentários ou anexos."],
            ["Quais ferramentas são suportadas?", "No MVP: origens Trello e Asana; destinos ClickUp e Notion. Jira e Monday estão no roteiro, marcados como “em breve”."],
          ].map(([q, a]) => <details key={q}><summary>{q}</summary><p className="muted">{a}</p></details>)}
        </div>
      </section>

      <section id="lista" className="wrap" style={{ padding: "40px 24px 90px" }}>
        <div className="card" style={{ textAlign: "center", padding: "64px 28px", background: "linear-gradient(150deg, rgba(91,33,182,.55), #111827 55%, rgba(15,118,110,.5))", borderColor: "#4c1d95" }}>
          <h2 style={{ fontSize: "clamp(28px,4.5vw,44px)", margin: "0 auto 14px", maxWidth: 720 }}>
            Descubra o que sua migração <span className="grad">realmente vai levar</span>
          </h2>
          <p className="muted" style={{ marginBottom: 30 }}>Entre na lista e ganhe uma simulação grátis. Sem cartão.</p>
          <WaitlistForm />
        </div>
      </section>

      <footer style={{ borderTop: "1px solid #1e1e23", padding: "36px 0" }}>
        <div className="wrap" style={{ display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
          <strong style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ background: "linear-gradient(135deg,#8b5cf6,#14b8a6)", borderRadius: 8, padding: 5, display: "grid", placeItems: "center" }}><Truck size={16} color="#fff" /></span>Migrei
          </strong>
          <nav style={{ display: "flex", gap: 24 }} className="muted">
            <Link href="/privacidade">Privacidade</Link><Link href="/termos">Termos</Link><a href="#lista">Contato</a>
          </nav>
          <span className="muted">© 2026 Migrei. Todos os direitos reservados.</span>
        </div>
      </footer>
    </main>
  );
}
