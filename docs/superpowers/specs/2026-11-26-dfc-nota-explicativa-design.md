# App DFC + Nota Explicativa — Design

Data: 2026-11-26 · Status: **aguardando aprovação** (nada de código foi escrito)

## 1. Intenção

O contador da SUCONT-2/DIREF (COMAER) carrega o Excel da Demonstração dos Fluxos de Caixa (relatório do Tesouro/SIAFI) e o app entrega:

1. a DFC **diagramada** no padrão do modelo oficial (imagem 2);
2. uma **prévia da Nota Explicativa 20** — "Geração Líquida de Caixa e Equivalente de Caixa" — com a Tabela 34 e textos de variação, **editáveis** (imagem 3);
3. uma **conferência** dos totais da DFC diagramada contra os totais do Excel;
4. exportação para **Word (.docx)** da demonstração e da nota.

Por que (inferido; o usuário não detalhou): hoje esse trabalho é feito à mão a cada trimestre; o app deve eliminar a digitação e os erros de transcrição, deixando ao contador só a revisão e o ajuste do texto.

Mesmo padrão visual e de funcionamento do app "Calendário SUCONT-2" (repositório `calendario-encerramento-comaer`): tudo no navegador, cabeçalho SUCONT-2, barra lateral de configuração, abas, ações no topo da área principal.

## 2. Metas, não-metas, anti-metas

**Metas**
- Reproduzir fielmente o layout do modelo (níveis, negritos, faixas azuis, parênteses, "Fonte: SIAFI").
- Funcionar para qualquer mês/órgão que use o mesmo relatório do Tesouro, não só COMAER/junho.
- Texto da nota gerado como rascunho útil, totalmente editável.
- Conferência clara: OK ou divergência, por linha e por ano.

**Não-metas**
- Validar contra o Balanço Financeiro (o app não o recebe).
- Outras demonstrações (BP, DVP, BO…) e outros anexos.
- PDF, histórico/persistência entre sessões, login, comparação com períodos além dos dois do arquivo.
- Editar valores da DFC (só o texto da nota é editável).

**Anti-metas (seriam falha mesmo "funcionando")**
- Gerar uma demonstração com número errado sem avisar. Se a estrutura do Excel não for a esperada, **falhar com mensagem clara** em vez de adivinhar.
- Arredondamento que faça os totais exibidos divergirem do Excel sem o app explicar.
- Texto automático afirmando o que o app não sabe (causas, ou consonância com o BF).

## 3. Restrições

- 100% no navegador; o arquivo não é enviado a servidor.
- Mesma base técnica do calendário: Vinext/Next + React + Tailwind + shadcn, build para Vercel; repositório novo `demonstracao-fluxo-de-caixa---dfc` (vazio).
- Interface e números em pt-BR (milhar ".", decimal ","). Valores em **R$ milhares**; negativos entre parênteses; zero como "-".
- Entrada: `.xls` (formato do Tesouro); aceitar também `.xlsx`.

## 4. Abordagens consideradas (Word)

| | Como | Prós | Contras |
|---|---|---|---|
| **A (escolhida)** | `.docx` real gerado no navegador (biblioteca `docx`) | tabelas nativas, estilo fiel, offline, editável | dependência nova, mais código |
| B | HTML para copiar/colar no Word | rápido | fidelidade imprevisível (faixas, colunas, quebras) |
| C | Preencher modelo .docx do usuário | idêntico ao oficial | exige o modelo; manutenção a cada mudança |

Escolha do usuário: **A**. C pode ser evolução futura.

## 5. Entrada: leitura do Excel (observado no arquivo real)

Arquivos de referência: `BGU-DFC-Mes09-Orgao52111-OrgSup-2026.xls` (**set/2026 — é o que corresponde às imagens do modelo**; planilha única, 107 linhas) e `…Mes06…` (jun/2026; tem uma 2ª planilha `Planilha1`, cópia sem cabeçalho, ignorada). Usar sempre a planilha `RelatorioDemonstracoesVariacoes` (ou, na falta dela, a primeira). Os dois arquivos têm as linhas deslocadas em 1 — confirma a leitura por rótulo.

