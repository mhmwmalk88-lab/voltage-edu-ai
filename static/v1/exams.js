/* VOLTAGE EDU AI v2 — قسم النماذج الاسترشادية (Original Unmodified PDF + Download) */
(() => {
const {$, $$, L, esc} = V;

V.mods.exams = {
  open() {
    V.render(async page => {
      V.setTitle(L("النماذج الاسترشادية", "Model Exams"));
      page.innerHTML = `
        ${V.head(L("النماذج الاسترشادية", "MODEL EXAMS"), L("الملفات الأصلية كما رفعها الأدمن", "Original PDF Model Exams"), L("افتح أو نزّل النموذج الأصلي كما هو بدون أي تعديل.", "View or download the exact original PDF as uploaded."))}
        <div class="row" style="margin:12px 0;gap:8px">
          <input id="exSearch" placeholder="${L("ابحث باسم النموذج أو المادة أو الصف...", "Search exam, subject or grade...")}" style="flex:1">
          <button class="btn line sm" id="exRefresh">↻</button>
        </div>
        <div id="exGrid" class="bento-grid"><div class="spin"></div></div>
      `;

      let items = [];
      const grid = $("#exGrid", page);

      const renderList = () => {
        const q = ($("#exSearch", page).value || "").trim().toLowerCase();
        const filtered = q ? items.filter(x => (x.title + " " + x.subject + " " + x.grade).toLowerCase().includes(q)) : items;
        if (!filtered.length) {
          grid.innerHTML = `<div class="note" style="grid-column:1/-1">${items.length ? L("مفيش نتائج مطابقة للبحث.", "No matching exams.") : L("لسه الأدمن ما رفعش نماذج استرشادية. هتظهر هنا أول ما تنزل!", "No model exams uploaded yet.")}</div>`;
          return;
        }
        grid.innerHTML = filtered.map(ex => `
          <button class="b-card" data-eid="${ex.id}" style="--bc:#38bdf8">
            <div class="b-ico">📄</div>
            <div class="b-meta">
              <b>${esc(ex.title)}</b>
              <small>${esc([ex.subject, ex.grade].filter(Boolean).join(" · ") || L("PDF أصلي", "Original PDF"))}</small>
            </div>
            <span class="b-arrow">${V.ico("arrow", 18)}</span>
          </button>
        `).join("");
        $$("[data-eid]", grid).forEach(b => b.onclick = () => openExam(+b.dataset.eid));
      };

      const load = async () => {
        grid.innerHTML = `<div class="spin"></div>`;
        try {
          const d = await V.api("/api/exams");
          items = d.items || [];
          renderList();
        } catch (e) {
          grid.innerHTML = `<div class="note" style="grid-column:1/-1">${esc(e.message || "Error loading exams")}</div>`;
        }
      };

      const openExam = async eid => {
        V.render(async ep => {
          ep.innerHTML = `<div class="spin"></div>`;
          try {
            const d = await V.api("/api/exams/" + eid);
            const it = d.item;
            V.setTitle(it.title);
            const pdfUrl = `/api/exams/${it.id}/download`;
            ep.innerHTML = `
              <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">
                <div>
                  <div class="kicker">VOLTAGE EDU AI · ${L("ملف PDF الأصلي", "ORIGINAL PDF")}</div>
                  <h2 style="margin:2px 0">${esc(it.title)}</h2>
                  <small class="mut">${esc([it.subject, it.grade].filter(Boolean).join(" · "))}</small>
                </div>
                <div class="row" style="gap:8px;flex-wrap:wrap">
                  <a class="btn sm" href="${pdfUrl}?dl=1" download="${esc((it.title || "exam") + ".pdf")}">⬇️ ${L("تنزيل PDF", "Download PDF")}</a>
                  <button class="btn line sm" id="exBackList">← ${L("كل النماذج", "All Exams")}</button>
                </div>
              </div>
              <div style="position:relative;border-radius:16px;overflow:hidden;border:2px solid rgba(56,189,248,0.45);background:#0b1224;min-height:70vh">
                <iframe src="${pdfUrl}" style="width:100%;height:72vh;border:0;display:block;background:#fff"></iframe>
              </div>
            `;
            $("#exBackList", ep).onclick = () => V.mods.exams.open();
          } catch (e) {
            ep.innerHTML = `<div class="note">${esc(e.message || "Error")}</div>`;
          }
        });
      };

      $("#exSearch", page).oninput = renderList;
      $("#exRefresh", page).onclick = load;
      load();
    });
  }
};
})();
