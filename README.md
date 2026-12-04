# Mitto Brasil — OR7 DEV

Protótipo de remodelagem da Mitto Brasil, independente do website oficial.

## Tecnologias

React 18, TypeScript, Vite, Three.js, GSAP.

## Execução local

```powershell
npm ci
npm run dev
```

## Deploy

O workflow `.github/workflows/pages.yml` instala dependências, compila e publica `dist/` no GitHub Pages após push em `main`.

Configurar **Settings → Pages → Source: GitHub Actions**.

URL esperada: https://lorenzo-or7.github.io/mitto-brasil/

O projeto usa `base: './'` e rotas por hash. Continua com `noindex, nofollow` por ser protótipo. Carrinho e formulários não fazem pedidos reais. Não há pagamento ou integração com backend.

**Aviso:** marca Mitto usada em projeto de demonstração de redesign. Publicação não substitui a operação do site oficial.
