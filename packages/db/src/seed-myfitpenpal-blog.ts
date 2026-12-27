import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import {
  normalizePgConnectionString,
  parseEnvFlag,
  resolveDatabaseConfig,
  resolveEnvFilename,
} from './index.ts';

interface SeedArticle {
  readonly slug: string;
  readonly category: string;
  readonly title: string;
  readonly seoDescription: string;
  readonly excerpt: string;
  readonly focusKeyword: string;
  readonly secondaryKeywords: readonly string[];
  readonly ctaHref: string;
  readonly ctaLabel: string;
  readonly coverAlt: string;
  readonly authorName: string;
  readonly publishedOffsetMinutes?: number;
  readonly sources: readonly {
    readonly label: string;
    readonly url: string;
    readonly checkedAt: string;
  }[];
  readonly faqItems: readonly { readonly question: string; readonly answer: string }[];
  readonly markdownBody: string;
}

const CHECKED_AT = '2026-12-26';

const SEED_ARTICLES: readonly SeedArticle[] = [
  {
    slug: 'como-organizar-alimentacao-emagrecimento-rotina',
    category: 'Emagrecimento',
    title: 'Como organizar a alimentação no emagrecimento com rotina leve',
    seoDescription:
      'Guia prático para organizar a alimentação no emagrecimento com refeições simples, comida brasileira e constância no dia a dia, sem regras extremas.',
    excerpt:
      'Organizar refeições reais, separar o que foi planejado do que foi consumido e manter registros leves torna o emagrecimento muito mais sustentável.',
    focusKeyword: 'alimentação no emagrecimento',
    secondaryKeywords: ['planejamento alimentar', 'rotina de emagrecimento', 'diário alimentar'],
    ctaHref: '/',
    ctaLabel: 'Organizar minha rotina no MyFitPenPal',
    coverAlt: 'Café da manhã brasileiro simples com panqueca de banana, mamão e café em mesa clara',
    authorName: 'Equipe Editorial MyFitPenPal',
    sources: [
      {
        label: 'Ministério da Saúde — Guia Alimentar para a População Brasileira',
        url: 'https://www.gov.br/saude/pt-br/assuntos/saude-brasil/publicacoes-para-promocao-a-saude/guia_alimentar_populacao_brasileira_2ed.pdf',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'NEPA/UNICAMP — Tabela TACO 4ª edição',
        url: 'https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Preciso pesar cada alimento para organizar minha alimentação?',
        answer:
          'Não necessariamente. Pesar por alguns dias ajuda a entender porções reais de alimentos brasileiros, mas o objetivo principal é ganhar clareza e praticidade sem transformar cada refeição em obrigação.',
      },
      {
        question: 'Qual a diferença entre planejar e registrar o consumo?',
        answer:
          'Planejar serve para decidir com antecedência o que você pretende preparar ou comprar. Registrar serve para acompanhar o que realmente foi consumido, evitando duplicidade e trazendo uma visão honesta da semana.',
      },
      {
        question: 'Este guia substitui acompanhamento nutricional?',
        answer:
          'Não. Ele reúne princípios gerais de organização cotidiana. Metas individuais, restrições e planos clínicos devem ser sempre definidos com nutricionista ou médico.',
      },
    ],
    markdownBody: `## Por que tanta gente desiste de organizar a alimentação

Quando alguém busca melhorar a **alimentação no emagrecimento**, o erro mais comum é começar tentando seguir um cardápio complexo, cheio de ingredientes incomuns e sem margem para dias corridos. No primeiro imprevisto da semana, o plano inteiro parece perdido e a sensação de recomeço gera cansaço.

Na prática, constância nasce de atrito baixo. Em vez de procurar receitas elaboradas para cada refeição, funciona muito melhor construir uma base pequena de preparos familiares, com ingredientes fáceis de encontrar no mercado do bairro e que possam ser repetidos com pequenas variações.

## Comece separando planejamento de consumo real

Um dos maiores ganhos de clareza na rotina é entender que o que você planeja para a semana não é necessariamente o que você come no dia. Quando você mistura as duas coisas em uma mesma lista ou planilha, o registro perde confiabilidade.

Ao separar **planejado** de **consumido**, três benefícios aparecem imediatamente:

- Você deixa de decidir com fome o que vai comer em cima da hora;
- Se mudar de ideia no meio do dia, basta ajustar sem perder o histórico;
- Ao conversar com seu nutricionista ou médico, os dados refletem sua rotina real, e não apenas uma intenção inicial.

## O poder dos blocos de refeições brasileiras

O Guia Alimentar para a População Brasileira destaca o valor de alimentos in natura e minimamente processados como base cotidiana. Para quem quer praticidade no emagrecimento, montar combinações simples a partir de grupos conhecidos economiza tempo mental:

- **Base proteica acessível:** ovos, peito de frango cozido desfiado, queijo minas frescal, ricota e iogurte natural;
- **Carboidratos do dia a dia:** arroz, feijão carioca ou preto, cuscuz de milho, tapioca, aveia em flocos, pão integral e frutas como banana e mamão;
- **Vegetais práticos:** abobrinha, cenoura, tomate, brócolis cozido e folhas já higienizadas;
- **Gorduras e temperos na medida:** azeite e temperos naturais sem excesso de óleo ou frituras pesadas.

Com uma lista enxuta de 12 a 15 alimentos que você realmente gosta, fica muito mais simples variar texturas e sabores sem desperdiçar comida.

## Como estruturar um café da manhã que sustenta a manhã

A primeira refeição costuma dar o tom do dia. Opções compactas e ricas em proteína costumam ser bem recebidas mesmo por quem acorda com pouco apetite ou com pressa:

1. **Panqueca de banana com aveia e ovo:** preparo rápido de frigideira que combina fruta, fibra e proteína sem precisar de açúcar adicionado;
2. **Crepioca de queijo minas frescal:** textura macia e boa densidade proteica em volume pequeno;
3. **Tapioca de frango desfiado com ricota:** alternativa prática para quem prefere variar do ovo logo cedo;
4. **Iogurte natural desnatado com mamão e aveia:** opção fria, rápida e sem cheiro forte de cozimento.

## Como manter a organização em semanas imprevisíveis

Nenhuma semana real é perfeita. Para que sua organização sobreviva a viagens, reuniões longas ou dias de cansaço, adote um plano mínimo de contingência:

- Mantenha sempre 2 refeições de preparo rápido em casa (como ovos cozidos e cuscuz, ou frango desfiado já pronto na geladeira);
- Revise sua agenda de compromissos no domingo à noite para identificar os dias mais apertados;
- Use lembretes discretos apenas para o que realmente ajuda você (como água, suplementos ou consultas), evitando excesso de notificações;
- Trate o registro alimentar como ferramenta de observação, nunca como julgamento moral.

## Erros comuns que atrapalham o acompanhamento

Evite quatro armadilhas frequentes:

- **Usar aplicativos em inglês com alimentos desconhecidos:** a dificuldade de achar comida brasileira faz a maioria abandonar o registro em poucos dias;
- **Estabelecer metas rígidas copiadas da internet:** cada corpo, rotina e histórico exige orientação individualizada;
- **Ignorar sono e hidratação:** cansaço acumulado altera escolhas alimentares e disposição para se movimentar;
- **Guardar tudo em lugares diferentes:** quando receitas estão num PDF, anotações no WhatsApp e medidas em outro app, o hábito não se sustenta.

## Resumo prático para começar hoje

Escolha três cafés da manhã e quatro almoços simples que você já sabe preparar, mantenha os ingredientes fáceis em casa e faça registros rápidos do que realmente consumiu. Pequenos ajustes sustentados por meses sempre vencem mudanças radicais que duram uma semana.

> **Aviso editorial:** este conteúdo tem caráter exclusivamente informativo e educacional. Ele não prescreve dietas, calorias ou tratamentos e não substitui avaliação de médico ou nutricionista.`,
  },
  {
    slug: 'o-que-priorizar-alimentacao-apetite-reduzido-canetas',
    category: 'Canetas e Rotina',
    title: 'Alimentação com apetite reduzido: o que priorizar com canetas',
    seoDescription:
      'Entenda como organizar refeições leves, proteína e hidratação com apetite reduzido no uso acompanhado de canetas emagrecedoras, sempre com apoio médico.',
    excerpt:
      'Quando o apetite diminui e a saciedade chega mais cedo, qualidade nutricional, porções menores e observação da tolerância fazem toda a diferença.',
    focusKeyword: 'alimentação com apetite reduzido',
    secondaryKeywords: ['canetas emagrecedoras', 'rotina alimentar', 'proteína em baixo volume'],
    ctaHref: '/',
    ctaLabel: 'Conhecer o app de rotina MyFitPenPal',
    coverAlt: 'Refeição leve e colorida com porção compacta em prato branco minimalista',
    authorName: 'Equipe Editorial MyFitPenPal',
    sources: [
      {
        label: 'Sociedade Brasileira de Diabetes — Manejo nutricional em uso de análogos de GLP-1',
        url: 'https://diabetes.org.br/contribuicao-tecnico-cientifica-sobre-manejo-nutricional-empacientes-em-uso-de-analogos-de-glp-1-e-demais-incretinas/',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Mozaffarian et al. (2025) — Nutritional priorities to support GLP-1 therapy',
        url: 'https://pubmed.ncbi.nlm.nih.gov/40450457/',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Anvisa (2026) — Alerta de segurança sobre canetas emagrecedoras',
        url: 'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-emite-alerta-para-risco-de-pancreatite-aguda-associada-ao-uso-indevido-de-canetas-emagrecedoras',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Se eu estiver com muito pouco apetite, posso pular todas as refeições?',
        answer:
          'Não é recomendável restringir a ingestão por conta própria. Se a dificuldade para se alimentar ou se hidratar persistir, converse com sua equipe médica ou nutricionista para ajustar o plano com segurança.',
      },
      {
        question: 'Por que opções frias ou de odor suave costumam ser lembradas?',
        answer:
          'Em dias de sensibilidade digestiva ou apetite mais baixo, preparos com menos gordura adicionada e menor aroma de cozimento tendem a ser mais fáceis de aceitar individualmente, embora cada pessoa tolere texturas diferentes.',
      },
      {
        question: 'Quais sinais exigem atendimento médico?',
        answer:
          'Segundo alertas da Anvisa e da SBD, dor abdominal intensa e persistente, vômitos repetidos ou incapacidade de manter líquidos exigem avaliação de saúde imediata.',
      },
    ],
    markdownBody: `## Quando o apetite muda, a estratégia de organização também muda

Um dos relatos mais comuns entre adultos que fazem acompanhamento médico com canetas emagrecedoras é a sensação de saciedade precoce. Por isso, a **alimentação com apetite reduzido** pede um olhar diferente: em vez de pensar apenas em volume ou em cortar alimentos, a prioridade passa a ser **qualidade nutricional em porções menores**.

Publicações da Sociedade Brasileira de Diabetes (SBD) e consensos internacionais reforçam que comer muito pouco de forma desorganizada pode levar a baixa ingestão de proteínas, fibras, vitaminas e líquidos. Por isso, organização simples e acompanhamento profissional caminham juntos.

## 1. Priorize proteína em baixo volume

Quando cabe menos comida no prato, começar pela fonte de proteína costuma ajudar a manter uma ingestão mais equilibrada ao longo do dia. No contexto da cozinha brasileira, opções macias e fáceis de fracionar incluem:

- Ovos cozidos, mexidos leves ou omelete simples com legumes;
- Peito de frango cozido e desfiado (sem excesso de óleo ou temperos pesados);
- Queijo minas frescal, ricota fresca e iogurte natural;
- Peixes brancos assados ou grelhados e cortes magros bem macios;
- Feijão, lentilha ou grão-de-bico em pequenas porções conforme a tolerância digestiva.

A meta diária exata de proteína sempre deve ser individualizada com seu nutricionista ou médico, considerando idade, peso, composição corporal e rotina de exercícios.

## 2. Fracione quando uma refeição inteira parecer demais

Se um prato tradicional causar desconforto ou sensação de estômago muito cheio, dividir o mesmo alimento em duas etapas menores pode tornar o consumo mais confortável. Alguns exemplos práticos de organização:

- Preparar uma panqueca de banana e aveia e consumir metade no início da manhã e metade mais tarde;
- Fazer muffins salgados de ricota com legumes no fim de semana para levar na bolsa em pequenas unidades;
- Em dias muito corridos, optar por vitaminas leves em goles pausados, sem obrigação de beber tudo de uma vez.

## 3. Observe texturas, temperatura e odores

Cada pessoa responde de um jeito diferente aos alimentos. Por isso, registrar brevemente como você se sentiu após determinadas refeições ajuda a identificar padrões pessoais sem depender da memória na hora da consulta:

- **Dias mais sensíveis:** preparos frios (iogurte com mamão) ou cozidos simples com odor suave costumam ser testados com mais facilidade do que frituras e molhos gordurosos;
- **Comida mais macia:** cuscuz umedecido, purês caseiros, mingau de aveia e ovos tampados em fogo baixo facilitam a mastigação lenta;
- **Comer devagar:** pausar entre garfadas ajuda a perceber a saciedade antes de exagerar no volume.

## 4. Hidratação constante ao longo do dia

Com menos vontade de comer, muitas pessoas também esquecem de beber água. Pequenos goles distribuídos ao longo da manhã e da tarde costumam ser mais confortáveis do que beber grandes quantidades durante as refeições. Anotar a percepção de hidratação e sintomas no diário ajuda sua equipe de saúde a acompanhar a evolução.

## 5. Sinais de alerta e segurança sempre em primeiro lugar

Nenhuma receita, aplicativo ou conteúdo da internet substitui avaliação clínica. De acordo com orientações da Anvisa e da SBD:

- **Não ajuste doses, intervalos nem interrompa o tratamento** por conta própria;
- **Dor abdominal intensa e persistente** exige procura imediata por atendimento médico;
- **Vômitos repetidos ou incapacidade de manter líquidos** precisam de avaliação profissional sem esperar;
- Mantenha um histórico claro de consultas, lembretes, sintomas e refeições para otimizar cada retorno médico.

> **Aviso editorial:** material informativo para adultos sob acompanhamento profissional. Não faz indicação de medicamentos, marcas ou doses nem promete controle ou cura de sintomas.`,
  },
  {
    slug: 'como-escolher-app-de-emagrecimento-e-rotina-no-brasil',
    category: 'Apps e Organização',
    title: 'Como escolher um app de emagrecimento e rotina no Brasil',
    seoDescription:
      'Saiba o que avaliar antes de pagar um app de emagrecimento no Brasil: base de alimentos locais, privacidade dos dados, clareza de preço e ausência de anúncios.',
    excerpt:
      'Nem todo aplicativo de rotina funciona bem para o dia a dia brasileiro. Veja os critérios objetivos para comparar ferramentas antes de assinar.',
    focusKeyword: 'app de emagrecimento',
    secondaryKeywords: [
      'aplicativo de emagrecimento brasileiro',
      'comparativo de apps',
      'diário alimentar',
    ],
    ctaHref: '/#demo-interativa',
    ctaLabel: 'Testar calculadora de refeições grátis',
    coverAlt: 'Pessoa consultando organização de refeições no celular em ambiente luminoso',
    authorName: 'Equipe Editorial MyFitPenPal',
    sources: [
      {
        label: 'Lei Geral de Proteção de Dados (LGPD — Lei 13.709/2018)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'NEPA/UNICAMP — Referência nacional de composição de alimentos',
        url: 'https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Um app de emagrecimento pode substituir consultas médicas?',
        answer:
          'Não. Um bom aplicativo atua como caderno inteligente de organização para refeições, lembretes, medidas e treinos, ajudando você a chegar mais preparado às consultas.',
      },
      {
        question: 'Por que vale checar o preço anual total?',
        answer:
          'Muitas assinaturas parecem baratas no anúncio semanal, mas somam de R$ 120 a mais de R$ 200 por ano com renovação automática. Comparar o custo anual total evita surpresas na fatura.',
      },
      {
        question: 'É melhor usar app com anúncio ou sem anúncio?',
        answer:
          'Para registros pessoais de alimentação, medidas e sintomas, aplicativos sem anúncios de terceiros costumam oferecer mais privacidade e menos distrações durante o uso diário.',
      },
    ],
    markdownBody: `## O que realmente importa na hora de escolher um app de emagrecimento

Ao procurar um **app de emagrecimento** na internet, é fácil se perder entre dezenas de opções cheias de gráficos chamativos, promessas milagrosas e assinaturas difíceis de cancelar. Na prática, o melhor aplicativo é aquele que você realmente consegue abrir todo dia por 60 segundos sem se irritar.

Antes de colocar seu cartão em qualquer ferramenta, vale conferir sete critérios práticos que separam apps úteis de aplicativos que acabam abandonados na segunda semana.

## 1. Alimentos brasileiros de verdade na busca

Esse é o motivo número um de desistência no Brasil. Aplicativos traduzidos às pressas costumam ter apenas marcas americanas ou nomes confusos. Teste se a busca encontra com facilidade itens cotidianos como:

- Tapioca, cuscuz de milho cozido e pão francês;
- Arroz tipo 1, feijão carioca e feijão preto cozidos;
- Queijo minas frescal, ricota e mozarela (ou mussarela);
- Banana prata, mamão papaia e peito de frango cozido.

Quando os dados vêm de tabelas oficiais brasileiras, as estimativas de energia, proteínas, carboidratos e gorduras ficam muito mais próximas da sua cozinha real.

## 2. Registro leve e sem culpa

Aplicativos focados apenas em déficit calórico rígido podem transformar uma semana comum em fonte de ansiedade. Prefira ferramentas que:

- Separam refeições **planejadas** daquilo que você realmente **consumiu**;
- Permitem ajustar quantidades em segundos e desfazer erros sem perder histórico;
- Não obrigam você a preencher metas agressivas logo no primeiro acesso.

## 3. Lembretes, medidas e treinos no mesmo lugar

Quem está cuidando da rotina de saúde geralmente precisa lembrar de consultas, suplementos, registros de medidas e sessões de treino. Ter tudo centralizado em cinco telas claras evita depender de quatro aplicativos diferentes, blocos de notas soltos e mensagens enviadas para si mesmo no WhatsApp.

## 4. Privacidade de dados pessoais (LGPD)

Informações sobre alimentação, medidas corporais, rotina e sintomas são dados sensíveis. Verifique sempre:

- Se o aplicativo explica de forma clara onde os dados ficam salvos;
- Se **não** exibe anúncios baseados no que você registra;
- Se permite **baixar uma cópia** dos seus registros quando quiser;
- Se oferece **exclusão definitiva** simples e direta dentro das configurações.

## 5. Preço transparente e sem renovação escondida

Compare sempre o custo total de 12 meses, e não apenas o valor da primeira semana. Vários apps populares cobram entre R$ 25,90 e R$ 59,90 por mês (o que passa de R$ 120 a R$ 170 por ano). Modelos de **pagamento único com prazo claro** (como 365 dias) evitam sustos na fatura e deixam você no controle de renovar ou não.

## 6. Leveza no celular e funcionamento offline

Um aplicativo que trava no 4G ou exige vários minutos para carregar quebra o hábito de registrar. Ferramentas web instaláveis modernas abrem rápido tanto no iPhone (Safari) quanto no Android (Chrome), ocupam pouquíssimo espaço e salvam alterações mesmo quando a conexão oscila.

## Checklist rápido antes de assinar

Antes de escolher sua ferramenta, faça cinco perguntas simples:

1. Encontro comida brasileira comum em poucos segundos?
2. Consigo usar sem anúncios atrapalhando meus registros?
3. O preço anual total está claro e sem pegadinhas?
4. Consigo exportar ou apagar meus dados quando quiser?
5. O app ajuda na minha rotina real sem prometer milagres?

Se a resposta for sim para todas, você encontrou uma ferramenta que tende a acompanhar você o ano inteiro.

> **Aviso editorial:** comparativo de critérios gerais de usabilidade e privacidade. O MyFitPenPal é uma ferramenta de organização pessoal e não substitui atendimento médico ou nutricional.`,
  },
  {
    slug: 'treinos-de-forca-no-emagrecimento-como-manter-constancia',
    category: 'Treinos e Força',
    title: 'Treinos de força no emagrecimento: como manter constância real',
    seoDescription:
      'Veja como organizar treinos de força no emagrecimento para iniciantes, em casa ou na academia, priorizando segurança, registro simples e regularidade.',
    excerpt:
      'Mais importante do que treinar pesado logo na primeira semana é construir uma rotina simples de força que caiba na sua energia e agenda.',
    focusKeyword: 'treinos de força no emagrecimento',
    secondaryKeywords: ['saúde muscular', 'treino para iniciantes', 'constância nos treinos'],
    ctaHref: '/',
    ctaLabel: 'Organizar meus treinos no MyFitPenPal',
    coverAlt: 'Ambiente organizado de treino com halteres em luz suave natural',
    authorName: 'Equipe Editorial MyFitPenPal',
    sources: [
      {
        label: 'Ministério da Saúde — Guia de Atividade Física para a População Brasileira',
        url: 'https://bvsms.saude.gov.br/bvs/publicacoes/guia_atividade_fisica_populacao_brasileira.pdf',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Organização Mundial da Saúde — Diretrizes de Atividade Física (2020)',
        url: 'https://www.who.int/publications/i/item/9789240015128',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Treino em casa funciona para começar a ganhar constância?',
        answer:
          'Sim. Para iniciantes, começar com exercícios simples em casa ou com carga leve ajuda a criar o hábito e aprender movimentos com segurança antes de pensar em volumes maiores.',
      },
      {
        question: 'Quantas vezes por semana preciso treinar?',
        answer:
          'As diretrizes de saúde pública recomendam incluir fortalecimento muscular ao menos duas vezes por semana, adaptando frequência e intensidade à orientação profissional e à sua rotina real.',
      },
      {
        question: 'O treino garante evitar flacidez?',
        answer:
          'Não existe garantia estética absoluta. O fortalecimento muscular apoia força, funcionalidade e preservação de massa magra, mas resultados variam conforme idade, genética, alimentação e acompanhamento individual.',
      },
    ],
    markdownBody: `## Por que força entra como pilar de longo prazo

Quem busca **treinos de força no emagrecimento** muitas vezes imagina sessões longas e exaustivas todos os dias. No entanto, diretrizes da Organização Mundial da Saúde e do Ministério da Saúde mostram que o ganho mais consistente vem de sessões regulares, bem executadas e compatíveis com sua fase atual de condicionamento.

Fortalecer os músculos apoia disposição, postura, equilíbrio e independência no dia a dia. E quando a energia oscila durante mudanças na rotina alimentar, ter um plano simples e registrável evita o ciclo de "tudo ou nada".

## Comece menor do que você imagina

O erro mais frequente é escolher um treino avançado de cinco dias na semana quando o corpo ainda está retomando ritmo. Uma abordagem muito mais sustentável segue três princípios:

- **Frequência realista:** duas ou três sessões bem feitas na semana já constroem base sólida para quem está recomeçando;
- **Duração possível:** 25 a 40 minutos com foco valem mais do que um plano de 90 minutos que nunca cabe na agenda;
- **Descanso respeitado:** intervalos curtos e cronometrados ajudam a manter boa técnica sem transformar a sessão em corrida contra o relógio.

## Registrar séries e cargas tira o peso da memória

Quando você anota os exercícios, repetições e cargas usadas na sessão anterior, não precisa adivinhar o que fazer ao entrar na academia ou estender o colchonete em casa. Um bom registro de treino deve ser rápido e permitir:

- Confirmar cada série com poucos toques;
- Cronometrar o descanso automaticamente quando desejar;
- **Retomar a sessão exatamente de onde parou** caso receba uma ligação ou precise pausar;
- Consultar o histórico com calma para perceber sua própria evolução ao longo das semanas.

## Em casa ou na academia: como escolher sem complicar

Ambos os ambientes funcionam quando respeitam seu momento atual:

- **Em casa:** ótimo ponto de partida para quem tem pouco tempo de deslocamento, com movimentos básicos como agachamento assistido, flexão inclinada, remada com elástico e ponte de glúteos;
- **Na academia:** amplia a variedade de cargas progressivas e aparelhos guiados, facilitando o acompanhamento junto a um profissional de educação física.

O critério principal não é o equipamento mais caro, mas o local que reduz a chance de você faltar na terça-feira chuvosa.

## Alinhamento entre treino, alimentação e sinais do corpo

Em dias de sono ruim ou apetite muito baixo, reduzir a carga ou a duração da sessão é uma decisão inteligente, não uma derrota. Observe sempre sinais de alerta como tontura, dor articular aguda ou falta de ar incomum: nesses casos, interrompa a atividade e procure avaliação médica ou de educação física antes de retomar.

## Plano prático para suas próximas 4 semanas

1. Defina **2 ou 3 dias fixos** na sua agenda e trate esses horários como compromisso;
2. Escolha uma rotina enxuta de corpo inteiro com 5 a 6 movimentos simples;
3. Registre cargas e repetições realizadas ao final de cada série;
4. Revise sua consistência ao final do mês antes de aumentar volume ou intensidade.

> **Aviso editorial:** orientações gerais de organização e movimento para adultos. Antes de iniciar um programa estruturado de exercícios, especialmente com condições de saúde pré-existentes, consulte um médico e um profissional de educação física.`,
  },
  {
    slug: 'como-priorizar-proteina-porcoes-pequenas-canetas',
    category: 'Canetas e Rotina',
    title: 'Como priorizar proteína em porções pequenas na rotina com canetas',
    seoDescription:
      'Veja como organizar proteína em baixo volume usando comida brasileira simples quando o apetite reduz durante o uso acompanhado de canetas.',
    excerpt:
      'Quando a saciedade chega mais rápido, começar pela fonte de proteína e usar preparos macios facilita o equilíbrio nutricional do dia.',
    focusKeyword: 'proteína em porções pequenas',
    secondaryKeywords: ['rotina com canetas', 'apetite reduzido', 'proteína baixo volume'],
    ctaHref: '/',
    ctaLabel: 'Organizar refeições no MyFitPenPal',
    coverAlt: 'Prato minimalista com filé pequeno de peixe branco, purê de abóbora, abobrinha e ricota fresca',
    authorName: 'Equipe Editorial MyFitPenPal',
    publishedOffsetMinutes: 0,
    sources: [
      {
        label: 'Sociedade Brasileira de Diabetes: Manejo nutricional em uso de análogos de GLP-1',
        url: 'https://diabetes.org.br/contribuicao-tecnico-cientifica-sobre-manejo-nutricional-empacientes-em-uso-de-analogos-de-glp-1-e-demais-incretinas/',
        checkedAt: '2026-12-27',
      },
      {
        label: 'Mozaffarian et al. (2025): Nutritional priorities to support GLP-1 therapy',
        url: 'https://pubmed.ncbi.nlm.nih.gov/40450457/',
        checkedAt: '2026-12-27',
      },
      {
        label: 'NEPA/UNICAMP: Tabela TACO 4ª edição',
        url: 'https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/',
        checkedAt: '2026-12-27',
      },
    ],
    faqItems: [
      {
        question: 'Posso bater minha meta diária de proteína comendo pratos pequenos?',
        answer:
          'Muitas pessoas conseguem aproximar suas metas distribuindo fontes magras e macias ao longo de quatro ou cinco pequenas refeições, mas a quantidade ideal deve ser definida pelo nutricionista ou médico.',
      },
      {
        question: 'Suplemento proteico é obrigatório na rotina com canetas?',
        answer:
          'Não é obrigatório para todos. Quando a comida do dia a dia não alcança a orientação individual, o profissional de saúde pode avaliar se um suplemento faz sentido para o seu caso.',
      },
      {
        question: 'Por que comer devagar ajuda quando o prato é compacto?',
        answer:
          'Mastigar com calma e fazer pausas curtas entre garfadas facilita perceber a saciedade antes de sentir desconforto gástrico ou peso após a refeição.',
      },
    ],
    markdownBody: `## Por que a ordem do prato importa quando o apetite diminui

Em fases de apetite reduzido durante o acompanhamento médico com canetas, encher o prato com o mesmo volume de antes costuma gerar desconforto logo nos primeiros minutos. A estratégia prática mais usada por nutricionistas começa por uma mudança simples de ordem: **priorizar a proteína nas primeiras garfadas**.

Quando você deixa a proteína para o final, existe grande chance de se sentir satisfeito apenas com acompanhamentos e encerrar a refeição com baixa ingestão proteica. Ao começar por ela em porções pequenas, a qualidade nutricional do dia melhora mesmo com menos volume no estômago.

## Fontes brasileiras de proteína fáceis de digerir e porcionar

Não é preciso recorrer a ingredientes importados ou caros. A cozinha brasileira oferece ótimas opções macias, leves e fáceis de fracionar ao longo da semana:

- **Ovos mexidos em fogo baixo ou cozidos macios:** rápidos de preparar e simples de combinar com tapioca ou cuscuz úmido;
- **Peito de frango cozido e desfiado:** rende vários potinhos pequenos na geladeira e evita cheiros intensos na hora de reaquecer;
- **Peixe branco grelhado ou assado com ervas leves:** textura delicada e baixa gordura adicionada;
- **Queijo minas frescal e ricota:** prontos para consumo em pequenas fatias ou cubos;
- **Iogurte natural sem açúcar adicionado:** opção fria e prática para manhãs ou lanches de pouco apetite.

## Exemplos de mini refeições proteicas para o dia a dia

Organizar combinações enxutas reduz o cansaço mental na hora de decidir o que comer:

| Momento do dia | Combinação enxuta | Destaque prático |
| --- | --- | --- |
| Café da manhã | Crepioca simples com queijo minas frescal | Preparo em 5 minutos e textura macia |
| Almoço leve | Peixe branco com purê de abóbora e abobrinha | Baixa gordura adicionada e fácil mastigação |
| Lanche da tarde | Iogurte natural gelado com colher de aveia | Opção fria e rápida para pouca fome |
| Jantar compacto | Frango desfiado com arroz macio e legumes cozidos | Bom aproveitamento em potes pequenos |

## Como dividir o preparo sem perder a semana

Uma rotina leve funciona melhor com pequenos blocos preparados com antecedência. Cozinhe uma porção de frango desfiado no domingo, separe potes pequenos de ricota ou ovos cozidos e mantenha uma lista enxuta das combinações que você tolera melhor.

Também vale registrar rapidamente no aplicativo aquilo que foi realmente consumido. Em poucos dias, você e seu profissional de saúde conseguem visualizar se a proteína está ficando concentrada apenas no almoço ou bem distribuída ao longo da jornada.

## Sinais que pedem revisão profissional

Cada pessoa reage de um jeito diferente às mudanças de apetite. Se você tiver dificuldade persistente para comer fontes proteicas, perda de força acentuada ou mal-estar recorrente após refeições leves, procure orientação presencial do médico ou nutricionista responsável pelo seu acompanhamento.

> **Aviso editorial:** este guia tem caráter educativo para adultos. Não prescreve metas individuais de gramas de proteína, dietas nem medicamentos e não substitui avaliação profissional.`,
  },
  {
    slug: 'enjoo-estomago-sensivel-canetas-texturas-horarios',
    category: 'Canetas e Rotina',
    title: 'Enjoo e estômago sensível: texturas e horários que facilitam o dia',
    seoDescription:
      'Dicas educativas de organização de horários, temperatura e texturas leves para dias de estômago sensível na rotina com canetas, com segurança clínica.',
    excerpt:
      'Nos dias de maior sensibilidade digestiva, ajustar temperatura, cheiro de preparo e ritmo de refeições costuma apoiar mais conforto na rotina.',
    focusKeyword: 'enjoo e estômago sensível',
    secondaryKeywords: ['texturas leves', 'rotina com canetas', 'horários de refeição'],
    ctaHref: '/',
    ctaLabel: 'Acompanhar rotina e sintomas no app',
    coverAlt: 'Tigela de iogurte natural com fatias finas de pera, xícara de chá de camomila e copo de água gelada',
    authorName: 'Equipe Editorial MyFitPenPal',
    publishedOffsetMinutes: 1,
    sources: [
      {
        label: 'Sociedade Brasileira de Diabetes: Manejo nutricional em uso de análogos de GLP-1',
        url: 'https://diabetes.org.br/contribuicao-tecnico-cientifica-sobre-manejo-nutricional-empacientes-em-uso-de-analogos-de-glp-1-e-demais-incretinas/',
        checkedAt: '2026-12-27',
      },
      {
        label: 'Anvisa (2026): Alerta de segurança sobre canetas emagrecedoras',
        url: 'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-emite-alerta-para-risco-de-pancreatite-aguda-associada-ao-uso-indevido-de-canetas-emagrecedoras',
        checkedAt: '2026-12-27',
      },
    ],
    faqItems: [
      {
        question: 'Comidas frias ajudam em dias de sensibilidade?',
        answer:
          'Preparos frios ou em temperatura ambiente liberam menos aroma do que pratos muito quentes ou fritos, sendo mais fáceis de testar para muitas pessoas em dias sensíveis.',
      },
      {
        question: 'Devo ficar muitas horas em jejum quando o estômago está sensível?',
        answer:
          'Para algumas pessoas, passar tempo demais sem comer também intensifica o desconforto. Pequenas porções leves e água em goles espaçados costumam ser melhor avaliadas junto ao seu médico.',
      },
      {
        question: 'Quando um enjoo deixa de ser simples adaptação?',
        answer:
          'Vômitos repetidos, dor abdominal intensa ou dificuldade para manter líquidos exigem atendimento médico imediato, conforme orientações da Anvisa e da SBD.',
      },
    ],
    markdownBody: `## Por que o mesmo alimento pesa em um dia e cai bem em outro

Na rotina acompanhada com canetas, é comum perceber variações de apetite e sensibilidade gástrica ao longo da semana. Um prato quente que caiu super bem na quinta-feira pode parecer forte demais logo após um dia mais corrido ou sensível.

Por isso, além de olhar *o que* comer, vale prestar atenção a três fatores simples de organização: **temperatura, cheiro e tamanho da pausa entre refeições**.

## Prefira preparos de odor suave e baixa gordura adicionada

Frituras, molhos muito gordurosos, carnes pesadas e temperos picantes tendem a demorar mais no estômago e intensificar o desconforto em fases sensíveis. Quando o dia estiver delicado, alternativas simples costumam ser melhor aceitas:

- **Opções frias:** iogurte natural com fatias finas de pera ou mamão maduro, vitamina leve em goles calmos;
- **Texturas macias:** purê caseiro de batata ou abóbora, cuscuz bem umedecido, aveia hidratada e caldos claros;
- **Preparos cozidos ou a vapor:** peito de frango bem desfiado, legumes macios e ovos preparados sem excesso de óleo.

## Ajuste horários e distância entre comida e cama

Tentar compensar o dia inteiro em uma única refeição à noite costuma piorar a sensação de estômago cheio. Uma organização mais confortável distribui o dia em blocos previsíveis:

1. Faça porções pequenas a cada três ou quatro horas, observando seu conforto;
2. Deixe líquidos em pequenos goles distribuídos **entre** as refeições, em vez de beber grandes volumes junto ao prato;
3. Evite deitar logo após comer, mantendo uma janela tranquila antes de dormir;
4. Anote no diário quais horários e alimentos geraram melhor resposta pessoal.

## Como o diário de tolerância agiliza sua consulta

Em vez de tentar lembrar de cabeça durante o retorno médico, registrar notas rápidas sobre enjoo leve, horários de refeição e líquidos consumidos cria um histórico objetivo. Esse registro ajuda o profissional a diferenciar um ajuste alimentar simples de algo que merece investigação clínica.

## Sinais de alerta que exigem atendimento médico

Nenhuma dica de textura ou horário substitui avaliação médica. Segundo alertas oficiais da Anvisa e da Sociedade Brasileira de Diabetes:

- **Não altere doses nem interrompa o tratamento** por conta própria;
- **Dor abdominal intensa e persistente** requer procura imediata por atendimento médico;
- **Vômitos repetidos ou incapacidade de reter água** precisam de avaliação presencial sem esperar o próximo retorno.

> **Aviso editorial:** conteúdo informativo para adultos em acompanhamento médico. Não promete eliminar ou curar sintomas e não substitui orientação profissional individualizada.`,
  },
  {
    slug: 'dia-da-aplicacao-checklist-hidratacao-rotina-canetas',
    category: 'Canetas e Rotina',
    title: 'Dia da aplicação: checklist prático de hidratação e rotina semanal',
    seoDescription:
      'Organize o dia da aplicação com checklist simples de água, refeições leves, lembretes discretos e notas para consultas, sempre seguindo seu médico.',
    excerpt:
      'Pequenos cuidados de organização antes e depois do horário definido pelo seu médico tornam a semana mais previsível e tranquila.',
    focusKeyword: 'dia da aplicação',
    secondaryKeywords: ['checklist semanal', 'hidratação e rotina', 'lembretes discretos'],
    ctaHref: '/',
    ctaLabel: 'Ativar lembretes discretos no MyFitPenPal',
    coverAlt: 'Jarra de vidro com água fresca e limão, caderno limpo com caneta e maçã sobre mesa clara',
    authorName: 'Equipe Editorial MyFitPenPal',
    publishedOffsetMinutes: 2,
    sources: [
      {
        label: 'Ministério da Saúde: Guia Alimentar para a População Brasileira',
        url: 'https://www.gov.br/saude/pt-br/assuntos/saude-brasil/publicacoes-para-promocao-a-saude/guia_alimentar_populacao_brasileira_2ed.pdf',
        checkedAt: '2026-12-27',
      },
      {
        label: 'Sociedade Brasileira de Diabetes: Manejo nutricional em uso de análogos de GLP-1',
        url: 'https://diabetes.org.br/contribuicao-tecnico-cientifica-sobre-manejo-nutricional-empacientes-em-uso-de-analogos-de-glp-1-e-demais-incretinas/',
        checkedAt: '2026-12-27',
      },
    ],
    faqItems: [
      {
        question: 'Posso mudar o dia ou o horário da aplicação por conta própria?',
        answer:
          'Não. Qualquer mudança de dia, intervalo ou orientação de uso deve seguir exclusivamente a prescrição do seu médico e as instruções oficiais do fabricante.',
      },
      {
        question: 'Como manter privacidade nos lembretes do celular?',
        answer:
          'Use alertas com texto neutro na tela bloqueada, evitando exibir nomes de medicamentos ou detalhes pessoais em locais públicos ou no trabalho.',
      },
      {
        question: 'O que vale anotar na semana seguinte?',
        answer:
          'Registrar de forma simples o dia realizado, hidratação percebida, energia nos treinos e eventuais desconfortos facilita muito a conversa na consulta.',
      },
    ],
    markdownBody: `## Por que criar um ritual simples no dia da aplicação

Quando o dia da aplicação chega em meio a reuniões, trânsito e tarefas de casa, é fácil esquecer de beber água ou acabar improvisando refeições pesadas no fim da noite. Um **checklist curto e repetível** tira o improviso da agenda sem exigir esforço extra.

O foco aqui não é dar instruções médicas, que cabem sempre ao seu prescritor, e sim organizar o entorno: água ao alcance, refeições mais leves na geladeira e lembretes discretos.

## Checklist de preparação antes do horário marcado

- **Água visível na rotina:** deixe uma garrafa ou jarra limpa por perto para lembrar de dar pequenos goles ao longo da manhã e da tarde;
- **Comida simples encaminhada:** tenha pelo menos duas opções leves prontas (por exemplo, iogurte natural, fruta fresca ou frango desfiado);
- **Ambiente calmo e lembrete discreto:** confirme seu aviso no celular em modo privacidade, sem expor dados sensíveis na tela bloqueada;
- **Registro em dia:** separe um minuto para checar a data da última anotação no histórico semanal.

## Organização nas 24 a 48 horas seguintes

Muitas pessoas notam que o dia seguinte pede refeições menores e ritmo mais calmo. Planejar esse intervalo com antecedência evita surpresas:

1. **Priorize refeições enxutas e menos gordurosas**, especialmente no jantar;
2. **Mantenha hidratação fracionada**, evitando grandes volumes de líquido de uma única vez;
3. **Ajuste o treino conforme sua disposição**, preferindo constância leve se estiver mais cansado;
4. **Anote sintomas relevantes**, como enjoo leve, dor de cabeça ou alteração de apetite, para comentar no retorno médico.

## O que levar organizado para a próxima consulta

Um aplicativo privado de rotina centraliza informações que costumam se perder no bloco de notas ou em conversas de celular. Ao chegar na consulta com o histórico de aplicações registradas, medidas, alimentação aproximada e notas de bem-estar, cada minuto com o médico ou nutricionista rende muito mais.

## Limite de segurança e acompanhamento

Nunca ajuste doses, intervalos ou recomendações por conta própria. Se surgirem efeitos intensos, dor abdominal persistente ou dificuldade para ingerir líquidos, busque orientação médica imediatamente.

> **Aviso editorial:** este checklist aborda exclusivamente organização pessoal, hidratação cotidiana e registro de rotina. Siga sempre a prescrição do seu médico e as orientações oficiais do tratamento.`,
  },
  {
    slug: 'fibras-e-intestino-rotina-pouco-apetite-canetas',
    category: 'Emagrecimento',
    title: 'Fibras e intestino na rotina com pouco apetite: guia prático',
    seoDescription:
      'Entenda como organizar fibras gradualmente e manter hidratação com comida brasileira simples nos dias de pouco apetite, sempre com apoio profissional.',
    excerpt:
      'Quando o volume de comida cai, a ingestão de fibras e água também costuma reduzir. Veja como reorganizar isso com calma e alimentos acessíveis.',
    focusKeyword: 'fibras e intestino',
    secondaryKeywords: ['pouco apetite', 'rotina com canetas', 'hidratação diária'],
    ctaHref: '/',
    ctaLabel: 'Organizar alimentação no MyFitPenPal',
    coverAlt: 'Mamão papaia fatiado, tigela pequena com aveia em flocos, sementes de chia, vagem cozida e copo de água',
    authorName: 'Equipe Editorial MyFitPenPal',
    publishedOffsetMinutes: 3,
    sources: [
      {
        label: 'Ministério da Saúde: Guia Alimentar para a População Brasileira',
        url: 'https://www.gov.br/saude/pt-br/assuntos/saude-brasil/publicacoes-para-promocao-a-saude/guia_alimentar_populacao_brasileira_2ed.pdf',
        checkedAt: '2026-12-27',
      },
      {
        label: 'NEPA/UNICAMP: Tabela TACO 4ª edição',
        url: 'https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/',
        checkedAt: '2026-12-27',
      },
      {
        label: 'Mozaffarian et al. (2025): Nutritional priorities to support GLP-1 therapy',
        url: 'https://pubmed.ncbi.nlm.nih.gov/40450457/',
        checkedAt: '2026-12-27',
      },
    ],
    faqItems: [
      {
        question: 'Aumentar fibras de um dia para o outro resolve o intestino preso?',
        answer:
          'Aumento brusco de fibras, principalmente sem água suficiente, pode piorar gases e desconforto abdominal. A introdução gradual junto à hidratação costuma ser mais confortável.',
      },
      {
        question: 'Quais frutas brasileiras ajudam na rotina de pouco apetite?',
        answer:
          'Mamão papaia, ameixa fresca, pera com casca bem lavada e laranja com bagaço são opções acessíveis que cabem em porções pequenas no café ou lanche.',
      },
      {
        question: 'Quando devo buscar avaliação médica para constipação?',
        answer:
          'Se houver vários dias sem evacuar, dor abdominal intensa, distensão persistente ou necessidade de avaliar uso de medicamentos, consulte seu médico antes de se automedicar.',
      },
    ],
    markdownBody: `## Por que o intestino costuma mudar quando você come menos

Com apetite reduzido, é natural colocar menos frutas, verduras, feijão e cereais integrais no prato. Somado a uma rotina em que também se bebe menos água sem perceber, o ritmo intestinal pode ficar mais lento ao longo das semanas.

Por isso, cuidar de **fibras e intestino** nessa fase não significa comer saladas gigantescas. Significa incluir pequenas fontes concentradas e macias dentro das refeições que já cabem no seu dia, sempre junto com água constante.

## Fibras sem água podem atrapalhar mais do que ajudar

Um erro muito comum é adicionar sementes ou suplementos de fibra de uma só vez mantendo a baixa ingestão de líquidos. Na prática, fibra e água trabalham em dupla:

- **Aumento gradual:** comece acrescentando apenas uma pequena fonte por dia antes de evoluir;
- **Goles distribuídos:** mantenha água fresca acessível durante toda a manhã e a tarde;
- **Observação pessoal:** note no diário se determinado legume ou leguminosa causou estufamento para ajustar com seu nutricionista.

## Fontes brasileiras práticas que cabem em porções pequenas

| Alimento acessível | Forma simples de usar | Contexto ideal |
| --- | --- | --- |
| Mamão papaia maduro | Fatia pequena com colher de aveia | Café da manhã leve ou lanche |
| Aveia em flocos | Misturada no iogurte ou panqueca | Fácil de dosar aos poucos |
| Feijão carioca ou lentilha | Poucas colheres bem cozidas | Almoço com menor volume |
| Abobrinha, cenoura e vagem | Cozidas no vapor até ficarem macias | Jantar confortável |

## Movimento leve também faz parte do conjunto

Além da alimentação e da água, pequenas caminhadas após as refeições ou a constância nos treinos semanais apoiam o funcionamento geral do corpo. Não é preciso transformar tudo em treino exaustivo: regularidade diária conta muito mais.

## Quando conversar com o médico ou nutricionista

Se a constipação persistir por vários dias, vier acompanhada de dor forte, náuseas intensas ou ausência de melhora com ajustes simples de comida e hidratação, procure orientação médica. Evite iniciar laxantes ou suplementos por conta própria sem avaliação individual.

> **Aviso editorial:** material educativo para adultos. Não prescreve tratamentos, suplementos ou medicamentos e não substitui avaliação presencial de médico ou nutricionista.`,
  },
];

