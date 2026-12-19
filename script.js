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

  /* ---------- hero "learn more" explosion ---------- */
  var learnMoreBtn = document.getElementById("learnMoreBtn");
  var afterHero = document.getElementById("afterHero");
  var heroZone = document.querySelector(".hero-zone");
  var heroPanel = document.querySelector(".hero");
  var exploded = false;

  function revealAfterHero() {
    if (afterHero) {
      afterHero.classList.remove("hidden-until-boom");
      // force reflow then reveal
      void afterHero.offsetWidth;
      afterHero.classList.add("revealed");
    }
  }

  function shatterHero() {
    if (!heroPanel || exploded) return;
    exploded = true;
    heroPanel.classList.add("shattering");
    var heroW = heroPanel.offsetWidth;
    var heroH = heroPanel.offsetHeight;
    var computed = getComputedStyle(heroPanel);
    // keep dark hero look but drop the wallpaper photo layer
    var bgImage = "linear-gradient(100deg, rgba(9, 8, 24, 0.84), rgba(9, 8, 24, 0.72) 55%, rgba(9, 8, 24, 0.86)), radial-gradient(560px 300px at 12% 0%, rgba(139, 124, 245, .38), transparent 65%), radial-gradient(520px 300px at 88% 8%, rgba(255, 143, 195, .22), transparent 65%), linear-gradient(180deg, #100e1d, #100e1d)";
    var bgSize = "cover, auto, auto, auto";
    var bgPos = "center, center, center, center";
    // freeze the hero look, then hide original content (shards will show it)
    heroPanel.style.backgroundImage = "none";
    heroPanel.style.backgroundColor = "transparent";
    if (reducedMotion) {
      document.body.classList.add("wallpaper-revealed");
      heroPanel.classList.add("hero-gone");
      revealAfterHero();
      return;
    }

    var kids = Array.prototype.slice.call(heroPanel.children);
    var heroSnapshot = heroPanel.innerHTML;
    kids.forEach(function (k) { k.style.visibility = "hidden"; });

    var host = document.createElement("div");
    host.style.position = "absolute";
    host.style.inset = "0";
    host.style.zIndex = "30";
    host.style.pointerEvents = "none";
    host.style.overflow = "visible";
    heroPanel.appendChild(host);

    var cols = 7, rows = 5;
    var shardW = heroW / cols;
    var shardH = heroH / rows;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = c * shardW;
        var y = r * shardH;
        var w = shardW + 1.5;
        var h = shardH + 1.5;

        var shard = document.createElement("div");
        shard.className = "hero-shard";
        shard.style.left = x + "px";
        shard.style.top = y + "px";
        shard.style.width = w + "px";
        shard.style.height = h + "px";
        shard.style.overflow = "hidden";
        shard.style.backgroundImage = bgImage;
        shard.style.backgroundSize = bgSize;
        shard.style.backgroundPosition = bgPos;

        // inner slice: full hero content shifted so this shard shows the right piece
        var inner = document.createElement("div");
        inner.style.position = "absolute";
        inner.style.left = (-x) + "px";
        inner.style.top = (-y) + "px";
        inner.style.width = heroW + "px";
        inner.style.height = heroH + "px";
        inner.style.pointerEvents = "none";
        inner.innerHTML = heroSnapshot;
        // avoid duplicate IDs in clones
        inner.querySelectorAll("[id]").forEach(function (n) { n.removeAttribute("id"); });
        shard.appendChild(inner);

        // jagged edges
        shard.style.clipPath = "polygon(" +
          Math.max(0, 3 + Math.random()*12).toFixed(1) + "% " + Math.max(0, 3 + Math.random()*12).toFixed(1) + "%," +
          (100 - Math.random()*12).toFixed(1) + "% " + Math.max(0, Math.random()*12).toFixed(1) + "%," +
          (100 - Math.random()*12).toFixed(1) + "% " + (100 - Math.random()*12).toFixed(1) + "%," +
          Math.max(0, Math.random()*12).toFixed(1) + "% " + (100 - Math.random()*12).toFixed(1) + "%)";
        host.appendChild(shard);
      }
    }

    // reveal wallpaper (page background)
    document.body.classList.add("wallpaper-revealed");

    // explode on next frame
    requestAnimationFrame(function () {
      var shards = host.querySelectorAll(".hero-shard");
      for (var i = 0; i < shards.length; i++) {
        (function (sh, idx) {
          var sr = Math.floor(idx / cols);
          var sc = idx % cols;
          var cx = (cols - 1) / 2;
          var cy = (rows - 1) / 2;
          var dx = (sc - cx) + (Math.random() - 0.5) * 1.2;
          var dy = (sr - cy) + (Math.random() - 0.5) * 1.2;
          var dist = 180 + Math.random() * 260;
          var tx = dx * dist;
          var ty = dy * dist - (40 + Math.random() * 120);
          var rot = (Math.random() - 0.5) * 120;
          var delay = Math.random() * 120;
          sh.style.transitionDelay = delay.toFixed(0) + "ms";
          requestAnimationFrame(function () {
            sh.style.transform = "translate(" + tx.toFixed(0) + "px," + ty.toFixed(0) + "px) rotate(" + rot.toFixed(1) + "deg) scale(" + (0.7 + Math.random()*0.25).toFixed(2) + ")";
            sh.classList.add("boom");
          });
        })(shards[i], i);
      }
    });

    // after explosion: hide hero, show content
    setTimeout(function () {
      heroPanel.classList.add("hero-gone");
      if (heroZone) {
        heroZone.style.minHeight = "0";
        heroZone.style.paddingTop = "18px";
      }
      revealAfterHero();
      // scroll a bit to reveal content naturally
      var about = document.getElementById("about");
      if (about) {
        var top = about.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({ top: Math.max(0, top - 40), behavior: "smooth" });
      }
    }, 1050);
  }

  if (learnMoreBtn) {
    learnMoreBtn.addEventListener("click", function () {
      if (exploded) return;
      learnMoreBtn.classList.add("leaving");
      setTimeout(shatterHero, 420);
    });
  }

  // nav/anchor links should not lead to hidden content
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (!id || id === "#top") return;
      if (exploded) return;
      // reveal content immediately (no explosion) so the anchor works
      e.preventDefault();
      document.body.classList.add("wallpaper-revealed");
      heroPanel.classList.add("hero-gone");
      exploded = true;
      revealAfterHero();
      var target = document.querySelector(id);
      if (target) target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    });
  });

  // if user lands mid-page (anchor), skip animation
  if (location.hash && location.hash !== "#top") {
    // don't auto-explode; just show content
    // (user may want to see the hero)
  }

  // Make sure afterHero is visible by default only after we decide; keep it visible for no-JS? 
  // We'll reveal it by default if JS didn't run? No-JS would miss this; but site already relies on JS.
  // Keep content visible initially (progressive enhancement) — we'll only hide if we want the "reveal after" effect.
  // The user asked: "потом уже появляется следующая инфа на странице" so hide until boom.
  if (afterHero) afterHero.classList.add("hidden-until-boom");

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
