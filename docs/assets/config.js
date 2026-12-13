/*
 * Configuração do canal. Este é o ÚNICO arquivo que precisa ser editado
 * na instalação ou na migração para o SIMEPE / escritório de advocacia.
 */
window.CANAL_CONFIG = {
  // URL do App da Web do Google Apps Script (termina em /exec).
  // Vazio = modo demonstração: os textos são gerados, mas nada é enviado.
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbw2fuFqD30tHdoLERMnhWre31qxX3e7X1bB060yQNWx55BEmrcVK5h9rJM1P_ZEoyrhLw/exec",

  // Nome exibido no topo das páginas (sem marca de cooperativa).
  NOME_CANAL: "Canal de Proteção à Autonomia Médica",

  // Quem opera o canal (aparece no aviso de privacidade). Ajuste na migração.
  CONTROLADOR: "Equipe responsável pelo canal (a definir: SIMEPE ou escritório de advocacia)",

  // Contatos opcionais do canal. Deixe vazio para esconder.
  EMAIL_CANAL: "",
  WHATSAPP_CANAL: "", // apenas números, com DDI e DDD. Ex.: "5581999999999"

  // Padrões para os textos gerados.
  CIDADE_PADRAO: "Recife",
  UF_CRM_PADRAO: "PE",
  CONSELHO_REGIONAL: "Conselho Regional de Medicina do Estado de Pernambuco – Cremepe",

  // Sugestões de hospital (a pessoa também pode digitar outro).
  HOSPITAIS: [
    "Hospital Esperança Recife",
    "Hospital Esperança Olinda",
    "Hospital São Marcos",
    "Hospital Memorial São José",
    "Hospital Memorial Star"
  ],

  SETORES: [
    "Centro cirúrgico",
    "Sala de recuperação pós-anestésica (SRPA)",
    "Centro obstétrico",
    "Hemodinâmica",
    "Imagem / endoscopia",
    "Emergência",
    "UTI",
    "Enfermaria",
    "Outro"
  ],

  MAX_FOTOS: 4
};
