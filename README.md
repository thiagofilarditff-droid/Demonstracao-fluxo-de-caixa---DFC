# DFC e Nota Explicativa — SUCONT-2

App que lê o Excel da **Demonstração dos Fluxos de Caixa** (relatório do Tesouro, `BGU-DFC-…xls`), diagrama a demonstração no padrão do modelo, gera a prévia editável da **Nota Explicativa 20** (Tabela 34 e textos de variação), confere os totais e exporta tudo em **Word (.docx)**.

Tudo é processado no navegador; o arquivo não é enviado a nenhum servidor.

## Como usar

1. **Carregar Excel** — `.xls` ou `.xlsx` do relatório "Demonstrações dos Fluxos de Caixa" (valores em milhares).
2. **Conferir** — três abas:
   - **Demonstração:** a DFC diagramada (níveis 0–2 do relatório).
   - **Prévia da nota:** Tabela 34 e textos 20.1 a 20.4, todos editáveis ("Restaurar rascunho" volta ao texto automático). Ajuste unidade, número da nota e da tabela na barra lateral.
   - **Conferência:** recalcula cada total pela soma das linhas e compara com o Excel (tolerância 0,02). O selo da aba mostra `OK` ou o número de divergências.
3. **Exportar Word** — "Baixar Word" (demonstração + nota em páginas separadas), "Só demonstração" ou "Só nota".

## Observações

- A frase "em consonância com o resultado financeiro evidenciado no Balanço Financeiro" **não é verificada pelo app** (ele não recebe o Balanço Financeiro). Revise antes de usar.
- O texto automático descreve apenas variações numéricas (maiores contribuições por linha); causas devem ser acrescentadas pelo contador.
- As colunas e linhas do Excel são localizadas pelos rótulos do relatório; se a estrutura mudar muito, o app mostra uma mensagem de erro em vez de gerar números errados.

## Desenvolvimento

```bash
pnpm install
pnpm dev      # http://127.0.0.1:5173
pnpm test     # testes (Vitest) com o Excel de set/2026 como referência do modelo
```

Documentos de projeto: `docs/superpowers/specs/` (design) e `docs/superpowers/plans/` (plano). Os arquivos `tests/fixtures/BGU-DFC-Mes*.xls` são relatórios públicos do Tesouro usados nos testes; `modelo-*.png` são as imagens de referência do layout.

Base técnica: a mesma do app Calendário SUCONT-2 (Vinext/Next + React + Tailwind), com `xlsx` (leitura do Excel) e `docx` (geração do Word).
