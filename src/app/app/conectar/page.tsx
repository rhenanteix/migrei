import Link from "next/link";
const S={padding:"64px 24px"} as const;
export default function Page(){return <main className="wrap" style={S}><p className="muted">Migrei · modo demo (dados simulados)</p><h1>Conectar ferramentas</h1><p className="muted">Autorize a origem (somente leitura) e o destino. No modo demo, usamos dados simulados de Trello para ClickUp, sem credenciais reais.</p><p><Link className="btn" href="/">Voltar para a página inicial</Link></p></main>}
