/*
 * Catálogo de irregularidades e gerador dos textos sugestivos.
 * Tudo roda no aparelho de quem relata: os textos (com nome e registro)
 * não precisam sair do celular para serem gerados.
 *
 * Fundamentos conferidos em 13/12/2026:
 *  - Código de Ética Médica (CEM), Resolução CFM nº 2.217/2018
 *  - Resolução CFM nº 2.174/2017 (prática do ato anestésico)
 *  - Resolução CFM nº 2.152/2016 (Comissões de Ética Médica)
 *  - Resolução CFM nº 2.306/2022 (Código de Processo Ético-Profissional)
 *  - RDC Anvisa nº 36/2013 (Núcleo de Segurança do Paciente)
 * Recomenda-se revisão jurídica antes da divulgação.
 */
(function () {
  "use strict";

  const CEM = "Código de Ética Médica (Resolução CFM nº 2.217/2018)";
  const RES_ANEST = "Resolução CFM nº 2.174/2017";

  const TIPOS = [
    {
      id: "anestesia_simultanea",
      label: "Anestesias simultâneas",
      help: "Um mesmo anestesista conduzindo anestesias em pacientes distintos ao mesmo tempo.",
      resumo: "realização de anestesias simultâneas, em pacientes distintos, pelo mesmo profissional",
      fundamentos: [
        `${RES_ANEST}, art. 1º, inciso IV, que veda a realização de anestesias simultâneas em pacientes distintos pelo mesmo profissional ao mesmo tempo`,
        `${RES_ANEST}, art. 1º, inciso II, que determina a permanência do anestesista dentro da sala do procedimento, em vigilância permanente, até o término do ato anestésico`
      ],
      paciente: true
    },
    {
      id: "ausencia_sala",
      label: "Anestesista ausente da sala durante o procedimento",
      help: "Paciente anestesiado sem o anestesista presente em sala.",
      resumo: "ausência do médico anestesista da sala durante o ato anestésico",
      fundamentos: [
        `${RES_ANEST}, art. 1º, inciso II, que determina a permanência do anestesista dentro da sala do procedimento, em vigilância permanente, até o término do ato anestésico`
      ],
      paciente: true
    },
    {
      id: "sem_avaliacao",
      label: "Procedimento eletivo sem avaliação pré-anestésica",
      help: "Pressão para iniciar anestesia eletiva sem conhecer previamente as condições do paciente.",
      resumo: "início de anestesia em procedimento eletivo sem avaliação pré-anestésica",
      fundamentos: [
        `${RES_ANEST}, art. 1º, inciso I, que torna indispensável, fora das situações de urgência e emergência, conhecer previamente as condições clínicas do paciente`
      ],
      paciente: true
    },
    {
      id: "autonomia_escolha",
      label: "Interferência na escolha do anestesista",
      help: "Cirurgião ou paciente impedido de escolher a equipe de anestesia de sua confiança.",
      resumo: "interferência na escolha, pelo médico assistente, do anestesiologista de sua confiança",
      fundamentos: [
        `${CEM}, Princípios Fundamentais VII e VIII, que asseguram o exercício da medicina com autonomia e vedam que o médico aceite restrições ou imposições que prejudiquem a eficiência e a correção de seu trabalho`,
        `${CEM}, Princípio Fundamental XVI, segundo o qual nenhuma disposição estatutária ou regimental de hospital limitará a escolha, pelo médico, dos meios a serem praticados em favor do paciente`
      ]
    },
    {
      id: "impedimento",
      label: "Impedimento da atuação de médico",
      help: "Médico impedido de atuar, de acessar o centro cirúrgico ou de usar os recursos da instituição por motivo não técnico.",
      resumo: "impedimento, por motivo não técnico-científico, de que médico atuasse ou utilizasse as instalações e os recursos da instituição",
      fundamentos: [
        `${CEM}, art. 47, que veda o uso de posição hierárquica para impedir, por interesse econômico ou qualquer outro motivo que não técnico-científico ou ético, que as instalações e os recursos da instituição sejam utilizados por outros médicos`,
        `${CEM}, art. 19, que veda ao médico investido em função de direção deixar de assegurar os direitos dos médicos e as condições adequadas ao desempenho ético-profissional da medicina`
      ]
    },
    {
      id: "interferencia_conduta",
      label: "Interferência na conduta ou técnica médica",
      help: "Imposição de técnica, material ou conduta por motivo administrativo ou econômico.",
      resumo: "interferência, por motivo não técnico, na conduta ou técnica indicada pelo médico",
      fundamentos: [
        `${CEM}, Princípio Fundamental XVI e Capítulo II, inciso II, que asseguram ao médico indicar o procedimento adequado ao paciente`,
        `${CEM}, art. 52, que veda desrespeitar a prescrição ou o tratamento determinados por outro médico, mesmo em função de chefia`
      ]
    },
    {
      id: "condicoes_inseguras",
      label: "Condições de trabalho inseguras",
      help: "Falta de equipamento, material, monitorização ou equipe adequada.",
      resumo: "condições de trabalho que podem comprometer a segurança do paciente",
      fundamentos: [
        `${CEM}, Capítulo II, inciso IV, que trata das condições dignas de trabalho e da segurança do paciente`,
        `${CEM}, art. 19, quanto ao dever da direção de assegurar condições adequadas ao desempenho ético-profissional da medicina`
      ],
      paciente: true
    },
    {
      id: "retaliacao",
      label: "Pressão, ameaça ou retaliação",
      help: "Represália a médico por exercer sua autonomia ou por não seguir orientação administrativa.",
      resumo: "pressão ou represália dirigida a médico em razão do exercício de sua autonomia profissional",
      fundamentos: [
        `${CEM}, Princípio Fundamental VIII, que veda ao médico renunciar à sua liberdade profissional ou permitir restrições e imposições que prejudiquem seu trabalho`,
        `${CEM}, art. 47, quanto ao uso de posição hierárquica por motivo que não técnico-científico ou ético`
      ]
    },
    {
      id: "mercantilismo",
      label: "Concorrência desleal ou mercantilização",
      help: "Práticas comerciais que se sobrepõem ao interesse do paciente ou desleais entre médicos.",
      resumo: "prática que pode configurar concorrência desleal ou exercício mercantilista da medicina",
      fundamentos: [
        `${CEM}, art. 51, que veda a concorrência desleal com outro médico`,
        `${CEM}, art. 58, que veda o exercício mercantilista da medicina`
      ]
    },
    {
      id: "outra",
      label: "Outra possível infração ética",
      help: "Qualquer outro fato que possa contrariar o Código de Ética Médica ou resoluções do CFM.",
      resumo: "fato que pode contrariar o Código de Ética Médica ou resoluções do Conselho Federal de Medicina",
      fundamentos: [
        `${CEM}, art. 18, que veda desobedecer às resoluções dos Conselhos Federal e Regionais de Medicina`
      ]
    }
  ];

  const PAPEIS = [
    { id: "anestesiologista", label: "Anestesiologista", medico: true },
    { id: "cirurgiao", label: "Cirurgião(ã)", medico: true },
    { id: "outro_medico", label: "Outro(a) médico(a)", medico: true },
    { id: "enfermagem", label: "Enfermagem", medico: false },
    { id: "outro_profissional", label: "Outro profissional de saúde", medico: false },
    { id: "outro", label: "Paciente, familiar ou outra pessoa", medico: false }
  ];

  const DESTINOS = [
    { id: "diretoria", label: "Diretoria técnica" },
    { id: "etica", label: "Comissão de Ética" },
    { id: "cremepe", label: "Cremepe" },
    { id: "nsp", label: "Segurança do Paciente" }
  ];

  const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

  function dataBR(iso) {
    if (!iso) return "[DATA]";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }
  function hojeExtenso() {
    const h = new Date();
    return `${h.getDate()} de ${MESES[h.getMonth()]} de ${h.getFullYear()}`;
  }
  function listaHumana(arr) {
    if (arr.length <= 1) return arr.join("");
    return arr.slice(0, -1).join("; ") + "; e " + arr[arr.length - 1];
  }
  function ponto(s) {
    s = String(s || "").trim();
    return /[.!?]$/.test(s) ? s : s + ".";
  }
  function tiposSelecionados(d) {
    return TIPOS.filter(t => d.tipos.includes(t.id));
  }
  function papel(d) {
    return PAPEIS.find(p => p.id === d.papel) || PAPEIS[PAPEIS.length - 1];
  }

  function qualificacao(d) {
    const nome = d.nome || "[SEU NOME COMPLETO]";
    const p = papel(d);
    const reg = d.registro || (p.medico ? `CRM-${d.uf || "PE"} nº [NÚMERO]` : "[REGISTRO PROFISSIONAL, se houver]");
    const funcao = p.id === "outro" ? "" : `, ${p.label.toLowerCase()}`;
    return `${nome}${funcao}, ${reg}`;
  }

  function assinatura(d) {
    const p = papel(d);
    const linhas = [
      "Respeitosamente,",
      "",
      "",
      "______________________________________",
      d.nome || "[SEU NOME COMPLETO]",
      d.registro || (p.medico ? `CRM-${d.uf || "PE"} nº [NÚMERO]` : "[REGISTRO PROFISSIONAL, se houver]")
    ];
    if (d.contatoCarta) linhas.push(`Contato: ${d.contatoCarta}`);
    else linhas.push("Contato: [TELEFONE E/OU E-MAIL]");
    return linhas.join("\n");
  }

  function localData(d) {
    return `${d.cidade || "Recife"}, ${hojeExtenso()}.`;
  }

  function narrativa(d) {
    const tipos = tiposSelecionados(d);
    const resumos = tipos.map(t => t.id === "outra" && d.outroTipo ? `${t.resumo} (${d.outroTipo})` : t.resumo);
    const quando = `Em ${dataBR(d.dataFato)}${d.hora ? `, por volta das ${d.hora.replace(":", "h")}` : ""}`;
    const onde = `no ${d.hospital || "[HOSPITAL]"}${d.setor ? ` (setor: ${d.setor})` : ""}`;
    let txt = `${quando}, ${onde}, presenciei fato que, salvo melhor juízo, pode configurar: ${listaHumana(resumos) || "[DESCREVA O TIPO DE IRREGULARIDADE]"}.`;
    txt += `\n\nDescrevo o ocorrido de forma objetiva:\n\n${(d.descricao || "[DESCRIÇÃO DOS FATOS]").trim()}`;
    if (d.envolvidos) txt += `\n\nProfissionais ou funções envolvidos, conforme meu conhecimento: ${ponto(d.envolvidos)}`;
    if (d.escrito === "recebido") txt += `\n\nSolicitei que a determinação fosse registrada por escrito, com indicação de quem a tomou e do motivo, e recebi o documento, que poderá ser apresentado.`;
    else if (d.escrito === "negado") txt += `\n\nSolicitei que a determinação fosse registrada por escrito, com indicação de quem a tomou e do motivo, mas o pedido foi recusado${d.negadoPor ? ` (${d.negadoPor.trim().replace(/[.;]$/, "")})` : ""}.`;
    if (d.testemunhas) txt += `\n\nTambém presenciaram os fatos: ${ponto(d.testemunhas)}`;
    if (d.risco === "sim") txt += `\n\nNo meu entendimento, a situação expôs o(s) paciente(s) a risco ou resultou em dano.`;
    else if (d.risco === "nao_sei") txt += `\n\nNão tenho como afirmar se houve dano ao(s) paciente(s), mas entendo que a situação merece verificação.`;
    if (d.temFotos) txt += `\n\nDisponho de registro fotográfico, que poderá ser apresentado mediante solicitação, preservado o sigilo de dados de pacientes.`;
    txt += `\n\nPor dever de sigilo, não incluí neste documento dados que identifiquem pacientes. Coloco-me à disposição para prestar esclarecimentos, inclusive quanto à identificação do(s) atendimento(s), pelos canais adequados.`;
    return txt;
  }

  function fundamentos(d) {
    const linhas = [];
    tiposSelecionados(d).forEach(t => t.fundamentos.forEach(f => { if (!linhas.includes(f)) linhas.push(f); }));
    return linhas.map(l => `• ${l};`).join("\n").replace(/;$/, ".");
  }

  function dever(d) {
    return papel(d).medico
      ? "em atenção ao dever previsto no art. 57 do Código de Ética Médica, que orienta o médico a comunicar à comissão de ética da instituição e, se necessário, ao Conselho Regional de Medicina, atos que contrariem os postulados éticos"
      : "na condição de quem presenciou os fatos e com o propósito exclusivo de contribuir para a segurança dos pacientes e para o adequado exercício da medicina";
  }

  function pedeEscrito(d) {
    return ["impedimento", "autonomia_escolha", "retaliacao"].some(id => d.tipos.includes(id));
  }

  function envolvePaciente(d) {
    return tiposSelecionados(d).some(t => t.paciente) || d.risco === "sim";
  }

  const GERADORES = {
    diretoria(d) {
      return [
        localData(d),
        "",
        `À Diretoria Técnica do ${d.hospital || "[HOSPITAL]"}`,
        "A/C: Diretor(a) Técnico(a) e Diretoria Médica",
        "",
        "Assunto: Comunicação de fato assistencial para conhecimento e providências",
        "",
        "Prezado(a) Diretor(a),",
        "",
        `Eu, ${qualificacao(d)}, venho, respeitosamente, ${dever(d)}, levar ao conhecimento desta Diretoria o fato a seguir.`,
        "",
        narrativa(d),
        "",
        "Entendo que o fato merece atenção à luz das seguintes normas:",
        "",
        fundamentos(d),
        "",
        "Diante disso, solicito, com todo o respeito:",
        "",
        "1. a apuração do ocorrido e a adoção das providências que esta Diretoria entender cabíveis, inclusive para evitar que situações semelhantes se repitam;",
        "2. que me seja dada ciência das medidas adotadas, na medida em que isso for possível;",
        "3. que esta comunicação seja recebida como manifestação de boa-fé, voltada à segurança dos pacientes, e que se assegure que dela não decorra qualquer represália a mim ou a outros profissionais envolvidos.",
        ...(pedeEscrito(d) ? ["4. que me seja informado, por escrito, quem determinou a restrição à minha atuação ou à escolha do médico assistente e qual o seu fundamento técnico-científico ou ético."] : []),
        "",
        "Encaminho cópia desta comunicação à Comissão de Ética Médica da instituição.",
        "",
        "Agradeço a atenção e permaneço à disposição para colaborar no que for necessário.",
        "",
        assinatura(d)
      ].join("\n");
    },

    etica(d) {
      return [
        localData(d),
        "",
        `À Comissão de Ética Médica do ${d.hospital || "[HOSPITAL]"}`,
        "A/C: Presidente da Comissão de Ética Médica",
        "",
        "Assunto: Comunicação de fato com possível repercussão ético-profissional",
        "",
        "Prezado(a) Presidente,",
        "",
        `Eu, ${qualificacao(d)}, venho, respeitosamente, ${dever(d)}, submeter à apreciação desta Comissão o fato a seguir.`,
        "",
        narrativa(d),
        "",
        "Em meu entendimento, e sem prejuízo de juízo diverso desta Comissão, o fato pode ter relação com as seguintes normas:",
        "",
        fundamentos(d),
        "",
        "Assim, solicito, respeitosamente, que esta Comissão aprecie os fatos e adote as medidas de sua competência, nos termos da Resolução CFM nº 2.152/2016, inclusive, se for o caso, a instauração de sindicância e a comunicação ao Conselho Regional de Medicina.",
        "",
        "Registro que esta comunicação é feita de boa-fé, com o único propósito de preservar a segurança dos pacientes e o exercício ético da medicina, e peço que seja tratada com a devida reserva.",
        "",
        "Coloco-me à disposição para prestar depoimento e esclarecimentos.",
        "",
        assinatura(d)
      ].join("\n");
    },

    cremepe(d) {
      const cfg = window.CANAL_CONFIG || {};
      return [
        localData(d),
        "",
        `Ao ${cfg.CONSELHO_REGIONAL || "Conselho Regional de Medicina do Estado de Pernambuco – Cremepe"}`,
        "A/C: Presidência / Setor de Processos Éticos",
        "",
        "Assunto: Comunicação de fatos para apreciação ético-profissional",
        "",
        "Senhor(a) Presidente,",
        "",
        `Eu, ${qualificacao(d)}, [NACIONALIDADE, ESTADO CIVIL, CPF Nº, ENDEREÇO COMPLETO], venho, respeitosamente, ${dever(d)}, apresentar a este Conselho a comunicação dos fatos a seguir, para apreciação e adoção das medidas que entender cabíveis.`,
        "",
        "I. DOS FATOS",
        "",
        narrativa(d),
        "",
        "II. DAS NORMAS POSSIVELMENTE RELACIONADAS",
        "",
        "Sem prejuízo da análise técnica deste Conselho, entendo que os fatos podem guardar relação com:",
        "",
        fundamentos(d),
        "",
        "III. DO PEDIDO",
        "",
        "Diante do exposto, requeiro, respeitosamente, o recebimento desta comunicação e sua apreciação nos termos do Código de Processo Ético-Profissional (Resolução CFM nº 2.306/2022), com a adoção das providências que este Conselho entender cabíveis.",
        "",
        "Informo que encaminhei comunicação de igual teor à Diretoria Técnica e à Comissão de Ética Médica da instituição. Coloco-me à disposição para prestar depoimento e apresentar os elementos de que disponho.",
        "",
        "Declaro que as informações aqui prestadas são verdadeiras, segundo meu conhecimento, e que esta comunicação é feita de boa-fé.",
        "",
        assinatura(d)
      ].join("\n");
    },

    nsp(d) {
      return [
        localData(d),
        "",
        `Ao Núcleo de Segurança do Paciente do ${d.hospital || "[HOSPITAL]"}`,
        "",
        "Assunto: Notificação de situação com potencial risco à segurança do paciente",
        "",
        "Prezados(as),",
        "",
        `Eu, ${qualificacao(d)}, comunico, respeitosamente, para fins de registro e análise por este Núcleo, nos termos da RDC Anvisa nº 36/2013, a situação a seguir.`,
        "",
        narrativa(d),
        "",
        "Solicito o registro desta notificação e a análise das causas e das medidas preventivas cabíveis.",
        "",
        assinatura(d)
      ].join("\n");
    }
  };

  function gerar(d) {
    const out = {};
    DESTINOS.forEach(dest => { out[dest.id] = GERADORES[dest.id](d); });
    return out;
  }

  window.OFICIOS = { TIPOS, PAPEIS, DESTINOS, gerar, envolvePaciente, dataBR };
})();
