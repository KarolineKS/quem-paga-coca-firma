# Quem Paga Coca Coinpel 

Sistema para gerenciar quem paga a coca no serviço, considerando os dias de home office.

## Funcionalidades

- ✅ Cadastro de pessoas
- ✅ Gerenciamento de dias de home office
- ✅ Cálculo automático de quem deve pagar a coca baseado na presença
- ✅ Interface moderna e responsiva
- ✅ Visualização por mês/ano

## Pré-requisitos

- Node.js 18+ instalado
- Conta no Neon (PostgreSQL) ou outro banco PostgreSQL
- Variável de ambiente `DATABASE_URL` configurada

## Instalação

1. Instale as dependências:
```bash
npm install
```

2. Configure a variável de ambiente:
```bash
# Crie um arquivo .env na raiz do projeto
DATABASE_URL=your_neon_database_url_here
```

3. Execute o projeto:
```bash
npm run dev
```

4. Acesse no navegador:
```
http://localhost:3000
```

## 🗄️ Estrutura do Banco de Dados

O sistema cria automaticamente as seguintes tabelas:

- **pessoas**: Armazena as pessoas cadastradas
- **dias_home_office**: Armazena os dias de home office de cada pessoa

## 📝 Como Usar

1. **Cadastrar Pessoas**: Vá na aba "Pessoas" e cadastre as pessoas do serviço
2. **Registrar Home Office**: Na aba "Home Office", selecione a pessoa e a data
3. **Ver Quem Paga**: Na aba "Quem Paga", visualize automaticamente quem deve pagar a coca no mês selecionado

## 🎯 Lógica de Cálculo

- O sistema calcula os dias úteis do mês (excluindo finais de semana)
- Subtrai os dias de home office de cada pessoa
- Quem tem 50% ou mais de presença deve pagar a coca

## Tecnologias

- Next.js 14
- TypeScript
- Tailwind CSS
- Neon Database (PostgreSQL)
- Prisma ORM
- date-fns
- Lucide React (ícones)

## Deploy na Vercel

### Passo 1: Preparar o Banco de Dados

1. Crie um banco de dados no [Neon](https://neon.tech)
2. Copie a connection string do banco

### Passo 2: Configurar na Vercel

1. Faça push do código para um repositório Git (GitHub, GitLab, etc)
2. Importe o projeto na [Vercel](https://vercel.com)
3. Configure a variável de ambiente:
   - `DATABASE_URL`: sua connection string do Neon

### Passo 3: Deploy

A Vercel irá automaticamente:
- Instalar as dependências
- Gerar o Prisma Client
- Executar as migrations
- Fazer o build do Next.js

### Comandos Importantes

```bash
# Gerar Prisma Client localmente
npm run db:generate

# Aplicar migrations em produção
npm run db:deploy
```

### Troubleshooting

Se houver problemas no build:
1. Verifique se a `DATABASE_URL` está correta
2. Certifique-se de que o banco está acessível
3. Verifique os logs de build na Vercel

