/* =============================================================
   SITE CONFIG — edit these values, every page picks them up.
   ============================================================= */
const SITE = {
  // Derek's Fairway online application and document upload links.
  // Leave empty until confirmed; buttons fall back to the contact page.
  applyUrl: "https://fairway.tidalwave.ai/signup/derek.goulette/D7F9279EP7NEQ1C2BTKG",
  uploadUrl: "",
  // Where the site's forms POST (e.g. a CRM webhook). Leave empty to show
  // a "not connected yet" notice instead of pretending to send.
  formEndpoint: "",
  instagramUrl: "https://www.instagram.com/derekgoulette",
  // JSON feed of Derek's latest Instagram posts for the homepage preview grid.
  // Create a free feed at behold.so (Derek logs in with Instagram once), then
  // paste its JSON feed URL here, e.g. "https://feeds.behold.so/XXXXXXXX".
  // Leave empty to show branded placeholder tiles that link to his profile.
  instagramFeed: "",
  nmlsUrl: "https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/325427",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=115+Fairchild+Street+Suite+310+Daniel+Island+SC+29492",
  phone: "949-280-8044",
  email: "derek.goulette@fairwaymc.com",
  exampleRate: 6.5,
  // Rough yearly estimates used for the calculator's monthly payment breakdown.
  // Property tax and insurance are a share of the home price, mortgage insurance
  // (PMI) a share of the loan and only applies under 20% down.
  estimates: { taxRate: 0.5, insuranceRate: 0.35, pmiRate: 0.5 }
};

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Config-driven links ---------- */
  // Until a URL is set, each link keeps the fallback href written in the HTML.
  $$("[data-link]").forEach((a) => {
    const k = a.dataset.link;
    const url = { apply: SITE.applyUrl, upload: SITE.uploadUrl, instagram: SITE.instagramUrl, nmls: SITE.nmlsUrl, maps: SITE.mapsUrl }[k];
    if (!url) return;
    a.href = url;
    if (/^https?:/.test(url)) { a.target = "_blank"; a.rel = "noopener"; }
  });
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Instagram preview grid ---------- */
  const igGrid = $("[data-ig-feed]");
  if (igGrid && SITE.instagramFeed) {
    fetch(SITE.instagramFeed)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        const posts = (Array.isArray(data) ? data : data.posts || []).slice(0, 6);
        if (!posts.length) return;
        const vid = '<svg class="ig-vid" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
        igGrid.replaceChildren(...posts.map((p) => {
          const src = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) || p.thumbnailUrl || p.mediaUrl;
          const cap = (p.prunedCaption || p.caption || "Instagram post").slice(0, 120);
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = p.permalink || SITE.instagramUrl;
          a.target = "_blank"; a.rel = "noopener";
          const img = new Image();
          img.src = src; img.alt = cap; img.loading = "lazy"; img.decoding = "async";
          a.append(img);
          if (p.mediaType === "VIDEO") a.insertAdjacentHTML("beforeend", vid);
          li.append(a);
          return li;
        }));
      })
      .catch(() => {}); // keep the placeholder tiles if the feed is unavailable
  }

  /* ---------- Mobile nav ---------- */
  const btn = $(".menu-btn"), panel = $("#mobile-nav");
  if (btn && panel) {
    const set = (open) => {
      btn.setAttribute("aria-expanded", open);
      panel.hidden = !open;
      document.body.style.overflow = open ? "hidden" : "";
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    panel.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
    addEventListener("resize", () => { if (innerWidth > 1100) set(false); });
  }

  /* ---------- Hero scroll effect ---------- */
  const hero = $(".hero");
  if (hero && !reduce) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const h = hero.offsetHeight || 1;
      const sp = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / h));
      hero.style.setProperty("--sp", sp.toFixed(4));
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", update);
    update();
  }

  /* ---------- Ticker: duplicate for a seamless loop ---------- */
  $$(".ticker-track").forEach((t) => (t.innerHTML += t.innerHTML));

  /* ---------- Gentle reveal (content is visible without JS) ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    const els = $$(".reveal").filter((el) => el.getBoundingClientRect().top > innerHeight);
    els.forEach((el) => el.classList.add("pre"));
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.remove("pre"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Payment calculator ---------- */
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const compact = (v) => (v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + "M" : "$" + Math.round(v / 1e3) + "K");
  $$("[data-calc]").forEach((root) => {
    const q = (n) => root.querySelector('[data-c="' + n + '"]');
    const price = q("price"), down = q("down"), rate = q("rate");
    if (rate && !rate.dataset.set) rate.value = SITE.exampleRate;
    let term = 30;
    const fill = (inp) => inp.style.setProperty("--p", ((inp.value - inp.min) / (inp.max - inp.min)) * 100 + "%");
    function run() {
      const P = +price.value, D = +down.value, R = +rate.value;
      const loan = P * (1 - D / 100), r = R / 1200, n = term * 12;
      const pmt = r ? (loan * r) / (1 - Math.pow(1 + r, -n)) : loan / n;
      q("o-price").textContent = money(P);
      q("o-down").textContent = D + "% · " + money(P * D / 100);
      q("o-rate").textContent = R.toFixed(3).replace(/0$/, "") + "%";
      q("pmt").innerHTML = money(pmt) + "<small> /MO</small>";
      if (q("loan")) q("loan").textContent = money(loan);
      if (q("dp")) q("dp").textContent = money(P * D / 100);
      if (q("term")) q("term").textContent = term + " years";
      [price, down, rate].forEach(fill);
      const bd = q("breakdown");
      if (bd) drawBreakdown(bd, P, loan, D, pmt);
    }
    [price, down, rate].forEach((i) => i.addEventListener("input", run));
    $$("[data-term]", root).forEach((b) => b.addEventListener("click", () => {
      term = +b.dataset.term;
      $$("[data-term]", root).forEach((x) => x.setAttribute("aria-pressed", x === b));
      run();
    }));
    run();
  });

  // Full monthly payment: principal & interest plus estimated tax, insurance and PMI.
  function drawBreakdown(el, price, loan, down, pmt) {
    const e = SITE.estimates;
    const rows = [
      ["Principal & interest", pmt, "var(--accent)"],
      ["Property tax", (price * e.taxRate) / 1200, "var(--fg)"],
      ["Homeowners insurance", (price * e.insuranceRate) / 1200, "var(--mist-2)"],
    ];
    if (down < 20) rows.push(["Mortgage insurance", (loan * e.pmiRate) / 1200, "var(--accent-paper)"]);
    const total = rows.reduce((t, r) => t + r[1], 0);
    el.innerHTML =
      '<div class="pb-head"><span>Est. full monthly payment</span><b>' + money(total) + "<small> /MO</small></b></div>" +
      '<div class="pb-bar" aria-hidden="true">' + rows.map((r) => '<i style="flex:' + r[1].toFixed(2) + ";background:" + r[2] + '"></i>').join("") + "</div>" +
      '<ul class="pb-list">' + rows.map((r) => '<li><i style="background:' + r[2] + '"></i><span>' + r[0] + "</span><b>" + money(r[1]) + "</b><em>" + Math.round((r[1] / total) * 100) + "%</em></li>").join("") + "</ul>";
  }

  /* ---------- Forms ---------- */
  $$("form[data-form]").forEach((form) => {
    const status = $(".form-status", form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const data = Object.fromEntries(new FormData(form));
      data.form = form.dataset.form;
      data.page = location.pathname;
      const say = (msg) => { status.hidden = false; status.textContent = msg; };
      if (!SITE.formEndpoint) {
        say("This form isn't connected yet. Please call " + SITE.phone + " or email " + SITE.email + " and Derek's team will help right away.");
        return;
      }
      const sendBtn = $("button[type=submit]", form);
      sendBtn.disabled = true;
      try {
        const res = await fetch(SITE.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        say("Thanks, we have it. Derek's team will reach out within one business day.");
      } catch (err) {
        say("That didn't go through. Please try again, or call " + SITE.phone + ".");
      } finally {
        sendBtn.disabled = false;
      }
    });
  });

  /* ---------- Copy buttons ---------- */
  $$("[data-copy]").forEach((b) => b.addEventListener("click", () => {
    const label = b.textContent;
    const done = () => { b.textContent = "Copied"; setTimeout(() => (b.textContent = label), 1600); };
    const select = () => {
      const t = document.getElementById(b.dataset.target);
      if (!t) return;
      const rg = document.createRange(); rg.selectNodeContents(t);
      const s = getSelection(); s.removeAllRanges(); s.addRange(rg);
    };
    try { navigator.clipboard.writeText(b.dataset.copy).then(done, select); } catch (e) { select(); }
  }));
})();
