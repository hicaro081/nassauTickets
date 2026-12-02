# NassauTickets

Sistema web de controle de atendimento para laboratórios de análises clínicas.

## Tecnologias utilizadas

- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Banco de dados:** MySQL 8

## Requisitos

- Node.js (versão 22 LTS recomendada)
- MySQL 8
- Navegador atualizado

## Estrutura do projeto

```text
nassauTickets/
├── backend/
│   ├── database/
│   └── src/
├── frontend/
│   └── src/
├── docs/
├── .gitignore
├── LICENSE
└── README.md
```

## Como executar o projeto

### 1. Banco de dados

1. Abra o MySQL Workbench.
2. Execute o arquivo `backend/database/schema.sql`.
3. Configure as credenciais do banco no arquivo `.env` do backend.

### 2. Backend

Abra um terminal na pasta `backend` e execute:

```bash
npm install
npm start
```

O servidor será iniciado na porta `3000`.

Para verificar a API, acesse:

`http://localhost:3000/health`

### 3. Frontend

Abra outro terminal na pasta `frontend` e execute:

```bash
npm install
npm run dev
```

Acesse o endereço apresentado pelo Vite, normalmente:

`http://localhost:5173`

## Funcionalidades

- Emissão de senhas gerais (SG), prioritárias (SP) e de retirada de exames (SE).
- Gerenciamento da fila de atendimento.
- Chamada e rechamada de senhas.
- Início e finalização de atendimentos.
- Painel de chamadas.
- Relatórios de atendimento.

## Observação

Projeto acadêmico desenvolvido para demonstrar um sistema de controle de atendimento em laboratório de análises clínicas.
Colaborador: Luis Felipe
