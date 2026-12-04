import { useState } from 'react';
import { AlertCircle, CheckCircle2, MessageCircle } from 'lucide-react';
import { href } from '../../lib/router';
import { whatsappUrl } from '../../data/brand';
import { validateReseller, type ResellerData } from '../../services/contact';

const EMPTY: ResellerData = { nome: '', empresa: '', cnpj: '', cidade: '', email: '', telefone: '', mensagem: '', privacidade: false };

const maskCnpj = (v: string) => v.replace(/\D/g, '').slice(0, 14)
  .replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
  .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 10) return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
};

/**
 * Formulário de revenda: validação local, máscaras e erros específicos.
 * Protótipo: os dados não são enviados nem armazenados. Produção: endpoint oficial + anti-spam
 * legítimo (o site atual usa Cloudflare Turnstile), após autorização.
 */
export function ResellerForm() {
  const [data, setData] = useState<ResellerData>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof ResellerData, string>>>({});
  const [checked, setChecked] = useState(false);

  const set = <K extends keyof ResellerData>(k: K, v: ResellerData[K]) => {
    setData((d) => ({ ...d, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
    setChecked(false);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateReseller(data);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`rv-${first}`)?.focus();
      setChecked(false);
      return;
    }
    setChecked(true);
  };

  const field = (k: keyof ResellerData, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, transform?: (v: string) => string) => (
    <div className={`field ${errors[k] ? 'has-error' : ''}`}>
      <label htmlFor={`rv-${k}`}>{label}</label>
      <input
        id={`rv-${k}`}
        value={data[k] as string}
        onChange={(e) => set(k, (transform ? transform(e.target.value) : e.target.value) as never)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `rv-${k}-err` : undefined}
        {...props}
      />
      {errors[k] && <p className="field-error" id={`rv-${k}-err`}><AlertCircle size={14} aria-hidden="true" /> {errors[k]}</p>}
    </div>
  );

  const msg = [`Olá! Tenho interesse em revender Mitto.`, `Nome: ${data.nome}`, `Empresa: ${data.empresa}`, `Cidade/UF: ${data.cidade}`, data.mensagem && `Sobre o negócio: ${data.mensagem}`].filter(Boolean).join('\n');

  return (
    <form className="form" onSubmit={submit} noValidate>
      <p className="demo-pill">Nada é enviado por este formulário: ele prepara sua mensagem para o WhatsApp comercial</p>
      <div className="form-grid">
        {field('nome', 'Nome completo', { autoComplete: 'name' })}
        {field('empresa', 'Empresa', { autoComplete: 'organization' })}
        {field('cnpj', 'CNPJ', { inputMode: 'numeric', placeholder: '00.000.000/0000-00' }, maskCnpj)}
        {field('cidade', 'Cidade/UF', { placeholder: 'Campinas/SP', autoComplete: 'address-level2' })}
        {field('email', 'E-mail', { type: 'email', autoComplete: 'email' })}
        {field('telefone', 'Telefone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '(00) 00000-0000' }, maskPhone)}
      </div>
      <div className={`field ${errors.mensagem ? 'has-error' : ''}`}>
        <label htmlFor="rv-mensagem">Mensagem</label>
        <textarea id="rv-mensagem" rows={4} value={data.mensagem} onChange={(e) => set('mensagem', e.target.value)} aria-invalid={!!errors.mensagem} aria-describedby={errors.mensagem ? 'rv-mensagem-err' : undefined} placeholder="Tipo de negócio, volume estimado, linhas de interesse" />
        {errors.mensagem && <p className="field-error" id="rv-mensagem-err"><AlertCircle size={14} aria-hidden="true" /> {errors.mensagem}</p>}
      </div>
      <div className={`check ${errors.privacidade ? 'has-error' : ''}`}>
        <input id="rv-privacidade" type="checkbox" checked={data.privacidade} onChange={(e) => set('privacidade', e.target.checked)} aria-invalid={!!errors.privacidade} aria-describedby={errors.privacidade ? 'rv-privacidade-err' : undefined} />
        <label htmlFor="rv-privacidade">Li e estou ciente da <a href={href('/politicas/privacidade')}>Política de Privacidade</a>.</label>
        {errors.privacidade && <p className="field-error" id="rv-privacidade-err"><AlertCircle size={14} aria-hidden="true" /> {errors.privacidade}</p>}
      </div>
      <button type="submit" className="btn btn--primary"><MessageCircle size={17} aria-hidden="true" /> Revisar e preparar mensagem</button>
      <div role="status" aria-live="polite">
        {checked && (
          <div className="form-ok">
            <CheckCircle2 size={18} aria-hidden="true" />
            <div>
              <p><strong>Mensagem pronta.</strong> Nada foi enviado ainda: o WhatsApp abre com seus dados preenchidos e você decide se envia.</p>
              <a className="btn btn--ghost" href={whatsappUrl(msg)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Abrir no WhatsApp</a>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
