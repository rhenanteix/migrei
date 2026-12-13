import Link from "next/link";
const S={padding:"64px 24px"} as const;
export default function Page(){return <main className="wrap" style={S}><p className="muted">Migrei · modo demo (dados simulados)</p><h1>Relatório de fidelidade</h1><p className="muted">Item por item: fiel, adaptado ou perdido, com link para o destino. Exportável em HTML, JSON e PDF.</p><p><Link className="btn" href="/">Voltar para a página inicial</Link></p></main>}
