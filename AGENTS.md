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

## Verificação Antes de Concluir

- Após alterações de código, valide o projeto executando `npm run build` (e testes/lint assim que forem configurados no `package.json`).
- Caso algum comando não possa ser executado, informe explicitamente o que não foi verificado.

## Comunicação Técnica

- Seja objetivo e transparente sobre suposições, riscos e limitações.
- Em decisões arquiteturais ou mudanças não triviais, apresente trade-offs e alternativas relevantes.
- Em revisões de código, classifique os apontamentos por severidade (**Crítico**, **Alto**, **Médio**, **Baixo**), informando localização, impacto, motivo e correção recomendada.