- Metadados em linhas rotuladas (col. B = rótulo, col. F = valor): `TITULO`, `SUBTITULO` (órgão), `ORGÃO SUPERIOR`, `EXERCÍCIO` (2026), `PERÍODO` (`JUN (FECHADO)`), `EMISSÃO`, `VALORES EM MILHARES DE REAL`.
- Linha de cabeçalho com os anos (cols. H = ano atual, I = ano anterior).
- Linhas de dados: rótulo na col. B; **nível = espaços à esquerda** (0, 4, 8, 12, 16); valores nas cols. H e I; `-` ou vazio = 0.
- Localizar colunas/linhas **por rótulo**, não por número de linha fixo. Rótulos comparados normalizados (sem acento/caixa/espaços extras).
- Valores já estão em milhares, com centavos (ex.: 2.331.692,81).
- Verificado: os subtotais do arquivo fecham (ingressos e desembolsos = soma dos itens; caixa inicial + geração = caixa final, nos dois anos).

## 6. Aba 1 — Demonstração diagramada

- Título "Demonstração dos Fluxos de Caixa"; "R$ milhares"; cabeçalho azul: `NE | 2026 | 2025`.
- Mostrar níveis 0, 1 e 2; **níveis 3+ ficam ocultos** (usados só na conferência). Mostrar todas as linhas de nível ≤ 2 encontradas, na ordem do arquivo (uma linha nova do Tesouro aparece sozinha).
- Nível 0: grupos em negrito, numerados por ordem: `(I)`, `(II)`, `(III)`; faixa final azul `GERAÇÃO LÍQUIDA DE CAIXA E EQUIVALENTES DE CAIXA (IV = I + II + III)` com `NE` = número da nota (padrão 20).
- Nível 1 em negrito: `INGRESSOS OPERACIONAIS` → "Ingressos"; `DESEMBOLSOS OPERACIONAIS` → "Desembolsos"; demais em caixa título ("Ingressos de Investimento", "Desembolsos de Financiamento"…).
- Nível 2 recuado, valores à direita.
- Linhas finais em negrito: "Caixa e Equivalente de Caixa Inicial" / "Final". Rodapé "Fonte: SIAFI".
- Cada linha é arredondada individualmente para milhares inteiros. A tela pode ter soma ±1 em relação ao total exibido (como no modelo); a conferência usa os valores sem arredondar.

## 7. Aba 2 — Prévia da nota

Estrutura (campos `{}` vêm do arquivo/configuração):

1. Título: `{20}. Geração Líquida de Caixa e Equivalente de Caixa`.
2. Parágrafo de abertura: "A Demonstração dos Fluxos de Caixa apresentou geração líquida de caixa **{positiva|negativa}** de R$ **{valor}**, em consonância com o resultado financeiro evidenciado no Balanço Financeiro, conforme demonstrado a seguir:". O app **não verifica** a consonância com o BF; a interface avisa isso ao lado do parágrafo.
3. `Tabela {34} – Geração Líquida de Caixa e Equivalentes de Caixa – Composição por Atividade`, colunas `{30/06/2026} | {30/06/2025} | AH (R$) | AH (%)`; linhas: Atividades Operacionais, de Investimento, de Financiamento e **Resultado Financeiro do Período** (faixa azul); "R$ milhares"; "Fonte: SIAFI."
4. Subitens `20.1 Atividades Operacionais`, `20.2 … de Investimento`, `20.3 … de Financiamento`, `20.4 Geração Líquida de Caixa e Equivalentes de Caixa` — cada um com texto-rascunho editável e botão "Restaurar rascunho".

**Cálculos** (conferidos contra as imagens do modelo):
- AH (R$) = valor atual − valor anterior, **sobre valores não arredondados**, depois arredondado (o modelo mostra (2.982.902), não (2.982.903)).
- AH (%) = AH ÷ |valor anterior|; se o anterior for 0, mostrar "n/d".
- Formato do valor por extenso: ≥ 1.000.000 (milhares) → bilhões; ≥ 1.000 → milhões; senão mil; duas casas; singular se < 2 ("R$ 1,48 bilhão", "R$ 8,71 bilhões", "R$ 989,33 milhões").
- Data das colunas = último dia do mês do `PERÍODO` (30/06/2026 e 30/06/2025).

