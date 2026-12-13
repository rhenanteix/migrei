import Link from "next/link";
const S={padding:"64px 24px"} as const;
export default function Page(){return <main className="wrap" style={S}><p className="muted">Migrei · modo demo (dados simulados)</p><h1>Mapeamento</h1><p className="muted">Status, usuários, labels e campos: regras determinísticas primeiro, IA só com metadados de estrutura para o restante. Você revisa e decide.</p><p><Link className="btn" href="/">Voltar para a página inicial</Link></p></main>}
