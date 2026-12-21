# Publicar o Dom de Viver na Vercel (via GitHub)

O site continua usando o Lovable Cloud para o banco de dados, as contas, os pedidos e as fotos.
A Vercel passa a hospedar apenas as páginas do site.

## 1. Enviar o código para o GitHub

1. No Lovable, abra o projeto e clique em **+** (ao lado da caixa de mensagens) → **Project** → **GitHub**
   (ou **Project settings → Git**).
2. Clique em **Connect** e autorize a sua conta do GitHub.
3. O Lovable cria um repositório **privado** novo e envia todo o código para o ramo `main`.
   A partir daí, cada alteração feita no Lovable vai sozinha para o GitHub.

> Não é preciso baixar nem subir arquivos à mão.

## 2. Importar na Vercel

1. Em <https://vercel.com>, clique em **Add New → Project** e escolha o repositório criado.
2. Em **Build & Output Settings**:
   - **Build Command:** `npm run build`
   - **Output Directory:** deixe em branco
   - **Install Command:** deixe o padrão
3. Em **Settings → General → Node.js Version**, escolha **22.x**.

A Vercel é reconhecida automaticamente na hora de montar o site; não é preciso criar `vercel.json`.

## 3. Variáveis de ambiente (Settings → Environment Variables)

Copie os valores do arquivo `.env` deste repositório (são chaves públicas):

| Nome na Vercel | De onde copiar no `.env` |
| --- | --- |
| `VITE_SUPABASE_URL` | `VITE_SUPABASE_URL` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `VITE_SUPABASE_PROJECT_ID` | `VITE_SUPABASE_PROJECT_ID` |
| `SUPABASE_URL` | mesmo valor de `VITE_SUPABASE_URL` |
| `SUPABASE_PUBLISHABLE_KEY` | mesmo valor de `VITE_SUPABASE_PUBLISHABLE_KEY` |

Marque as três opções (Production, Preview e Development) e clique em **Deploy**.

## 4. Pontos de atenção antes de divulgar o endereço da Vercel

- **Fotos das peças.** Hoje as fotos são liberadas por uma chave reservada que só existe dentro do
  Lovable e não pode ser copiada para a Vercel. Sem uma adaptação do site, as vitrines na Vercel
  não carregam. Peça ao Lovable para "adaptar as fotos para a Vercel" antes de divulgar.
- **Login.** O endereço da Vercel precisa estar autorizado para o login por e-mail (link de
  confirmação e de nova senha) e pelo Google. Teste criar conta, entrar e redefinir a senha
  no endereço novo.
- **Banco de dados.** Mudanças no banco continuam sendo feitas pelo Lovable; a Vercel não as aplica.

## 5. Conferência depois de publicar

1. Abrir a página inicial e uma categoria: as fotos aparecem?
2. Abrir uma peça e adicionar à sacola (com login).
3. Confirmar um pedido de teste e ver o QR Code Pix em **Minha conta**.
4. Entrar no painel com a conta de administradora e cadastrar uma peça com foto.
