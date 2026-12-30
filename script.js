(function () {
  "use strict";
  var USER = "Andrew1284prod";
  var API = "https://api.github.com/users/" + USER;
  var SELF = "andrew1284prod.github.io";
  var GH_HEADERS = { Accept: "application/vnd.github+json" };
  var ACTIVITY_KEY = "ab-activity-v3";
  var ACTIVITY_TTL = 10 * 60 * 1000;

  /* ---------- language (shares the ab-lang key with the Bridge site) ---------- */
  var lang = localStorage.getItem("ab-lang") || "en";
  var langToggle = document.getElementById("langToggle");
  var repoGrid = document.getElementById("repoGrid");
  var reposCache = null;
  var activityState = null;
  var featuredState = null;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function t(en, ru) {
    return lang === "ru" ? ru : en;
  }

  function setBilingual(el, en, ru) {
    if (!el) return;
    el.dataset.en = en;
    el.dataset.ru = ru;
    el.textContent = t(en, ru);
  }

  var REPO_COPY = {
    "andrew-bridge": {
      en: "Android phone ↔ Linux PC over the local network — files, notifications, clipboard, notes, a real PTY terminal, media controls, a remote PC-screen view with mouse & keyboard, quick actions and a virtual gamepad with rumble; a small server on the PC and an app on the phone, so the boring distance between them disappears",
      ru: "Мост Android-телефон ↔ Linux-ПК по локальной сети — файлы, уведомления, буфер обмена, заметки, настоящий PTY-терминал, управление медиа, экран ПК с мышью и клавиатурой, быстрые действия и виртуальный геймпад с вибрацией; маленький сервер на ПК и приложение на телефоне, и скучное расстояние между ними исчезает"
    },
    "PlayListPlayer": {
      en: "Lightweight terminal player for YouTube playlists and local audio — Go + tcell, own ffmpeg playback engine, downloads panel, auto-saving settings, compact mini mode, custom language packs and a versionless AppImage installer",
      ru: "Лёгкий терминальный плеер для плейлистов YouTube и локального аудио — Go + tcell, свой движок на ffmpeg, панель загрузок, настройки с автосохранением, компактный мини-режим, свои языковые паки и безверсионный AppImage-установщик"
    },
    "ytdlp-go": {
      en: "Audio-focused YouTube downloader written in Go with zero third-party dependencies",
      ru: "Ориентированный на аудио загрузчик с YouTube на Go и без сторонних зависимостей"
    },
    "chrono-toolkit-mod": {
      en: "Speedrun timer, lobby and split tracker for Minecraft 1.21.1 on NeoForge",
      ru: "Таймер спидранна, лобби и трекер сплитов для Minecraft 1.21.1 на NeoForge"
    },
    "pills-for-illness-mod": {
      en: "Minecraft 1.12.2 mod repository with pills, illnesses and survival tweaks",
      ru: "Репозиторий модов для Minecraft 1.12.2 с таблетками, болезнями и выживанием"
    },
    "my-website-for-school": {
      en: "My school project website, built with plain HTML, CSS and a little JavaScript",
      ru: "Мой школьный сайт на чистом HTML, CSS и немного JavaScript"
    }
  };

  var REPO_TITLES = {
    "andrew-bridge": "Andrew's Bridge"
  };

  var REPO_TAGS = {
    "andrew-bridge": ["phone", "PC", "one Wi-Fi", "files", "terminal", "gamepad", "notes", "clipboard", "notifications"],
    "PlayListPlayer": ["terminal", "YouTube", "Go + tcell", "ffmpeg", "queue", "downloads", "mini mode", "VSync", "language packs"],
    "ytdlp-go": ["Go", "audio", "YouTube", "zero deps", "CLI"],
    "chrono-toolkit-mod": ["Minecraft 1.21.1", "speedrun", "timer", "splits", "NeoForge"],
    "pills-for-illness-mod": ["Minecraft 1.12.2", "Java", "mods", "pills", "survival"],
    "my-website-for-school": ["school", "HTML", "CSS", "JavaScript"]
  };

  var FALLBACK_REPO = {
    name: "andrew-bridge",
    html_url: "https://github.com/Andrew1284prod/andrew-bridge",
    homepage: "https://andrew1284prod.github.io/andrew-bridge/"
  };

  function repoText(repo) {
    var copy = REPO_COPY[repo.name];
    if (copy) return copy[lang] || copy.en || repo.description || "";
    return repo.description || "";
  }

  function repoTitle(repo) {
    return REPO_TITLES[repo.name] || repo.name || "";
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-en]").forEach(function (el) {
      var value = lang === "ru" ? el.dataset.ru : el.dataset.en;
      if (value) el.textContent = value;
    });
    if (langToggle) langToggle.textContent = lang === "ru" ? "EN" : "RU";
    renderRepos();
    renderFeatured();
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

  /* ---------- scroll progress line ---------- */
  var progressBar = document.getElementById("scrollProgressBar");
  if (progressBar) {
    var progressQueued = false;
    var updateProgress = function () {
      progressQueued = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressBar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    };
    var queueProgress = function () {
      if (progressQueued) return;
      progressQueued = true;
      requestAnimationFrame(updateProgress);
    };
    window.addEventListener("scroll", queueProgress, { passive: true });
    window.addEventListener("resize", queueProgress);
    updateProgress();
  }

  function formatCompact(n) {
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  }

  var LANG_COLORS = {
    Kotlin: "#7f52ff", Go: "#00add8", Python: "#e8a81c", Java: "#e76f00",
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
      nameLink.textContent = repoTitle(repo);
      head.appendChild(nameLink);
      if (repo.fork) {
        var fork = document.createElement("span");
        fork.className = "repo-fork";
        fork.textContent = lang === "ru" ? "форк" : "fork";
        head.appendChild(fork);
      }
      card.appendChild(head);

      var descText = repoText(repo);
      if (descText) {
        var desc = document.createElement("p");
        desc.className = "repo-desc";
        desc.textContent = descText;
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
      if (activityState && activityState.counts && Object.prototype.hasOwnProperty.call(activityState.counts, repo.name)) {
        var commits = activityState.counts[repo.name] || 0;
        var win = activityState.windowHours === 12
          ? (lang === "ru" ? "12ч" : "12h")
          : (lang === "ru" ? "3д" : "3d");
        meta.appendChild(chip("↑ " + commits + (lang === "ru" ? " за " : " in ") + win));
      }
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

  /* ---------- most active repo: 12h commits, then 3d fallback ---------- */
  var featuredName = document.getElementById("featuredName");
  var featuredDesc = document.getElementById("featuredDesc");
  var featuredBadge = document.getElementById("featuredBadge");
  var featuredActivity = document.getElementById("featuredActivity");
  var featuredActivityText = document.getElementById("featuredActivityText");
  var featuredSiteLink = document.getElementById("featuredSiteLink");
  var featuredRepoLink = document.getElementById("featuredRepoLink");
  var featuredStickers = document.querySelectorAll(".featured-decor .sticker");

  function commitCount(repo, sinceIso) {
    var branch = repo.default_branch || "main";
    var url = "https://api.github.com/repos/" + USER + "/" + encodeURIComponent(repo.name) +
      "/commits?sha=" + encodeURIComponent(branch) +
      "&since=" + encodeURIComponent(sinceIso) + "&per_page=100";
    return fetch(url, { headers: GH_HEADERS })
      .then(function (r) {
        if (!r.ok) return { name: repo.name, ok: false, count: 0 };
        return r.json().then(function (list) {
          return { name: repo.name, ok: true, count: Array.isArray(list) ? list.length : 0 };
        });
      })
      .catch(function () { return { name: repo.name, ok: false, count: 0 }; });
  }

  function fetchCounts(repos, sinceMs) {
    var sinceIso = new Date(sinceMs).toISOString();
    var recent = repos.filter(function (repo) {
      var pushed = Date.parse(repo.pushed_at || repo.updated_at || "");
      return isNaN(pushed) || pushed >= sinceMs - 60000;
    });
    if (!recent.length) return Promise.resolve({ ok: true, results: [] });
    return Promise.all(recent.map(function (repo) {
      return commitCount(repo, sinceIso);
    })).then(function (results) {
      return {
        ok: results.some(function (r) { return r.ok; }),
        results: results
      };
    });
  }

  function finishCounts(repos, results, windowHours) {
    var counts = {};
    repos.forEach(function (r) { counts[r.name] = 0; });
    var total = 0;
    results.forEach(function (r) {
      if (r.ok) {
        counts[r.name] = r.count;
        total += r.count;
      }
    });
    var bestRepo = null;
    var bestCount = -1;
    repos.forEach(function (repo) {
      var c = counts[repo.name] || 0;
      if (!bestRepo || c > bestCount || (c === bestCount && (repo.pushed_at || "") > (bestRepo.pushed_at || ""))) {
        bestRepo = repo;
        bestCount = c;
      }
    });
    return {
      counts: counts,
      total: total,
      windowHours: windowHours,
      repoName: bestRepo ? bestRepo.name : ""
    };
  }

  function applyActivityState(state, repo) {
    activityState = state;
    featuredState = {
      repo: repo,
      count: state.counts[repo.name] || 0,
      windowHours: state.windowHours,
      total: state.total,
      allZero: state.total === 0
    };
    renderFeatured();
    renderRepos();
  }

  function renderFeatured() {
    if (!featuredState || !featuredState.repo) {
      if (featuredBadge) featuredBadge.hidden = true;
      if (featuredActivity) featuredActivity.removeAttribute("data-window");
      setBilingual(featuredActivityText, "Counting commits", "Считаю коммиты");
      return;
    }
    var repo = featuredState.repo;
    var fallback = !!featuredState.fallback;
    var hours = featuredState.windowHours;
    var count = featuredState.count || 0;

    if (featuredName) {
      featuredName.removeAttribute("data-en");
      featuredName.removeAttribute("data-ru");
      featuredName.textContent = repoTitle(repo);
    }
    if (featuredDesc) {
      featuredDesc.removeAttribute("data-en");
      featuredDesc.removeAttribute("data-ru");
      featuredDesc.textContent = repoText(repo) || t("No description yet", "Описания пока нет");
    }
    if (featuredBadge) {
      if (fallback) {
        featuredBadge.hidden = true;
      } else {
        featuredBadge.hidden = false;
        featuredBadge.textContent = hours === 12 ? t("12H", "12Ч") : t("3D", "3Д");
      }
    }
    if (featuredActivity) {
      if (fallback) featuredActivity.removeAttribute("data-window");
      else featuredActivity.setAttribute("data-window", hours === 12 ? "12h" : "3d");
    }

    var en, ru;
    if (fallback) {
      en = "Live commit stats are unavailable right now — showing Andrew's Bridge";
      ru = "Живая статистика коммитов сейчас недоступна — показываю Andrew's Bridge";
    } else if (hours === 12) {
      en = "Commits in the last 12 hours: " + count;
      ru = "Коммитов за 12 часов: " + count;
    } else if (featuredState.allZero) {
      en = "No commits in the last 12 hours or 3 days — showing the most recently pushed repo";
      ru = "За 12 часов и 3 дня коммитов нет — показываю самый свежий по push";
    } else {
      en = "No commits in the last 12 hours — counting the last 3 days: " + count;
      ru = "За 12 часов коммитов нет — считаю за 3 дня: " + count;
    }
    setBilingual(featuredActivityText, en, ru);

    if (featuredRepoLink) {
      featuredRepoLink.href = repo.html_url || ("https://github.com/" + USER + "/" + repo.name);
    }
    if (featuredSiteLink) {
      if (repo.homepage) {
        featuredSiteLink.href = repo.homepage;
        featuredSiteLink.hidden = false;
      } else {
        featuredSiteLink.hidden = true;
      }
    }
    var tags = REPO_TAGS[repo.name];
    if (!tags) {
      tags = [];
      if (repo.language) tags.push(repo.language);
      tags.push("GitHub", "open source");
    }
    featuredStickers.forEach(function (el, i) {
      if (i < tags.length) {
        el.textContent = tags[i];
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });
  }

  function showFeaturedFallback() {
    var repo = null;
    if (reposCache) {
      reposCache.forEach(function (r) {
        if (r.name === "andrew-bridge") repo = r;
      });
    }
    activityState = null;
    featuredState = { repo: repo || FALLBACK_REPO, fallback: true };
    renderFeatured();
    renderRepos();
  }

  function loadActivity(repos) {
    if (!repos || !repos.length) {
      showFeaturedFallback();
      return;
    }
    var repoKey = repos.map(function (r) { return r.name; }).join(",");
    try {
      var cached = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "null");
      if (cached && cached.repoKey === repoKey && cached.state &&
          Date.now() - cached.at < ACTIVITY_TTL) {
        var cachedRepo = null;
        repos.forEach(function (r) {
          if (r.name === cached.state.repoName) cachedRepo = r;
        });
        if (cachedRepo) {
          applyActivityState(cached.state, cachedRepo);
          return;
        }
      }
    } catch (e) {}

    featuredState = { repo: null };
    renderFeatured();

    var now = Date.now();
    fetchCounts(repos, now - 12 * 3600 * 1000).then(function (res12) {
      if (!res12.ok) throw new Error("activity unavailable");
      var total12 = res12.results.reduce(function (a, r) { return a + (r.ok ? r.count : 0); }, 0);
      if (total12 > 0) return finishCounts(repos, res12.results, 12);
      return fetchCounts(repos, now - 72 * 3600 * 1000).then(function (res72) {
        if (!res72.ok) throw new Error("activity unavailable");
        return finishCounts(repos, res72.results, 72);
      });
    }).then(function (state) {
      var repo = null;
      repos.forEach(function (r) {
        if (r.name === state.repoName) repo = r;
      });
      if (!repo) repo = repos[0];
      try {
        localStorage.setItem(ACTIVITY_KEY, JSON.stringify({
          at: Date.now(),
          repoKey: repoKey,
          state: state
        }));
      } catch (e) {}
      applyActivityState(state, repo);
    }).catch(function () {
      showFeaturedFallback();
    });
  }

  fetch(API + "/repos?per_page=100&type=owner&sort=updated", { headers: GH_HEADERS })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (repos) {
      reposCache = (repos || []).filter(function (repo) { return repo.name !== SELF && !repo.fork; });
      var totalStars = 0;
      reposCache.forEach(function (repo) { totalStars += repo.stargazers_count || 0; });
      var starsEl = document.getElementById("statStars");
      if (starsEl) starsEl.textContent = formatCompact(totalStars);
      renderRepos();
      loadActivity(reposCache);
    })
    .catch(function () {
      if (repoGrid) {
        repoGrid.textContent = lang === "ru"
          ? "Не удалось загрузить репозитории с GitHub, список — на моём профиле"
          : "Could not load repositories from GitHub, see my profile instead";
      }
      showFeaturedFallback();
    });

  /* ---------- profile stats + latest Bridge build ---------- */
  fetch(API, { headers: GH_HEADERS })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (user) {
      var reposEl = document.getElementById("statRepos");
      if (reposEl) reposEl.textContent = formatCompact(user.public_repos || 0);
      var sinceEl = document.getElementById("statSince");
      if (sinceEl) sinceEl.textContent = (user.created_at || "").slice(0, 4) || "—";
    })
    .catch(function () {});

  fetch("https://api.github.com/repos/" + USER + "/andrew-bridge/releases/latest", { headers: GH_HEADERS })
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
  var RYO_LINES = [
    { en: "Bassline ready", ru: "Бас наготове" },
    { en: "That's part of me, that's madness", ru: "Это часть меня, это безумие" },
    { en: "Tea first, then music", ru: "Сначала чай, потом музыка" },
    { en: "Cat ears detected", ru: "Обнаружены кошачьи ушки" },
    { en: "Sleepy, but the bass goes on", ru: "Сонно, но бас не останавливается" }
  ];
  var RYO_SECRET = { en: "Seven clicks — full Ryo mode, haha", ru: "Семь кликов — полный режим Рё, ха-ха" };
  var buddyImg = document.getElementById("ryoBuddyImg");
  var buddyWrap = document.getElementById("ryoBuddyWrap");
  var buddyIndex = 0;
  var buddyClicks = 0;
  var buddyTimer = null;
  var toastEl = null;
  var toastTimer = null;
  var audioCtx = null;
  var BUDDY_ANIMS = ["ryo-anim-pop", "ryo-anim-flip", "ryo-anim-bounce", "ryo-anim-wiggle"];

  function advanceBuddy() {
    buddyIndex = (buddyIndex + 1) % RYO.length;
    if (!buddyImg) return;
    buddyImg.src = RYO[buddyIndex];
    BUDDY_ANIMS.forEach(function (c) { buddyImg.classList.remove(c); });
    void buddyImg.offsetWidth;
    buddyImg.classList.add(BUDDY_ANIMS[buddyIndex % BUDDY_ANIMS.length]);
  }

  function restartBuddyTimer() {
    if (buddyTimer) clearInterval(buddyTimer);
    if (!reducedMotion) buddyTimer = setInterval(advanceBuddy, 3000);
  }

  function playBassRiff() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      [55, 65.41, 73.42].forEach(function (freq, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        var at = now + i * 0.11;
        osc.type = "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.07, at + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.15);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(at);
        osc.stop(at + 0.16);
      });
    } catch (e) {}
  }

  function showRyoToast(text) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "ryo-toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  function ryoClicked() {
    buddyClicks += 1;
    advanceBuddy();
    playBassRiff();
    restartBuddyTimer();
    if (buddyClicks % 7 === 0) {
      document.body.classList.add("ryo-party");
      setTimeout(function () { document.body.classList.remove("ryo-party"); }, 1700);
      showRyoToast(t(RYO_SECRET.en, RYO_SECRET.ru));
      return;
    }
    var line = RYO_LINES[buddyIndex] || RYO_LINES[0];
    showRyoToast(t(line.en, line.ru));
  }

  if (buddyWrap) buddyWrap.addEventListener("click", ryoClicked);
  document.querySelectorAll("[data-ryo]").forEach(function (el) {
    el.addEventListener("click", ryoClicked);
  });
  restartBuddyTimer();

  /* ---------- nav stays locked until "Learn more" reveals the page ---------- */
  document.querySelectorAll(".nav-jump").forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (!document.body.classList.contains("page-open")) e.preventDefault();
    });
  });

  /* ---------- hero "learn more" explosion ---------- */
  var learnMoreBtn = document.getElementById("learnMoreBtn");
  var afterHero = document.getElementById("afterHero");
  var heroZone = document.querySelector(".hero-zone");
  var heroPanel = document.querySelector(".hero");
  var exploded = false;

  function revealAfterHero() {
    document.body.classList.add("page-open");
    if (afterHero) {
      afterHero.classList.remove("hidden-until-boom");
      void afterHero.offsetWidth;
      afterHero.classList.add("revealed");
    }
  }

  function finishHero() {
    if (heroPanel) heroPanel.classList.add("hero-gone");
    if (heroZone) {
      heroZone.style.minHeight = "0";
      heroZone.style.paddingTop = "18px";
    }
    document.body.classList.add("wallpaper-revealed");
    exploded = true;
    revealAfterHero();
  }

  function shatterHero() {
    if (!heroPanel || exploded) return;
    exploded = true;
    heroPanel.classList.add("shattering");
    var heroW = heroPanel.offsetWidth;
    var heroH = heroPanel.offsetHeight;
    var bgImage = "linear-gradient(100deg, rgba(9, 8, 24, 0.84), rgba(9, 8, 24, 0.72) 55%, rgba(9, 8, 24, 0.86)), radial-gradient(560px 300px at 12% 0%, rgba(139, 124, 245, .38), transparent 65%), radial-gradient(520px 300px at 88% 8%, rgba(255, 143, 195, .22), transparent 65%), linear-gradient(180deg, #100e1d, #100e1d)";
    var bgSize = "cover, auto, auto, auto";
    var bgPos = "center, center, center, center";
    heroPanel.style.backgroundImage = "none";
    heroPanel.style.backgroundColor = "transparent";
    if (reducedMotion) {
      finishHero();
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

        var inner = document.createElement("div");
        inner.style.position = "absolute";
        inner.style.left = (-x) + "px";
        inner.style.top = (-y) + "px";
        inner.style.width = heroW + "px";
        inner.style.height = heroH + "px";
        inner.style.pointerEvents = "none";
        inner.innerHTML = heroSnapshot;
        inner.querySelectorAll("[id]").forEach(function (n) { n.removeAttribute("id"); });
        shard.appendChild(inner);

        shard.style.clipPath = "polygon(" +
          Math.max(0, 3 + Math.random()*12).toFixed(1) + "% " + Math.max(0, 3 + Math.random()*12).toFixed(1) + "%," +
          (100 - Math.random()*12).toFixed(1) + "% " + Math.max(0, Math.random()*12).toFixed(1) + "%," +
          (100 - Math.random()*12).toFixed(1) + "% " + (100 - Math.random()*12).toFixed(1) + "%," +
          Math.max(0, Math.random()*12).toFixed(1) + "% " + (100 - Math.random()*12).toFixed(1) + "%" + ")";
        host.appendChild(shard);
      }
    }

    document.body.classList.add("wallpaper-revealed");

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

    setTimeout(function () {
      finishHero();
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

  // Deep links open the page immediately instead of landing on a closed hero.
  if (location.hash && location.hash !== "#top") {
    var deepTarget = document.querySelector(location.hash);
    if (deepTarget) {
      finishHero();
      setTimeout(function () {
        deepTarget.scrollIntoView({ behavior: "auto", block: "start" });
      }, 0);
    }
  }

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
