/**
 * Canal de Proteção à Autonomia Médica — backend (Google Apps Script)
 *
 * Instalação: veja README.md. Resumo:
 *  1. Crie um projeto em script.google.com e cole este arquivo e o appsscript.json.
 *  2. Execute a função setup() uma vez e autorize.
 *  3. Implantar > Nova implantação > App da Web (Executar como: Eu; Acesso: Qualquer pessoa).
 *  4. Copie a URL /exec para docs/assets/config.js (APPS_SCRIPT_URL).
 *  5. A chave do painel aparece no registro de execução do setup().
 */

var VERSAO = 1;
var ABA = 'Registros';
var COLUNAS = [
  'Recebido em', 'Protocolo', 'Data do fato', 'Hora', 'Hospital', 'Setor',
  'Tipos', 'Outro tipo', 'Descrição', 'Risco ao paciente', 'Envolvidos', 'Testemunhas',
  'Função de quem relata', 'Identificado', 'Nome', 'Registro profissional', 'Contato',
  'Fotos', 'Status', 'Notas internas'
];
var STATUS_VALIDOS = ['Novo', 'Em análise', 'Orientado', 'Encaminhado', 'Arquivado'];
var LIMITES = {
  texto: 400, descricao: 4000, fotos: 4, fotoBytes: 3 * 1024 * 1024,
  envioPorMinuto: 30, falhasChave: 20
};

// ------------------------------------------------------------------ setup

function setup() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SHEET_ID');
  var ss;
  if (ssId) {
    ss = SpreadsheetApp.openById(ssId);
  } else {
    ss = SpreadsheetApp.create('Canal Autonomia Médica - Registros');
    props.setProperty('SHEET_ID', ss.getId());
  }
  var sh = ss.getSheetByName(ABA) || ss.getSheets()[0].setName(ABA);
  if (sh.getLastRow() === 0) {
    sh.appendRow(COLUNAS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLUNAS.length).setFontWeight('bold').setBackground('#0E4D64').setFontColor('#FFFFFF');
    sh.setColumnWidth(9, 420);
    var regra = SpreadsheetApp.newDataValidation().requireValueInList(STATUS_VALIDOS, true).build();
    sh.getRange(2, COLUNAS.indexOf('Status') + 1, 5000, 1).setDataValidation(regra);
  }

  if (!props.getProperty('FOLDER_ID')) {
    var pasta = DriveApp.createFolder('Canal Autonomia Médica - Evidências (sigiloso)');
    props.setProperty('FOLDER_ID', pasta.getId());
  }
  if (!props.getProperty('PAINEL_KEY')) {
    props.setProperty('PAINEL_KEY', gerarChave_());
  }

  Logger.log('Planilha: ' + ss.getUrl());
  Logger.log('Pasta de evidências: ' + DriveApp.getFolderById(props.getProperty('FOLDER_ID')).getUrl());
  Logger.log('Chave do painel: ' + props.getProperty('PAINEL_KEY'));
}

/** Gera uma nova chave do painel (use se a chave vazar ou ao trocar a equipe). */
function trocarChavePainel() {
  var k = gerarChave_();
  PropertiesService.getScriptProperties().setProperty('PAINEL_KEY', k);
  Logger.log('Nova chave do painel: ' + k);
}

function gerarChave_() {
  var s = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, 32);
}

// ------------------------------------------------------------------ HTTP

