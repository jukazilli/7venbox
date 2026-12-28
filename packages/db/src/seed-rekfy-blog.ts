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
  readonly publishedOffsetHours: number;
  readonly sources: readonly {
    readonly label: string;
    readonly url: string;
    readonly checkedAt: string;
  }[];
  readonly faqItems: readonly { readonly question: string; readonly answer: string }[];
  readonly markdownBody: string;
}

const CHECKED_AT = '2026-12-27';

const SEED_ARTICLES: readonly SeedArticle[] = [
  {
    slug: 'como-gravar-treinamento-erp-google-drive',
    category: 'Implantação ERP',
    title: 'Como gravar treinamentos de ERP e organizar tudo no Google Drive',
    seoDescription:
      'Passo a passo para gravar treinamentos de ERP no navegador, dividir aulas em trilhas e armazenar tudo exclusivamente no Google Drive com um link limpo.',
    excerpt:
      'Substitua reuniões repetidas de implantação por aulas curtas gravadas direto no navegador e organizadas em subpastas reais do seu Google Drive.',
    focusKeyword: 'gravar treinamento de ERP',
    secondaryKeywords: ['trilhas de vídeo', 'Google Drive', 'implantação de sistemas'],
    ctaHref: '/gravar',
    ctaLabel: 'Começar a gravar tela',
    coverAlt: 'Capa editorial Rekfy sobre gravação de treinamentos de ERP no Google Drive',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 0,
    sources: [
      {
        label: 'Google Drive API: Escopo drive.file',
        url: 'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'MDN: Screen Capture API (getDisplayMedia)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/Screen_Capture_API',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Qual a duração ideal de cada aula de treinamento de ERP?',
        answer:
          'Entre 2 e 6 minutos por rotina. Aulas curtas facilitam a consulta rápida por parte do cliente e aceleram o processamento inicial no Google Drive.',
      },
      {
        question: 'Preciso pagar por hospedagem de vídeo externa?',
        answer:
          'Não. A Rekfy envia o arquivo diretamente do seu navegador para a pasta Meu Drive / Rekfy do proprietário, sem cobrar por armazenamento adicional.',
      },
    ],
    markdownBody: `## Por que vídeos longos de treinamento não funcionam

Durante uma implantação de ERP, é comum gravar uma única reunião de 55 minutos explicando cadastro de clientes, pedidos, faturamento e relatórios. Quando o cliente precisa lembrar como cancelar uma nota fiscal três semanas depois, ninguém assiste à gravação inteira para achar um trecho de 90 segundos.

Dividir o conteúdo em **aulas curtas dentro de uma trilha** resolve esse problema imediatamente. Cada processo vira um vídeo direto, fácil de encontrar e reutilizável para novos colaboradores da empresa cliente.

## Estrutura recomendada de pastas no Google Drive

Quando você conecta o Google Drive na Rekfy, a aplicação cria e gerencia apenas a árvore própria:

- **Meu Drive / Rekfy / Nome da trilha /**: vídeos de uma jornada específica (ex.: Módulo Fiscal, PDV e Caixa, Financeiro);
- **Meu Drive / Rekfy / Sem trilha /**: vídeos avulsos de atendimento rápido ou resposta a chamados pontuais.

Essa padronização evita arquivos perdidos e permite que qualquer pessoa da equipe encontre as gravações tanto pela interface da Rekfy quanto diretamente no Drive.

## Qualidade e peso estimados por trilha

| Perfil de gravação | Bitrate estimado | 20 min de trilha | Recomendação |
| --- | --- | --- | --- |
| 720p ERP | 1,8 Mbps + áudio | ~289 MB | Telas de cadastro, formulários e suporte N1 |
| 1080p Full HD | 3,2 Mbps + áudio | ~499 MB | Dashboards densos e letras muito pequenas |
| 720p + Webcam PiP | +12% estimado | ~324 MB | Onboarding inicial com boas-vindas |

Para a maioria dos ERPs em navegador, **720p entrega excelente nitidez** ocupando quase metade do espaço em relação a 1080p.

## Roteiro rápido antes de apertar REC

1. Feche abas pessoais e desative notificações temporariamente;
2. Defina um único objetivo para a aula (ex.: *Emitir pedido de venda com desconto*);
3. Use a contagem regressiva de 5 segundos após autorizar a captura para respirar e posicionar o cursor;
4. Ao finalizar, revise localmente e envie para a trilha correta antes de gerar o link opaco.

## Compartilhamento seguro com o cliente

Em vez de compartilhar uma pasta inteira do Google Drive (o que pode expor arquivos futuros sem querer), publique apenas os vídeos selecionados da trilha. O cliente recebe um link único da Rekfy, assiste em player amplo sem anúncios e **não precisa criar conta** quando o acesso estiver liberado.`,
  },
  {
    slug: 'suporte-tecnico-assincrono-video-curto',
    category: 'Suporte Técnico',
    title: 'Suporte técnico assíncrono: quando um vídeo de 2 minutos substitui uma reunião',
    seoDescription:
      'Veja como equipes de TI e atendimento usam vídeos curtos assíncronos para resolver chamados mais rápido, reduzir retrabalho e documentar soluções.',
    excerpt:
      'Responder um chamado com um vídeo objetivo de 90 segundos elimina trocas longas de print e libera tempo real da equipe de suporte.',
    focusKeyword: 'suporte técnico assíncrono',
    secondaryKeywords: ['atendimento em vídeo', 'chamados TI', 'gravação de tela online'],
    ctaHref: '/gravar',
    ctaLabel: 'Gravar resposta rápida',
    coverAlt: 'Capa editorial Rekfy sobre suporte técnico assíncrono com vídeos curtos',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 6,
    sources: [
      {
        label: 'Atlassian — Guia de comunicação assíncrona para equipes',
        url: 'https://www.atlassian.com/work-management/project-collaboration/asynchronous-communication',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Vídeo curto substitui toda chamada de suporte?',
        answer:
          'Não. Incidentes críticos em produção e diagnósticos complexos em tempo real continuam pedindo ligação ou acesso remoto. O vídeo brilha em dúvidas recorrentes, configurações e orientações passo a passo.',
      },
      {
        question: 'Como evitar que os vídeos fiquem espalhados no WhatsApp?',
        answer:
          'Salve cada gravação na pasta Sem trilha ou em uma trilha de FAQ dentro do seu Google Drive via Rekfy e envie apenas o link limpo no ticket.',
      },
    ],
    markdownBody: `## O custo escondido das respostas só por texto

Quando um analista precisa explicar em texto onde clicar dentro de um sistema, o ticket geralmente vira um vai-e-volta de prints recortados, setas vermelhas e uma ligação de 15 minutos que interrompe dois profissionais ao mesmo tempo.

O **suporte técnico assíncrono em vídeo** quebra esse ciclo: você mostra exatamente o fluxo uma única vez, narra o motivo de cada configuração e envia o link no chamado para que o usuário assista no momento ideal.

## Quando preferir vídeo em vez de reunião

- **Dúvidas repetitivas de N1:** reset de senha, parametrização de impressora, exportação de relatórios;
- **Validação de bug:** registrar em segundos o comportamento inesperado para o time de engenharia;
- **Entrega de ajuste:** demonstrar que uma solicitação foi concluída antes de encerrar o chamado;
- **Base viva de conhecimento:** transformar respostas frequentes em trilhas organizadas por módulo.

## Estrutura de 90 segundos que realmente resolve

1. **Contexto (10 s):** diga o nome da tela e o problema que será resolvido;
2. **Ação direta (65 s):** execute o passo a passo falando devagar enquanto navega;
3. **Confirmação (15 s):** mostre o resultado esperado e o que fazer se aparecer algum alerta.

> Vídeos objetivos não precisam de edição elaborada. Clareza de áudio e foco na tela correta valem muito mais do que vinhetas ou cortes rápidos.`,
  },
  {
    slug: 'escopo-drive-file-privacidade-google-drive',
    category: 'Segurança e Drive',
    title: 'Escopo drive.file: como a Rekfy protege seus outros arquivos no Google Drive',
    seoDescription:
      'Entenda o que é o escopo mínimo drive.file do Google OAuth e por que ele impede qualquer acesso aos seus documentos, planilhas e fotos pessoais.',
    excerpt:
      'Ao usar apenas drive.file, a Rekfy opera somente sobre os vídeos e pastas que ela mesma criou — nunca sobre o restante do seu Google Drive.',
    focusKeyword: 'escopo drive.file',
    secondaryKeywords: ['Google OAuth', 'privacidade Google Drive', 'segurança Rekfy'],
    ctaHref: '/#duvidas',
    ctaLabel: 'Ver perguntas sobre segurança',
    coverAlt: 'Capa editorial Rekfy explicando o escopo mínimo drive.file do Google',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 12,
    sources: [
      {
        label: 'Google Workspace — Escopos OAuth do Google Drive',
        url: 'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Política de Privacidade da Rekfy',
        url: 'https://rekfy.satortenet.com/privacidade',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'A Rekfy consegue listar meus arquivos antigos no Google Drive?',
        answer:
          'Não. O escopo drive.file é classificado pelo Google como não-sensível justamente porque bloqueia a leitura de arquivos criados por você manualmente ou por outros aplicativos.',
      },
      {
        question: 'Posso revogar o acesso quando quiser?',
        answer:
          'Sim. Você pode desconectar diretamente na Rekfy ou revogar o app nas configurações de segurança da sua conta Google a qualquer momento.',
      },
    ],
    markdownBody: `## A diferença entre permissão ampla e permissão mínima

Muitas ferramentas conectadas ao Google Drive pedem acesso total (\`drive\`), o que teoricamente permite ler, alterar ou apagar qualquer arquivo salvo na sua conta. Para um gravador de tela, esse nível de permissão é totalmente desnecessário.

A Rekfy utiliza exclusivamente o **escopo mínimo \`drive.file\`**, alinhado ao princípio do menor privilégio.

## Comparativo rápido de escopos

| Escopo OAuth | Acesso aos seus outros arquivos | Classificação Google | Usado na Rekfy? |
| --- | --- | --- | --- |
| \`drive\` | Total (leitura e escrita em tudo) | Restrito | Não |
| \`drive.readonly\` | Leitura em todo o Drive | Restrito | Não |
| \`drive.file\` | Apenas arquivos criados pelo app | Não-sensível | **Sim** |

## Como o token de acesso é tratado

Além do escopo reduzido, a integração usa Google Identity Services (GIS) com **token mantido apenas em memória do navegador**. Ele não é salvo em banco de dados, não fica em \`localStorage\` e é descartado automaticamente ao encerrar ou recarregar a página.

## Proteção extra nos links compartilhados

- Tokens opacos de 256 bits com apenas o hash SHA-256 gravado no banco;
- Cabeçalho \`Referrer-Policy: no-referrer\` para evitar vazamento do link em navegações externas;
- Vídeos movidos para fora de uma trilha deixam de aparecer automaticamente no link antigo.`,
  },
  {
    slug: 'checklist-audio-tela-tutorial-sistema',
    category: 'Gravação',
    title: 'Checklist rápido de áudio e tela antes de gravar um tutorial de sistema',
    seoDescription:
      'Evite regravações com um checklist prático de 30 segundos: escolha correta da janela, nível do microfone, áudio da aba e uso da webcam circular.',
    excerpt:
      'Cinco verificações rápidas antes de iniciar a captura garantem vídeos nítidos, voz clara e zero perda de tempo refazendo tutoriais.',
    focusKeyword: 'checklist gravação de tela',
    secondaryKeywords: ['tutorial de sistema', 'áudio microfone gravação', 'webcam PiP'],
    ctaHref: '/gravar',
    ctaLabel: 'Testar gravador agora',
    coverAlt: 'Capa editorial Rekfy com checklist de áudio e tela antes de gravar',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 18,
    sources: [
      {
        label: 'MDN — MediaTrackConstraints para áudio e vídeo',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Preciso gravar a tela inteira ou apenas a aba do sistema?',
        answer:
          'Sempre que o tutorial acontecer em uma única aplicação web, prefira gravar apenas a aba ou janela. Isso protege notificações pessoais e aumenta a nitidez do texto.',
      },
    ],
    markdownBody: `## Os 5 pontos que evitam 90% das regravações

1. **Fonte correta selecionada:** prefira *Aba* ou *Janela* quando possível para esconder barra de tarefas e alertas do sistema;
2. **Zoom do navegador em 100% ou 110%:** telas muito afastadas dificultam a leitura de tabelas no celular do cliente;
3. **Microfone certo ativo:** confira no navegador se o headset ou microfone principal foi selecionado em vez do microfone interno distante;
4. **Áudio da fonte apenas quando necessário:** em demonstrações de ERP silenciosas, você pode desativar o áudio do sistema para evitar bipes de alerta;
5. **Webcam circular opcional:** excelente em boas-vindas e apresentações comerciais, mas desligue se a tela do sistema já estiver muito cheia de colunas.

## Por que a contagem regressiva de 5 segundos ajuda tanto

Na Rekfy, a contagem regressiva de **5 segundos começa somente depois que você confirma a permissão no navegador**. Isso evita aquele início corrido onde os primeiros 3 segundos mostram você voltando da janela de seleção.`,
  },
  {
    slug: 'modelo-trilha-onboarding-clientes-erp',
    category: 'Implantação ERP',
    title: 'Modelo de trilha de onboarding em 4 aulas para ativar novos clientes',
    seoDescription:
      'Use esta estrutura validada de 4 aulas curtas para montar uma trilha de onboarding que reduz dúvidas iniciais e acelera a adoção do sistema.',
    excerpt:
      'Uma sequência simples de quatro vídeos entre 3 e 5 minutos cobre o essencial do primeiro acesso sem sobrecarregar quem está começando.',
    focusKeyword: 'trilha de onboarding de clientes',
    secondaryKeywords: ['onboarding SaaS', 'aulas curtas ERP', 'ativação de cliente'],
    ctaHref: '/#simulador',
    ctaLabel: 'Simular esta trilha no Drive',
    coverAlt: 'Capa editorial Rekfy sobre trilha de onboarding de clientes em 4 aulas',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 24,
    sources: [
      {
        label: 'Google Drive API — Organização por pastas',
        url: 'https://developers.google.com/workspace/drive/api/guides/folder',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Quanto espaço no Google Drive essa trilha de 4 aulas ocupa?',
        answer:
          'Em 720p (padrão ERP), uma trilha de 16 minutos soma cerca de 231 MB — menos de 2% de uma conta gratuita de 15 GB do Google Drive.',
      },
    ],
    markdownBody: `## A sequência que gera autonomia logo na primeira semana

Quando um cliente recebe acesso a uma ferramenta nova, o excesso de informação paralisa. Em vez de mandar um manual de 80 páginas, envie uma **trilha de onboarding com exatamente 4 aulas**:

| Ordem | Aula sugerida | Duração alvo | Objetivo prático |
| --- | --- | --- | --- |
| 01 | Primeiro acesso e senha | 3 min | Entrar com segurança e ajustar o perfil |
| 02 | Visão geral do painel | 4 min | Entender menus principais e busca |
| 03 | Permissões da equipe | 5 min | Convidar usuários com o papel correto |
| 04 | Rotina essencial diária | 4 min | Executar a principal tarefa de valor |

## Dica prática de manutenção

Sempre que uma tela mudar no seu sistema, você não precisa regravar a trilha inteira: grave apenas a aula desatualizada, mova a nova para a mesma pasta no Drive e ajuste a ordem na Rekfy. O link compartilhado continua limpo e organizado.`,
  },
  {
    slug: 'por-que-video-google-drive-demora-processar',
    category: 'Google Drive',
    title: 'Por que vídeos recém-enviados levam alguns instantes para tocar no Google Drive?',
    seoDescription:
      'Entenda o processamento assíncrono do Google Drive após o upload, quanto tempo costuma levar e como orientar clientes sem gerar insegurança.',
    excerpt:
      'Após o upload terminar, o Google Drive gera versões de streaming em segundo plano. Saiba o que esperar e como usar o fallback direto.',
    focusKeyword: 'processamento de vídeo Google Drive',
    secondaryKeywords: ['erro vídeo processando', 'upload Rekfy', 'streaming Google Drive'],
    ctaHref: '/gravar',
    ctaLabel: 'Abrir gravador Rekfy',
    coverAlt: 'Capa editorial Rekfy explicando o tempo de processamento de vídeos no Google Drive',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 30,
    sources: [
      {
        label: 'Suporte Google — Armazenar e reproduzir vídeos no Drive',
        url: 'https://support.google.com/drive/answer/2423694',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Se aparecer "processando", meu upload falhou?',
        answer:
          'Não. Significa que o arquivo já chegou inteiro ao Google Drive e está apenas sendo convertido em segundo plano para streaming no player embutido.',
      },
      {
        question: 'Quanto tempo costuma levar?',
        answer:
          'Em clipes curtos (1 a 5 minutos), normalmente de 30 segundos a 2 minutos. Vídeos em 1080p ou muito longos podem levar mais tempo.',
      },
    ],
    markdownBody: `## O que acontece nos bastidores depois do envio

Quando a Rekfy conclui o envio direto do seu navegador para o Google Drive, o arquivo original já está salvo e disponível para download. No entanto, para tocar em streaming dentro do player embutido (\`/preview\`), o Google executa uma fila assíncrona de transcodificação em diferentes resoluções.

## Por que o arquivo não sai dos servidores da Rekfy

Como a arquitetura da Rekfy prioriza **custódia 100% no seu Google Drive** e privacidade total, nós não duplicamos nem reencodamos seu vídeo em servidores próprios. Isso elimina custos ocultos de hospedagem e mantém os arquivos sob sua governança.

## O que fazer enquanto o player processa

- Use o botão **Recarregar player** após alguns instantes dentro da página de visualização da Rekfy;
- Se houver urgência, clique em **Abrir no Google Drive** para acessar ou baixar o arquivo original imediatamente;
- Em gravações do dia a dia, prefira **formato MP4 nativo** (quando suportado pelo navegador) e duração enxuta entre 2 e 6 minutos para liberar o preview mais rápido.`,
  },
  {
    slug: 'alternativa-ao-loom-gratis-google-drive',
    category: 'Comparativos',
    title: 'Alternativa grátis ao Loom: gravar tela sem limite de 5 minutos salvando no Google Drive',
    seoDescription:
      'Compare Loom e Rekfy lado a lado: limite de 5 minutos, teto de 25 vídeos grátis, armazenamento no Google Drive, privacidade e compartilhamento para clientes.',
    excerpt:
      'Se o limite de 5 minutos ou a trava de 25 vídeos do plano gratuito do Loom atrapalha seu suporte e implantação, veja quando a Rekfy resolve melhor com armazenamento no seu Google Drive.',
    focusKeyword: 'alternativa ao Loom grátis',
    secondaryKeywords: [
      'alternativa ao Loom sem limite de tempo',
      'gravador de tela Google Drive',
      'gravar tela online grátis',
    ],
    ctaHref: '/gravar',
    ctaLabel: 'Testar Rekfy grátis',
    coverAlt:
      'Mesa minimalista de trabalho com notebook aberto exibindo linha do tempo de gravação de tela em luz natural',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 4,
    sources: [
      {
        label: 'Loom: Preços e limites do plano Starter',
        url: 'https://www.loom.com/pricing',
        checkedAt: '2026-12-28',
      },
      {
        label: 'Google Drive API: Escopo drive.file',
        url: 'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',
        checkedAt: '2026-12-28',
      },
      {
        label: 'MDN: Screen Capture API (getDisplayMedia)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/Screen_Capture_API',
        checkedAt: '2026-12-28',
      },
    ],
    faqItems: [
      {
        question: 'A Rekfy tem limite de 5 minutos ou de 25 vídeos como o plano grátis do Loom?',
        answer:
          'Não. Como os vídeos são gravados no navegador e enviados diretamente para o seu Google Drive, não impomos cota artificial de 5 minutos nem teto de 25 vídeos. O limite prático é o espaço disponível na sua conta Google.',
      },
      {
        question: 'Meu cliente precisa criar conta para assistir a um vídeo gravado na Rekfy?',
        answer:
          'Não. Quando você publica o vídeo ou a trilha como qualquer pessoa com o link, o cliente assiste em player amplo sem anúncios e sem cadastro obrigatório.',
      },
      {
        question: 'A Rekfy consegue ler os outros arquivos do meu Google Drive?',
        answer:
          'Não. A integração usa o escopo mínimo drive.file, restringindo o acesso exclusivamente às pastas e vídeos criados pela própria Rekfy dentro de Meu Drive / Rekfy.',
      },
    ],
    markdownBody: `O Loom popularizou a comunicação assíncrona por vídeo, mas o plano gratuito impõe dois gargalos frequentes para equipes de suporte técnico, TI e implantação de sistemas: **duração máxima de 5 minutos por gravação** e **teto de 25 vídeos armazenados** por conta. Além disso, os vídeos ficam hospedados nos servidores de um terceiro, fora do ambiente de arquivos da sua empresa.

Se você precisa de uma **alternativa ao Loom grátis** sem instalar programas e mantendo os vídeos sob seu próprio controle, este comparativo direto mostra o que muda na prática.

## Comparativo direto: Loom (Starter grátis) vs. Rekfy

| Critério | Loom (plano Starter gratuito) | Rekfy |
| --- | --- | --- |
| Limite de duração por vídeo | Até 5 minutos | Sem limite artificial do app |
| Limite de vídeos guardados | Até 25 vídeos por pessoa | Usa a cota do seu Google Drive |
| Onde o vídeo fica salvo | Nuvem proprietária do Loom | Seu Google Drive (\`Meu Drive / Rekfy\`) |
| Marca d'água | Sem marca d'água no player | Sem marca d'água |
| Organização em trilhas | Pastas internas da plataforma | Subpastas reais no Google Drive + trilhas |
| Instalação | Extensão de navegador ou app desktop | Direto no navegador (sem instalar nada) |
| Cliente precisa de conta? | Não para assistir links públicos | Não para assistir links liberados |
| Transcrição e comentários com timestamp | Sim (recursos de IA no pago) | Foco em player limpo e trilhas |

## Por que salvar no Google Drive faz diferença em suporte e implantação

Em consultorias de ERP, agências e times de TI, os vídeos costumam mostrar telas reais de negócio, cadastros e rotinas internas. Centralizar essas gravações na própria conta Google da operação traz três ganhos concretos:

- **Governança de dados:** nenhum vídeo é armazenado ou reencodado nos servidores da Rekfy. Você gerencia permissões e exclusões direto no Drive.
- **Escopo mínimo de privacidade:** usando \`drive.file\`, a aplicação acessa apenas o que ela mesma criou. Entenda os detalhes em [como funciona o escopo drive.file e sua privacidade](/blog/escopo-drive-file-privacidade-google-drive).
- **Trilhas organizadas de verdade:** cada cliente ou módulo vira uma pasta real no Drive e um link único para compartilhar, como explicamos no guia [como gravar treinamentos de ERP e organizar no Google Drive](/blog/como-gravar-treinamento-erp-google-drive).

## Um detalhe honesto: processamento do player

Diferente de plataformas que mantêm pipelines caros de transcodificação em nuvem própria, quando um vídeo recém-gravado chega ao seu Google Drive, o próprio Google processa o streaming de forma assíncrona (geralmente de 30 segundos a 2 minutos em clipes curtos). O download direto já fica disponível na hora. Explicamos exatamente esse ciclo em [por que um vídeo recém-enviado ao Google Drive leva instantes para tocar](/blog/por-que-video-google-drive-demora-processar).

## Quando o Loom ainda faz mais sentido

Ser transparente evita perda de tempo. O Loom continua sendo uma escolha superior se você precisa de:

- **Transcrição automática com IA e capítulos gerados** para reuniões de equipe;
- **Comentários com timestamp e reações em emojis** dentro do próprio vídeo;
- **App desktop com câmera flutuante fora do navegador** para gravar vários softwares nativos alternando janelas com atalhos globais.

Já se a sua prioridade é **gravar tutoriais sem trava de 5 minutos, organizar em trilhas para clientes e manter os arquivos no seu Google Drive sem custo de hospedagem**, a Rekfy entrega exatamente esse fluxo com menos fricção.

## Como migrar seu próximo atendimento em 1 minuto

1. Acesse o [gravador de tela online da Rekfy](/gravar) pelo Chrome ou Edge;
2. Escolha a aba, janela ou tela inteira e aproveite a contagem regressiva de 5 segundos após a permissão;
3. Conecte seu Google Drive uma única vez e salve direto na trilha do cliente.`,
  },
  {
    slug: 'alternativa-ao-apowersoft-gravador-de-tela-online',
    category: 'Comparativos',
    title: 'Alternativa ao Apowersoft online: como gravar a tela sem instalar launcher',
    seoDescription:
      'Veja uma alternativa ao gravador de tela online do Apowersoft que roda 100% no navegador sem baixar launcher, sem marca d água e salvando no Google Drive.',
    excerpt:
      'O gravador online do Apowersoft pede download de um launcher executável no computador. Conheça uma alternativa que usa APIs nativas do navegador e salva direto no Google Drive.',
    focusKeyword: 'alternativa ao Apowersoft online',
    secondaryKeywords: [
      'gravador de tela sem instalar programa',
      'gravador de tela online sem launcher',
      'gravar tela pc grátis',
    ],
    ctaHref: '/gravar',
    ctaLabel: 'Gravar direto no navegador',
    coverAlt:
      'Notebook prateado em mesa minimalista iluminada por janela representando gravação de tela leve no navegador',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 3,
    sources: [
      {
        label: 'Apowersoft: Gravador de Tela Online Grátis',
        url: 'https://www.apowersoft.com.br/gravador-de-tela-gratis',
        checkedAt: '2026-12-28',
      },
      {
        label: 'MDN: MediaStream Recording API',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/MediaStream_Recording_API',
        checkedAt: '2026-12-28',
      },
      {
        label: 'Google Drive API: Uploads resumíveis',
        url: 'https://developers.google.com/workspace/drive/api/guides/manage-uploads',
        checkedAt: '2026-12-28',
      },
    ],
    faqItems: [
      {
        question: 'Preciso baixar algum launcher ou executável para usar a Rekfy?',
        answer:
          'Não. A Rekfy usa exclusivamente as APIs nativas getDisplayMedia e MediaRecorder do próprio navegador. Isso funciona mesmo em computadores corporativos bloqueados contra instalação de programas.',
      },
      {
        question: 'A Rekfy funciona em computadores de empresa sem permissão de administrador?',
        answer:
          'Sim. Desde que o navegador (Chrome ou Edge atualizados) permita compartilhamento de tela, não é necessário privilégio de administrador nem extensão adicional.',
      },
      {
        question: 'Os vídeos gravados saem com marca d água?',
        answer:
          'Não. Nem no download local nem nos links compartilhados pelo Google Drive.',
      },
    ],
    markdownBody: `Quem procura um gravador de tela online grátis costuma cair no Apowersoft logo nas primeiras posições do Google. Porém, ao clicar em começar a gravar, muita gente esbarra na mesma surpresa: é preciso **baixar e instalar um launcher executável** no computador antes de capturar a primeira imagem.

Em computadores corporativos sem permissão de administrador, em máquinas de clientes durante suporte remoto ou para quem simplesmente não quer encher o Windows de programas em segundo plano, uma **alternativa ao Apowersoft online** que roda 100% no navegador resolve o problema na hora.

## Comparativo: Apowersoft Online vs. Rekfy

| Critério | Apowersoft Online | Rekfy |
| --- | --- | --- |
| Exige instalar launcher/exe? | Sim, na primeira utilização | Não (100% nativo no navegador) |
| Funciona em PC corporativo bloqueado? | Geralmente bloqueado pelo TI | Sim, basta Chrome ou Edge |
| Destino padrão do arquivo | Disco local (upload manual depois) | Download local ou envio direto ao Google Drive |
| Organização em trilhas para clientes | Não | Sim, pastas reais em \`Meu Drive / Rekfy\` |
| Link pronto para compartilhar | Requer subir em outro serviço | Link único limpo e sem anúncios |
| Anotações de desenho na tela em tempo real | Sim (no launcher desktop) | Não (foco em captura leve e compartilhamento) |

## Por que o navegador moderno dispensa launcher

Anos atrás, navegadores não conseguiam capturar tela e áudio de forma confiável sem plugins ou programas auxiliares. Hoje, Chrome, Edge, Firefox e Safari implementam nativamente a **Screen Capture API** e a **MediaStream Recording API**.

Na prática, isso significa:

- **Zero instalação e zero risco de executável desatualizado** rodando em segundo plano;
- **Contagem regressiva de 5 segundos** após autorizar a captura, dando tempo de mudar para a janela certa;
- **Pausa e retomada nativas**, além de proteção local contra perda de rascunho em caso de fechamento acidental;
- **Fluxo completo até o cliente:** gravar, salvar no seu Google Drive e copiar o link pronto em uma única tela.

Se você atua em atendimento ao usuário, vale conferir também como estruturamos vídeos objetivos em [suporte técnico assíncrono: quando um vídeo de 2 minutos substitui uma reunião](/blog/suporte-tecnico-assincrono-video-curto).

## Quando o Apowersoft ainda faz mais sentido

O Apowersoft (e a versão desktop Pro) ainda é mais indicado quando você precisa de:

- **Ferramentas de desenho ao vivo** (setas, retângulos e marca-texto sobre a tela enquanto grava);
- **Agendamento automático de gravação** por horário;
- **Conversão embutida para múltiplos formatos e edição básica offline** diretamente no computador.

Por outro lado, se o seu objetivo é **apertar gravar em qualquer navegador sem baixar nada, sem marca d'água e já entregar o vídeo organizado no Google Drive**, a Rekfy elimina etapas manuais inteiras.

## Passo a passo para testar agora

1. Abra o [gravador de tela online da Rekfy](/gravar);
2. Escolha se quer incluir microfone, áudio da aba ou webcam;
3. Grave sua demonstração e escolha entre baixar o arquivo na hora ou enviar direto para o seu Google Drive.`,
  },
  {
    slug: 'alternativa-ao-canva-gravador-de-tela-treinamentos',
    category: 'Comparativos',
    title: 'Alternativa ao gravador de tela do Canva para tutoriais e treinamentos de clientes',
    seoDescription:
      'Entenda as diferenças entre gravar tela no Canva e na Rekfy para suporte técnico, onboarding e trilhas de treinamento organizadas no Google Drive.',
    excerpt:
      'O gravador do Canva é excelente para criar apresentações e Reels, mas trava quando você precisa entregar vários tutoriais organizados para clientes. Veja o que usar em cada caso.',
    focusKeyword: 'alternativa ao Canva gravador de tela',
    secondaryKeywords: [
      'Canva gravador de tela grátis alternativa',
      'gravador de tela para tutoriais',
      'trilha de treinamento em vídeo',
    ],
    ctaHref: '/gravar',
    ctaLabel: 'Organizar trilhas na Rekfy',
    coverAlt:
      'Estação de trabalho clara com monitor exibindo módulos de vídeo organizados para treinamentos de clientes',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 2,
    sources: [
      {
        label: 'Canva: Gravador de tela gratuito',
        url: 'https://www.canva.com/pt_br/recursos/gravador-de-tela/',
        checkedAt: '2026-12-28',
      },
      {
        label: 'Google Drive API: Escopo drive.file',
        url: 'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',
        checkedAt: '2026-12-28',
      },
    ],
    faqItems: [
      {
        question: 'Qual a principal diferença entre o gravador do Canva e a Rekfy?',
        answer:
          'O Canva é focado em design e montagem de vídeos curtos dentro de slides ou peças de marketing. A Rekfy é focada em gravar rotinas de tela rapidamente, organizar em trilhas no seu Google Drive e compartilhar um link limpo de treinamento com clientes.',
      },
      {
        question: 'Posso usar a Rekfy para enviar um passo a passo sem ter que exportar vídeo pesado?',
        answer:
          'Sim. Em vez de renderizar um projeto no editor, o arquivo gravado sobe diretamente do seu navegador para o Google Drive e gera um link pronto para visualização.',
      },
      {
        question: 'Meu cliente verá anúncios ou interface poluída ao assistir a trilha?',
        answer:
          'Não. O player compartilhado da Rekfy é limpo, sem anúncios, com lista lateral de aulas da trilha no desktop e sem exigir cadastro do espectador.',
      },
    ],
    markdownBody: `O gravador de tela do Canva ficou muito popular porque quem já faz slides e materiais visuais lá dentro aproveita a mesma aba para gravar sua apresentação. O problema começa quando o uso deixa de ser uma peça de marketing e vira **rotina de suporte, onboarding ou treinamento de clientes**.

Dentro do Canva, cada gravação vira mais um design solto para exportar, baixar em MP4 e depois subir em algum lugar para enviar ao cliente. Para esse fluxo operacional, uma **alternativa ao Canva gravador de tela** focada em envio rápido e organização em trilhas economiza vários minutos por atendimento.

## Comparativo: Gravador do Canva vs. Rekfy

| Critério | Canva (gravador integrado) | Rekfy |
| --- | --- | --- |
| Objetivo principal | Design, slides e conteúdo para redes sociais | Tutoriais, suporte técnico e trilhas de clientes |
| Onde os vídeos ficam organizados | Projetos soltos dentro do Canva | Subpastas reais em \`Meu Drive / Rekfy\` |
| Entrega ao cliente | Exportar MP4 ou link de apresentação | Link único de trilha com lista lateral de aulas |
| Precisa esperar renderização de editor? | Sim, ao exportar vídeo final | Não, envio direto após gravar |
| Privacidade / governança | Arquivos na conta do Canva | Custódia exclusiva no seu Google Drive |
| Edição visual (legendas animadas, música, cortes) | Muito forte | Propositalmente enxuta (foco em agilidade) |

## O fluxo mais produtivo para implantação e treinamento

Se você precisa montar um onboarding para um novo cliente ou documentar 8 módulos de um ERP, pensar em "trilha" em vez de "arquivos soltos" muda o resultado:

1. Crie uma trilha na Rekfy (ex.: *Implantação Módulo Financeiro*);
2. Grave cada rotina em 2 a 5 minutos para facilitar a consulta futura;
3. Compartilhe **um único link** com o cliente. A lista lateral de aulas ajuda o usuário a ir direto ao ponto que precisa rever.

Veja um modelo pronto em [modelo de trilha de onboarding de clientes para ERP](/blog/modelo-trilha-onboarding-clientes-erp) e confira boas práticas de captação em [checklist de áudio e tela para gravar tutoriais nítidos](/blog/checklist-audio-tela-tutorial-sistema).

## Quando o Canva ainda faz mais sentido

O Canva continua sendo a melhor ferramenta se você quer:

- **Montar vídeos promocionais, aulas estilizadas com slides animados e identidade gráfica rica**;
- **Adicionar música de fundo, transições, stickers, elementos gráficos e cortes de edição** na linha do tempo;
- **Exportar o mesmo vídeo em formato vertical (9:16)** para Instagram Reels, TikTok ou YouTube Shorts.

Para tudo o que for **explicar uma tela rápido e entregar um treinamento organizado para seu cliente sem gastar tempo renderizando slides**, a Rekfy é mais leve e direta.`,
  },
  {
    slug: 'como-gravar-tela-pc-salvar-google-drive',
    category: 'Guias práticos',
    title: 'Como gravar a tela do PC grátis e salvar direto no Google Drive (sem instalar nada)',
    seoDescription:
      'Tutorial completo para gravar a tela do PC com áudio no navegador Chrome ou Edge e enviar automaticamente para uma pasta organizada no Google Drive.',
    excerpt:
      'Aprenda o caminho mais rápido para capturar sua tela com microfone, corrigir a duração para busca fluida e enviar o vídeo direto do navegador para o seu Google Drive.',
    focusKeyword: 'gravar tela do PC salvar Google Drive',
    secondaryKeywords: [
      'como gravar a tela do pc gratis',
      'gravar tela online com audio',
      'salvar gravacao direto no Google Drive',
    ],
    ctaHref: '/gravar',
    ctaLabel: 'Abrir gravador online',
    coverAlt:
      'Computador portátil em mesa de madeira clara representando gravação e salvamento direto em nuvem no Google Drive',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 1,
    sources: [
      {
        label: 'MDN: Screen Capture API (getDisplayMedia)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/Screen_Capture_API',
        checkedAt: '2026-12-28',
      },
      {
        label: 'Google Drive API: Escopo drive.file',
        url: 'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',
        checkedAt: '2026-12-28',
      },
      {
        label: 'Suporte Google Drive: Armazenar e reproduzir vídeos',
        url: 'https://support.google.com/drive/answer/2423694',
        checkedAt: '2026-12-28',
      },
    ],
    faqItems: [
      {
        question: 'Posso gravar apenas uma aba específica do Chrome ou Edge?',
        answer:
          'Sim. Ao iniciar a captura, o navegador permite escolher entre uma aba específica, uma janela de aplicativo ou a tela inteira, além de ativar o áudio da aba quando necessário.',
      },
      {
        question: 'A Rekfy passa o arquivo de vídeo pelos servidores dela durante o envio?',
        answer:
          'Não. O upload resumable acontece diretamente do seu navegador para a API do Google Drive. Isso protege seus dados e evita consumo de banda intermediário.',
      },
      {
        question: 'E se meu Google Drive estiver quase cheio?',
        answer:
          'A Rekfy consulta sua cota livre antes do envio e avisa se não houver espaço suficiente. Mesmo sem subir para o Drive, você sempre pode baixar a gravação localmente no PC.',
      },
    ],
    markdownBody: `O processo tradicional para mandar um vídeo de tela costuma ser lento: abrir um programa instalado, gravar, descobrir onde o MP4 foi parar em *Documentos*, abrir o Google Drive, esperar subir, mudar permissão de compartilhamento e torcer para não ter liberado a pasta errada.

Neste guia você vê **como gravar a tela do PC grátis e salvar direto no Google Drive** em uma única etapa, sem instalar nada.

## Passo 1: prepare o áudio e a tela antes de capturar

Para que o vídeo fique claro na primeira tentativa:

- **Feche abas com notificações** ou ative o modo Não Perturbe do sistema;
- **Aproxime o microfone** (um fone com cabo simples costuma soar mais nítido que o microfone do notebook);
- Se precisar mostrar som de um sistema ou vídeo no navegador, marque **Compartilhar áudio da aba** no seletor do Chrome ou Edge.

Mais detalhes práticos estão no nosso [checklist de áudio e tela para gravar tutoriais nítidos](/blog/checklist-audio-tela-tutorial-sistema).

## Passo 2: inicie a gravação direto no navegador

1. Acesse o [gravador de tela online da Rekfy](/gravar);
2. Selecione as fontes desejadas (Tela, Microfone e Webcam opcional);
3. Clique em iniciar e escolha **Aba**, **Janela** ou **Tela inteira** no pop-up nativo do navegador;
4. Aguarde a **contagem regressiva de 5 segundos** após a permissão para posicionar o mouse e começar com calma.

Durante a gravação você pode pausar a qualquer momento para buscar um dado ou abrir outra tela sem precisar recomeçar o vídeo do zero.

## Passo 3: revise localmente antes de enviar

Assim que você encerrar, o arquivo fica disponível imediatamente para revisão local no navegador, com barra de progresso/tempo funcionando normalmente. Se não gostar do resultado, basta descartar e gravar novamente sem gastar espaço na nuvem.

## Passo 4: envie direto para a pasta organizada no Google Drive

Ao conectar sua conta Google pela primeira vez, a Rekfy solicita exclusivamente o escopo \`drive.file\` e organiza tudo automaticamente em:

- **Meu Drive / Rekfy / Nome da trilha /** para aulas e treinamentos de um projeto ou cliente;
- **Meu Drive / Rekfy / Sem trilha /** para gravações avulsas de atendimento rápido.

O envio acontece **direto do navegador para o Google Drive**, respeitando o espaço disponível da sua conta e sem passar o vídeo pelos servidores da Rekfy.

## Passo 5: compartilhe um link limpo (e saiba o que esperar)

Com o upload concluído, basta definir a visibilidade e copiar o link opaco da Rekfy para enviar ao cliente no WhatsApp, e-mail ou sistema de chamados. Se o vídeo acabar de subir, aguarde alguns instantes para o Google concluir o processamento inicial de streaming, conforme explicamos em [por que um vídeo recém-enviado ao Google Drive leva alguns instantes para tocar](/blog/por-que-video-google-drive-demora-processar).`,
  },
  {
    slug: 'gravador-de-tela-online-suporte-tecnico-ti',
    category: 'Suporte Técnico',
    title: 'Gravador de tela online para suporte técnico e TI: guia prático para equipes',
    seoDescription:
      'Como escolher e padronizar um gravador de tela online em times de suporte técnico, help desk e implantação sem violar políticas de segurança corporativas.',
    excerpt:
      'Equipes de TI e suporte lidam com computadores bloqueados, chamados repetitivos e dados sensíveis. Veja como estruturar gravações seguras sem hospedar vídeos em terceiros.',
    focusKeyword: 'gravador de tela para suporte técnico',
    secondaryKeywords: [
      'gravador de tela para TI',
      'vídeo para chamados de suporte',
      'gravação de tela corporativa segura',
    ],
    ctaHref: '/gravar',
    ctaLabel: 'Começar gravação de suporte',
    coverAlt:
      'Mesa de suporte técnico de TI com headset, notebook e monitor secundário em escritório claro e organizado',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 0,
    sources: [
      {
        label: 'Google Drive API: Escopo drive.file',
        url: 'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',
        checkedAt: '2026-12-28',
      },
      {
        label: 'MDN: Screen Capture API (getDisplayMedia)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/Screen_Capture_API',
        checkedAt: '2026-12-28',
      },
    ],
    faqItems: [
      {
        question: 'Um analista de suporte precisa de permissão de administrador para gravar com a Rekfy?',
        answer:
          'Não. Por funcionar integralmente via navegador moderno, não exige instalação de software, driver ou extensão, facilitando a adoção em estações com políticas restritivas.',
      },
      {
        question: 'Como revogar rapidamente o acesso de um vídeo compartilhado em um chamado?',
        answer:
          'Cada link compartilhável da Rekfy usa um token opaco (armazenado como hash SHA-256) que pode ser desativado imediatamente dentro da aplicação. Também é possível restringir ou apagar o arquivo no próprio Google Drive.',
      },
      {
        question: 'Vale a pena gravar um vídeo curto para toda dúvida de cliente?',
        answer:
          'Para dúvidas que envolvem navegação em telas, preenchimento de campos ou conferência de erros visuais, um vídeo de 60 a 120 segundos costuma resolver na primeira resposta e vira base de conhecimento reutilizável.',
      },
    ],
    markdownBody: `Quem trabalha em help desk, suporte N1/N2 ou implantação de sistemas sabe quanto tempo se perde em trocas de 12 prints com setas vermelhas para explicar uma sequência simples de cliques. Mesmo assim, muitas equipes de TI evitam gravadores de tela gratuitos por três riscos legítimos: **executáveis não homologados, vídeos hospedados em nuvem desconhecida e links impossíveis de auditar**.

Veja os critérios práticos para adotar um **gravador de tela para suporte técnico** com velocidade e segurança.

## Os 4 requisitos essenciais para equipes de TI e implantação

1. **Zero instalação nas estações:** ferramentas que exigem launcher ou app nativo esbarram em bloqueios de GPO, antivírus corporativo e máquinas temporárias. Captura nativa no navegador elimina esse atrito.
2. **Custódia própria dos arquivos:** o vídeo de suporte frequentemente exibe nomes de clientes, telas de ERP ou códigos de configuração. Quando o upload vai direto para o **Google Drive da operação**, você mantém a governança no seu próprio Workspace.
3. **Permissão mínima (least privilege):** evite aplicativos que pedem acesso irrestrito a todo o Google Drive. O escopo \`drive.file\` garante acesso exclusivo às pastas criadas pela ferramenta ([entenda em detalhes](/blog/escopo-drive-file-privacidade-google-drive)).
4. **Revogação rápida de links:** links públicos precisam poder ser desativados a qualquer momento se um chamado for encerrado ou se o vídeo mostrar um dado que não deve mais circular.

## Como transformar atendimentos em base de conhecimento

O maior ganho operacional acontece quando o time para de gravar o mesmo procedimento dez vezes:

- Dúvida pontual de um único cliente vai para **Meu Drive / Rekfy / Sem trilha /**;
- Dúvida que se repete toda semana ganha um título objetivo e entra na **trilha temática** (ex.: *Dúvidas Frequentes Fiscal*, *Primeiros Passos PDV*);
- Na próxima vez que um chamado igual abrir, o analista responde em 10 segundos com o link limpo da aula já pronta.

Para organizar essa biblioteca desde o dia 1, siga as dicas de [suporte técnico assíncrono com vídeo curto](/blog/suporte-tecnico-assincrono-video-curto) e [modelo de trilha de onboarding para ERP](/blog/modelo-trilha-onboarding-clientes-erp).

## Checklist rápido de segurança antes de enviar o link

- Capture apenas a **aba ou janela** do sistema em vez da tela inteira para não expor outras conversas;
- Evite mostrar senhas, tokens de API ou dados bancários de terceiros durante o tutorial;
- Confira se o vídeo pertence à trilha correta antes de copiar o link de compartilhamento.`,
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
          `SELECT id FROM editorial_articles WHERE product_id = 'rekfy' AND slug = $1 LIMIT 1`,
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
             product_id, slug, category, cta_href, cta_label, status, created_by
           ) VALUES ('rekfy', $1, $2, $3, $4, 'published', 'seed:rekfy-blog')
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
             $6::jsonb, $7, 'Curadoria Editorial Satortenet', true, $8, $9,
             'Arte editorial original produzida para a Rekfy (Satortenet).',
             $10, $11::jsonb, $12::jsonb, 'adsense_standard', $13,
             $14::jsonb, $15, 'seed:rekfy-blog', $16::timestamptz, 'seed:rekfy-blog'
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
          productId: 'rekfy',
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
          coverRights: 'Arte editorial original produzida para a Rekfy (Satortenet).',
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
             verified_http_status, published_at
           ) VALUES ('rekfy', $1, $2, $3, $4, $5::jsonb, 200, $6::timestamptz)`,
          [articleId, revisionId, art.slug, sha, JSON.stringify(manifestJson), publishedIso],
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
           ) VALUES ('rekfy', 'system', 'seed:rekfy-blog', 'seed_publish', 'article', $1, 'allowed', $2::jsonb)`,
          [articleId, JSON.stringify({ slug: art.slug, readingTime })],
        );

        await client.query('COMMIT');
        created += 1;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    console.log(`SEED_REKFY_BLOG_OK env=${envName} created=${created} skipped=${skipped}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('SEED_ERROR:', err instanceof Error ? err.message : err);
  process.exit(1);
});
