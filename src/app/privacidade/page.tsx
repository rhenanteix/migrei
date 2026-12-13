import Link from "next/link";
export default function Page(){return <main className="wrap" style={{padding:"64px 24px",maxWidth:820}}><h1>Privacidade</h1>
<p className="muted">Texto base — revisar com jurídico antes de produção.</p>
<p>Lemos sua ferramenta de origem em modo somente leitura e usamos os dados apenas para executar a migração contratada. Tokens são criptografados em repouso (AES-256-GCM). A IA de mapeamento recebe somente metadados de estrutura (nomes de status, campos, labels e usuários) — nunca descrições, comentários ou anexos.</p>
<p>Você escolhe a retenção (7, 14 ou 30 dias); após o prazo, dados em cache, mapa de itens e tokens são apagados, restando metadados mínimos e a trilha de auditoria. Há também o botão “apagar tudo agora”, com comprovante na auditoria.</p>
<p><Link href="/">Voltar</Link></p></main>}