function doGet() {
  return json_({ ok: true, servico: 'canal-autonomia-medica', versao: VERSAO });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    switch (body.action) {
      case 'registrar': return json_(registrar_(body));
      case 'painel':    return json_(painel_(body));
      case 'status':    return json_(atualizarStatus_(body));
      default:          return json_({ ok: false, erro: 'Ação inválida.' });
    }
  } catch (err) {
    console.error(err);
    return json_({ ok: false, erro: 'Erro ao processar o envio. Tente novamente.' });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ------------------------------------------------------------------ registrar

function registrar_(b) {
  // campo-isca: robôs preenchem, pessoas não veem
  if (b.website) return { ok: true, protocolo: 'OK' };
  if (!limiteOk_('rl_envio', LIMITES.envioPorMinuto, 60)) {
    return { ok: false, erro: 'Muitos envios neste minuto. Aguarde um pouco e tente de novo.' };
  }

  var r = {
    dataFato: limpar_(b.dataFato, 10),
    hora: limpar_(b.hora, 5),
    hospital: limpar_(b.hospital, 160),
    setor: limpar_(b.setor, 80),
    tipos: (Array.isArray(b.tipos) ? b.tipos : []).slice(0, 12).map(function (t) { return limpar_(t, 80); }).join('; '),
    outroTipo: limpar_(b.outroTipo, 160),
    descricao: limpar_(b.descricao, LIMITES.descricao),
    risco: ({ sim: 'Sim', nao: 'Não', nao_sei: 'Não sei' })[b.risco] || 'Não sei',
    envolvidos: limpar_(b.envolvidos, LIMITES.texto),
    testemunhas: limpar_(b.testemunhas, LIMITES.texto),
    papel: limpar_(b.papel, 60),
    identificado: b.identificado === true
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.dataFato) || !r.hospital || !r.tipos || r.descricao.length < 20) {
    return { ok: false, erro: 'Dados obrigatórios ausentes.' };
  }
  // Minimização: identidade só é gravada quando a pessoa escolheu se identificar.
  r.nome = r.identificado ? limpar_(b.nome, 160) : '';
  r.registro = r.identificado ? limpar_(b.registro, 60) : '';
  r.contato = r.identificado ? limpar_(b.contato, 160) : '';

  var protocolo = gerarProtocolo_();
  var links = salvarFotos_(protocolo, b.fotos);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = aba_();
    sh.appendRow([
      new Date(), protocolo, r.dataFato, r.hora, r.hospital, r.setor,
      r.tipos, r.outroTipo, r.descricao, r.risco, r.envolvidos, r.testemunhas,
      r.papel, r.identificado ? 'Sim' : 'Não', r.nome, r.registro, r.contato,
      links.join('\n'), 'Novo', ''
    ].map(seguro_));
  } finally {
    lock.releaseLock();
  }
  return { ok: true, protocolo: protocolo };
}

function salvarFotos_(protocolo, fotos) {
  if (!Array.isArray(fotos) || !fotos.length) return [];
  var pasta = DriveApp.getFolderById(prop_('FOLDER_ID'));
  var links = [];
  fotos.slice(0, LIMITES.fotos).forEach(function (f, i) {
    if (!f || typeof f.dados !== 'string') return;
    var bytes = Utilities.base64Decode(f.dados);
    if (bytes.length > LIMITES.fotoBytes) return;
    // só aceita JPEG (o formulário converte tudo para JPEG no aparelho)
    if (!(bytes[0] === -1 && bytes[1] === -40)) return; // 0xFF 0xD8
    var blob = Utilities.newBlob(bytes, 'image/jpeg', protocolo + '_' + (i + 1) + '.jpg');
    var arq = pasta.createFile(blob);
    links.push(arq.getUrl());
  });
  return links;
}

function gerarProtocolo_() {
  var data = Utilities.formatDate(new Date(), 'America/Recife', 'yyMMdd');
  var alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var sufixo = '';
  for (var i = 0; i < 5; i++) sufixo += alfabeto.charAt(Math.floor(Math.random() * alfabeto.length));
  return 'CA-' + data + '-' + sufixo;
}

// ------------------------------------------------------------------ painel

