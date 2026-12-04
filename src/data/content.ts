/**
 * Conteúdo editorial centralizado. Fonte: materiais enviados e páginas públicas da Mitto.
 * Itens com `validate: true` são declarações institucionais fornecidas que exigem
 * confirmação do cliente (período, escopo, metodologia) antes da publicação.
 */
export const BENEFITS = [
  { icon: 'pix', title: '5% OFF no PIX', text: 'Desconto aplicado no pagamento via PIX.' },
  { icon: 'truck', title: 'Frete grátis em SP Capital', text: 'Condições válidas para a cidade de São Paulo.' },
  { icon: 'leaf', title: '100% naturais', text: 'Frutas selecionadas, sem aditivos artificiais, conforme linha aplicável.' },
  { icon: 'bottle', title: 'Em garrafas de vidro', text: 'Sabor preservado em cada entrega.' },
] as const;

/** Avaliações selecionadas do Google (transcrição fornecida; texto original, cinco estrelas). */
export const REVIEWS = [
  { name: 'Rosana Maistro Silveira', text: 'Fui convidada a conhecer o local, suco com proteína, sabores deliciosos !' },
  { name: 'Priscila Freitas', text: 'Os sabores são uma delícia,Uma ótima opção pra quem busca sucos Naturais e de excelente qualidade!' },
  { name: 'Jorge Barbosa', text: 'Se eu fosse resumir em poucas palavras essa marca, seriam:\nSaúde, bem estar e compromisso com a excelência.' },
  { name: 'Pricila Rosa', text: 'Suco maravilhosooo! Mas o que ganhou o meu coração foi a água de coco.\nEu ainda uso as garrafinhas para decoração haha' },
  { name: 'Paulo Silveira', text: 'Suco muito gostoso, principalmente a de soda e a de uva...' },
  { name: 'Roberta Silva', text: 'Acompanho a Mitto pelo Instagram e tive a oportunidade de encontrar seus produtos e que sorte a minha!!!\nSuco de Caju da melhor forma possível, parecia a própria fruta. Eu amei' },
] as const;

export const STORY_ACTS = [
  {
    label: 'Origem',
    title: ['A natureza,', 'em sua melhor versão.'],
    text: 'Bebidas premium naturais, feitas com frutas de diferentes regiões do Brasil.',
  },
  {
    label: 'Detalhe',
    title: ['Cada detalhe', 'importa.'],
    text: 'Vidro, rótulo e cor do próprio suco. Uma garrafa feita para mostrar o que leva dentro.',
  },
  {
    label: 'Fruta',
    title: ['O sabor', 'vem da fruta.'],
    text: 'Frutas selecionadas pelo Grau Brix, o índice de açúcares naturais que indica o ponto de colheita.',
  },
  {
    label: 'Momento',
    title: ['Escolha o', 'seu momento.'],
    text: 'Em caixas de 300 ml ou de 1 litro, para a mesa de casa, o restaurante ou o empório.',
  },
] as const;

export const NUMBERS = [
  { value: 40, prefix: '+', suffix: ' mil', label: 'pontos de venda' },
  { value: 3.5, prefix: '+', suffix: ' mi', decimals: 1, label: 'garrafas de vidro' },
  { value: 80, suffix: '%', label: 'de redução de carbono' },
  { value: 95, suffix: '%', label: 'de aprovação' },
  { value: 24, suffix: '', label: 'estados com presença' },
] as const;


export const TIMELINE = [
  { year: '2002', title: 'O começo', text: 'Início no mercado de bebidas naturais.' },
  { year: '2017', title: 'Planta própria', text: 'Planta fabril exclusiva.' },
  { year: 'Hoje', title: 'Brasil e exterior', text: 'Presença nacional e internacional, com desenvolvimento contínuo de produtos.' },
];

export const VALUES = ['Qualidade', 'Inovação', 'Sustentabilidade', 'Transparência', 'Agricultura familiar'];

export const FAQ = [
  {
    q: 'O que é a Mitto Brasil?',
    a: 'Uma marca de bebidas premium naturais e funcionais, no mercado desde 2002: sucos integrais, água de coco, sodas naturais, chá e bebida proteica, em garrafas de vidro.',
  },
  {
    q: 'Quais linhas e sabores existem?',
    a: 'Sucos naturais (laranja, uva, manga, maracujá, tangerina, banana, caju, maçã, pêssego e tomate), água de coco integral, sodas naturais (Detox, Frutas Vermelhas e Tropical), Chá para Ter Energia e Mitto Juice Protein. A disponibilidade de cada tamanho varia.',
  },
  {
    q: 'Os produtos têm conservantes ou açúcar adicionado?',
    a: 'Depende do produto. A informação vale por item e por variante: confira a descrição e o rótulo de cada bebida. Sucos contêm os açúcares naturalmente presentes na fruta.',
  },
  {
    q: 'Qual é o pedido mínimo?',
    a: 'A venda é por caixa: 6 garrafas de 1 L ou 12 garrafas de 300 ml, conforme o produto.',
  },
  {
    q: 'Posso montar uma caixa com sabores diferentes?',
    a: 'Sim, pelo Monte seu kit, escolhendo um único volume por caixa. A curadoria de sabores disponíveis é definida pela loja.',
  },
  {
    q: 'Vocês entregam em todo o Brasil?',
    a: 'A política de entrega da loja oficial prevê envio nacional, de segunda a sexta. A venda direta é feita apenas em território nacional, embora a marca esteja presente no exterior por meio de parceiros.',
  },
  {
    q: 'Posso alterar ou cancelar um pedido?',
    a: 'Antes do envio, fale com o atendimento. Depois do recebimento valem a política de trocas e devoluções e o direito de arrependimento de 7 dias.',
  },
  {
    q: 'Como acompanho minha entrega?',
    a: 'O rastreio é enviado pela loja após o despacho. Em caso de dúvida, chame o atendimento pelo WhatsApp.',
  },
  {
    q: 'Quero revender Mitto. Como faço?',
    a: 'Preencha o formulário de revendedores ou fale com o time comercial pelo WhatsApp. Atendemos mercados, empórios, restaurantes e distribuidores.',
  },
];

export const SUSTAINABILITY = [
  { title: 'Embalagens recicláveis', text: 'O vidro é a escolha da Mitto para preservar sabor e poder voltar ao ciclo de reciclagem.' },
  { title: 'Emissões', text: 'Atenção às emissões ao longo da produção e da logística.' },
  { title: 'Cadeia eficiente', text: 'Eficiência na cadeia produtiva, da fruta à garrafa.' },
  { title: 'Resíduos e efluentes', text: 'Gestão de resíduos e tratamento de efluentes na operação.' },
  { title: 'Responsabilidade social', text: 'Compromisso com pessoas, parceiros e agricultura familiar.' },
  { title: 'Compromisso com o futuro', text: 'Gestão responsável para crescer com cuidado ambiental.' },
];

/** Declarações ambientais recebidas que só entram em produção com evidência, período e escopo. */
export const PENDING_CLAIMS = [
  '80% de redução de carbono',
  '100% de resíduos reciclados e efluentes tratados',
  'Certificação ISO 14001',
  'Aderência à ISO 26000 (orientação de responsabilidade social, não certificável)',
];
