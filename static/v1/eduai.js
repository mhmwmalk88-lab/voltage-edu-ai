/* VOLTAGE EDU AI 1.0 — Edu AI chat (text + photos) */
(() => {
const {$, $$, L, esc} = V;
async function prepImage(file) {
  const bmp = await new Promise((res, rej) => { const url = URL.createObjectURL(file), im = new Image(); im.onload = () => { res(im); }; im.onerror = rej; im.src = url; });
  const max = 1280, sc = Math.min(1, max / Math.max(bmp.naturalWidth, bmp.naturalHeight)), cv = document.createElement("canvas"); cv.width = Math.round(bmp.naturalWidth * sc); cv.height = Math.round(bmp.naturalHeight * sc);
  cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height); const url = cv.toDataURL("image/jpeg", .85); return {mime: "image/jpeg", data: url.split(",")[1], url};
}
V.chatUI = (page, o = {}) => {
  const mode = o.mode || "edu", sk = "chat:" + mode; let msgs = o.first ? [] : V.store.get(sk, []).slice(-30); let img = null, busy = false;
  page.innerHTML = V.head(o.kicker || "EDU AI", o.title || "Edu AI", o.note || L("اسأل في أي مادة، أو صوّر مسألة أو صفحة كتاب وهو يرد عليك.", "Ask about any subject, or photograph a problem or book page.")) +
    `<div class="chat" id="ch" style="margin-top:18px"></div><div id="chB"></div>
    <div class="composer" id="cmp"><div style="display:flex;flex-direction:column;gap:6px"><button class="btn line sm" id="cCam" title="camera">${V.ico("camera")}</button><button class="btn line sm" id="cImg" title="gallery">${V.ico("image")}</button></div><div style="flex:1;min-width:0"><div id="cPrev"></div><textarea id="cIn" rows="1" placeholder="${L("اكتب سؤالك...", "Type your question...")}"></textarea></div><button class="btn" id="cSend">${V.ico("send")}</button></div>`;
  const ch = $("#ch", page), scroll = () => { const s = $("#screen"); s.scrollTop = s.scrollHeight; };
  const draw = () => { ch.innerHTML = msgs.length ? msgs.map((m, i) => `<div class="msg ${m.role === "user" ? "me" : "ai"}">${m.img ? `<img src="${m.img}" alt="">` : ""}${m.role === "user" ? esc(m.text) : V.md(m.text)}${m.role !== "user" ? `<div class="row" style="margin-top:8px"><button class="btn line sm" data-cp="${i}">${V.ico("copy")}</button><button class="btn line sm" data-ls="${i}">${V.ico("volume")}</button></div>` : ""}</div>`).join("") : `<div class="note">${L("ابدأ بسؤال. أمثلة: «اشرحلي قانون نيوتن التاني»، أو صوّر مسألة رياضة واكتب «حلّها خطوة خطوة».", "Start with a question. Examples: \"Explain Newton's second law\", or photograph a math problem and write \"solve it step by step\".")}</div>`;
    $$("[data-cp]", ch).forEach(b => b.onclick = () => V.copyText(msgs[+b.dataset.cp].text)); $$("[data-ls]", ch).forEach(b => b.onclick = () => { V.voice.unlock(); V.voice.speak(msgs[+b.dataset.ls].text.slice(0, 900), V.TEACHERS[0]); });
    $("#chB", page).innerHTML = msgs.length ? `<div class="row end" style="margin-top:6px"><button class="btn line sm" id="cNew">${V.ico("trash")} ${L("محادثة جديدة", "New chat")}</button></div>` : ""; const nb = $("#cNew", page); if (nb) nb.onclick = () => { msgs = []; V.store.del(sk); draw(); };
    if (!o.first) V.store.set(sk, msgs.map(m => ({role: m.role, text: m.text}))); };   // images are not persisted
  const pick = capture => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; if (capture) inp.setAttribute("capture", "environment"); inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { img = await prepImage(f); $("#cPrev", page).innerHTML = `<div style="position:relative;display:inline-block;margin-bottom:6px"><img src="${img.url}" style="height:64px;border:1px solid #fff"><button id="cRm" style="position:absolute;top:-8px;inset-inline-end:-8px;background:#fff;color:#000;width:22px;height:22px">${V.ico("x", 14)}</button></div>`; $("#cRm", page).onclick = () => { img = null; $("#cPrev", page).innerHTML = ""; }; } catch (e) { V.toast(L("تعذر قراءة الصورة", "Could not read the image")); } }; inp.click(); };
  $("#cCam", page).onclick = () => pick(true); $("#cImg", page).onclick = () => pick(false);
  const send = async (text, image) => {
    if (busy) return; text = (text || "").trim(); if (!text && !image) return; busy = true; $("#cSend", page).disabled = true;
    msgs.push({role: "user", text: text || L("(صورة)", "(image)"), img: image ? image.url : null}); draw(); ch.insertAdjacentHTML("beforeend", `<div class="msg ai" id="typ"><div class="spin" style="margin:6px"></div></div>`); scroll();
    try { const r = await V.retryCall("/api/chat", {mode, messages: msgs.slice(-13).map(m => ({role: m.role, text: m.text})), image: image ? {mime: image.mime, data: image.data} : null}, {onBusy: () => { const t = $("#typ"); if (t) t.innerHTML = `<span class="small">${esc(V.ERR_BUSY())}</span>`; }});
      msgs.push({role: "model", text: r.reply}); } catch (e) { msgs.push({role: "model", text: V.failText(e, "chat")}); }
    busy = false; const sb = $("#cSend", page); if (sb) sb.disabled = false; draw(); scroll();
  };
  $("#cSend", page).onclick = () => { const t = $("#cIn", page).value; const im = img; $("#cIn", page).value = ""; img = null; $("#cPrev", page).innerHTML = ""; send(t, im); };
  $("#cIn", page).onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#cSend", page).click(); } };
  draw(); if (o.first) send(o.first, null);
};
V.mods.eduai = { open() { V.render(p => V.chatUI(p, {mode: "edu", kicker: "EDU AI", title: "Edu AI"})); } };
})();
