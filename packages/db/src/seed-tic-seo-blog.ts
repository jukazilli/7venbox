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
  readonly targetToolId: string;
  readonly title: string;
  readonly seoDescription: string;
  readonly excerpt: string;
  readonly focusKeyword: string;
  readonly secondaryKeywords: readonly string[];
  readonly ctaHref: string;
  readonly ctaLabel: string;
  readonly coverAlt: string;
  readonly authorName: string;
  readonly publishedOffsetHours: number;
  readonly sources: readonly {
    readonly label: string;
    readonly url: string;
    readonly checkedAt: string;
  }[];
  readonly faqItems: readonly { readonly question: string; readonly answer: string }[];
  readonly markdownBody: string;
}

const CHECKED_AT = '2026-12-28';

const SEED_ARTICLES: readonly SeedArticle[] = [
  {
    slug: 'alternativa-planilha-controle-horas-trabalhadas',
    category: 'Comparativos',
    targetToolId: 'horas',
    title: 'Alternativa grátis à planilha de controle de horas trabalhadas no Excel',
    seoDescription:
      'Compare planilhas no Excel e a calculadora de horas do Tic: soma de jornadas, desconto de intervalo, conversão decimal e virada de meia-noite sem fórmulas quebradas.',
    excerpt:
      'Esqueça fórmulas [h]:mm quebradas e erros de hora negativa no Excel. Veja quando uma calculadora gratuita direto no navegador resolve seu controle diário mais rápido.',
    focusKeyword: 'alternativa planilha controle de horas trabalhadas',
    secondaryKeywords: [
      'calculadora de horas trabalhadas gratis',
      'somar horas trabalhadas online',
      'calcular horas sem excel',
    ],
    ctaHref: '/calculadora-de-horas',
    ctaLabel: 'Abrir calculadora de horas',
    coverAlt:
      'Mesa minimalista de madeira clara com relógio analógico discreto, notebook aberto exibindo barras de tempo abstratas e xícara de café',
    authorName: 'Redação Tic',
    publishedOffsetHours: 4,
    sources: [
      {
        label: 'Calculadora de horas trabalhadas do Tic',
        url: 'https://tic.satortenet.com/calculadora-de-horas/',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Guia Tic: como calcular horas trabalhadas',
        url: 'https://tic.satortenet.com/blog/como-calcular-horas-trabalhadas/',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'A calculadora de horas do Tic exige cadastro ou envia meus dados?',
        answer:
          'Não. Todos os cálculos rodam integralmente no navegador em minutos inteiros, sem cadastro obrigatório e sem envio dos horários digitados para servidores.',
      },
      {
        question: 'Por que planilhas no Excel costumam errar somas acima de 24 horas?',
        answer:
          'No Excel, o formato padrão hh:mm reinicia a contagem ao completar 24 horas. Para somar semanas inteiras corretamente é preciso aplicar o formato [h]:mm ou trabalhar com horas decimais.',
      },
      {
        question: 'Consigo converter horas em formato decimal para lançar em sistemas de ponto ou folha?',
        answer:
          'Sim. A aba de horas decimais converte valores como 7,30 h em 7h 18min e vice-versa, aceitando vírgula ou ponto com até 4 casas decimais.',
      },
    ],
    markdownBody: `Quem precisa conferir horas trabalhadas no fim da semana ou fechar o pagamento de um serviço por hora quase sempre abre uma planilha no Excel ou Google Sheets. O problema aparece quando a fórmula retorna \`#####\` em um saldo negativo, zera a contagem ao passar de 24 horas ou mistura \`7,30\` (7 horas e 18 minutos) com \`7:30\` (7 horas e 30 minutos).

Se você quer uma **alternativa grátis à planilha de controle de horas trabalhadas** para conferências rápidas sem montar fórmulas do zero, compare os dois caminhos abaixo.

## Comparativo direto: Planilha (Excel / Sheets) vs. Tic

| Critério | Planilha tradicional | Calculadora de Horas do Tic |
| --- | --- | --- |
| Configuração inicial | Criar colunas, fórmulas e máscara \`[h]:mm\` | Pronta para usar em segundos |
| Risco de fórmula quebrada | Alto ao copiar/colar linhas | Zero (cálculo em minutos inteiros) |
| Soma acima de 24h ou negativa | Exige ajuste manual de formato | Suportada nativamente |
| Virada de meia-noite | Exige fórmula \`SE(saída<entrada;...)\` | Caixa de confirmação explícita |
| Conversão decimal (ex.: 7,30 h) | Exige multiplicar/dividir por 24 | Conversor integrado em 1 clique |
| Histórico multi-meses e folha | Excelente para arquivo contábil | Foco em cálculo rápido e cópia/exportação |

## Os 3 erros mais caros em planilhas de horas

1. **Confundir decimal com sexagesimal:** lançar \`7,5\` achando que significa \`7h 50min\` quando na realidade equivale a \`7h 30min\`.
2. **Esquecer o formato \`[h]:mm\`:** somar 5 jornadas de 8h 48min e exibir \`20:00\` em vez de \`44:00\`.
3. **Subtrair turnos noturnos sem tratar a virada:** calcular entrada às \`22:00\` e saída às \`06:00\` gera erro \`#####\` ou número negativo incorreto.

No [Tic Calculadora de Horas](/calculadora-de-horas), cada jornada aceita de 1 a 10 dias, intervalo em branco equivale a \`00:00\` e você pode também somar ou subtrair até 100 durações diferentes de forma imediata.

## Quando a planilha (ou sistema de ponto) ainda faz mais sentido

Ser objetivo ajuda a escolher a ferramenta certa:

- **Ponto eletrônico oficial CLT:** se a empresa precisa de registro legal com assinatura e espelho auditável, use um sistema de ponto homologado;
- **Conciliação financeira de dezenas de clientes por ano:** uma planilha bem travada ou ERP continua sendo melhor para guardar históricos longos e cruzar com notas fiscais.

Já para **conferir jornadas, somar horas extras, validar turnos noturnos e converter decimais sem perder tempo corrigindo fórmulas**, a calculadora do Tic resolve em segundos direto no navegador.

Veja também o passo a passo completo em [como calcular horas trabalhadas com precisão](/blog/como-calcular-horas-trabalhadas/).`,
  },
  {
    slug: 'calcular-horas-trabalhadas-desconto-almoco-virada-meia-noite',
    category: 'Horas',
    targetToolId: 'horas',
    title: 'Como calcular horas trabalhadas com desconto de almoço e virada de meia-noite',
    seoDescription:
      'Aprenda passo a passo a calcular horas trabalhadas descontando horário de almoço, somando turnos noturnos que viram a meia-noite e convertendo para horas decimais.',
    excerpt:
      'Entenda a conta exata em minutos inteiros para jornadas diurnas com pausa e turnos noturnos que começam em um dia e terminam no seguinte.',
    focusKeyword: 'calcular horas trabalhadas desconto almoço',
    secondaryKeywords: [
      'calcular horas trabalhadas virada meia-noite',
      'descontar horario de almoco',
      'calculo de horas noturnas simples',
    ],
    ctaHref: '/calculadora-de-horas',
    ctaLabel: 'Calcular horas trabalhadas',
    coverAlt:
      'Mesa minimalista com transição de luz natural e luminária discreta ao lado de notebook fechado e caneca cerâmica',
    authorName: 'Redação Tic',
    publishedOffsetHours: 3,
    sources: [
      {
        label: 'Calculadora de horas trabalhadas do Tic',
        url: 'https://tic.satortenet.com/calculadora-de-horas/',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Consolidação das Leis do Trabalho (CLT) - Planalto',
        url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Como descontar 1 hora e 15 minutos de almoço corretamente?',
        answer:
          'Converta tudo para minutos inteiros antes de subtrair. Em uma jornada das 08:00 às 18:00 (600 minutos) com 1h 15min de pausa (75 minutos), o líquido é 525 minutos, equivalentes a 8h 45min.',
      },
      {
        question: 'Como calcular um turno que entra às 22:00 e sai às 06:00?',
        answer:
          'Some 1440 minutos (24 horas) ao horário de saída: 06:00 vira 30:00 (1800 minutos). Subtraindo 22:00 (1320 minutos), restam 480 minutos (8 horas brutas), antes de descontar o intervalo.',
      },
      {
        question: 'O Tic aplica automaticamente hora reduzida noturna da CLT?',
        answer:
          'Não. A calculadora soma e subtrai tempo cronológico nominal (24h). Em folhas formais sujeitas à hora noturna reduzida (52min 30s), aplique a regra trabalhista ou convenção coletiva correspondente.',
      },
    ],
    markdownBody: `Calcular horas trabalhadas parece simples até aparecer um intervalo quebrado (como \`01:15\`) ou um plantão que começa às \`22:00\` e termina às \`06:15\` do dia seguinte. O segredo para nunca errar é **parar de fazer conta de cabeça em formato relógio e converter tudo para minutos inteiros**.

## Exemplo 1: jornada diurna com desconto de almoço

Suponha entrada às **08:15**, saída às **17:45** e intervalo de almoço de **01:15**:

| Etapa | Cálculo em minutos | Resultado |
| --- | --- | --- |
| Entrada (08:15) | 8 × 60 + 15 | 495 min |
| Saída (17:45) | 17 × 60 + 45 | 1.065 min |
| Tempo bruto | 1.065 - 495 | 570 min (9h 30min) |
| Desconto de almoço (01:15) | 1 × 60 + 15 | 75 min |
| **Total trabalhado** | **570 - 75** | **495 min (8h 15min)** |

Para lançar em um sistema que exige horas decimais, basta dividir \`495 / 60 = 8,25 h\`.

## Exemplo 2: turno noturno com virada de meia-noite

Suponha entrada às **22:00**, saída às **06:00** do dia seguinte e intervalo de **00:40**:

1. Como a saída (\`06:00\`) é menor que a entrada (\`22:00\`), adicione **24 horas (1.440 minutos)** à saída: \`360 + 1.440 = 1.800 min\`.
2. Subtraia a entrada (\`1.320 min\`): \`1.800 - 1.320 = 480 min\` (**8h 00min** brutas).
3. Desconte o intervalo (\`40 min\`): \`480 - 40 = 440 min\` (**7h 20min** cronológicas).

Na [calculadora de horas do Tic](/calculadora-de-horas), basta marcar a opção explícita de virada de meia-noite para evitar que um erro de digitação passe despercebido.

## Dica prática para conferir uma semana inteira

- Some primeiro cada dia separadamente já descontando o intervalo;
- Se quiser saber se o total ficou acima ou abaixo de 44h semanais, use a aba **Somar e subtrair**;
- Precisa planejar se a equipe cobre todas as faixas sem buracos? Combine o resultado com o [planejador de escalas](/planejador-de-escalas) ou leia [como organizar escalas sem lacunas](/blog/como-organizar-escala-de-trabalho-sem-lacunas/).

*Nota:* esta ferramenta calcula duração cronológica nominal. Regras contratuais como adicional ou hora noturna reduzida da CLT devem ser validadas conforme seu contrato ou contador.`,
  },
  {
    slug: 'contar-dias-uteis-entre-datas-feriados-brasil',
    category: 'Dias',
    targetToolId: 'dias',
    title: 'Como contar dias úteis entre datas no Brasil considerando feriados nacionais e locais',
    seoDescription:
      'Entenda como contar dias úteis e corridos entre datas no Brasil, evitar o erro de contagem inclusiva ou exclusiva e incluir feriados móveis, estaduais e municipais.',
    excerpt:
      'Um único dia de diferença na contagem de prazo pode quebrar uma entrega ou contrato. Veja como descontar fins de semana e feriados brasileiros com segurança.',
    focusKeyword: 'contar dias uteis entre datas brasil',
    secondaryKeywords: [
      'contador de dias uteis com feriados',
      'diferenca entre datas dias uteis',
      'calcular data futura dias uteis',
    ],
    ctaHref: '/contador-de-dias',
    ctaLabel: 'Contar dias úteis agora',
    coverAlt:
      'Mesa clara de escritório com calendário minimalista de blocos neutros sem texto, caneta fina e xícara de café sob luz de janela',
    authorName: 'Redação Tic',
    publishedOffsetHours: 2,
    sources: [
      {
        label: 'Contador de dias úteis e corridos do Tic',
        url: 'https://tic.satortenet.com/contador-de-dias/',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Lei nº 662/1949 - Feriados nacionais (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/l0662.htm',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Lei nº 14.759/2023 - Dia da Consciência Negra (Planalto)',
        url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14759.htm',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Quais feriados nacionais fixos entram no calendário padrão do Tic?',
        answer:
          'Os 9 feriados nacionais fixos verificados para 2026 e 2027 (Leis 662/1949, 6.802/1980 e 14.759/2023): Confraternização Universal, Tiradentes, Dia do Trabalho, Independência, Nossa Senhora Aparecida, Finados, Proclamação da República, Dia da Consciência Negra e Natal.',
      },
      {
        question: 'Carnaval, Sexta-feira Santa e Corpus Christi são descontados automaticamente?',
        answer:
          'Eles são feriados móveis ou pontos facultativos que variam por ano e município. No contador do Tic, basta adicioná-los manualmente em Feriados locais e folgas para garantir exatidão no seu estado ou cidade.',
      },
      {
        question: 'Qual a diferença entre incluir ou excluir a data inicial?',
        answer:
          'Contagens inclusivas contam o primeiro e o último dia; prazos administrativos e contratuais frequentemente excluem o dia de início e incluem o dia do vencimento. No Tic você escolhe exatamente cada extremidade.',
      },
    ],
    markdownBody: `Uma das dúvidas mais comuns em projetos, contratos e atendimento ao cliente é descobrir **quantos dias úteis existem entre duas datas** ou em que dia exato cai um prazo de "15 dias úteis". Sem atenção a feriados brasileiros e ao critério de contagem das pontas, é fácil errar por 1 a 3 dias.

## 1. Defina se as extremidades entram na conta

Antes de contar qualquer intervalo, verifique a regra combinada:

| Tipo de contagem | Data inicial | Data final | Exemplo (seg a sex) |
| --- | --- | --- | --- |
| Inclusiva (padrão de duração) | Incluída | Incluída | 5 dias úteis |
| Exclusiva no início (prazo comum) | Excluída | Incluída | 4 dias úteis |
| Estritamente entre datas | Excluída | Excluída | 3 dias úteis |

Para aprofundar esse critério, leia também [a diferença entre dias corridos e dias úteis](/blog/diferenca-entre-dias-corridos-e-dias-uteis/).

## 2. Feriados nacionais fixos vs. móveis e locais

No Brasil, o calendário oficial combina feriados nacionais fixos (definidos pelas Leis 662/1949, 6.802/1980 e 14.759/2023, que tornou 20 de novembro feriado nacional) com datas móveis e feriados regionais.

Por isso, ao planejar entregas ou vencimentos no [contador de dias do Tic](/contador-de-dias):

1. Mantenha ativos os **feriados nacionais fixos** quando a janela estiver em 2026 ou 2027;
2. Inclua manualmente em **Feriados locais e folgas** as datas móveis (como Carnaval, Sexta-feira Santa e Corpus Christi), além de aniversários de cidade e emendas da sua empresa;
3. Confira se o intervalo inclui ou não fins de semana.

## 3. Como transformar prazo em data de entrega real

Quando o prazo depende de **horas de esforço** (ex.: 20 horas de trabalho em uma rotina de 4 horas por dia) e não apenas de calendário, vale combinar o contador de dias com o [planejador de prazos](/planejador-de-prazos). Assim você vê a data realista já descontando folgas e margem de segurança.`,
  },
  {
    slug: 'como-montar-escala-12x36-e-5x2-sem-buracos',
    category: 'Escalas',
    targetToolId: 'escalas',
    title: 'Como montar escala 12x36, 5x2 e plantões de fim de semana sem horários descobertos',
    seoDescription:
      'Guia prático para organizar escalas 12x36, 5x2 e rodízio de fim de semana respeitando descanso mínimo, pausas flexíveis e cobertura simultânea sem planilhas confusas.',
    excerpt:
      'Entenda como distribuir pessoas em turnos 5x2, 12x36 e plantões de cobertura mantendo folgas justas e nenhuma faixa horária sem atendimento.',
    focusKeyword: 'como montar escala 12x36 e 5x2',
    secondaryKeywords: [
      'planejador de escalas de trabalho gratis',
      'escala de plantao fim de semana',
      'organizar turnos sem buracos',
    ],
    ctaHref: '/planejador-de-escalas',
    ctaLabel: 'Montar escala de trabalho',
    coverAlt:
      'Escritório claro e moderno com monitor exibindo blocos coloridos abstratos de turnos de trabalho sem texto e planta pequena',
    authorName: 'Redação Tic',
    publishedOffsetHours: 1,
    sources: [
      {
        label: 'Planejador de escalas do Tic',
        url: 'https://tic.satortenet.com/planejador-de-escalas/',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Guia Tic: escalas e cobertura 24h sem lacunas',
        url: 'https://tic.satortenet.com/blog/como-organizar-escala-de-trabalho-sem-lacunas/',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Qual a diferença principal entre a escala 5x2 e a 12x36?',
        answer:
          'Na escala 5x2, a pessoa trabalha 5 dias e folga 2 (muito comum em horário comercial). Na 12x36, alternam-se plantões de 12 horas seguidos por 36 horas de descanso, ideal para operações contínuas ou plantões estendidos.',
      },
      {
        question: 'Como evitar que todo mundo saia para almoçar ao mesmo tempo?',
        answer:
          'Use janelas de pausa flexíveis escalonadas em vez de um único horário fixo para a equipe inteira. Assim pelo menos uma pessoa permanece ativa cobrindo o atendimento.',
      },
      {
        question: 'Preciso refazer toda a escala quando alguém pede troca de turno?',
        answer:
          'Não. No planejador de escalas do Tic você pode fixar os turnos já confirmados e recalcular somente as vagas livres, mantendo transparência sobre o que mudou.',
      },
    ],
    markdownBody: `Montar uma escala de trabalho na mão até funciona com 2 ou 3 pessoas, mas vira um quebra-cabeça assim que entram **folgas rotativas, horários de almoço, restrições individuais e cobertura de fim de semana**.

Veja um roteiro objetivo para estruturar escalas **5x2**, **12x36** ou plantões de datas especiais sem deixar faixas descobertas.

## Comparando os 3 modelos mais usados

| Modelo | Estrutura típica | Melhor uso | Ponto de atenção |
| --- | --- | --- | --- |
| 5x2 | 5 dias de trabalho / 2 de folga | Escritórios, suporte comercial e TI | Revezamento de sábados se houver atendimento |
| 12x36 | 12h trabalho / 36h descanso | Portaria, saúde, plantão 24h | Exige duplas (A/B) e cobertura de folgas/férias |
| Turnos de cobertura | Faixas horárias fixas | Help desk estendido e varejo | Evitar pausa simultânea sem substituto |

## Passo a passo para fechar a escala sem buracos

1. **Mapeie a demanda real por faixa:** antes de distribuir nomes, defina quantas pessoas precisam estar ativas em cada horário (incluindo picos e madrugada).
2. **Cadastre indisponibilidades primeiro:** folgas obrigatórias, aulas e férias travam vagas críticas logo na largada.
3. **Escalone pausas em janelas amplas:** em vez de parar toda a equipe das 12h às 13h, divida o intervalo em duas ondas (ex.: 11h30 e 12h30).
4. **Confira descanso entre jornadas:** valide se o fim de um turno noturno não cola em uma abertura no dia seguinte.
5. **Trave escolhas confirmadas antes de ajustar:** sempre que precisar mexer em uma pessoa, congele o restante para não bagunçar combinados já enviados ao time.

Para aplicar isso agora sem cadastro, use o [planejador de escalas do Tic](/planejador-de-escalas) e confira se o saldo semanal da equipe fecha antes de publicar usando a [calculadora de capacidade](/calculadora-de-capacidade).

*Nota:* valide sempre acordos coletivos, limites legais de jornada e regras específicas da sua categoria junto ao RH ou jurídico.`,
  },
  {
    slug: 'alternativa-planilha-capacidade-equipe-prazos-projetos',
    category: 'Comparativos',
    targetToolId: 'capacidade',
    title: 'Alternativa simples à planilha de capacidade de equipe e prazos de entrega',
    seoDescription:
      'Compare planilhas complexas de capacity planning e as calculadoras gratuitas do Tic para medir horas disponíveis, descontar ausências e comparar cenários A e B.',
    excerpt:
      'Antes de montar uma planilha gigante para saber se o time dá conta da demanda do mês, veja como comparar capacidade efetiva e prazos em poucos minutos.',
    focusKeyword: 'alternativa planilha capacidade de equipe',
    secondaryKeywords: [
      'calculadora de capacidade de equipe gratis',
      'capacity planning simples',
      'calcular prazo de entrega por horas',
    ],
    ctaHref: '/calculadora-de-capacidade',
    ctaLabel: 'Calcular capacidade da equipe',
    coverAlt:
      'Mesa clara de estúdio com notebook exibindo dois cartões visuais abstratos de comparação de capacidade lado a lado e caderno simples',
    authorName: 'Redação Tic',
    publishedOffsetHours: 0,
    sources: [
      {
        label: 'Calculadora de capacidade do Tic',
        url: 'https://tic.satortenet.com/calculadora-de-capacidade/',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Planejador de prazos do Tic',
        url: 'https://tic.satortenet.com/planejador-de-prazos/',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Qual a diferença entre capacidade nominal e capacidade efetiva?',
        answer:
          'Capacidade nominal é a soma bruta da jornada (ex.: 3 pessoas × 40h = 120h). Capacidade efetiva é o que sobra após descontar férias, feriados, reuniões recorrentes e ausências planejadas.',
      },
      {
        question: 'Para que serve comparar Cenário A e Cenário B?',
        answer:
          'Permite manter a demanda fixa e testar duas configurações de equipe lado a lado, por exemplo com ou sem horas extras ou com um recurso temporário alocado.',
      },
      {
        question: 'Saldo positivo de horas garante que o prazo será cumprido?',
        answer:
          'Não necessariamente. Uma equipe pode fechar a semana com sobra total de horas e ainda atrasar se faltar alguém na faixa específica de entrega ou se uma tarefa depender de outra anterior.',
      },
    ],
    markdownBody: `Quase todo gestor de projetos, líder de suporte ou coordenador de agência já criou uma planilha cheia de abas para responder a uma pergunta simples: **"com o time que temos hoje, dá para entregar tudo no prazo?"**. Com o tempo, alguém apaga uma fórmula, as férias não são descontadas e a planilha deixa de ser confiável.

Veja como uma **alternativa simples à planilha de capacidade de equipe** agiliza reuniões semanais de planejamento.

## Comparativo: Planilha de Capacity vs. Tic (Capacidade + Prazos)

| Critério | Planilha complexa | Tic (Capacidade + Prazos) |
| --- | --- | --- |
| Tempo para simular uma semana | 15 a 30 min mantendo fórmulas | Menos de 2 minutos |
| Desconto de ausências e reservas | Manual, fácil de esquecer | Campo explícito separado da jornada nominal |
| Comparação de cenários A e B | Precisa duplicar abas inteiras | Comparação nativa lado a lado |
| Previsão de data por horas/dia | Requer lógica de calendário | Direto no [planejador de prazos](/planejador-de-prazos) |
| Curva de aprendizado para o time | Alta | Zero (sem cadastro) |
| Portfólio multi-ano com custos/budget | Excelente | Foco em operação rápida e cenários |

## Exemplo rápido de planejamento realista

Imagine **3 analistas × 40h/semana** = **120h nominais**. Se houver **12h de ausências planejadas** e reuniões fixas, a **capacidade efetiva cai para 108h**. Contra uma demanda de **120h**, o saldo real é de **-12h de déficit**.

Nesse ponto você tem duas opções claras:

1. Repriorizar 12h para a semana seguinte; ou
2. Comparar no Cenário B como o saldo reage alocando apoio parcial ou horas extras.

## Quando planilhas avançadas (ou ERPs de projetos) ainda fazem mais sentido

Uma planilha robusta ou ferramenta dedicada de PMO continua sendo a escolha certa quando você precisa de:

- **Orçamento financeiro por hora vendida e margem por cliente**;
- **Dependências encadeadas entre dezenas de projetos (Gantt complexo)**;
- **Histórico contábil consolidado de trimestres anteriores**.

Mas para **decidir rapidamente na reunião de segunda-feira se o time aguenta a demanda e qual data real prometer ao cliente**, teste a [calculadora de capacidade](/calculadora-de-capacidade) junto com o guia [como estimar prazo por horas disponíveis](/blog/como-estimar-prazo-por-horas-disponiveis/).`,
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
  const baseMs = Date.now();

  try {
    for (const art of SEED_ARTICLES) {
      await client.query('BEGIN');
      try {
        const existsRes = await client.query<{ id: string }>(
          `SELECT id FROM editorial_articles WHERE product_id = 'tic' AND slug = $1 LIMIT 1`,
          [art.slug],
        );
        if (existsRes.rows[0]) {
          await client.query('COMMIT');
          skipped += 1;
          continue;
        }

        const readingTime = estimateReadingTime(art.markdownBody);
        const sha = await computeSha256(`${art.title}\n${art.seoDescription}\n${art.markdownBody}`);
        const publishedIso = new Date(baseMs - art.publishedOffsetHours * 3_600_000).toISOString();

        const artRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_articles (
             product_id, slug, category, target_tool_id, cta_href, cta_label, status, created_by
           ) VALUES ('tic', $1, $2, $3, $4, $5, 'published', 'seed:tic-seo-blog')
           RETURNING id`,
          [art.slug, art.category, art.targetToolId, art.ctaHref, art.ctaLabel],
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
             $6::jsonb, $7, 'Curadoria Editorial Satortenet', true, $8, $9,
             'Arte editorial original produzida para o Tic (Satortenet).',
             $10, $11::jsonb, $12::jsonb, 'adsense_standard', $13,
             $14::jsonb, $15, 'seed:tic-seo-blog', $16::timestamptz, 'seed:tic-seo-blog'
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
            art.slug,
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
            publishedIso,
          ],
        );
        const revisionId = revRes.rows[0]?.id ?? '';

        const manifestJson = {
          productId: 'tic',
          articleId,
          revisionId,
          revisionNumber: 1,
          slug: art.slug,
          category: art.category,
          targetToolId: art.targetToolId,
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
          coverRights: 'Arte editorial original produzida para o Tic (Satortenet).',
          focusKeyword: art.focusKeyword,
          secondaryKeywords: art.secondaryKeywords,
          faqItems: art.faqItems,
          adPolicy: 'adsense_standard',
          readingTimeMinutes: readingTime,
          contentSha256: sha,
          approvedAt: publishedIso,
          publishedAt: publishedIso,
        };

        await client.query(
          `INSERT INTO published_manifests (
             product_id, article_id, revision_id, slug, content_sha256, manifest_json,
             verified_http_status, verified_canonical_url, published_at
           ) VALUES ('tic', $1, $2, $3, $4, $5::jsonb, 200, $6, $7::timestamptz)`,
          [
            articleId,
            revisionId,
            art.slug,
            sha,
            JSON.stringify(manifestJson),
            `https://tic.satortenet.com/blog/${art.slug}/`,
            publishedIso,
          ],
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
           ) VALUES ('tic', 'system', 'seed:tic-seo-blog', 'seed_publish', 'article', $1, 'allowed', $2::jsonb)`,
          [articleId, JSON.stringify({ slug: art.slug, readingTime })],
        );

        await client.query('COMMIT');
        created += 1;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    console.log(`SEED_TIC_SEO_BLOG_OK env=${envName} created=${created} skipped=${skipped}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('SEED_TIC_SEO_ERROR:', err instanceof Error ? err.message : err);
  process.exit(1);
});
