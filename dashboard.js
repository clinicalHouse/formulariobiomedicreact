// dashboard.js
(function () {
  "use strict";

  const API  = window.DASHBOARD_CFG?.api || "api_dashboard.php";
  const CSRF = window.DASHBOARD_CFG?.csrf || "";

  const elCountPend = document.getElementById("countPendientes");
  const elCountRev  = document.getElementById("countRevisados");
  const elTBody     = document.getElementById("tableBody");
  const elPag       = document.getElementById("pagination");
  const elOrderBy   = document.getElementById("orderBy");
  const elOrderDir  = document.getElementById("orderDir");
  const elEstado    = document.getElementById("estadoFilter");

  let state = {
    page: 1,
    perPage: 20,
    orderBy: elOrderBy?.value || "fecha",
    orderDir: elOrderDir?.value || "DESC",
    estado: elEstado?.value || "",
    totalPages: 1,
  };

  function escapeText(text) {
    return (text ?? "").toString();
  }

  async function fetchJSON(url, opts = {}) {
    const res = await fetch(url, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      ...opts,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function loadCounts() {
    try {
      const data = await fetchJSON(`${API}?action=counts`);
      if (data.ok) {
        elCountPend.textContent = data.data.pendientes;
        elCountRev.textContent  = data.data.revisados;
      }
    } catch (e) {
      console.error("Error cargando contadores:", e);
      elCountPend.textContent = "-";
      elCountRev.textContent  = "-";
    }
  }

  function renderRows(rows) {
    elTBody.innerHTML = "";
    if (!rows || rows.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6;
      td.className = "empty";
      td.textContent = "No hay datos para mostrar.";
      tr.appendChild(td);
      elTBody.appendChild(tr);
      return;
    }

    rows.forEach(r => {
      const tr = document.createElement("tr");

      ["fecha","responsable","area","turno"].forEach(key => {
        const td = document.createElement("td");
        td.textContent = escapeText(r[key]);
        tr.appendChild(td);
      });

      const tdEstado = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "badge " + (r.estado === "REVISADO" ? "b-rev" : "b-pend");
      badge.textContent = escapeText(r.estado);
      tdEstado.appendChild(badge);
      tr.appendChild(tdEstado);

      const tdAcc = document.createElement("td");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-link";
      btn.textContent = "Marcar revisado";
      btn.addEventListener("click", () => markReviewed(r.id));
      tdAcc.appendChild(btn);

      const link = document.createElement("a");
      link.href = "revisar.php?id=" + encodeURIComponent(r.id);
      link.className = "btn-link";
      link.textContent = "Revisar";
      link.style.marginLeft = "8px";
      tdAcc.appendChild(link);

      tr.appendChild(tdAcc);
      elTBody.appendChild(tr);
    });
  }

  function renderPagination(page, total) {
    state.totalPages = total;
    elPag.innerHTML = "";

    const mkBtn = (label, disabled, onClick, isCurrent = false) => {
      const el = document.createElement(isCurrent ? "span" : "button");
      el.textContent = label;
      if (isCurrent) {
        el.className = "actual";
      } else {
        el.disabled = !!disabled;
        el.addEventListener("click", onClick);
      }
      elPag.appendChild(el);
    };

    mkBtn("« Anterior", page <= 1, () => gotoPage(page - 1));

    const show = 5;
    const start = Math.max(1, page - Math.floor(show / 2));
    const end = Math.min(total, start + show - 1);

    for (let i = start; i <= end; i++) {
      const pageNum = i;
      mkBtn(String(pageNum), false, () => gotoPage(pageNum), pageNum === page);
    }

    mkBtn("Siguiente »", page >= total, () => gotoPage(page + 1));
  }

  async function loadTable() {
    const params = new URLSearchParams({
      action: "list",
      page: String(state.page),
      per_page: String(state.perPage),
      order_by: state.orderBy,
      order_dir: state.orderDir,
      estado: state.estado,
    });
    try {
      elTBody.innerHTML = `<tr><td colspan="6" class="empty">Cargando…</td></tr>`;
      const data = await fetchJSON(`${API}?${params}`);
      if (!data.ok) throw new Error("API error");
      renderRows(data.data.rows);
      renderPagination(data.data.page, data.data.total_pages);
    } catch (e) {
      console.error("Error cargando tabla:", e);
      elTBody.innerHTML = `<tr><td colspan="6" class="empty">Error cargando datos.</td></tr>`;
      elPag.innerHTML = "";
    }
  }

  function gotoPage(p) {
    if (p >= 1 && p <= state.totalPages) {
      state.page = p;
      loadTable();
    }
  }

  async function markReviewed(id) {
    if (!confirm("¿Marcar este registro como REVISADO?")) return;
    try {
      const data = await fetchJSON(API, {
        method: "POST",
        body: JSON.stringify({ action: "mark_reviewed", id, csrf: CSRF }),
      });
      if (!data.ok) throw new Error(data.error || "Error al actualizar");
      await Promise.all([loadCounts(), loadTable()]);
    } catch (e) {
      alert("Error: " + (e.message || "acción fallida"));
    }
  }

  elOrderBy  && elOrderBy.addEventListener("change", () => { state.orderBy = elOrderBy.value; state.page = 1; loadTable(); });
  elOrderDir && elOrderDir.addEventListener("change", () => { state.orderDir = elOrderDir.value; state.page = 1; loadTable(); });
  elEstado   && elEstado.addEventListener("change", () => { state.estado = elEstado.value; state.page = 1; loadTable(); });

  document.addEventListener("DOMContentLoaded", async () => {
    await loadCounts();
    await loadTable();
  });
})();