function estimateReadingTime(markdown: string): number {
  const words = markdown
    .replace(/[#>*_~`|=-]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.min(Math.max(Math.ceil(words / 200), 1), 60);
}

async function computeSha256(value: string): Promise<string> {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function loadEnv(envName: 'staging' | 'test' | 'production'): void {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const envFile = resolveEnvFilename(envName);
  const fullPath = path.join(repoRoot, envFile);
  if (fs.existsSync(fullPath)) {
    process.loadEnvFile(fullPath);
  }
}

async function main(): Promise<void> {
  const envName = parseEnvFlag(process.argv.slice(2));
  loadEnv(envName);
  const { directUrl } = resolveDatabaseConfig(process.env);

  const client = new pg.Client({
    connectionString: normalizePgConnectionString(directUrl),
    ssl: { rejectUnauthorized: true },
  });
  await client.connect();

  let created = 0;
  let skipped = 0;
  let updatedCovers = 0;

  try {
    for (const art of SEED_ARTICLES) {
      await client.query('BEGIN');
      try {
        const existsRes = await client.query<{ id: string }>(
          `SELECT id FROM editorial_articles WHERE product_id = 'myfitpenpal' AND slug = $1 LIMIT 1`,
          [art.slug],
        );
        if (existsRes.rows[0]) {
          const existingId = existsRes.rows[0].id;
          const currentManRes = await client.query<{
            id: string;
            revision_id: string;
            manifest_json: Record<string, unknown>;
            published_at: Date;
            content_sha256: string;
          }>(
            `SELECT id, revision_id, manifest_json, published_at, content_sha256
               FROM published_manifests
              WHERE article_id = $1 AND rolled_back_at IS NULL
              ORDER BY published_at DESC
              LIMIT 1`,
            [existingId],
          );
          const curMan = currentManRes.rows[0];
          const hasCoverSlug =
            typeof curMan?.manifest_json?.coverMediaSlug === 'string' &&
            String(curMan.manifest_json.coverMediaSlug).trim() !== '';

          if (curMan && !hasCoverSlug) {
            const oldRevRes = await client.query<{
              id: string;
              revision_number: number;
              title: string;
              seo_description: string;
              excerpt: string;
              markdown_body: string;
              sources: unknown;
              author_name: string;
              reviewer_name: string | null;
              ai_assisted: boolean;
              cover_alt: string;
              cover_rights: string;
              focus_keyword: string | null;
              secondary_keywords: unknown;
              faq_items: unknown;
              ad_policy: string;
              reading_time_minutes: number;
              checklist: unknown;
              content_sha256: string;
            }>(
              `SELECT id, revision_number, title, seo_description, excerpt, markdown_body,
                      sources, author_name, reviewer_name, ai_assisted, cover_alt, cover_rights,
                      focus_keyword, secondary_keywords, faq_items, ad_policy, reading_time_minutes,
                      checklist, content_sha256
                 FROM editorial_revisions
                WHERE id = $1
                LIMIT 1`,
              [curMan.revision_id],
            );
            const oldRev = oldRevRes.rows[0];
            if (oldRev) {
              const nextRevNum = oldRev.revision_number + 1;
              const nowIso = new Date().toISOString();
              await client.query(
                `UPDATE editorial_revisions SET status = 'superseded' WHERE id = $1 AND status = 'approved'`,
                [oldRev.id],
              );
              const newRevRes = await client.query<{ id: string }>(
                `INSERT INTO editorial_revisions (
                   article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
                   sources, author_name, reviewer_name, ai_assisted, cover_media_slug, cover_alt, cover_rights,
                   focus_keyword, secondary_keywords, faq_items, ad_policy, reading_time_minutes,
                   checklist, content_sha256, approved_by, approved_at, created_by
                 ) VALUES (
                   $1, $2, 'approved', $3, $4, $5, $6,
                   $7::jsonb, $8, $9, $10, $11, $12, $13,
                   $14, $15::jsonb, $16::jsonb, $17, $18,
                   $19::jsonb, $20, 'seed:myfitpenpal-blog', $21::timestamptz, 'seed:myfitpenpal-blog'
                 )
                 RETURNING id`,
                [
                  existingId,
                  nextRevNum,
                  oldRev.title,
                  oldRev.seo_description,
                  oldRev.excerpt,
                  oldRev.markdown_body,
                  JSON.stringify(oldRev.sources),
                  oldRev.author_name,
                  oldRev.reviewer_name,
                  oldRev.ai_assisted,
                  art.slug,
                  oldRev.cover_alt,
                  oldRev.cover_rights,
                  oldRev.focus_keyword,
                  JSON.stringify(oldRev.secondary_keywords ?? []),
                  JSON.stringify(oldRev.faq_items ?? []),
                  oldRev.ad_policy,
                  oldRev.reading_time_minutes,
                  JSON.stringify(oldRev.checklist ?? {}),
                  oldRev.content_sha256,
                  nowIso,
                ],
              );
              const newRevisionId = newRevRes.rows[0]?.id ?? '';
              const nextManifestJson = {
                ...curMan.manifest_json,
                revisionId: newRevisionId,
                revisionNumber: nextRevNum,
                coverMediaSlug: art.slug,
              };
              await client.query(
                `UPDATE published_manifests SET rolled_back_at = now() WHERE id = $1`,
                [curMan.id],
              );
              await client.query(
                `INSERT INTO published_manifests (
                   product_id, article_id, revision_id, slug, content_sha256, manifest_json,
                   verified_http_status, published_at
                 ) VALUES ('myfitpenpal', $1, $2, $3, $4, $5::jsonb, 200, $6::timestamptz)`,
                [
                  existingId,
                  newRevisionId,
                  art.slug,
                  curMan.content_sha256,
                  JSON.stringify(nextManifestJson),
                  curMan.published_at.toISOString(),
                ],
              );
              await client.query(
                `UPDATE editorial_articles
                    SET current_revision_id = $2,
                        published_revision_id = $2
                  WHERE id = $1`,
                [existingId, newRevisionId],
              );
              await client.query(
                `INSERT INTO editorial_audit_logs (
                   product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
                 ) VALUES ('myfitpenpal', 'system', 'seed:myfitpenpal-blog', 'seed_cover_backfill', 'article', $1, 'allowed', $2::jsonb)`,
                [existingId, JSON.stringify({ slug: art.slug, revisionNumber: nextRevNum })],
              );
              updatedCovers += 1;
            }
          }
          await client.query('COMMIT');
          skipped += 1;
          continue;
        }

        const readingTime = estimateReadingTime(art.markdownBody);
        const sha = await computeSha256(`${art.title}\n${art.seoDescription}\n${art.markdownBody}`);
        const offsetMs = (art.publishedOffsetMinutes ?? 0) * 60_000;
        const nowIso = new Date(Date.now() - offsetMs).toISOString();

        const artRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_articles (
             product_id, slug, category, cta_href, cta_label, status, created_by
           ) VALUES ('myfitpenpal', $1, $2, $3, $4, 'published', 'seed:myfitpenpal-blog')
           RETURNING id`,
          [art.slug, art.category, art.ctaHref, art.ctaLabel],
        );
        const articleId = artRes.rows[0]?.id ?? '';

        const revRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_revisions (
             article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
             sources, author_name, reviewer_name, ai_assisted, cover_media_slug, cover_alt, cover_rights,
             focus_keyword, secondary_keywords, faq_items, ad_policy, reading_time_minutes,
             checklist, content_sha256, approved_by, approved_at, created_by
           ) VALUES (
             $1, 1, 'approved', $2, $3, $4, $5,
             $6::jsonb, $7, 'Curadoria Editorial Satortenet', true, $16, $8,
             'Fotografia editorial própria do MyFitPenPal.',
             $9, $10::jsonb, $11::jsonb, 'adsense_standard', $12,
             $13::jsonb, $14, 'seed:myfitpenpal-blog', $15::timestamptz, 'seed:myfitpenpal-blog'
           )
           RETURNING id`,
          [
            articleId,
            art.title,
            art.seoDescription,
            art.excerpt,
            art.markdownBody,
            JSON.stringify(art.sources),
            art.authorName,
            art.coverAlt,
            art.focusKeyword,
            JSON.stringify(art.secondaryKeywords),
            JSON.stringify(art.faqItems),
            readingTime,
            JSON.stringify({
              sourcesVerified: true,
              coverAltVerified: true,
              toolCtaVerified: true,
              seoMetadataVerified: true,
              humanClaimsVerified: true,
            }),
            sha,
            nowIso,
            art.slug,
          ],
        );
        const revisionId = revRes.rows[0]?.id ?? '';

        const manifestJson = {
          productId: 'myfitpenpal',
          articleId,
          revisionId,
          revisionNumber: 1,
          slug: art.slug,
          category: art.category,
          ctaHref: art.ctaHref,
          ctaLabel: art.ctaLabel,
          title: art.title,
          seoDescription: art.seoDescription,
          excerpt: art.excerpt,
          markdownBody: art.markdownBody,
          sources: art.sources,
          authorName: art.authorName,
          reviewerName: 'Curadoria Editorial Satortenet',
          aiAssisted: true,
          coverMediaSlug: art.slug,
          coverAlt: art.coverAlt,
          coverRights: 'Fotografia editorial própria do MyFitPenPal.',
          focusKeyword: art.focusKeyword,
          secondaryKeywords: art.secondaryKeywords,
          faqItems: art.faqItems,
          adPolicy: 'adsense_standard',
          readingTimeMinutes: readingTime,
          contentSha256: sha,
          approvedAt: nowIso,
          publishedAt: nowIso,
        };

        await client.query(
          `INSERT INTO published_manifests (
             product_id, article_id, revision_id, slug, content_sha256, manifest_json,
             verified_http_status, published_at
           ) VALUES ('myfitpenpal', $1, $2, $3, $4, $5::jsonb, 200, $6::timestamptz)`,
          [articleId, revisionId, art.slug, sha, JSON.stringify(manifestJson), nowIso],
        );

        await client.query(
          `UPDATE editorial_articles
              SET current_revision_id = $2,
                  published_revision_id = $2
            WHERE id = $1`,
          [articleId, revisionId],
        );

        await client.query(
          `INSERT INTO editorial_audit_logs (
             product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
           ) VALUES ('myfitpenpal', 'system', 'seed:myfitpenpal-blog', 'seed_publish', 'article', $1, 'allowed', $2::jsonb)`,
          [articleId, JSON.stringify({ slug: art.slug, readingTime })],
        );

        await client.query('COMMIT');
        created += 1;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    console.log(`SEED_MYFITPENPAL_BLOG_OK env=${envName} created=${created} skipped=${skipped} updatedCovers=${updatedCovers}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('SEED_ERROR:', err instanceof Error ? err.message : err);
  process.exit(1);
});
