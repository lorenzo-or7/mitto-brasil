/**
 * Contato/revenda. O protótipo só valida localmente; `submitReseller` é o ponto de integração
 * futura com o endpoint oficial (e anti-spam legítimo). Nenhum dado pessoal é persistido.
 */
export interface ResellerData {
  nome: string;
  empresa: string;
  cnpj: string;
  cidade: string;
  email: string;
  telefone: string;
  mensagem: string;
  privacidade: boolean;
}

function cnpjValid(v: string) {
  const d = v.replace(/\D/g, '');
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const calc = (len: number) => {
    const w = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = w.reduce((a, k, i) => a + k * Number(d[i]), 0);
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

export function validateReseller(d: ResellerData) {
  const e: Partial<Record<keyof ResellerData, string>> = {};
  if (d.nome.trim().split(/\s+/).length < 2) e.nome = 'Informe nome e sobrenome.';
  if (d.empresa.trim().length < 2) e.empresa = 'Informe o nome da empresa.';
  if (!cnpjValid(d.cnpj)) e.cnpj = 'CNPJ inválido. Confira os 14 dígitos.';
  if (!/^.{2,}\/[A-Za-z]{2}$/.test(d.cidade.trim())) e.cidade = 'Use o formato Cidade/UF, por exemplo Campinas/SP.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = 'Informe um e-mail válido.';
  if (d.telefone.replace(/\D/g, '').length < 10) e.telefone = 'Informe DDD e número.';
  if (d.mensagem.trim().length < 10) e.mensagem = 'Conte um pouco sobre o seu negócio (mínimo de 10 caracteres).';
  if (!d.privacidade) e.privacidade = 'É preciso confirmar a ciência da Política de Privacidade.';
  return e;
}

/** Integração futura: hoje não envia nada e informa isso de forma explícita. */
export async function submitReseller(_d: ResellerData): Promise<{ sent: false; reason: string }> {
  return { sent: false, reason: 'Protótipo sem endpoint configurado.' };
}
