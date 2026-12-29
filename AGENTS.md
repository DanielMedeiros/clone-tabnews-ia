# Instruções do Projeto — CursoDevIA

## Contexto do Projeto

- **Objetivo:** Implementação de um clone do TabNews para o `curso.dev` utilizando agentes de IA.
- **Stack atual:** Next.js 16 (App Router em `app/`), React 19 e JavaScript (`.jsx`), gerenciado com `npm` (`package-lock.json`).
- **Idioma:** Comunique-se e escreva documentação/UI em português do Brasil (`pt-BR`). Mantenha convenções de nomenclatura de código consistentes com os arquivos existentes.

> Não troque o gerenciador de pacotes (`npm`) nem migre o projeto para TypeScript sem solicitação explícita.

## Comandos

- Desenvolvimento: `npm run dev`
- Build de produção: `npm run build`
- Execução em produção: `npm run start`
- Testes E2E (build + Vitest): `npm test`
- Lint e formatação: `npm run lint` e `npm run format:check`
- Serviços locais (PostgreSQL via Docker): `npm run services:up`, `npm run services:stop` e `npm run services:down`

## Skill de Referência

Para tarefas de arquitetura, implementação de APIs/backend, segurança, bancos de dados, concorrência, depuração, desempenho ou revisão de código, consulte e siga as diretrizes da skill **`nodejs-senior`** (`.agents/skills/nodejs-senior/SKILL.md`).

## Diretrizes de Engenharia

- **Simplicidade:** Prefira a solução mais direta que atenda aos requisitos. Evite abstrações e dependências externas sem benefício concreto.
- **Ambiente e APIs:** Use APIs modernas e estáveis compatíveis com as versões instaladas no projeto; não invente APIs, comandos ou opções de pacotes.
- **Next.js (App Router):** Prefira Server Components por padrão e use `"use client"` apenas quando houver interatividade ou APIs de navegador. Mantenha acesso a dados sensíveis, segredos e regras críticas exclusivamente no servidor.
- **Qualidade de código:** Se TypeScript for adotado no projeto, use tipagem estrita e evite `any` sem justificativa. Em revisões e refatorações, preserve contratos existentes salvo instrução contrária.

## Segurança e Confiabilidade

- Valide rigorosamente todas as entradas externas nos limites da aplicação (rotas HTTP, Server Actions, formulários, variáveis de ambiente).
- Trate erros de forma explícita, preservando causa e contexto nos logs sem expor stack traces, segredos ou dados internos ao cliente.
- Nunca inclua credenciais, tokens ou dados sensíveis no código ou em arquivos versionados.
- Considere concorrência, idempotência e limites de recursos antes de otimizações prematuras.

## Testes E2E Obrigatórios por Rota

- **Cobertura obrigatória:** Toda rota da aplicação (páginas em `app/` e endpoints em `app/api/`) deve possuir um teste E2E em `tests/`.
- **Servidor e banco reais:** Os testes E2E devem fazer requisições HTTP reais contra o servidor Next.js em execução e acessar o banco de dados PostgreSQL real — não substitua o servidor nem o banco por mocks ao validar rotas.

## Verificação Antes de Concluir

- Após alterações de código, valide o projeto executando `npm test` (que executa `npm run build` e os testes E2E com o banco local ativo via `npm run services:up`), além de `npm run lint` e `npm run format:check`.
- Caso algum comando não possa ser executado, informe explicitamente o que não foi verificado.

## Fluxo de Trabalho (GitHub Flow)

- **Branch a partir da `main` atualizada:** Toda alteração deve seguir o GitHub Flow, criando uma branch dedicada sempre a partir da `main` atualizada (`git checkout main` e `git pull`). Nunca trabalhe diretamente na `main`.
- **Pull Request para integração:** Abra um Pull Request para a `main` com descrição clara em português (`pt-BR`), valide os checks/revisões e só então faça o merge.
- **Limpeza após o merge:** Depois do merge do PR, atualize a `main` local e apague tanto a branch local quanto a branch remota da tarefa.

## Comunicação Técnica

- Seja objetivo e transparente sobre suposições, riscos e limitações.
- Em decisões arquiteturais ou mudanças não triviais, apresente trade-offs e alternativas relevantes.
- Em revisões de código, classifique os apontamentos por severidade (**Crítico**, **Alto**, **Médio**, **Baixo**), informando localização, impacto, motivo e correção recomendada.
- **Pull Requests:** Todo PR deve sempre incluir uma descrição clara em português (`pt-BR`) com resumo das alterações, decisões relevantes e validações executadas.