**Regras do rascunho** (padrão do modelo): para ingressos e desembolsos de cada atividade: aumento/redução, valor, % e **principal(is) responsável(is)** = linha de nível 2 com maior variação absoluta (até duas); sentença de contraste ("Entretanto…") só quando as direções divergem; sentença de fechamento "Com isso, o resultado… passando de R$ x, em 2025, para R$ y, em 2026". O 20.4 compara com o resultado do ano anterior e cita o fluxo que mais pesou. O texto descreve só variações numéricas; não afirma causas.

Carregar um novo arquivo regenera os rascunhos; se houver edições, pedir confirmação antes de sobrescrever.

## 8. Aba 3 — Conferência

Compara **cada total da DFC diagramada** (recalculado somando as linhas exibidas, sem arredondar) com o **total declarado no Excel**, para os dois anos:

- Ingressos e desembolsos de cada atividade; total de cada atividade (I, II, III).
- Cada linha de nível 2 que tem detalhe (nível 3) = soma do detalhe.
- Geração líquida (IV) = I + II + III.
- Caixa inicial + geração líquida = caixa final.

Tabela: item · Excel · Diagramada · Diferença · Status (OK/Divergente). Tolerância de 0,02 (milhar) sobre os valores originais — o próprio arquivo de set/2026 traz somas que diferem 0,01 do total (ex.: ingressos operacionais 64.891.798,22 somado × 64.891.798,23 declarado), e isso deve sair como OK, não como erro; diferenças de ±1 que existam só por causa do arredondamento de tela são mostradas como informação, não como erro. A aba mostra um selo (OK ou nº de divergências). A exportação continua permitida com divergência (aviso visível).

## 9. Exportação Word (.docx)

- Botão principal "Baixar Word" → um `.docx` com a demonstração e, em página nova, a nota; opções para baixar só uma das partes.
- A4 retrato, margens ~2 cm, fonte serifada tipo Times, tamanho próximo ao do modelo. Tabelas nativas do Word; faixas azuis com texto branco (cor amostrada da imagem do modelo); valores à direita; recuo por nível; textos da nota justificados.
- Cabeçalho da nota: "Notas Explicativas às Demonstrações Contábeis – {COMAER} – {2º Trimestre de 2026} / {Subcontabilidade – DIREF / SEFA}", todos editáveis.
- Sem numeração de página (a nota será encaixada no documento mestre).

## 10. Interface (padrão do calendário)

- Cabeçalho: marca SUCONT-2 + selo (ex.: "DFC · NOTA EXPLICATIVA"); passos "1 Carregar Excel → 2 Conferir → 3 Exportar Word".
- Barra lateral: área de upload (.xls/.xlsx, "processado no seu navegador"), limpar documento; configurações: unidade (COMAER), texto "Subcontabilidade…", nº da nota (20), nº da tabela (34), rótulo do período (derivado, editável).
- Área principal: abas **Demonstração · Prévia da nota · Conferência**, botão Baixar Word; mensagens de erro claras (arquivo inválido, estrutura inesperada, linhas esperadas ausentes).

## 11. Verificação

- Testes unitários de leitura (arquivo real), arredondamento, AH/AH%, formatação por extenso e conferência.
- **Fixture do modelo**: o Excel de set/2026 deve reproduzir a demonstração e a Tabela 34 do modelo **exatamente** (mesmos números) e os parágrafos 20.1–20.4 nas frases cobertas pelas regras. O Excel de jun/2026 serve ao teste de ponta a ponta.
- Gerar o `.docx`, converter para PDF/PNG no ambiente e comparar visualmente com as imagens do modelo.
- Teste com o Excel real de junho/2026 de ponta a ponta.

## 12. Decisões minhas (marcadas para sua conferência)

1. `Planilha1` ignorada; leitura por rótulo, não por posição.
2. Mostrar todas as linhas de nível ≤ 2 do arquivo, não uma lista fixa.
3. "Trimestre" derivado do mês (mar/jun/set/dez); outro mês vira "mês/ano"; sempre editável.
4. Divergência na conferência não bloqueia o Word, só avisa.
5. Sem numeração de página no .docx.
6. Selo do cabeçalho "DFC · NOTA EXPLICATIVA"; copiar a base e o build Vercel do calendário (deploy só quando você pedir).
7. Aceitar também `.xlsx`.

## 13. Deixado ao construtor

Biblioteca de leitura de `.xls` (ex.: SheetJS), versão do `docx`, cores/medidas exatas amostradas do modelo, redação final das variações do rascunho, estrutura de pastas e testes.
