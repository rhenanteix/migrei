import Link from "next/link";
const S={padding:"64px 24px"} as const;
export default function Page(){return <main className="wrap" style={S}><p className="muted">Migrei · modo demo (dados simulados)</p><h1>Simulação (dry run)</h1><p className="muted">Pré-visualização completa sem escrever nada no destino: o que migra fiel, o que é adaptado e o que se perde, com motivos.</p><p><Link className="btn" href="/">Voltar para a página inicial</Link></p></main>}
