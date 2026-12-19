(function () {
  "use strict";
  var USER = "Andrew1284prod";
  var API = "https://api.github.com/users/" + USER;
  var SELF = "andrew1284prod.github.io";

  /* ---------- language (shares the ab-lang key with the Bridge site) ---------- */
  var lang = localStorage.getItem("ab-lang") || "en";
  var langToggle = document.getElementById("langToggle");
  var repoGrid = document.getElementById("repoGrid");
  var reposCache = null;

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-en]").forEach(function (el) {
      var value = lang === "ru" ? el.dataset.ru : el.dataset.en;
      if (value) el.textContent = value;
    });
    if (langToggle) langToggle.textContent = lang === "ru" ? "EN" : "RU";
    renderRepos();
  }

  if (langToggle) {
    langToggle.addEventListener("click", function () {
      lang = lang === "ru" ? "en" : "ru";
      localStorage.setItem("ab-lang", lang);
      applyLang();
    });
  }

  /* ---------- theme (light by default, like the reference) ---------- */
  var savedTheme = localStorage.getItem("ab-theme");
  if (savedTheme) {
    document.documentElement.dataset.theme = savedTheme;
  } else {
    document.documentElement.dataset.theme = "light";
  }
  var themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("ab-theme", next);
    });
  }

  /* ---------- wallpaper (Ryo art background, on by default) ---------- */
  var wallpaperToggle = document.getElementById("wallpaperToggle");
  function applyWallpaper(on) {
    document.body.classList.toggle("wallpaper-on", on);
    if (wallpaperToggle) wallpaperToggle.setAttribute("aria-pressed", on ? "true" : "false");
  }
  applyWallpaper(localStorage.getItem("ab-wallpaper") !== "off");
  if (wallpaperToggle) {
    wallpaperToggle.addEventListener("click", function () {
      var next = !document.body.classList.contains("wallpaper-on");
      applyWallpaper(next);
      localStorage.setItem("ab-wallpaper", next ? "on" : "off");
    });
  }

  function formatCompact(n) {
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  }

  var LANG_COLORS = {
    Kotlin: "#7f52ff", Python: "#e8a81c", Java: "#e76f00",
    HTML: "#e34c26", CSS: "#663399", JavaScript: "#b8a400", TypeScript: "#3178c6"
  };

  /* ---------- projects: rendered from the live GitHub API ---------- */
  function renderRepos() {
    if (!repoGrid || !reposCache) return;
    repoGrid.textContent = "";
    reposCache.forEach(function (repo, index) {
      var card = document.createElement("article");
      card.className = "repo-card tint-" + (index % 5);

      var head = document.createElement("div");
      head.className = "repo-head";
      var ico = document.createElement("span");
      ico.className = "repo-ico";
      ico.setAttribute("aria-hidden", "true");
      ico.textContent = (repo.name || "?").charAt(0).toUpperCase();
      head.appendChild(ico);
      var nameLink = document.createElement("a");
      nameLink.className = "repo-name";
      nameLink.href = repo.html_url || "#";
      nameLink.target = "_blank";
      nameLink.rel = "noreferrer";
      nameLink.textContent = repo.name || "";
      head.appendChild(nameLink);
      if (repo.fork) {
        var fork = document.createElement("span");
        fork.className = "repo-fork";
        fork.textContent = lang === "ru" ? "форк" : "fork";
        head.appendChild(fork);
      }
      card.appendChild(head);

      if (repo.description) {
        var desc = document.createElement("p");
        desc.className = "repo-desc";
        desc.textContent = repo.description;
        card.appendChild(desc);
      }

      var meta = document.createElement("div");
      meta.className = "repo-meta";
      function chip(text) {
        var el = document.createElement("span");
        el.className = "chip-meta";
        el.textContent = text;
        return el;
      }
      if (repo.language) {
        var langEl = chip("");
        var dot = document.createElement("span");
        dot.className = "lang-dot";
        dot.style.setProperty("--d", LANG_COLORS[repo.language] || "#8a86a8");
        langEl.appendChild(dot);
        langEl.appendChild(document.createTextNode(repo.language));
        meta.appendChild(langEl);
      }
      meta.appendChild(chip("★ " + formatCompact(repo.stargazers_count || 0)));
      meta.appendChild(chip("⑂ " + formatCompact(repo.forks_count || 0)));
      meta.appendChild(chip((lang === "ru" ? "обновлён " : "updated ") + (repo.updated_at || "").slice(0, 10)));
      if (repo.homepage) {
        var site = document.createElement("a");
        site.className = "repo-site";
        site.href = repo.homepage;
        site.target = "_blank";
        site.rel = "noreferrer";
        site.textContent = lang === "ru" ? "сайт ↗" : "site ↗";
        meta.appendChild(site);
      }
      card.appendChild(meta);
      repoGrid.appendChild(card);
    });
  }

  fetch(API + "/repos?per_page=100&type=owner&sort=updated", { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (repos) {
      reposCache = (repos || []).filter(function (repo) { return repo.name !== SELF; });
      var totalStars = 0;
      reposCache.forEach(function (repo) { totalStars += repo.stargazers_count || 0; });
      var starsEl = document.getElementById("statStars");
      if (starsEl) starsEl.textContent = formatCompact(totalStars);
      renderRepos();
    })
    .catch(function () {
      if (repoGrid) {
        repoGrid.textContent = lang === "ru"
          ? "Не удалось загрузить репозитории с GitHub. Список — на моём профиле."
          : "Could not load repositories from GitHub. See my profile instead.";
      }
    });

  /* ---------- profile stats + latest Bridge build ---------- */
  fetch(API, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (user) {
      var reposEl = document.getElementById("statRepos");
      if (reposEl) reposEl.textContent = formatCompact(user.public_repos || 0);
      var sinceEl = document.getElementById("statSince");
      if (sinceEl) sinceEl.textContent = (user.created_at || "").slice(0, 4) || "—";
    })
    .catch(function () {});

  fetch("https://api.github.com/repos/" + USER + "/andrew-bridge/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (rel) {
      var text = rel.tag_name || rel.name || "—";
      document.querySelectorAll("[data-bridge-ver]").forEach(function (el) { el.textContent = text; });
    })
    .catch(function () {});

  /* ---------- Ryo easter eggs ---------- */
  var RYO = [
    "assets/ryo-real/ryo-bass.png",
    "assets/ryo-real/ryo-happy.png",
    "assets/ryo-real/ryo-tea.png",
    "assets/ryo-real/ryo-cat.png",
    "assets/ryo-real/ryo-sleepy.png"
  ];
  var buddyImg = document.getElementById("ryoBuddyImg");
  var buddyIndex = 0;
  var BUDDY_ANIMS = ["ryo-anim-pop", "ryo-anim-flip", "ryo-anim-bounce", "ryo-anim-wiggle"];

  function advanceBuddy() {
    buddyIndex = (buddyIndex + 1) % RYO.length;
    if (!buddyImg) return;
    buddyImg.src = RYO[buddyIndex];
    BUDDY_ANIMS.forEach(function (c) { buddyImg.classList.remove(c); });
    void buddyImg.offsetWidth;
    buddyImg.classList.add(BUDDY_ANIMS[buddyIndex % BUDDY_ANIMS.length]);
  }

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reducedMotion) setInterval(advanceBuddy, 3000);

  /* ---------- scroll-scrubbed paper tear + wallpaper flow (reversible) ---------- */
  var heroEl = document.querySelector(".hero");
  var tearEl = document.querySelector(".hero-tear");
  var crackEl = document.querySelector(".hero-crack");
  var heroArtEl = document.querySelector(".hero-art");
  var pageWallpaperEl = document.querySelector(".wallpaper");
  var viewportH = window.innerHeight || 800;
  var SCROLL_RANGE = viewportH * 1.25;
  var docH = (document.documentElement && document.documentElement.scrollHeight) || 0;
  if (docH - viewportH > SCROLL_RANGE) SCROLL_RANGE = docH - viewportH + 50;
  var HOLD = 0.4, CRACK = 0.55, TEAR = 0.7;
  var TEAR_CLIP = "polygon(0 0, 100% 0, 100% 71.5%, 0% 71.5%)";
  var cutSticky = false;

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function smooth(t) { t = clamp01(t); return t * t * (3 - 2 * t); }

  function applyScrollFx() {
    if (!heroEl) return;
    var y = window.scrollY || 0;
    if (y <= 0) cutSticky = false;
    var p = clamp01(y / SCROLL_RANGE);
    if (y > 0 && p >= 1) cutSticky = true;
    var cut = cutSticky;
    if (reducedMotion) {
      cut = y > 50;
      if (crackEl) crackEl.style.opacity = "0";
      if (tearEl) { tearEl.style.opacity = "0"; tearEl.style.transform = "none"; }
      if (cut) {
        heroEl.style.clipPath = TEAR_CLIP;
        if (heroArtEl) heroArtEl.style.clipPath = "inset(0 0 28.5% 0)";
        if (pageWallpaperEl) pageWallpaperEl.style.display = "block";
      } else {
        heroEl.style.clipPath = "";
        if (heroArtEl) heroArtEl.style.clipPath = "";
        if (pageWallpaperEl) pageWallpaperEl.style.display = "none";
      }
      return;
    }
    var crackP = smooth(clamp01((p - HOLD) / (CRACK - HOLD)));
    var tearP = clamp01((p - CRACK) / (TEAR - CRACK));
    if (crackEl) crackEl.style.opacity = cut ? "1" : crackP.toFixed(3);
    if (tearEl) {
      if (cut) {
        tearEl.style.opacity = "0";
        tearEl.style.transform = "none";
      } else if (tearP < 1) {
        tearEl.style.opacity = tearP.toFixed(3);
        tearEl.style.transform = "none";
      } else {
        var g = clamp01((p - TEAR) / (1 - TEAR));
        tearEl.style.opacity = (1 - g).toFixed(3);
        tearEl.style.transform = "translateY(" + (g * 260).toFixed(0) + "px) scale(" + (1 - g * 0.4).toFixed(2) + ")";
      }
    }
    var scaleY = 1;
    if (p > 0) scaleY = 1 + 0.08 * smooth(clamp01(p / CRACK));
    heroEl.style.transform = p === 0 ? "" : "scale(1," + scaleY.toFixed(3) + ")";
    if (cut) {
      heroEl.style.clipPath = TEAR_CLIP;
      if (heroArtEl) heroArtEl.style.clipPath = "inset(0 0 28.5% 0)";
      if (pageWallpaperEl) pageWallpaperEl.style.display = "block";
    } else {
      heroEl.style.clipPath = "";
      if (heroArtEl) heroArtEl.style.clipPath = "";
      if (pageWallpaperEl) pageWallpaperEl.style.display = "none";
    }
  }

  var scrollTicking = false;
  function onScrollFx() {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(function () { applyScrollFx(); scrollTicking = false; });
    }
  }
  window.addEventListener("scroll", onScrollFx, { passive: true });
  window.addEventListener("resize", onScrollFx);
  applyScrollFx();

  /* ---------- scroll reveal ---------- */
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(function (el) { observer.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("visible"); });
  }

  applyLang();
})();
