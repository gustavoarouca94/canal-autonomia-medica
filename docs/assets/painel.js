(function () {
  "use strict";
  const cfg = window.CANAL_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const DEMO = !cfg.APPS_SCRIPT_URL;
  let registros = [];
  let statusValidos = ["Novo", "Em análise", "Orientado", "Encaminhado", "Arquivado"];

  if (DEMO) $("demoInfo").classList.remove("hidden");

  // A chave vive só na sessionStorage (some ao fechar a aba).
  const chaveSalva = sessionStorage.getItem("painelChave");
  if (chaveSalva) carregar(chaveSalva);

  $("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    carregar($("chave").value.trim());
  });
  $("sair").addEventListener("click", () => { sessionStorage.removeItem("painelChave"); location.reload(); });
  $("recarregar").addEventListener("click", () => carregar(sessionStorage.getItem("painelChave")));
  ["fPeriodo", "fHospital", "fTipo", "fStatus"].forEach(id => $(id).addEventListener("change", render));
  $("fBusca").addEventListener("input", render);
  $("csv").addEventListener("click", exportarCsv);

  async function chamar(corpo) {
    const resp = await fetch(cfg.APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(corpo),
      redirect: "follow"
    });
    return resp.json();
  }

  async function carregar(chave) {
    $("entrar").disabled = true;
    $("loginErro").classList.add("hidden");
    try {
      const r = DEMO ? demo() : await chamar({ action: "painel", chave });
      if (!r.ok) throw new Error(r.erro || "Falha ao carregar.");
      sessionStorage.setItem("painelChave", chave);
      registros = r.registros || [];
      if (r.status) statusValidos = r.status;
      preencherFiltros();
      $("login").classList.add("hidden");
      $("app").classList.remove("hidden");
      $("atualizado").textContent = `${DEMO ? "DADOS FICTÍCIOS · " : ""}Atualizado às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
      render();
    } catch (e) {
      sessionStorage.removeItem("painelChave");
      $("loginErro").textContent = e.message === "Failed to fetch" ? "Sem conexão com o servidor." : e.message;
      $("loginErro").classList.remove("hidden");
      $("login").classList.remove("hidden");
      $("app").classList.add("hidden");
    } finally {
      $("entrar").disabled = false;
    }
  }

  function preencherFiltros() {
    const opc = (sel, valores) => {
      const atual = $(sel).value;
      const primeira = $(sel).options[0];
      $(sel).innerHTML = "";
      $(sel).appendChild(primeira);
      valores.forEach(v => { const o = document.createElement("option"); o.value = v; o.textContent = v; $(sel).appendChild(o); });
      $(sel).value = valores.includes(atual) ? atual : "";
    };
    opc("fHospital", unicos(registros.map(r => r.hospital)));
    opc("fTipo", unicos(registros.flatMap(r => r.tipos)));
    opc("fStatus", statusValidos);
  }

  function unicos(a) { return [...new Set(a.filter(Boolean))].sort((x, y) => x.localeCompare(y, "pt-BR")); }

  function filtrados() {
    const dias = Number($("fPeriodo").value);
    const corte = dias ? new Date(Date.now() - dias * 86400000).toISOString().slice(0, 10) : "";
    const h = $("fHospital").value, t = $("fTipo").value, s = $("fStatus").value;
    const q = $("fBusca").value.trim().toLowerCase();
    return registros.filter(r =>
      (!corte || r.dataFato >= corte) &&
      (!h || r.hospital === h) &&
      (!t || r.tipos.includes(t)) &&
      (!s || r.status === s) &&
      (!q || [r.protocolo, r.descricao, r.hospital, r.envolvidos, r.setor].join(" ").toLowerCase().includes(q))
    );
  }

  function render() {
    const rs = filtrados();
    const trinta = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const kpis = [
      ["Registros", rs.length],
      ["Últimos 30 dias", rs.filter(r => r.dataFato >= trinta).length],
      ["Com risco ao paciente", rs.filter(r => r.risco === "Sim").length],
      ["Com fotos", rs.filter(r => r.fotos.length).length],
      ["Novos (sem análise)", rs.filter(r => r.status === "Novo").length]
    ];
    const k = $("kpis"); k.innerHTML = "";
    kpis.forEach(([l, v]) => {
      const d = document.createElement("div"); d.className = "kpi";
      d.innerHTML = `<div class="v"></div><div class="l"></div>`;
      d.querySelector(".v").textContent = v; d.querySelector(".l").textContent = l;
      k.appendChild(d);
    });

    barras("gTipo", contar(rs.flatMap(r => r.tipos)));
    barras("gHospital", contar(rs.map(r => r.hospital)));
    barras("gPapel", contar(rs.map(r => r.papel)));
    const meses = contar(rs.map(r => (r.dataFato || "").slice(0, 7)).filter(Boolean));
    meses.sort((a, b) => a[0].localeCompare(b[0]));
    barras("gMes", meses.map(([m, n]) => [m.split("-").reverse().join("/"), n]), false);

    lista(rs);
  }

  function contar(arr) {
    const m = new Map();
    arr.filter(Boolean).forEach(v => m.set(v, (m.get(v) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }

  function barras(id, pares, limitar = true) {
    const box = $(id); box.innerHTML = "";
    if (!pares.length) { box.innerHTML = `<p class="hint">Sem dados no filtro atual.</p>`; return; }
    const max = Math.max(...pares.map(p => p[1]));
    (limitar ? pares.slice(0, 10) : pares).forEach(([rot, n]) => {
      const row = document.createElement("div"); row.className = "bar-row";
      row.innerHTML = `<span class="lab"></span><span class="n"></span><div class="track"><div class="fill"></div></div>`;
      row.querySelector(".lab").textContent = rot;
      row.querySelector(".n").textContent = n;
      row.querySelector(".fill").style.width = `${(n / max) * 100}%`;
      box.appendChild(row);
    });
  }

  function dataBR(iso) { return iso ? iso.split("-").reverse().join("/") : "—"; }

  function lista(rs) {
    const box = $("lista"); box.innerHTML = "";
    $("nLista").textContent = `(${rs.length})`;
    const ordenados = [...rs].sort((a, b) => (b.recebidoEm || "").localeCompare(a.recebidoEm || ""));
    ordenados.slice(0, 300).forEach(r => {
      const det = document.createElement("details"); det.className = "item";
      det.innerHTML = `<summary><strong class="p"></strong><span class="meta m1"></span><span class="pill st"></span></summary><div class="body"><dl></dl><div class="btn-row sel"></div></div>`;
      det.querySelector(".p").textContent = r.protocolo;
      det.querySelector(".m1").textContent = `${dataBR(r.dataFato)}${r.hora ? " " + r.hora : ""} · ${r.hospital} · ${r.tipos.join(", ")}`;
      const st = det.querySelector(".st"); st.textContent = r.status;
      if (r.status === "Novo") st.classList.add("warn");

      const dl = det.querySelector("dl");
      const campo = (rot, val) => {
        if (!val) return;
        const dt = document.createElement("dt"); dt.textContent = rot;
        const dd = document.createElement("dd"); dd.textContent = val;
        dl.append(dt, dd);
      };
      campo("Setor", r.setor);
      campo("Outro tipo", r.outroTipo);
      campo("Descrição", r.descricao);
      campo("Risco ao paciente", r.risco);
      campo("Envolvidos", r.envolvidos);
      campo("Testemunhas", r.testemunhas);
      campo("Quem relata", r.identificado ? `${r.papel} · ${r.nome}${r.registro ? " · " + r.registro : ""}${r.contato ? " · " + r.contato : ""}` : `${r.papel} · anônimo ao canal`);
      campo("Recebido em", (r.recebidoEm || "").replace("T", " "));
      campo("Notas internas", r.notas);
      if (r.fotos.length) {
        const dt = document.createElement("dt"); dt.textContent = "Fotos (abrem no Google Drive, com acesso restrito)";
        const dd = document.createElement("dd");
        r.fotos.forEach((u, i) => {
          if (!/^https:\/\/(drive|docs)\.google\.com\//.test(u)) return;
          const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer";
          a.textContent = `Foto ${i + 1}`; a.style.marginRight = "12px"; dd.appendChild(a);
        });
        dl.append(dt, dd);
      }

      const sel = document.createElement("select");
      statusValidos.forEach(s => { const o = document.createElement("option"); o.value = s; o.textContent = s; sel.appendChild(o); });
      sel.value = r.status;
      sel.style.maxWidth = "240px";
      sel.setAttribute("aria-label", "Alterar status");
      sel.addEventListener("change", async () => {
        sel.disabled = true;
        try {
          const resp = DEMO ? { ok: true } : await chamar({ action: "status", chave: sessionStorage.getItem("painelChave"), protocolo: r.protocolo, status: sel.value });
          if (!resp.ok) throw new Error(resp.erro);
          r.status = sel.value; render();
        } catch (e) { alert("Não foi possível alterar o status: " + e.message); sel.value = r.status; }
        finally { sel.disabled = false; }
      });
      const lab = document.createElement("label"); lab.className = "field"; lab.textContent = "Status";
      det.querySelector(".sel").append(lab, sel);
      box.appendChild(det);
    });
    if (!rs.length) box.innerHTML = `<p class="hint">Nenhum registro no filtro atual.</p>`;
  }

  function exportarCsv() {
    const cols = ["protocolo", "recebidoEm", "dataFato", "hora", "hospital", "setor", "tipos", "outroTipo", "descricao", "risco", "envolvidos", "testemunhas", "papel", "identificado", "status"];
    const esc = (v) => {
      let s = Array.isArray(v) ? v.join("; ") : String(v ?? "");
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const linhas = [cols.join(";")].concat(filtrados().map(r => cols.map(c => esc(r[c])).join(";")));
    const blob = new Blob(["﻿" + linhas.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `canal-registros-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  function demo() {
    const H = cfg.HOSPITAIS && cfg.HOSPITAIS.length ? cfg.HOSPITAIS : ["Hospital A", "Hospital B"];
    const T = ["Anestesias simultâneas", "Interferência na escolha do anestesista", "Impedimento da atuação de médico", "Pressão, ameaça ou retaliação", "Condições de trabalho inseguras"];
    const P = ["Anestesiologista", "Cirurgião(ã)", "Enfermagem"];
    const S = ["Novo", "Em análise", "Orientado", "Encaminhado"];
    const out = [];
    for (let i = 0; i < 28; i++) {
      const d = new Date(Date.now() - (i * 3 + (i % 5)) * 86400000);
      const iso = d.toISOString().slice(0, 10);
      out.push({
        protocolo: `CA-DEMO-${String(i + 1).padStart(3, "0")}`, recebidoEm: iso + "T10:00", dataFato: iso, hora: "09:30",
        hospital: H[i % H.length], setor: "Centro cirúrgico", tipos: [T[i % T.length]].concat(i % 4 === 0 ? [T[(i + 2) % T.length]] : []),
        outroTipo: "", descricao: "Registro fictício para demonstração do painel.", risco: i % 3 === 0 ? "Sim" : "Não sei",
        envolvidos: "", testemunhas: "", papel: P[i % P.length], identificado: i % 2 === 0, nome: i % 2 === 0 ? "Pessoa Exemplo" : "",
        registro: "", contato: "", fotos: [], status: S[i % S.length], notas: ""
      });
    }
    return { ok: true, registros: out };
  }
})();
