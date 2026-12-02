# Do código ao instalador do cliente

## 1. Painel (projeto Next.js/Vercel) — obrigatório antes de distribuir
O `painel.zip` atualizado acompanha este projeto. Resumo do que mudou:
- `lib/worker-auth.ts`: `authenticateWorker` valida o token de sessão do usuário e busca o tenant em `profiles`; `checkWorkerTenant` recusa (403) qualquer `tenantId` que não seja o do dono do token.
- Novas rotas `app/api/worker/auth/login` e `auth/refresh` (login com a conta do painel; exigem e-mail confirmado, identificação preenchida e termo vigente aceito).
- As rotas `credentials`, `jobs`, `results`, `commands`, `logs` e `tenants` deixaram de usar o `WORKER_API_TOKEN`.
- Depois do deploy, **apague o `WORKER_API_TOKEN` da Vercel**: ele já circulou em `.env` locais e não é mais usado.
- Instaladores antigos (2.0, com token no `.env`) deixam de funcionar; todo cliente de teste precisa instalar a 2.1.

## 2. Gerar o instalador (no Windows)
```
npm install
npm run build-win
```
Saída: `dist/AnuncIA-Worker-Setup-<versão>.exe` conforme a versão atual do `package.json` (instalador NSIS, atalhos na área de trabalho e Menu Iniciar, inicia com o Windows).

## 3. Testar antes de liberar
- PC limpo (ou VM) sem Node: instalar, entrar com uma conta de teste, "Conectar Facebook", "Publicar agora".
- Duas contas de empresas diferentes: conferir que cada uma só vê as próprias contas/imóveis.
- Desligar a internet, reiniciar o app: deve mostrar "Reconectando..." e voltar sozinho.
- Senha errada, e-mail não confirmado e "Sair da conta".
- "Abrir painel" abre o painel AnuncIA no navegador padrão; imóveis, templates, contas e agenda são gerenciados no painel web.

## 4. Distribuição
- O `.exe` não contém segredos, então pode ficar em GitHub Releases ou num botão "Baixar para Windows" no painel.
- Sem assinatura digital, o Windows SmartScreen mostra "Windows protegeu seu PC". Para eliminar o aviso é preciso certificado de code signing (EV ou Azure Trusted Signing) configurado no electron-builder.
- O `electron-updater` verifica atualizações ao abrir e a cada quatro horas; o usuário também pode clicar em **Verificar atualização** para consultar imediatamente.


## Publicar uma nova versão (atualização remota)
1. Aumente a `version` no `package.json` (por exemplo, 2.3.2 → 2.3.3).
2. Crie um token no GitHub (Settings → Developer settings → Personal access tokens, com permissão de escrever em *Contents* do repositório `anuncia-worker`).
3. No PowerShell: `$env:GH_TOKEN="seu_token"` e depois `npm run release`.
4. O comando gera o instalador e publica um Release no GitHub com `AnuncIA-Worker-Setup.exe`, `latest.yml` e o `.blockmap`.
5. Quem já tem o app pode clicar em **Verificar atualização**. Se houver versão nova, o app mostra **Atualizar para versão X**, baixa a atualização e permite reiniciar para instalar. A verificação automática continua ao abrir e a cada quatro horas.

Link direto de download (sempre a última versão), usado na página **Baixar app** do painel:
`https://github.com/leomagiore-cloud/anuncia-worker/releases/latest/download/AnuncIA-Worker-Setup.exe`

Observações:
- Quem tem uma versão anterior sem `electron-updater` precisa instalar a versão atual manualmente uma vez.
- O repositório precisa ser público para o app baixar atualizações sem token.
- Para forçar todos a atualizarem (ex.: ameaça ou bug grave), use "Versão mínima obrigatória" na aba Admin do painel.
