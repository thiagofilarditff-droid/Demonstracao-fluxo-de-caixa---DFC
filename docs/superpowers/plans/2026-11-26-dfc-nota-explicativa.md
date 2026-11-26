# App DFC + Nota Explicativa — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web (no navegador) que lê o Excel da DFC do Tesouro, diagrama a demonstração, gera a prévia editável da Nota Explicativa 20, confere os totais e exporta tudo em `.docx`.

**Architecture:** Lógica pura em `lib/dfc/*` (parse → statement → check/note → docx), sem dependência de React, testada com Vitest contra o Excel real de set/2026. A UI (`app/page.tsx` + `components/dfc/*`) só liga estado e telas, no padrão visual do app Calendário SUCONT-2.

**Tech Stack:** Vinext/Next + React 19 + Tailwind (base copiada de `/home/user/calendario-encerramento-comaer`), `xlsx` (SheetJS) para `.xls/.xlsx`, `docx` para Word, `fflate` (já na base) para inspecionar o .docx nos testes, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-26-dfc-nota-explicativa-design.md`

## Global Constraints

- Tudo roda no navegador; o arquivo nunca é enviado a servidor.
- UI e textos em pt-BR; números: milhar ".", decimal ","; valores em **R$ milhares**; negativos entre parênteses; zero (|v| < 0,5 após arredondar) como `-`.
- Linhas e colunas do Excel são localizadas **por rótulo**, nunca por número de linha; nível = espaços à esquerda ÷ 4; `-` ou vazio = 0.
- Mostrar níveis 0–2; níveis ≥ 3 só entram na conferência.
- AH (R$) = atual − anterior sobre valores **não arredondados**, depois arredondado; AH (%) = AH ÷ |anterior| × 100 (2 casas); anterior = 0 → `n/d`.
- Tolerância da conferência: 0,02 (milhar) sobre valores originais.
- Valor por extenso: ≥ 1.000.000 → bilhões; ≥ 1.000 → milhões; senão mil; 2 casas; singular se o número arredondado < 2 (`R$ 1,48 bilhão`, `R$ 8,71 bilhões`).
- Erros de estrutura do Excel falham com mensagem clara (classe `DfcError`), nunca com número errado.
- Word: A4 retrato, margens ~2 cm, fonte Times New Roman, sem numeração de página; demonstração e nota em páginas separadas.
- Mensagens de commit terminam com as linhas de atribuição do ambiente (`Co-Authored-By` e `Claude-Session`).
- Branch de trabalho: `claude/epic-hamilton-ttjojf`.

## Review Focus

1. **Ano anterior com valor 0 ou célula vazia** (ex.: `Variação Cambial` 2026 vazio): vira 0; AH (%) mostra `n/d`, nunca `Infinity`/`NaN`. → teste na Task 2 e Task 6.
2. **Arquivo errado** (docx renomeado, relatório de outro tipo, planilha vazia): mensagem `DfcError` legível, app não quebra. → Task 3 e Task 7.
3. **Linha nova de nível 2 que o Tesouro acrescentar**: aparece na demonstração e entra na conferência (aponta divergência se o total não fechar). → Task 4 e Task 5.
4. **Mês que não é fim de trimestre** (`MAI`): cabeçalho "Maio de 2026" em vez de "Nº Trimestre". → Task 2.
5. **Texto da nota editado** sobrevive à troca de aba e é o que vai para o Word; carregar novo arquivo com edições pede confirmação. → Task 8 e Task 10.

---

## File Structure

```
package.json, vitest.config.ts, vite/next/tsconfig/etc.   (base copiada do calendário)
app/layout.tsx, app/globals.css, app/page.tsx              (shell, estado, abas)
components/dfc/Sidebar.tsx        upload + configurações
components/dfc/StatementView.tsx  aba 1 (tabela da DFC)
components/dfc/NoteView.tsx       aba 2 (Tabela 34 + textos editáveis)
components/dfc/CheckView.tsx      aba 3 (conferência)
lib/dfc/types.ts                  tipos e DfcError
lib/dfc/format.ts                 formatação e variação
lib/dfc/period.ts                 rótulos de período
lib/dfc/parse.ts                  Excel → Parsed
lib/dfc/statement.ts              Parsed → Statement (níveis 0–2)
lib/dfc/check.ts                  conferência
lib/dfc/note.ts                   Tabela 34 + rascunhos
lib/dfc/docx.ts                   Word
tests/fixtures/                   xls de set e jun, imagens do modelo
tests/*.test.ts
```

---

### Task 1: Base do projeto, dependências e fixtures

**Files:**
- Create: copiar de `/home/user/calendario-encerramento-comaer` tudo **exceto** `.git`, `README.md`, `app/page.tsx`, `app/JoomlaGuide.tsx`, `lib/calendar.ts`, `lib/search.ts`; criar `vitest.config.ts`, `app/page.tsx` mínimo, `README.md` novo, `tests/fixtures/*`.
- Fixtures: `tests/fixtures/BGU-DFC-Mes09.xls` (de `/root/.claude/uploads/acd164c9-bdba-5a43-81fa-6fb808939c4e/87770946-BGU-DFC-Mes09-Orgao52111-OrgSup-2026.xls`), `BGU-DFC-Mes06.xls` (de `…/a1445866-BGU-DFC-Mes06-Orgao52111-OrgSup-2026.xls`), `modelo-dfc.png` e `modelo-nota.png` (de `/tmp/claude-0/-home-user/acd164c9-bdba-5a43-81fa-6fb808939c4e/images/2.png` e `3.png`; se não existirem mais, pedir ao usuário).

**Interfaces:**
- Produces: script `pnpm test` (Vitest, `tests/**/*.test.ts`, ambiente node); dependências `xlsx`, `docx`, `vitest`.

- [ ] **Step 1:** Copiar a base e as fixtures; `package.json`: `name: "dfc-nota-explicativa"`, adicionar script `"test": "vitest run"`; `vitest.config.ts` com `test.include = ['tests/**/*.test.ts']`.
- [ ] **Step 2:** `pnpm add xlsx docx` e `pnpm add -D vitest`. Para `xlsx`, preferir o tarball oficial `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`; se o host estiver bloqueado, usar `xlsx@0.18.5` do npm. Se `pnpm` rejeitar o `packageManager` da base, ajustar o campo para a versão instalada.
- [ ] **Step 3:** `app/page.tsx` mínimo (cabeçalho SUCONT-2 + selo "DFC · NOTA EXPLICATIVA" reutilizando as classes de `globals.css`). Deve compilar.
- [ ] **Step 4: Verify** — `pnpm test` (sem testes ainda: sair 0 com `--passWithNoTests`), `npx tsc --noEmit` sem erros, `pnpm lint` sem erros novos.
- [ ] **Step 5: Commit** `chore: base do app copiada do calendário, dependências e fixtures`.

---

### Task 2: Formatação, variação e período

**Files:**
- Create: `lib/dfc/types.ts`, `lib/dfc/format.ts`, `lib/dfc/period.ts`
- Test: `tests/format.test.ts`

**Interfaces:**
- Produces (`types.ts`): `class DfcError extends Error`; `type Pair = { cur: number; prev: number }`; `type Meta = { title: string; subtitle: string; orgSuperior: string; year: number; month: number; periodRaw: string; issued: string }`.
- Produces (`format.ts`): `fmtMil(v: number): string` (arredonda meio-para-longe-de-zero, `-` para zero, parênteses para negativo, `.` de milhar); `fmtPct(p: number | null): string` (2 casas, vírgula, parênteses se negativo, `null` → `n/d`); `fmtExtenso(v: number): string` (valor absoluto, em milhares → `R$ …`); `variation(cur: number, prev: number): { ah: number; pct: number | null }`.
- Produces (`period.ts`): `periodLabels(meta: Meta): { dateCur: string; datePrev: string; periodText: string; yearCur: number; yearPrev: number }`.

- [ ] **Step 1: Tests** (`tests/format.test.ts`):
  - `fmtMil(989334.35)==='989.334'`, `fmtMil(-2033805.13)==='(2.033.805)'`, `fmtMil(0)==='-'`, `fmtMil(0.4)==='-'`, `fmtMil(-0.4)==='-'`, `fmtMil(1234567.5)==='1.234.568'`.
  - `fmtPct(-75.09)==='(75,09)'`, `fmtPct(11.19)==='11,19'`, `fmtPct(null)==='n/d'`.
  - `fmtExtenso(1478646)==='R$ 1,48 bilhão'`, `(8709627)==='R$ 8,71 bilhões'`, `(989334)==='R$ 989,33 milhões'`, `(1617)==='R$ 1,62 milhão'`, `(753100)==='R$ 753,10 milhões'`, `(-3681291)==='R$ 3,68 bilhões'`, `(500)==='R$ 500,00 mil'`.
  - `variation(989334.35, 3972236.79)` → `ah ≈ -2982902.44`, `pct` arredondado a 2 casas = `-75.09`; `variation(5, 0).pct === null`.
  - `periodLabels` com `{year:2026, month:9}` → `dateCur '30/09/2026'`, `datePrev '30/09/2025'`, `periodText '3º Trimestre de 2026'`; `month:6` → `'2º Trimestre de 2026'`; `month:5` → `periodText 'Maio de 2026'`; `month:2, year:2028` → `dateCur '29/02/2028'`.
- [ ] **Step 2:** Rodar `pnpm test tests/format.test.ts` — falha (módulos ausentes).
- [ ] **Step 3:** Implementar os três arquivos conforme as assinaturas. `fmtExtenso`: escolher unidade pelo valor absoluto; singular decidido pelo número já arredondado a 2 casas (`< 2`). Último dia do mês via `new Date(year, month, 0).getDate()`.
- [ ] **Step 4:** Rodar de novo — passa.
- [ ] **Step 5: Commit** `feat: formatação pt-BR, variação e rótulos de período`.

---

### Task 3: Leitura do Excel

**Files:**
- Create: `lib/dfc/parse.ts`
- Modify: `lib/dfc/types.ts` (acrescentar `RawRow`, `Parsed`)
- Test: `tests/parse.test.ts`

**Interfaces:**
- Consumes: `DfcError`, `Meta`.
- Produces: `type RawRow = { label: string; level: number; cur: number; prev: number }`; `type Parsed = { meta: Meta; rows: RawRow[] }`; `parseDfc(data: Uint8Array): Parsed`; `normalize(s: string): string` (sem acento, minúsculas, espaços colapsados; exportada, usada por `statement.ts`).

- [ ] **Step 1: Tests** (`tests/parse.test.ts`, lendo as fixtures com `fs.readFileSync`):
  - set/2026: `meta.year===2026`, `meta.month===9`, `meta.periodRaw==='SET (FECHADO)'`, `meta.subtitle` contém `'COMANDO DA AERONAUTICA'`; `rows[0]` = `{label:'FLUXOS DE CAIXA DAS ATIVIDADES OPERACIONAIS', level:0, cur≈989334.35, prev≈3972236.79}`; existe linha `'Pessoal e Demais Despesas'` com `level===2`; existe linha de `level===3` (`'Defesa Nacional'`); `label` sem espaços nas pontas.
  - jun/2026 (tem `Planilha1`, linhas deslocadas): `meta.month===6`; primeira linha de dados é a mesma de operacionais com `cur≈2331692.81`.
  - `'Variação Cambial'` com 2026 vazio em jun/2026 → `cur===0`.
  - Erros: `parseDfc(new Uint8Array([1,2,3]))` lança `DfcError`; planilha sem linha de anos lança `DfcError` com mensagem contendo `'anos'` (montar com `XLSX.utils.aoa_to_sheet` + `XLSX.write`); planilha sem `PERÍODO` lança `DfcError` com `'PERÍODO'`.
- [ ] **Step 2:** Rodar — falha.
- [ ] **Step 3:** Implementar `parseDfc`: `XLSX.read(data,{type:'array'})`; planilha `RelatorioDemonstracoesVariacoes` ou, na falta, a primeira; metadados = linhas cujo rótulo (col. B, normalizado) é `titulo|subtitulo|orgao superior|exercicio|periodo|emissao`, valor = primeira célula não vazia à direita; mês pelas 3 primeiras letras (`JAN…DEZ`); linha de anos = primeira linha com duas células `/^\d{4}$/` → colunas atual/anterior; linhas de dados = linhas seguintes com rótulo não vazio; valor `'-'`/vazio → 0; texto numérico inesperado → `DfcError`. Qualquer falha de `XLSX.read` vira `DfcError('Não consegui ler este arquivo como planilha do Tesouro (.xls/.xlsx).')`.
- [ ] **Step 4:** Rodar — passa.
- [ ] **Step 5: Commit** `feat: leitura do Excel da DFC por rótulo`.

---

### Task 4: Demonstração diagramada (modelo de dados)

**Files:**
- Create: `lib/dfc/statement.ts`
- Test: `tests/statement.test.ts`

**Interfaces:**
- Consumes: `Parsed`, `RawRow`, `Pair`, `normalize`.
- Produces:
  - `type GroupKey = 'op' | 'inv' | 'fin'`
  - `type Item = { label: string; cur: number; prev: number }`
  - `type SubModel = { label: string; total: Pair; items: Item[] }`
  - `type GroupModel = { key: GroupKey; label: string; numeral: 'I'|'II'|'III'; total: Pair; in: SubModel; out: SubModel }`
  - `type Line = { kind: 'group'|'sub'|'item'|'net'|'cashStart'|'cashEnd'; label: string; cur: number; prev: number; numeral?: string }`
  - `type Statement = { lines: Line[]; groups: Record<GroupKey, GroupModel>; net: Pair; cashStart: Pair; cashEnd: Pair }`
  - `buildStatement(p: Parsed): Statement`

- [ ] **Step 1: Tests** (`tests/statement.test.ts`, com a fixture de set/2026 — reproduzem o modelo):
  - Rótulos/ordem das `lines` do modelo: `group` `'FLUXOS DE CAIXA DAS ATIVIDADES OPERACIONAIS'` (numeral `'I'`), `sub` `'Ingressos'`, itens `'Receita Tributária'`…`'Outros Ingressos Operacionais'`, `sub` `'Desembolsos'`, itens `'Pessoal e Demais Despesas'`, `'Juros e Encargos da Dívida'`, `'Transferências Concedidas'`, `'Outros Desembolsos Operacionais'`; depois `'… DE INVESTIMENTO'` (`II`) com subs `'Ingressos de Investimento'`/`'Desembolsos de Investimento'`; financiamento (`III`) com `'Ingressos de Financiamento'`/`'Desembolsos de Financiamento'`; `net` com label `'GERAÇÃO LÍQUIDA DE CAIXA E EQUIVALENTES DE CAIXA'`; `cashStart` `'Caixa e Equivalente de Caixa Inicial'`; `cashEnd` `'Caixa e Equivalente de Caixa Final'`.
  - Nenhuma linha de nível ≥ 3 aparece em `lines` (`'Defesa Nacional'` ausente).
  - Valores arredondados batem com o modelo: `fmtMil(groups.op.total.cur)==='989.334'`, `groups.op.in.total` → `'64.891.798'`, `groups.op.out.total` → `'(63.902.464)'`, `fmtMil(net.cur)==='(1.478.646)'`, `fmtMil(cashEnd.prev)==='16.918.400'`, `fmtMil(groups.inv.out.items[0].cur)==='(1.518.642)'`.
  - **Review Focus 3:** acrescentar a um `Parsed` clonado uma linha nível 2 `'Novo Ingresso'` dentro de `INGRESSOS OPERACIONAIS` → aparece em `groups.op.in.items` e em `lines`.
  - Falta de grupo (`Parsed` sem 'ATIVIDADES DE FINANCIAMENTO') lança `DfcError` citando o grupo.
- [ ] **Step 2:** Rodar — falha.
- [ ] **Step 3:** Implementar: classificar linhas de nível 0 por rótulo normalizado (`atividades operacionais`→op, `investimento`→inv, `financiamento`→fin, `geracao liquida`→net, `caixa… inicial`→cashStart, `caixa… final`→cashEnd); nível 1 por prefixo `ingressos`/`desembolsos`; rótulo de `sub`: `INGRESSOS OPERACIONAIS`→`Ingressos`, `DESEMBOLSOS OPERACIONAIS`→`Desembolsos`, demais em caixa título (preposições `de`/`e` minúsculas); `cashStart`/`cashEnd` em caixa título normalizando para `Caixa e Equivalente de Caixa Inicial|Final`. Itens = linhas nível 2 até a próxima linha nível ≤ 1.
- [ ] **Step 4:** Rodar — passa.
- [ ] **Step 5: Commit** `feat: modelo de dados da demonstração diagramada`.

---

### Task 5: Conferência

**Files:**
- Create: `lib/dfc/check.ts`
- Test: `tests/check.test.ts`

**Interfaces:**
- Consumes: `Parsed`, `Statement`.
- Produces: `const CHECK_TOLERANCE = 0.02`; `type CheckRow = { label: string; excelCur: number; diagCur: number; excelPrev: number; diagPrev: number; ok: boolean; displayDiff: boolean }`; `buildChecks(p: Parsed, s: Statement): CheckRow[]`. `diag*` = valor recalculado somando as linhas exibidas (ou o detalhe de nível 3); `excel*` = total declarado; `ok` = |diag − excel| ≤ `CHECK_TOLERANCE` nos dois anos; `displayDiff` = arredondamentos de tela diferem (informativo).

- [ ] **Step 1: Tests:**
  - Fixture set/2026: `buildChecks(...).every(r => r.ok)` é `true`; há linhas para: cada `Ingressos`/`Desembolsos`/total de atividade (3 grupos), geração líquida (`I+II+III`), caixa final (`inicial + geração`), e para cada item nível 2 com detalhe (ex.: `'Outros Ingressos Operacionais'`, `'Pessoal e Demais Despesas'`).
  - Linha `'Ingressos'` (op): `excelCur ≈ 64891798.23`, `diagCur ≈ 64891798.22` e `ok === true` (diferença 0,01 aceita).
  - **Review Focus 3:** clonar o `Parsed` aumentando em 5.000 o valor de um item nível 2 sem ajustar o total → a linha do total fica `ok === false`.
- [ ] **Step 2:** Rodar — falha.
- [ ] **Step 3:** Implementar `buildChecks` somando `Statement` (itens) e, para itens com filhos nível 3, somando os filhos em `Parsed.rows` (filhos = linhas nível 3 entre o item e a próxima linha nível ≤ 2). `displayDiff` = `Math.round(diag) !== Math.round(excel)` com `ok` verdadeiro.
- [ ] **Step 4:** Rodar — passa.
- [ ] **Step 5: Commit** `feat: conferência dos totais`.

---

### Task 6: Nota Explicativa (Tabela 34 e rascunhos)

**Files:**
- Create: `lib/dfc/note.ts`
- Test: `tests/note.test.ts`

**Interfaces:**
- Consumes: `Parsed`, `Statement`, `GroupModel`, `variation`, `fmtExtenso`, `fmtPct`, `periodLabels`.
- Produces:
  - `type NoteSettings = { unit: string; noteNo: string; tableNo: string; headerLine: string }` (padrão: `{ unit:'COMAER', noteNo:'20', tableNo:'34', headerLine:'' }`; `headerLine` vazio ⇒ montar `Notas Explicativas às Demonstrações Contábeis – {unit} – {periodText} / Subcontabilidade – DIREF / SEFA`).
  - `type Table34Row = { label: string; cur: number; prev: number; ah: number; ahPct: number | null; strong: boolean }`
  - `type NoteSection = { key: 'op'|'inv'|'fin'|'net'; heading: string; text: string }`
  - `type NoteDraft = { heading: string; intro: string; caption: string; dateCur: string; datePrev: string; table: Table34Row[]; sections: NoteSection[]; header: string }`
  - `buildNote(p: Parsed, s: Statement, set: NoteSettings): NoteDraft`
  - `defaultNoteSettings: NoteSettings`

- [ ] **Step 1: Tests** (fixture set/2026; `fmtMil(row.ah)`/`fmtPct(row.ahPct)`):
  - `table` em ordem: `'Atividades Operacionais'` → ah `'(2.982.902)'`, pct `'(75,09)'`; `'Atividades de Investimento'` → `'(753.100)'`, `'(58,80)'`; `'Atividades de Financiamento'` → `'54.712'`, `'11,19'`; `'Resultado Financeiro do Período'` (`strong`) → `'(3.681.291)'`, `'(167,13)'`.
  - `dateCur==='30/09/2026'`, `datePrev==='30/09/2025'`; `caption==='Tabela 34 – Geração Líquida de Caixa e Equivalentes de Caixa – Composição por Atividade'`; `heading==='20. Geração Líquida de Caixa e Equivalente de Caixa'`; `sections[].heading` = `'20.1. Atividades Operacionais'`, `'20.2. Atividades de Investimento'`, `'20.3. Atividades de Financiamento'`, `'20.4. Geração Líquida de Caixa e Equivalentes de Caixa'`.
  - `intro` contém `'geração líquida de caixa negativa de R$ 1,48 bilhão'` e termina com `'conforme demonstrado a seguir:'`; com `noteNo:'21'` os headings viram `21.x`.
  - Seção `op` contém: `'aumento de R$ 8,71 bilhões'`, `'15,50%'`, `'R$ 8,63 bilhões em Outros Ingressos Operacionais'`, `'22,40%'`, `'R$ 11,69 bilhões'`, `'Outros Desembolsos Operacionais'` com `'R$ 10,25 bilhões'`, `'Pessoal e Demais Despesas'` com `'R$ 1,34 bilhão'`, `'redução de 75,09%'`, `'R$ 3,97 bilhões, em 2025, para R$ 989,33 milhões, em 2026'`.
  - Seção `inv` contém `'redução'`, `'34,47%'`, `'R$ 6,39 milhões'`, `'57,47%'`, `'R$ 746,71 milhões'`, `'Aquisição de Ativo Não Circulante'` com `'R$ 543,94 milhões'`, `'Outros Desembolsos de Investimentos'` com `'R$ 201,15 milhões'`, `'R$ 2,03 bilhões'`, `'R$ 1,28 bilhão'`, `'58,80%'`.
  - Seção `fin` contém `'9,95%'`, `'R$ 26,62 milhões'`, `'10,75%'`, `'R$ 81,33 milhões'`, `'Amortização / Refinanciamento da Dívida'`, `'11,19%'`, `'R$ 54,71 milhões'`.
  - Seção `net` contém `'R$ 1,48 bilhão'`, `'R$ 2,20 bilhões'`, `'167,13%'`, `'R$ 3,68 bilhões'`, `'R$ 753,10 milhões'`, `'R$ 54,71 milhões'`.
  - **Review Focus 1:** `Parsed` clonado com o ano anterior zerado em um grupo → `table[...].ahPct === null` e nenhum texto contém `'NaN'`, `'Infinity'` ou `'undefined'`.
  - Mês `MAI` → `header` contém `'Maio de 2026'`; com a fixture de set/2026 contém `'3º Trimestre de 2026'`.
- [ ] **Step 2:** Rodar — falha.
- [ ] **Step 3:** Implementar. Regras do rascunho (um molde para os três grupos, derivado do 20.1 do modelo):
  - Frase A (ingressos): `Os {sub.label do grupo, com "Ingressos Operacionais"/"Ingressos de Investimento"/"Ingressos de Financiamento"} apresentaram {aumento|redução} de {ext(Δ)}, equivalente a {|pct|}% em relação ao mesmo período do exercício anterior` + (se existir item nível 2 com variação no mesmo sentido: `, {impulsionado|motivada}, principalmente, pel{o crescimento|a redução} de {ext(Δitem)} em {item}`) + `.`
  - Frase B (desembolsos; Δ calculada sobre valores absolutos): `{Entretanto|Por outro lado}, os {Desembolsos …} {cresceram|diminuíram} ` + (`em proporção superior` se cresceram mais, em %, que os ingressos aumentaram e ambos aumentaram) + `, com {elevação|redução} de {|pct|}%, correspondente a {ext(|Δ|)}.` + (se há itens: `Esse {acréscimo|decréscimo} se concentrou, sobretudo, em {item1}, que {aumentaram|diminuíram} {ext}, e em {item2}, cujo {crescimento|redução} foi de {ext}.` com até 2 itens de maior |Δ| no sentido da variação total do grupo).
  - Frase C (fechamento): ambos positivos → `Com isso, o resultado das atividades … apresentou {redução|aumento} de {|pct|}%, passando de {ext(prev)}, em {anoPrev}, para {ext(cur)}, em {ano}.`; ambos negativos → `Com isso, o resultado das atividades … ficou negativo em {ext(cur)}, frente ao resultado negativo de {ext(prev)} de {anoPrev}, representando um {aumento|redução} de {|pct|}% nas saídas líquidas de recursos.`; sinais diferentes → `… passando de resultado {positivo|negativo} de {ext(prev)}, em {anoPrev}, para resultado {positivo|negativo} de {ext(cur)}, em {ano}.`
  - `net` (20.4): `A geração líquida de caixa do {unit} foi {positiva|negativa} em {ext(cur)}, em comparação ao resultado {positivo|negativo} de {ext(prev)} registrado no mesmo período de {anoPrev}, representando {uma redução|um aumento} de {|pct|}%, equivalente a {ext(Δ)}.` + frase dos fluxos que mais pesaram (op e inv por |Δ|, citando valores) + (se fin melhorou/piorou em sentido oposto ao total) `Parte dessa {redução|elevação} foi compensada pela {melhoria|piora} de {ext(Δfin)} no fluxo das atividades de financiamento.`
  - `intro`: `A Demonstração dos Fluxos de Caixa apresentou geração líquida de caixa {positiva|negativa} de {ext(net.cur)}, em consonância com o resultado financeiro evidenciado no Balanço Financeiro, conforme demonstrado a seguir:`
  - A fixture é a referência; o texto exato das frases extras pode variar desde que os testes acima passem.
- [ ] **Step 4:** Rodar — passa.
- [ ] **Step 5: Commit** `feat: Tabela 34 e rascunhos da nota explicativa`.

---

### Task 7: Casca da UI, upload e aba Demonstração

**Files:**
- Modify: `app/page.tsx`, `app/globals.css`
- Create: `components/dfc/Sidebar.tsx`, `components/dfc/StatementView.tsx`

**Interfaces:**
- Consumes: `parseDfc`, `buildStatement`, `buildChecks`, `buildNote`, `defaultNoteSettings`, `DfcError`, `fmtMil`.
- Produces: estado em `page.tsx`: `parsed: Parsed|null`, `fileName`, `error`, `busy`, `settings: NoteSettings`, `tab: 'dfc'|'note'|'check'`; `<Sidebar>` props `{ onFile(f: File): void; fileName: string; busy: boolean; error: string; settings: NoteSettings; onSettings(s: NoteSettings): void; onClear(): void }`; `<StatementView statement: Statement; meta: Meta; ne: string>`.

- [ ] **Step 1:** `page.tsx`: layout do calendário (cabeçalho, passos "1 Carregar Excel → 2 Conferir → 3 Exportar Word", `aside` + `article`, barra de abas **Demonstração · Prévia da nota · Conferência**, botões à direita, desabilitados sem arquivo). Upload `.xls`/`.xlsx`, arrastar e soltar, limite 15 MB, erros de `DfcError` no `role="alert"`.
- [ ] **Step 2:** `StatementView`: título "Demonstração dos Fluxos de Caixa", "R$ milhares", cabeçalho azul `NE | ano | ano-1`, linhas conforme `Line.kind` (grupo e sub em negrito, item recuado, faixa azul em `net`, `cashStart`/`cashEnd` em negrito, `NE` na linha `net`), numerais `(I)…(IV = I + II + III)`, rodapé "Fonte: SIAFI". Estilos novos em `globals.css`.
- [ ] **Step 3: Verify (navegador)** — `pnpm dev`, abrir a página com Playwright/Chromium, enviar `tests/fixtures/BGU-DFC-Mes09.xls`, tirar screenshot e comparar com `tests/fixtures/modelo-dfc.png` (números idênticos, níveis, faixas). Enviar um `.docx` qualquer e conferir a mensagem de erro (**Review Focus 2**) sem quebrar a tela.
- [ ] **Step 4:** `npx tsc --noEmit` e `pnpm lint` sem erros.
- [ ] **Step 5: Commit** `feat: upload e aba Demonstração`.

---

### Task 8: Aba Prévia da nota (editável)

**Files:**
- Create: `components/dfc/NoteView.tsx`
- Modify: `app/page.tsx`, `components/dfc/Sidebar.tsx` (campos unidade, nº da nota, nº da tabela, cabeçalho da nota)

**Interfaces:**
- Consumes: `NoteDraft`, `NoteSettings`, `fmtMil`, `fmtPct`.
- Produces: `<NoteView draft: NoteDraft; texts: Record<string,string>; onText(key: string, v: string): void; onRestore(key: string): void>`; `page.tsx` guarda `texts` (chave `'intro'` + `'op'|'inv'|'fin'|'net'`) inicializado com os rascunhos e **editado vs. rascunho** (`dirty`).

- [ ] **Step 1:** `NoteView`: título da nota; parágrafo de abertura editável com aviso fixo "O app não verifica a consonância com o Balanço Financeiro"; legenda, "R$ milhares", Tabela 34 (colunas data atual, data anterior, AH (R$), AH (%); faixa azul na última linha), "Fonte: SIAFI."; subitens 20.1–20.4 com `<textarea>` editável e botão "Restaurar rascunho".
- [ ] **Step 2:** Edições persistem ao trocar de aba. Ao mudar `settings` (nº da nota, unidade), regenerar só os textos **não editados**; ao carregar novo arquivo com textos editados, `window.confirm` antes de sobrescrever (**Review Focus 5**).
- [ ] **Step 3: Verify (navegador)** — com a fixture de set/2026: screenshot comparado a `modelo-nota.png` (Tabela 34 idêntica; textos coerentes); editar um parágrafo, trocar de aba e voltar, texto preservado.
- [ ] **Step 4:** `npx tsc --noEmit` e `pnpm lint`.
- [ ] **Step 5: Commit** `feat: aba Prévia da nota com textos editáveis`.

---

### Task 9: Aba Conferência

**Files:**
- Create: `components/dfc/CheckView.tsx`
- Modify: `app/page.tsx` (selo na aba)

**Interfaces:**
- Consumes: `CheckRow[]`, `fmtMil`.
- Produces: `<CheckView rows: CheckRow[]>`; selo da aba "Conferência" = `OK` ou `n divergências`.

- [ ] **Step 1:** Tabela: item · Excel {ano} · Diagramada {ano} · diferença · status (OK em verde / Divergente em vermelho) para os dois anos; nota informativa nas linhas com `displayDiff` ("diferença de arredondamento na tela"); resumo no topo ("Todos os totais conferem" ou "N divergências").
- [ ] **Step 2: Verify (navegador)** — set/2026: selo `OK`; valores decimais com 2 casas na conferência (não arredondados). Alterar uma fixture em memória (teste manual via arquivo editado em `/tmp`) para provocar divergência e ver o selo vermelho.
- [ ] **Step 3:** `npx tsc --noEmit` e `pnpm lint`.
- [ ] **Step 4: Commit** `feat: aba Conferência dos saldos`.

---

### Task 10: Exportação Word

**Files:**
- Create: `lib/dfc/docx.ts`
- Modify: `app/page.tsx` (botões)
- Test: `tests/docx.test.ts`

**Interfaces:**
- Consumes: `Statement`, `Meta`, `NoteDraft`, `fmtMil`, `fmtPct`, `periodLabels`.
- Produces: `type DocxInput = { parts: 'all'|'dfc'|'note'; meta: Meta; statement: Statement; ne: string; note: NoteDraft; texts: Record<string,string> }`; `buildDocxBytes(i: DocxInput): Promise<Uint8Array>` (usa `Packer.toBuffer`); `buildDocxBlob(i: DocxInput): Promise<Blob>`.

- [ ] **Step 1: Tests** (`tests/docx.test.ts`; abrir o zip com `fflate.unzipSync`, ler `word/document.xml`):
  - `parts:'all'` contém `'Demonstração dos Fluxos de Caixa'`, `'989.334'`, `'(1.478.646)'`, `'Fonte: SIAFI'`, `'Tabela 34'`, `'(3.681.291)'`, `'20.1. Atividades Operacionais'` e o texto de `texts.op` **editado** (usar `'TEXTO EDITADO'` e verificar que está lá, no lugar do rascunho).
  - `parts:'dfc'` não contém `'Tabela 34'`; `parts:'note'` não contém `'989.334'` fora da Tabela 34 (assert: não contém `'Receita de Serviços'`).
  - Documento `all` tem uma quebra de página entre as partes (`w:br w:type="page"` ou `pageBreakBefore`) e `w:pgSz` A4 (`w:w="11906"`, `w:h="16838"`).
- [ ] **Step 2:** Rodar — falha.
- [ ] **Step 3:** Implementar com `docx`: fonte Times New Roman; tabela da DFC com colunas `NE`, ano, ano-1; sombreado azul (cor amostrada de `modelo-dfc.png`) e texto branco no cabeçalho e na linha `net`; recuo por tipo de linha; valores à direita; Tabela 34 com 5 colunas e faixa azul na última linha; textos da nota justificados; cabeçalho da nota (`note.header`) acima do título; nota em nova página. Botões em `page.tsx`: **Baixar Word** (all) e menu/links "Só demonstração", "Só nota" gerando `Demonstracao_DFC_{ano}_{mm}.docx` etc.
- [ ] **Step 4:** Rodar testes — passam.
- [ ] **Step 5: Verify (visual)** — gerar o .docx com a fixture de set/2026 (script em `/tmp` ou teste manual no navegador), converter: `soffice --headless --convert-to pdf --outdir <dir> <arquivo.docx>`, rasterizar (`pdftoppm -r 110 -png`) e comparar com `modelo-dfc.png` e `modelo-nota.png`; corrigir diferenças de cor, recuo, alinhamento e quebras.
- [ ] **Step 6: Commit** `feat: exportação para Word (.docx)`.

---

### Task 11: Fechamento — ponta a ponta, README e envio

**Files:**
- Modify: `README.md`
- Test: executar tudo

- [ ] **Step 1: Teste ponta a ponta no navegador** com `BGU-DFC-Mes06.xls` (jun/2026): três abas preenchidas, "2º Trimestre de 2026", conferência OK, download do Word abre sem erro (converter com `soffice` e verificar que o PDF tem 2 páginas ou mais).
- [ ] **Step 2:** `README.md`: o que o app faz, como usar (3 passos), como rodar (`pnpm install`, `pnpm dev`, `pnpm test`), formato esperado do Excel, observação "a frase sobre o Balanço Financeiro não é verificada pelo app".
- [ ] **Step 3: Verify** — `pnpm test` (todos passam), `npx tsc --noEmit`, `pnpm lint`, build de produção do calendário-padrão (`pnpm build` ou `NITRO_PRESET=vercel vite build --config vite.config.vercel.ts`) sem erros.
- [ ] **Step 4: Commit** `docs: README e verificação final`.
- [ ] **Step 5:** `git push -u origin claude/epic-hamilton-ttjojf` (repetir até 4 vezes com espera se houver erro de rede).