function painel_(b) {
  if (!chaveOk_(b.chave)) return { ok: false, erro: 'Chave inválida.' };
  var sh = aba_();
  var n = sh.getLastRow() - 1;
  if (n <= 0) return { ok: true, registros: [] };
  var inicio = Math.max(2, sh.getLastRow() - 1999); // últimos 2000
  var valores = sh.getRange(inicio, 1, sh.getLastRow() - inicio + 1, COLUNAS.length).getValues();
  var tz = 'America/Recife';
  var registros = valores.map(function (v) {
    return {
      recebidoEm: v[0] instanceof Date ? Utilities.formatDate(v[0], tz, "yyyy-MM-dd'T'HH:mm") : String(v[0]),
      protocolo: v[1],
      dataFato: v[2] instanceof Date ? Utilities.formatDate(v[2], tz, 'yyyy-MM-dd') : String(v[2]),
      hora: v[3] instanceof Date ? Utilities.formatDate(v[3], tz, 'HH:mm') : String(v[3]),
      hospital: v[4], setor: v[5], tipos: String(v[6]).split('; ').filter(String), outroTipo: v[7],
      descricao: v[8], risco: v[9], envolvidos: v[10], testemunhas: v[11], papel: v[12],
      identificado: v[13] === 'Sim', nome: v[14], registro: v[15], contato: v[16],
      fotos: String(v[17]).split('\n').filter(String), status: v[18] || 'Novo', notas: v[19]
    };
  });
  return { ok: true, registros: registros, status: STATUS_VALIDOS };
}

function atualizarStatus_(b) {
  if (!chaveOk_(b.chave)) return { ok: false, erro: 'Chave inválida.' };
  if (STATUS_VALIDOS.indexOf(b.status) < 0) return { ok: false, erro: 'Status inválido.' };
  var sh = aba_();
  var achado = sh.getRange(2, 2, Math.max(1, sh.getLastRow() - 1), 1)
    .createTextFinder(String(b.protocolo || '')).matchEntireCell(true).findNext();
  if (!achado) return { ok: false, erro: 'Protocolo não encontrado.' };
  sh.getRange(achado.getRow(), COLUNAS.indexOf('Status') + 1).setValue(b.status);
  return { ok: true };
}

// ------------------------------------------------------------------ utilidades

function aba_() {
  return SpreadsheetApp.openById(prop_('SHEET_ID')).getSheetByName(ABA);
}

function prop_(k) {
  var v = PropertiesService.getScriptProperties().getProperty(k);
  if (!v) throw new Error('Execute setup() primeiro (falta ' + k + ').');
  return v;
}

function chaveOk_(chave) {
  if (!limiteOk_('rl_chave_falha', LIMITES.falhasChave, 600, true)) return false;
  var ok = typeof chave === 'string' && chave.length >= 16 && chave === prop_('PAINEL_KEY');
  if (!ok) limiteOk_('rl_chave_falha', LIMITES.falhasChave, 600);
  return ok;
}

/** Contador simples em cache. somenteLer=true apenas verifica, sem incrementar. */
function limiteOk_(nome, max, segundos, somenteLer) {
  var c = CacheService.getScriptCache();
  var atual = Number(c.get(nome) || 0);
  if (atual >= max) return false;
  if (!somenteLer) c.put(nome, String(atual + 1), segundos);
  return true;
}

function limpar_(v, max) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

/** Evita injeção de fórmulas na planilha. */
function seguro_(v) {
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(v)) return "'" + v;
  return v;
}

// ------------------------------------------------------------------ manutenção (opcional)

/**
 * Remove fotos com mais de N dias (padrão 730) cujo registro está "Arquivado".
 * Pode ser agendada em Acionadores > Adicionar acionador > baseado no tempo (mensal).
 */
function limparFotosArquivadas(dias) {
  dias = dias || 730;
  var limite = new Date(Date.now() - dias * 86400000);
  var sh = aba_();
  var dados = sh.getDataRange().getValues();
  var colFotos = COLUNAS.indexOf('Fotos'), colStatus = COLUNAS.indexOf('Status');
  for (var i = 1; i < dados.length; i++) {
    if (dados[i][colStatus] !== 'Arquivado' || !(dados[i][0] < limite) || !dados[i][colFotos]) continue;
    String(dados[i][colFotos]).split('\n').forEach(function (url) {
      var m = url.match(/[-\w]{25,}/);
      if (m) { try { DriveApp.getFileById(m[0]).setTrashed(true); } catch (e) {} }
    });
    sh.getRange(i + 1, colFotos + 1).setValue('(fotos eliminadas em ' + Utilities.formatDate(new Date(), 'America/Recife', 'dd/MM/yyyy') + ')');
  }
}
