/**
 * preview.js v3 — "Live Preview" modal with Screenshot fallback & switcher.
 */
(function () {
  const modal = document.createElement("div");
  modal.id = "preview-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Website preview");
  modal.innerHTML = `
    <div class="preview-window">
      <div class="preview-chrome">
        <div class="preview-chrome__dots">
          <span class="preview-chrome__dot preview-chrome__dot--r" id="pv-close" title="Close"></span>
          <span class="preview-chrome__dot preview-chrome__dot--y"></span>
          <span class="preview-chrome__dot preview-chrome__dot--g"></span>
        </div>
        <div class="preview-url-bar">
          <span class="preview-url-scheme">https://</span>
          <span class="preview-url-host" id="pv-host">—</span>
        </div>
        <div class="preview-chrome__actions" style="display:flex;gap:8px;align-items:center;">
          <button class="preview-chrome__action" id="pv-mode" type="button" style="display:none;">🌐 Try Live</button>
          <button class="preview-chrome__action" id="pv-open" type="button">↗ Open</button>
        </div>
      </div>
      <div class="preview-iframe-wrap" id="pv-wrap">
        <div class="preview-loading" id="pv-loading">
          <div class="preview-spinner"></div>
          <span>Loading…</span>
        </div>
        <div class="preview-shot" id="pv-shot" style="display:none;">
          <img id="pv-shot-img" alt="Website screenshot preview">
          <div class="preview-shot__bar">
            <span id="pv-shot-label">Preview screenshot</span>
            <a id="pv-shot-link" href="#" target="_blank" rel="noopener" class="preview-blocked__btn" style="margin-top:0;padding:8px 18px;font-size:13px;">Open live site ↗</a>
          </div>
        </div>
        <div class="preview-blocked" id="pv-blocked" style="display:none;">
          <div class="preview-blocked__icon">🔒</div>
          <p class="preview-blocked__title">Preview blocked</p>
          <p class="preview-blocked__sub">This site prevents embedding for security reasons.</p>
          <a id="pv-blocked-link" href="#" target="_blank" rel="noopener" class="preview-blocked__btn">Open <span id="pv-blocked-host"></span> ↗</a>
        </div>
        <iframe id="pv-frame" title="Website preview"
          sandbox="allow-scripts allow-same-origin allow-forms"
          referrerpolicy="no-referrer"></iframe>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const frame     = document.getElementById("pv-frame");
  const hostEl    = document.getElementById("pv-host");
  const loading   = document.getElementById("pv-loading");
  const blocked   = document.getElementById("pv-blocked");
  const bLink     = document.getElementById("pv-blocked-link");
  const bHost     = document.getElementById("pv-blocked-host");
  const shotBox   = document.getElementById("pv-shot");
  const shotImg   = document.getElementById("pv-shot-img");
  const shotLink  = document.getElementById("pv-shot-link");
  const shotLabel = document.getElementById("pv-shot-label");
  const modeBtn   = document.getElementById("pv-mode");
  const openBtn   = document.getElementById("pv-open");
  const schemeEl  = modal.querySelector(".preview-url-scheme");

  let currentUrl = "";
  let currentImg = "";
  let showingShot = false;
  let checkTimer;

  function showScreenshot() {
    showingShot = true;
    clearTimeout(checkTimer);
    loading.style.display = "none";
    blocked.style.display = "none";
    frame.style.display   = "none";
    shotBox.style.display = "flex";
    modeBtn.textContent   = "🌐 Try Live";
  }

  function showLive() {
    showingShot = false;
    shotBox.style.display = "none";
    blocked.style.display = "none";
    loading.style.display = "flex";
    frame.style.display   = "block";
    frame.src             = "";
    modeBtn.textContent   = "🖼️ Screenshot";
    clearTimeout(checkTimer);
    setTimeout(() => { frame.src = currentUrl; }, 60);
    checkTimer = setTimeout(checkBlocked, 2800);
  }

  function openPreview(url, label, previewImg) {
    currentUrl = url || "";
    currentImg = previewImg || "";
    const host = label || currentUrl.replace(/^https?:\/\//, "").split("/")[0] || "preview";
    hostEl.textContent    = host;
    bHost.textContent     = host;
    bLink.href            = currentUrl || "#";
    shotLink.href         = currentUrl || "#";
    shotLabel.textContent = currentUrl ? (host + " — Preview") : (host + " — Screenshot preview");

    if (schemeEl) schemeEl.style.display = currentUrl ? "" : "none";
    if (openBtn)  openBtn.style.display  = currentUrl ? "" : "none";
    shotLink.style.display = currentUrl ? "" : "none";

    modal.classList.add("open");
    document.body.style.overflow = "hidden";

    if (currentImg) {
      shotImg.src = currentImg;
      modeBtn.style.display = currentUrl ? "inline-flex" : "none";
      showScreenshot();
    } else {
      modeBtn.style.display = "none";
      showLive();
    }
  }

  function checkBlocked() {
    if (showingShot) return;
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body || doc.body.innerHTML === "") showBlocked();
      else loading.style.display = "none";
    } catch (e) {
      showBlocked();
    }
  }

  function showBlocked() {
    if (currentImg) {
      showScreenshot();
      return;
    }
    loading.style.display = "none";
    frame.style.display   = "none";
    blocked.style.display = "flex";
  }

  frame.addEventListener("load", () => {
    clearTimeout(checkTimer);
    setTimeout(checkBlocked, 400);
  });

  modeBtn.addEventListener("click", () => {
    if (showingShot) showLive();
    else showScreenshot();
  });

  function closePreview() {
    modal.classList.remove("open");
    document.body.style.overflow = "";
    clearTimeout(checkTimer);
    setTimeout(() => { frame.src = "about:blank"; }, 350);
  }

  document.getElementById("pv-close").addEventListener("click", closePreview);
  document.getElementById("pv-open").addEventListener("click", () => {
    if (currentUrl) window.open(currentUrl, "_blank", "noopener");
  });

  modal.addEventListener("click", (e) => { if (e.target === modal) closePreview(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closePreview();
  });

  window.openPreview = openPreview;
})();
