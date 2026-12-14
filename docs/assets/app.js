(function () {
  "use strict";

  const cfg = window.CANAL_CONFIG || {};
  const { TIPOS, PAPEIS, DESTINOS, gerar } = window.OFICIOS;
  const $ = (id) => document.getElementById(id);
  const MAX_FOTOS = cfg.MAX_FOTOS || 4;
  const MAX_LADO = 1600;      // px
  const QUALIDADE = 0.8;      // JPEG

  const fotos = [];           // { nome, dataUrl }
  let textos = {};            // destino -> texto (editável)
  let destinoAtual = "diretoria";
  let ultimoPayload = null;

  // ---------- montagem da página ----------
  if (cfg.NOME_CANAL) { $("nomeCanal").textContent = cfg.NOME_CANAL; }
  if (!cfg.APPS_SCRIPT_URL) $("demoBanner").classList.remove("hidden");
  $("maxFotos").textContent = MAX_FOTOS;

  (cfg.HOSPITAIS || []).forEach(h => {
    const o = document.createElement("option"); o.value = h; $("listaHospitais").appendChild(o);
  });
  (cfg.SETORES || []).forEach(s => {
    const o = document.createElement("option"); o.value = s; o.textContent = s; $("setor").appendChild(o);
  });
  PAPEIS.forEach(p => {
    const o = document.createElement("option"); o.value = p.id; o.textContent = p.label; $("papel").appendChild(o);
  });
  TIPOS.forEach(t => {
    const l = document.createElement("label");
    l.className = "choice";
    l.innerHTML = `<input type="checkbox" name="tipos" value="${t.id}"><span><strong></strong><small></small></span>`;
    l.querySelector("strong").textContent = t.label;
    l.querySelector("small").textContent = t.help;
    $("tipos").appendChild(l);
  });

  const hoje = new Date();
  const isoHoje = new Date(hoje.getTime() - hoje.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $("dataFato").value = isoHoje;
  $("dataFato").max = isoHoje;

  $("tipos").addEventListener("change", () => {
    const outro = document.querySelector('input[name=tipos][value=outra]').checked;
    $("outroTipoWrap").classList.toggle("hidden", !outro);
    const pedeEscrito = ["impedimento", "autonomia_escolha", "retaliacao"]
      .some(id => document.querySelector(`input[name=tipos][value=${id}]`).checked);
    $("escritoWrap").classList.toggle("hidden", !pedeEscrito);
  });
  document.querySelectorAll("input[name=escrito]").forEach(r => r.addEventListener("change", () => {
    $("negadoWrap").classList.toggle("hidden", r.value !== "negado" || !r.checked);
  }));
  $("descricao").addEventListener("input", () => { $("descCount").textContent = $("descricao").value.length; });
  $("papel").addEventListener("change", () => {
    const p = PAPEIS.find(x => x.id === $("papel").value);
    if (p && p.medico && !$("registro").value) $("registro").placeholder = `CRM-${cfg.UF_CRM_PADRAO || "PE"} 12345`;
  });

  // ---------- fotos ----------
  $("addFoto").addEventListener("click", () => $("fotosInput").click());
  $("fotosInput").addEventListener("change", async (e) => {
    const arquivos = Array.from(e.target.files || []);
    e.target.value = "";
    for (const f of arquivos) {
      if (fotos.length >= MAX_FOTOS) { alertaForm([`Limite de ${MAX_FOTOS} imagens.`]); break; }
      if (!f.type.startsWith("image/")) continue;
      try {
        const dataUrl = await reduzir(f);
        fotos.push({ nome: f.name.replace(/[^\w.\-]/g, "_").slice(0, 60) || "foto.jpg", dataUrl });
      } catch (err) {
        alertaForm([`Não foi possível ler a imagem "${f.name}". Tente tirar um print da tela e anexar o print.`]);
      }
    }
    desenharFotos();
  });

  function reduzir(file) {
    // Redesenhar no canvas descarta os metadados EXIF (inclusive GPS).
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const escala = Math.min(1, MAX_LADO / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * escala), h = Math.round(img.naturalHeight * escala);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", QUALIDADE));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("imagem inválida")); };
      img.src = url;
    });
  }

  function desenharFotos() {
    const box = $("photos");
    box.innerHTML = "";
    fotos.forEach((f, i) => {
      const d = document.createElement("div");
      d.className = "photo";
      d.innerHTML = `<img alt="Imagem ${i + 1}"><button type="button" aria-label="Remover imagem ${i + 1}">×</button>`;
      d.querySelector("img").src = f.dataUrl;
      d.querySelector("button").addEventListener("click", () => { fotos.splice(i, 1); desenharFotos(); });
      box.appendChild(d);
    });
    $("fotoConsentWrap").classList.toggle("hidden", fotos.length === 0);
    $("addFoto").disabled = fotos.length >= MAX_FOTOS;
  }

  // ---------- validação ----------
  function coletar() {
    const tipos = Array.from(document.querySelectorAll("input[name=tipos]:checked")).map(i => i.value);
    const v = (id) => $(id).value.trim();
    return {
      dataFato: v("dataFato"),
      hora: v("hora"),
      hospital: v("hospital"),
      setor: v("setor"),
      tipos,
      outroTipo: v("outroTipo"),
      descricao: v("descricao"),
      risco: (document.querySelector("input[name=risco]:checked") || {}).value || "nao_sei",
      envolvidos: v("envolvidos"),
      testemunhas: v("testemunhas"),
      papel: v("papel"),
      nome: v("nome"),
      registro: v("registro"),
      contato: v("contato"),
      identificado: (document.querySelector("input[name=identificacao]:checked") || {}).value === "identificado",
      escrito: $("escritoWrap").classList.contains("hidden") ? "" :
        ((document.querySelector("input[name=escrito]:checked") || {}).value || ""),
      negadoPor: v("negadoPor"),
      website: v("website")
    };
  }

  function validar(d) {
    const erros = [];
    const marcar = (id, ok) => $(id).classList.toggle("invalid", !ok);
    marcar("dataFato", !!d.dataFato); if (!d.dataFato) erros.push("Informe a data do fato.");
    if (d.dataFato && d.dataFato > isoHoje) erros.push("A data do fato não pode estar no futuro.");
    marcar("hospital", !!d.hospital); if (!d.hospital) erros.push("Informe o hospital.");
    if (!d.tipos.length) erros.push("Marque pelo menos um tipo de irregularidade.");
    if (d.tipos.includes("outra") && !d.outroTipo) erros.push("Descreva o tipo em \"Qual?\".");
    marcar("descricao", d.descricao.length >= 20);
    if (d.descricao.length < 20) erros.push("Descreva o que aconteceu (pelo menos algumas linhas).");
    marcar("papel", !!d.papel); if (!d.papel) erros.push("Informe quem você é (passo 3).");
    if (d.identificado && !d.nome) { marcar("nome", false); erros.push("Para se identificar ao canal, informe seu nome."); }
    else marcar("nome", true);
    if (fotos.length && !$("fotoConsent").checked) erros.push("Confirme que as fotos não identificam pacientes.");
    if (!$("declaro").checked) erros.push("Marque a declaração de boa-fé.");
    if (/\bprontu[aá]rio\s*(n[ºo°.]?\s*)?\d{3,}/i.test(d.descricao)) erros.push("Parece haver número de prontuário na descrição. Remova-o.");
    return erros;
  }

  function alertaForm(erros) {
    const box = $("formErrors");
    if (!erros.length) { box.classList.add("hidden"); return; }
    box.innerHTML = "<strong>Verifique:</strong><ul></ul>";
    erros.forEach(e => { const li = document.createElement("li"); li.textContent = e; box.querySelector("ul").appendChild(li); });
    box.classList.remove("hidden");
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const ESCRITO_TXT = { recebido: "pedido e recebido", negado: "pedido e recusado", nao_pedido: "não pedido" };

  // ---------- envio ----------
  $("form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const d = coletar();
    const erros = validar(d);
    alertaForm(erros);
    if (erros.length) return;

    const tiposLabels = d.tipos.map(id => (TIPOS.find(t => t.id === id) || {}).label || id);
    const payload = {
      action: "registrar",
      versao: 1,
      dataFato: d.dataFato,
      hora: d.hora,
      hospital: d.hospital,
      setor: d.setor,
      tipos: tiposLabels,
      outroTipo: d.outroTipo,
      descricao: d.descricao + (ESCRITO_TXT[d.escrito] ? `\n\n[Registro por escrito: ${ESCRITO_TXT[d.escrito]}${d.escrito === "negado" && d.negadoPor ? " – " + d.negadoPor : ""}]` : ""),
      risco: d.risco,
      envolvidos: d.envolvidos,
      testemunhas: d.testemunhas,
      papel: (PAPEIS.find(p => p.id === d.papel) || {}).label || d.papel,
      identificado: d.identificado,
      // Minimização: identidade só sai do aparelho se a pessoa escolheu se identificar.
      nome: d.identificado ? d.nome : "",
      registro: d.identificado ? d.registro : "",
      contato: d.identificado ? d.contato : "",
      fotos: fotos.map(f => ({ nome: f.nome, mime: "image/jpeg", dados: f.dataUrl.split(",")[1] })),
      website: d.website
    };
    ultimoPayload = payload;

    const btn = $("enviar");
    btn.disabled = true;
    btn.textContent = "Enviando…";
    const r = await enviar(payload);
    btn.disabled = false;
    btn.textContent = "Registrar e gerar textos";

    mostrarResultado(d, r);
  });

  async function enviar(payload) {
    if (!cfg.APPS_SCRIPT_URL) {
      return { ok: true, demo: true, protocolo: "DEMO-" + Date.now().toString(36).toUpperCase() };
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 90000);
    try {
      const resp = await fetch(cfg.APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // evita preflight CORS
        body: JSON.stringify(payload),
        signal: ctrl.signal,
        redirect: "follow"
      });
      const j = await resp.json();
      return j && j.ok ? j : { ok: false, erro: (j && j.erro) || "Resposta inesperada do servidor." };
    } catch (e) {
      return { ok: false, erro: e.name === "AbortError" ? "Tempo esgotado." : "Sem conexão com o canal." };
    } finally {
      clearTimeout(t);
    }
  }

  function mostrarResultado(d, r) {
    const status = $("resultStatus");
    if (r.ok && r.demo) {
      status.innerHTML = `<div class="notice warn"><strong>Modo demonstração:</strong> nada foi enviado. Os textos abaixo foram gerados normalmente.</div>`;
    } else if (r.ok) {
      status.innerHTML = `<div class="notice success"><strong>Registro recebido.</strong> Obrigado. Seu relato foi registrado com sigilo.</div>`;
    } else {
      status.innerHTML = `<div class="notice error"><strong>Não foi possível registrar no canal.</strong> <span></span> Seus textos foram gerados mesmo assim. <button type="button" class="btn secondary" id="reenviar" style="margin-top:8px">Tentar enviar de novo</button></div>`;
      status.querySelector("span").textContent = r.erro || "";
      $("reenviar").addEventListener("click", async (e) => {
        e.target.disabled = true; e.target.textContent = "Enviando…";
        const r2 = await enviar(ultimoPayload);
        mostrarResultado(d, r2);
      });
    }
    $("protocolo").textContent = r.protocolo || "não gerado";

    textos = gerar({
      ...d,
      uf: cfg.UF_CRM_PADRAO,
      cidade: cfg.CIDADE_PADRAO,
      contatoCarta: d.contato,
      temFotos: fotos.length > 0,
      protocolo: r.protocolo
    });
    desenharTabs();
    selecionarDestino("diretoria");
    desenharContatos(r.protocolo);

    $("form").classList.add("hidden");
    $("resultado").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- textos ----------
  const DICAS = {
    diretoria: "Envie ao e-mail institucional da diretoria técnica ou protocole na secretaria da diretoria, pedindo comprovante de recebimento.",
    etica: "Envie à secretaria da Comissão de Ética Médica do hospital (e-mail ou protocolo físico), pedindo comprovante de recebimento.",
    cremepe: "Complete os dados entre colchetes, assine e protocole pelos canais oficiais do Cremepe. Junte as fotos e documentos que tiver, sem dados de paciente.",
    nsp: "Opcional. Use o sistema de notificação de incidentes do hospital ou entregue ao Núcleo de Segurança do Paciente."
  };

  function desenharTabs() {
    const tabs = $("tabs");
    tabs.innerHTML = "";
    DESTINOS.forEach(dest => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tab"; b.role = "tab";
      b.dataset.dest = dest.id; b.textContent = dest.label;
      b.addEventListener("click", () => selecionarDestino(dest.id));
      tabs.appendChild(b);
    });
  }

  function selecionarDestino(id) {
    textos[destinoAtual] = $("letter").innerText || textos[destinoAtual];
    destinoAtual = id;
    document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", t.dataset.dest === id));
    $("letter").textContent = textos[id];
    $("destinoDica").textContent = DICAS[id] || "";
  }
  $("letter").addEventListener("input", () => { textos[destinoAtual] = $("letter").innerText; });

  function textoAtual() { return $("letter").innerText; }

  $("copiar").addEventListener("click", async () => {
    const t = textoAtual();
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta);
      ta.select(); document.execCommand("copy"); ta.remove();
    }
    flash($("copiar"), "Copiado ✓");
  });

  $("baixar").addEventListener("click", () => {
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const corpo = textoAtual().split("\n").map(l => `<p style="margin:0 0 0 0">${esc(l) || "&nbsp;"}</p>`).join("");
    const html = `<html><head><meta charset="utf-8"><title>Comunicação</title></head><body style="font-family:'Times New Roman',serif;font-size:12pt;line-height:1.5">${corpo}</body></html>`;
    const blob = new Blob(["﻿", html], { type: "application/msword" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `comunicacao-${destinoAtual}-${$("protocolo").textContent}.doc`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  $("compartilhar").addEventListener("click", async () => {
    const t = textoAtual();
    if (navigator.share) {
      try { await navigator.share({ title: "Comunicação", text: t }); } catch (e) { /* cancelado */ }
    } else {
      $("copiar").click();
    }
  });

  $("imprimir").addEventListener("click", () => window.print());

  function desenharContatos(protocolo) {
    const box = $("contatoBtns");
    box.innerHTML = "";
    const msg = `Olá. Registrei uma ocorrência no canal (protocolo ${protocolo || "-"}) e gostaria de orientação.`;
    if (cfg.WHATSAPP_CANAL) {
      const a = document.createElement("a");
      a.className = "btn"; a.target = "_blank"; a.rel = "noopener";
      a.href = `https://wa.me/${cfg.WHATSAPP_CANAL}?text=${encodeURIComponent(msg)}`;
      a.textContent = "WhatsApp do canal";
      box.appendChild(a);
    }
    if (cfg.EMAIL_CANAL) {
      const a = document.createElement("a");
      a.className = "btn secondary";
      a.href = `mailto:${cfg.EMAIL_CANAL}?subject=${encodeURIComponent("Orientação - protocolo " + (protocolo || ""))}&body=${encodeURIComponent(msg)}`;
      a.textContent = "E-mail do canal";
      box.appendChild(a);
    }
    $("contatoCanal").classList.toggle("hidden", !cfg.WHATSAPP_CANAL && !cfg.EMAIL_CANAL);
  }

  $("novo").addEventListener("click", () => {
    if (!confirm("Começar um novo registro? Os textos desta tela serão apagados.")) return;
    location.reload();
  });

  function flash(btn, txt) {
    const orig = btn.textContent; btn.textContent = txt;
    setTimeout(() => { btn.textContent = orig; }, 1800);
  }
})();
