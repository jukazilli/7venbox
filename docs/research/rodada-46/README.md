# R46 · reconstrução da experiência do planejador
24/12/2026. O proprietário autorizou R45 e esclareceu multi-step: tela em foco ocupando toda a viewport, organizada e com navegação reversível. Referência Surfe usada somente como princípio de foco e progresso; interface original Tic.
## Entregas
Tic V13, Satortenet V12 (somente link), motor ESM, UI e CSS separados, HTML autônomo, testes de domínio e de regressão. Consulte [adendo](../../product/P1_TIC_SCHEDULE_R46.md) e [manifesto](../../design/prototypes/tic/v13/MANIFEST.md). R45 pesquisa e V12 permanecem históricas.
## Evidência
- 13 cenários executados de domínio: 16 pessoas / 2 datas / 4 jornadas / 60h líquidas; 2 pessoas / 2 datas; pausa ON/OFF; múltiplas jornadas; rodízio adjacente e exclusividade; falta de vagas; sobreposição; disponibilidade; overnight e descanso; cobertura de 24h / 10 pessoas / 70h líquidas / 2 simultâneas sem déficit; fixação; entradas inválidas; semana/ciclo.
- Regressão de markup: 168 estados renderizados em VM sem erro, cálculos de horas/dias/prazos/capacidade preservados; teste de estado, pausa e exemplos V13.
- Navegador desktop: fluxo tipo → datas → jornadas → equipe → regras → escala, alternar pausa, voltar e avançar preservando campos; exemplo 16/16 e 60h. Native time observado em 12h foi substituído por entrada HH:mm. Inspeção visual desktop amostral, sem pesquisa com usuários.
## Limitações
N=0. Mobile/zoom, leitor de tela, navegação por teclado completa, desempenho máximo e todas as combinações de regras não exaustivamente testados. Os dados ficam em memória (sem persistência entre reload), sem login real, sem exportação real e sem histórico externo. Motor é heurística limitada, não certificado jurídico nem solver de produção. Rotas históricas de inspeção não constituem V13. G3/G4 pendentes; não publicar domínio público ou iniciar Gemini até aprovação.
