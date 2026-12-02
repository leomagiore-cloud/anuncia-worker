// Atualização remota: verifica novas versões no GitHub Releases e instala dentro do app.
const atualizacaoManualNoMac = process.platform === 'darwin';
const autoUpdater = atualizacaoManualNoMac
  ? null
  : require('electron-updater').autoUpdater;

function criarAtualizador({ app, log, enviar, antesDeInstalar }) {
  const atualizacaoManual = atualizacaoManualNoMac;
  let estado = {
    estado: 'nenhuma',
    versaoAtual: app.getVersion(),
    manual: atualizacaoManual,
  };
  let obrigatoria = false;
  let ultimaVersao = '';
  let verificando = false;
  let baixando = false;

  const definir = (patch) => {
    estado = { versaoAtual: app.getVersion(), obrigatoria, ...patch };
    enviar(estado);
  };

  async function verificarVersaoManual() {
    const response = await fetch(
      'https://api.github.com/repos/leomagiore-cloud/anuncia-worker/releases/latest',
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'AnuncIA-Worker',
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      throw new Error(`GitHub respondeu HTTP ${response.status}`);
    }

    const release = await response.json();
    const tag = release?.tag_name;
    const versao = typeof tag === 'string' ? tag.replace(/^v/, '') : '';

    if (!/^\d+\.\d+\.\d+$/.test(versao)) {
      throw new Error('A versão publicada do Worker está em formato inválido');
    }

    ultimaVersao = versao;
    const atual = app.getVersion().split('.').map(Number);
    const publicada = versao.split('.').map(Number);
    const diferenca = publicada.findIndex(
      (parte, indice) => parte !== atual[indice]
    );
    const temAtualizacao =
      diferenca !== -1 && publicada[diferenca] > atual[diferenca];

    definir({
      estado: temAtualizacao ? 'disponivel' : 'atualizado',
      versao: temAtualizacao ? versao : undefined,
      manual: true,
    });
  }

  if (autoUpdater) {
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = false;
    autoUpdater.logger = null;

    autoUpdater.on('checking-for-update', () =>
      definir({ estado: 'verificando' })
    );
    autoUpdater.on('update-available', (info) => {
      ultimaVersao = info.version;
      definir({ estado: 'disponivel', versao: info.version });
      log('info', `Nova versão disponível: ${info.version}.`);
      if (obrigatoria) baixar();
    });
    autoUpdater.on('update-not-available', () =>
      definir({ estado: 'atualizado' })
    );
    autoUpdater.on('download-progress', (p) =>
      definir({
        estado: 'baixando',
        versao: ultimaVersao,
        percent: Math.round(p.percent),
      })
    );
    autoUpdater.on('update-downloaded', (info) => {
      baixando = false;
      definir({ estado: 'pronta', versao: info.version });
      log('info', `Atualização ${info.version} baixada e pronta para instalar.`);
      if (obrigatoria) instalar();
    });
    autoUpdater.on('error', (error) => {
      baixando = false;
      log('warn', `Atualização: ${error?.message || error}`);
      definir({ estado: 'erro', versao: ultimaVersao });
    });
  }

  async function verificar() {
    if (!app.isPackaged || verificando) return;
    verificando = true;
    if (atualizacaoManual) definir({ estado: 'verificando', manual: true });
    try {
      if (atualizacaoManual) {
        await verificarVersaoManual();
      } else {
        await autoUpdater.checkForUpdates();
      }
    } catch (error) {
      log('warn', `Não foi possível verificar atualizações: ${error.message}`);
      definir({
        estado: 'erro',
        versao: ultimaVersao,
        manual: atualizacaoManual,
      });
    } finally {
      verificando = false;
    }
  }
  function baixar() {
    if (atualizacaoManual) return;
    if (baixando) return;
    baixando = true;
    autoUpdater.downloadUpdate().catch((error) => {
      baixando = false;
      log('warn', `Falha ao baixar a atualização: ${error.message}`);
      definir({ estado: 'erro', versao: ultimaVersao });
    });
  }
  function instalar() {
    if (atualizacaoManual) return;
    log('info', 'Reiniciando para instalar a atualização...');
    antesDeInstalar();
    autoUpdater.quitAndInstall(true, true);
  }
  function exigir() { obrigatoria = true; verificar(); }
  function iniciarAgenda() {
    setTimeout(verificar, 15000);
    setInterval(verificar, 4 * 60 * 60 * 1000);
  }

  return { verificar, baixar, instalar, exigir, iniciarAgenda, estado: () => estado };
}

module.exports = { criarAtualizador };
