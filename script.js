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
    updateRyoSpeech();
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
    { src: "assets/ryo-real/ryo-bass.png", en: "hey. i'm ryo — the bassist of this page.", ru: "привет. я рё — басистка этой страницы." },
    { src: "assets/ryo-real/ryo-happy.png", en: "shh. secret stash of riffs in here.", ru: "тсс. тут секретный запас риффов." },
    { src: "assets/ryo-real/ryo-tea.png", en: "tea first. projects later.", ru: "сначала чай. потом проекты." },
    { src: "assets/ryo-real/ryo-cat.png", en: "nya. the bass goes nya now.", ru: "ня. бас теперь мяукает." },
    { src: "assets/ryo-real/ryo-sleepy.png", en: "shh. i'm practicing looking busy.", ru: "тсс. я практикуюсь выглядеть занятой." }
  ];
  var SECRET = {
    en: "secret level unlocked: there is no money here either. hi-five for finding it.",
    ru: "секретный уровень: денег здесь тоже нет. пять за находчивость."
  };
  var BASS_NOTES = [82.41, 82.41, 98.0, 110.0, 82.41, 123.47, 98.0, 196.0];
  var audioCtx = null;

  function playBassNote(step) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var t = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      var freq = BASS_NOTES[step % BASS_NOTES.length];
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.22);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    } catch (e) { /* silent sticker, still a sticker */ }
  }

  var buddyBtn = document.getElementById("ryoBuddy");
  var buddyImg = document.getElementById("ryoBuddyImg");
  var buddySpeech = document.getElementById("ryoSpeech");
  var buddyIndex = 0;
  var buddyClicks = 0;

  function updateRyoSpeech() {
    if (!buddySpeech || buddySpeech.hidden) return;
    buddySpeech.textContent = buddyClicks === 7 ? SECRET[lang] : RYO[buddyIndex][lang];
  }

  if (buddyBtn && buddyImg && buddySpeech) {
    buddyBtn.addEventListener("click", function () {
      buddyClicks += 1;
      buddyIndex = (buddyIndex + 1) % RYO.length;
      buddyImg.src = RYO[buddyIndex].src;
      buddySpeech.hidden = false;
      updateRyoSpeech();
      buddyBtn.classList.remove("ryo-pop");
      void buddyBtn.offsetWidth;
      buddyBtn.classList.add("ryo-pop");
      playBassNote(buddyClicks);
      if (buddyClicks === 7) {
        document.documentElement.classList.add("ryo-party");
        setTimeout(function () { document.documentElement.classList.remove("ryo-party"); }, 1800);
      }
    });
  }

  var cardBtn = document.getElementById("ryoCardBtn");
  var cardImg = document.getElementById("ryoCardImg");
  var cardIndex = 2;
  if (cardBtn && cardImg) {
    cardBtn.addEventListener("click", function () {
      cardIndex = (cardIndex + 1) % RYO.length;
      cardImg.src = RYO[cardIndex].src;
      cardBtn.classList.remove("ryo-pop");
      void cardBtn.offsetWidth;
      cardBtn.classList.add("ryo-pop");
      playBassNote(cardIndex + 2);
    });
  }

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
