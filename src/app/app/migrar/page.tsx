import Link from "next/link";
const S={padding:"64px 24px"} as const;
export default function Page(){return <main className="wrap" style={S}><p className="muted">Migrei · modo demo (dados simulados)</p><h1>Migração</h1><p className="muted">Execução determinística e idempotente, com pausa, retomada e reprocessamento só dos itens que falharam.</p><p><Link className="btn" href="/">Voltar para a página inicial</Link></p></main>}
