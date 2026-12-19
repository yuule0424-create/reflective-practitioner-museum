const safeStore={getItem(k){try{return localStorage.getItem(k)}catch(e){return null}},setItem(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
// Interactive logic for #3 反思實踐者的跨界策展館｜張心瑜 Hsin-Yu Chang
(function () {
  const STORAGE_KEYS = {
    stamps: "hsinyu_museum_stamps_v1",
    visitedCats: "hsinyu_visited_cats_v1",
    quizBest: "hsinyu_friendship_quiz_best_v1"
  };

  let earnedStamps = new Set(JSON.parse(safeStore.getItem(STORAGE_KEYS.stamps) || "[]"));
  let visitedCats = new Set(JSON.parse(safeStore.getItem(STORAGE_KEYS.visitedCats) || "[]"));

  function earnStamp(id) {
    if (!earnedStamps.has(id)) {
      earnedStamps.add(id);
      safeStore.setItem(STORAGE_KEYS.stamps, JSON.stringify([...earnedStamps]));
      renderPassport();
    }
  }

  /* =========================
     0. HERO PERSPECTIVE LENS
  ========================= */
  function initLensSwitcher() {
    const tabs = document.querySelectorAll(".lens-tab");
    const quoteEl = document.getElementById("lensQuote");
    const tagEl = document.getElementById("lensTag");
    const jumpEl = document.getElementById("lensJump");

    function applyLens(key) {
      const data = LENSES[key];
      if (!data) return;
      tabs.forEach(t => {
        const active = t.dataset.lens === key;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      quoteEl.textContent = data.quote;
      tagEl.textContent = data.tag;
      jumpEl.setAttribute("href", data.jump);
      jumpEl.textContent = data.jumpText;
    }

    tabs.forEach(t => t.addEventListener("click", () => applyLens(t.dataset.lens)));
    applyLens("basketball");
  }

  /* =========================
     1. ROOM 01: STORY ATLAS & CREDENTIALS
  ========================= */
  function initJourneyAtlas() {
    const mapNodes = document.getElementById("mapNodes");
    const pillsWrap = document.getElementById("stationPills");
    const contentEl = document.getElementById("stationContent");
    let activeId = JOURNEY_STATIONS[3].id; // Default to SCU highlight

    function render() {
      mapNodes.innerHTML = JOURNEY_STATIONS.map((s, idx) => {
        const isActive = s.id === activeId;
        const labelX = s.x > 240 ? s.x + 14 : s.x - 14;
        const anchor = s.x > 240 ? "start" : "end";
        return `
          <g class="map-node ${isActive ? "active" : ""}" data-id="${s.id}" tabindex="0" role="button" aria-label="${s.short}">
            <circle class="node-ring" cx="${s.x}" cy="${s.y}" r="16" fill="rgba(200,62,55,0.18)" stroke="#C83E37" stroke-width="1.5" />
            <circle class="node-dot" cx="${s.x}" cy="${s.y}" r="${isActive ? 9 : 6.5}" fill="${isActive ? "#C83E37" : "#182235"}" stroke="#FAF6F0" stroke-width="2.5" />
            <text x="${labelX}" y="${s.y + 4}" text-anchor="${anchor}" font-size="11.5" font-weight="${isActive ? 700 : 500}" fill="${isActive ? "#9E2A24" : "#334155"}">
              ${idx + 1}. ${s.short}
            </text>
          </g>
        `;
      }).join("");

      pillsWrap.innerHTML = JOURNEY_STATIONS.map((s, idx) => `
        <button class="station-pill ${s.id === activeId ? "active" : ""}" data-id="${s.id}" type="button">
          ${idx + 1}. ${s.short}
        </button>
      `).join("");

      const cur = JOURNEY_STATIONS.find(s => s.id === activeId);
      contentEl.innerHTML = `
        <div class="station-card-head">
          <div>
            <span class="mono-tag">CHAPTER 0${JOURNEY_STATIONS.indexOf(cur) + 1}</span>
            <h3>${cur.title}</h3>
          </div>
          <span class="station-year">${cur.year}</span>
        </div>
        <p>${cur.summary}</p>
        <ul class="station-highlights">
          ${cur.highlights.map(h => `<li>${h}</li>`).join("")}
        </ul>
        <div class="station-quote">${cur.quote}</div>
      `;

      mapNodes.querySelectorAll(".map-node").forEach(n => {
        n.addEventListener("click", () => selectStation(n.dataset.id));
        n.addEventListener("keydown", e => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectStation(n.dataset.id);
          }
        });
      });

      pillsWrap.querySelectorAll(".station-pill").forEach(btn => {
        btn.addEventListener("click", () => selectStation(btn.dataset.id));
      });
    }

    function selectStation(id) {
      activeId = id;
      earnStamp("journey");
      render();
    }

    render();
  }

  function initCredentials() {
    const grid = document.getElementById("credGrid");
    const filterBtns = document.querySelectorAll("#credFilters .chip");
    let currentCat = "all";

    function render() {
      const list = currentCat === "all" ? CREDENTIALS : CREDENTIALS.filter(c => c.cat === currentCat);
      grid.innerHTML = list.map(c => `
        <div class="cred-item">
          <strong>${c.name}</strong>
          <span>${c.detail}</span>
        </div>
      `).join("");
    }

    filterBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        currentCat = btn.dataset.cat;
        filterBtns.forEach(b => b.classList.toggle("active", b === btn));
        render();
      });
    });

    render();
  }

  /* =========================
     2. ROOM 02: ANIMATED BASKETBALL PLAYBOOK & LIGHTBOX GALLERY
  ========================= */
  function initPlaybook() {
    const tabsWrap = document.getElementById("playTabs");
    const notesWrap = document.getElementById("playNotes");
    const trailsG = document.getElementById("playTrails");
    const playersG = document.getElementById("playPlayers");
    const stepBadge = document.getElementById("courtStepBadge");
    const stepDesc = document.getElementById("courtStepDesc");
    const playBtn = document.getElementById("playAnimBtn");
    const stepBtn = document.getElementById("stepAnimBtn");
    const handBtn = document.getElementById("toggleHandBtn");
    const svgWrap = document.getElementById("svgCourtWrap");
    const handWrap = document.getElementById("handDrawnWrap");

    let playIdx = 0;
    let stepIdx = 0;
    let timer = null;
    let showHand = false;

    function renderTabs() {
      tabsWrap.innerHTML = PLAYBOOK_PLAYS.map((p, idx) => `
        <button class="play-tab ${idx === playIdx ? "active" : ""}" data-idx="${idx}" type="button">
          <strong>${p.title}</strong>
          <small>${p.date}</small>
        </button>
      `).join("");

      tabsWrap.querySelectorAll(".play-tab").forEach(btn => {
        btn.addEventListener("click", () => {
          stopAnim();
          playIdx = Number(btn.dataset.idx);
          stepIdx = 0;
          if (showHand) toggleHand();
          renderTabs();
          renderCourt();
          earnStamp("court");
        });
      });

      const play = PLAYBOOK_PLAYS[playIdx];
      notesWrap.innerHTML = `
        <h4>心瑜練球日誌要點</h4>
        <ul>${play.notes.map(n => `<li>${n}</li>`).join("")}</ul>
      `;
    }

    function renderCourt() {
      const play = PLAYBOOK_PLAYS[playIdx];
      const st = play.steps[stepIdx];

      stepBadge.textContent = `步驟 ${stepIdx + 1} / ${play.steps.length}`;
      stepDesc.textContent = st.desc;

      trailsG.innerHTML = st.trails.map(tr => {
        const isPass = tr.type === "pass";
        return `
          <line x1="${tr.x1}" y1="${tr.y1}" x2="${tr.x2}" y2="${tr.y2}"
                stroke="${isPass ? "#182235" : "#FFF8EE"}"
                stroke-width="${isPass ? 2.6 : 3.2}"
                stroke-dasharray="${isPass ? "7 6" : "none"}"
                stroke-linecap="round" opacity="0.92" />
          <circle cx="${tr.x2}" cy="${tr.y2}" r="4.5" fill="${isPass ? "#182235" : "#FFF8EE"}" />
        `;
      }).join("");

      playersG.innerHTML = st.players.map(pl => {
        const fill = pl.team === "off" ? "#C83E37" : "#182235";
        return `
          <g transform="translate(${pl.x}, ${pl.y})" style="transition: transform 0.65s ease;">
            <circle r="17" fill="${fill}" stroke="#FFF8EE" stroke-width="2.5" />
            <text y="5" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="700" font-family="DM Mono, monospace">${pl.id}</text>
          </g>
        `;
      }).join("") + `
        <g transform="translate(${st.ball.x}, ${st.ball.y})" style="transition: transform 0.65s ease;">
          <circle r="9.5" fill="#F27A21" stroke="#3D1C02" stroke-width="1.8" />
          <path d="M-8,0 Q0,-5 8,0 M0,-9 Q4,0 0,9" fill="none" stroke="#3D1C02" stroke-width="1.1" />
        </g>
      `;
    }

    function stopAnim() {
      if (timer) {
        clearInterval(timer);
        timer = null;
        playBtn.textContent = "▶ 播放戰術動畫";
      }
    }

    function toggleHand() {
      showHand = !showHand;
      svgWrap.classList.toggle("hidden", showHand);
      handWrap.classList.toggle("hidden", !showHand);
      handBtn.textContent = showHand ? "🏀 回到互動戰術動畫" : "✏️ 看心瑜親筆戰術圖";
      if (showHand) {
        stopAnim();
        earnStamp("court");
      }
    }

    playBtn.addEventListener("click", () => {
      if (showHand) toggleHand();
      earnStamp("court");
      if (timer) {
        stopAnim();
        return;
      }
      playBtn.textContent = "⏸ 暫停動畫";
      timer = setInterval(() => {
        const play = PLAYBOOK_PLAYS[playIdx];
        stepIdx = (stepIdx + 1) % play.steps.length;
        renderCourt();
      }, 1700);
    });

    stepBtn.addEventListener("click", () => {
      if (showHand) toggleHand();
      stopAnim();
      earnStamp("court");
      const play = PLAYBOOK_PLAYS[playIdx];
      stepIdx = (stepIdx + 1) % play.steps.length;
      renderCourt();
    });

    handBtn.addEventListener("click", toggleHand);

    renderTabs();
    renderCourt();
  }

  function initGallery() {
    const wrap = document.getElementById("photoGallery");
    const modal = document.getElementById("lightboxModal");
    const lbImg = document.getElementById("lightboxImg");
    const lbTag = document.getElementById("lightboxTag");
    const lbTitle = document.getElementById("lightboxTitle");
    const lbDesc = document.getElementById("lightboxDesc");
    let currentIdx = 0;

    wrap.innerHTML = GALLERY_PHOTOS.map((p, i) => `
      <figure class="photo-card" data-idx="${i}" tabindex="0">
        <img src="${p.src}" alt="${p.title}" loading="lazy" />
        <figcaption class="photo-card-body">
          <span>${p.tag}</span>
          <h4>${p.title}</h4>
          <p>${p.desc}</p>
        </figcaption>
      </figure>
    `).join("");

    function openLightbox(idx) {
      currentIdx = (idx + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length;
      const p = GALLERY_PHOTOS[currentIdx];
      lbImg.src = p.src;
      lbImg.alt = p.title;
      lbTag.textContent = p.tag;
      lbTitle.textContent = p.title;
      lbDesc.textContent = p.desc;
      modal.classList.remove("hidden");
      earnStamp("court");
    }

    wrap.querySelectorAll(".photo-card").forEach(card => {
      card.addEventListener("click", () => openLightbox(Number(card.dataset.idx)));
      card.addEventListener("keydown", e => {
        if (e.key === "Enter") openLightbox(Number(card.dataset.idx));
      });
    });

    document.getElementById("lbPrev").addEventListener("click", () => openLightbox(currentIdx - 1));
    document.getElementById("lbNext").addEventListener("click", () => openLightbox(currentIdx + 1));
    document.querySelectorAll('[data-close="lightbox"]').forEach(el => {
      el.addEventListener("click", () => modal.classList.add("hidden"));
    });
  }

  /* =========================
     3. ROOM 03: SCHÖN REFLECTION SIMULATOR
  ========================= */
  function initReflectionLab() {
    const tabsWrap = document.getElementById("simTabs");
    const bodyWrap = document.getElementById("simBody");
    let activeIdx = 0;
    const answers = {};

    function setMeters(c, m, g) {
      document.getElementById("socVal1").textContent = `${c}%`;
      document.getElementById("socVal2").textContent = `${m}%`;
      document.getElementById("socVal3").textContent = `${g}%`;
      document.getElementById("socBar1").style.width = `${c}%`;
      document.getElementById("socBar2").style.width = `${m}%`;
      document.getElementById("socBar3").style.width = `${g}%`;
    }

    function render() {
      tabsWrap.innerHTML = REFLECTION_SCENARIOS.map((sc, idx) => `
        <button class="sim-tab ${idx === activeIdx ? "active" : ""}" data-idx="${idx}" type="button">
          ${sc.tab}
        </button>
      `).join("");

      tabsWrap.querySelectorAll(".sim-tab").forEach(btn => {
        btn.addEventListener("click", () => {
          activeIdx = Number(btn.dataset.idx);
          render();
        });
      });

      const sc = REFLECTION_SCENARIOS[activeIdx];
      const chosenIdx = answers[sc.id];

      bodyWrap.innerHTML = `
        <h3 class="sim-scene-title">${sc.title}</h3>
        <div class="sim-context">${sc.context}</div>
        <div class="sim-choices">
          ${sc.choices.map((ch, idx) => {
            let cls = "";
            if (chosenIdx === idx) cls = ch.type === "ref" ? "selected-ref" : "selected-tech";
            return `
              <button class="sim-choice ${cls}" data-cidx="${idx}" type="button">
                <strong>${ch.title}</strong>
                <span>${ch.desc}</span>
              </button>
            `;
          }).join("")}
        </div>
        ${chosenIdx !== undefined ? `
          <div class="sim-result">
            <h4>${sc.choices[chosenIdx].feedbackTitle}</h4>
            <p>${sc.choices[chosenIdx].feedback}</p>
            <div class="journal-echo">${sc.choices[chosenIdx].echo}</div>
          </div>
        ` : `<p class="hint-text">請選擇一種現場回應方式，觀察 Schön 反思實踐如何改變專業連貫感（SoC）。</p>`}
      `;

      if (chosenIdx !== undefined) {
        const soc = sc.choices[chosenIdx].soc;
        setMeters(soc.c, soc.m, soc.g);
      }

      bodyWrap.querySelectorAll(".sim-choice").forEach(btn => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.cidx);
          answers[sc.id] = idx;
          earnStamp("reflection");
          render();
        });
      });
    }

    render();
  }

  /* =========================
     4. ROOM 04: PLAYABLE 《南風門清一摸山》 MINI-GAME
  ========================= */
  function initMahjongGame() {
    const tableEl = document.getElementById("mahjongTable");
    const elderCheck = document.getElementById("elderModeCheck");
    const trayS = document.getElementById("trayScenario");
    const trayR = document.getElementById("trayAction");
    const trayI = document.getElementById("trayInsurance");
    const comboSentence = document.getElementById("comboSentence");
    const feedbackEl = document.getElementById("gameFeedback");
    const checkBtn = document.getElementById("checkComboBtn");
    const resetBtn = document.getElementById("resetGameBtn");

    let sel = { s: null, r: null, i: null };
    let completed = []; // [{s, r, i}]

    function getCard(list, id) {
      return list.find(x => x.id === id);
    }

    function render() {
      const elder = elderCheck.checked;
      tableEl.classList.toggle("elder-mode", elder);

      const usedInsurances = new Set(completed.map(c => c.i.id));

      trayS.innerHTML = MAHJONG_CARDS.scenarios.map(c => `
        <button class="m-tile type-s ${sel.s === c.id ? "selected" : ""}" data-s="${c.id}" type="button">
          ${c.name}
          <small>${elder ? c.plain : c.id}</small>
        </button>
      `).join("");

      trayR.innerHTML = MAHJONG_CARDS.actions.map(c => `
        <button class="m-tile type-r ${sel.r === c.id ? "selected" : ""}" data-r="${c.id}" type="button">
          ${c.name}
          <small>${elder ? c.plain : c.id}</small>
        </button>
      `).join("");

      trayI.innerHTML = MAHJONG_CARDS.insurances.map(c => `
        <button class="m-tile type-i ${sel.i === c.id ? "selected" : ""}" data-i="${c.id}" type="button" ${usedInsurances.has(c.id) ? "disabled" : ""}>
          ${c.name}
          <small>${usedInsurances.has(c.id) ? "本局已組過" : (elder ? c.plain : c.id)}</small>
        </button>
      `).join("");

      // Update slots
      for (let k = 0; k < 3; k++) {
        const slot = document.getElementById(`slot${k}`);
        if (completed[k]) {
          slot.classList.add("done");
          slot.innerHTML = `<span>✓ ${completed[k].i.name}</span><small>${completed[k].s.name}</small>`;
        } else {
          slot.classList.remove("done");
          slot.innerHTML = `<span>第 ${k + 1} 組</span><small>待湊組</small>`;
        }
      }
      const pairSlot = document.getElementById("slotPair");
      pairSlot.classList.toggle("done", completed.length === 3);
      pairSlot.innerHTML = completed.length === 3
        ? `<span>🀄 南・山 齊全！</span><small>門清胡牌</small>`
        : `<span>南・山</span><small>湊滿 3 組即自動齊對</small>`;

      // Sentence preview
      const cs = sel.s ? getCard(MAHJONG_CARDS.scenarios, sel.s) : null;
      const cr = sel.r ? getCard(MAHJONG_CARDS.actions, sel.r) : null;
      const ci = sel.i ? getCard(MAHJONG_CARDS.insurances, sel.i) : null;

      if (elder) {
        comboSentence.innerHTML = `平時先【<strong>${cr ? cr.name : "選綠牌"}</strong>】，萬一遇到【<strong>${cs ? cs.name : "選紅牌"}</strong>】，再由【<strong>${ci ? ci.name : "選藍牌"}</strong>】來幫忙！`;
      } else {
        comboSentence.innerHTML = `「遇到 <strong>${cs ? cs.name : "＿＿"}</strong>，先 <strong>${cr ? cr.name : "＿＿"}</strong>，再用 <strong>${ci ? ci.name : "＿＿"}</strong> 保障」`;
      }

      trayS.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { sel.s = b.dataset.s; render(); }));
      trayR.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { sel.r = b.dataset.r; render(); }));
      trayI.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { sel.i = b.dataset.i; render(); }));
    }

    checkBtn.addEventListener("click", () => {
      if (completed.length >= 3) return;
      if (!sel.s || !sel.r || !sel.i) {
        feedbackEl.innerHTML = `<div class="feedback-box warn">請先各點選 1 張「情境牌（紅）＋行動牌（綠）＋保險牌（藍）」再檢驗喔！</div>`;
        return;
      }

      const cs = getCard(MAHJONG_CARDS.scenarios, sel.s);
      const cr = getCard(MAHJONG_CARDS.actions, sel.r);
      const ci = getCard(MAHJONG_CARDS.insurances, sel.i);
      const rules = VALID_COMBOS[sel.s] || {};
      const validActions = rules[sel.i];

      if (validActions && validActions.includes(sel.r)) {
        completed.push({ s: cs, r: cr, i: ci });
        sel = { s: null, r: null, i: null };
        earnStamp("mahjong");

        if (completed.length === 3) {
          feedbackEl.innerHTML = `
            <div class="feedback-box win">
              🎉 <strong>門清自摸胡牌！人生風險不放槍！</strong><br />
              你成功用 3 種不同保障（${completed.map(c => c.i.name).join("、")}）配對行動準備並湊齊黃金「南・山」對子！已為你的策展護照蓋下「🀄 風險不放槍」紀念章。
            </div>
          `;
        } else {
          feedbackEl.innerHTML = `
            <div class="feedback-box ok">
              ✓ <strong>搭配成立！</strong>「平時先${cr.name}，萬一遇到${cs.name}，再由${ci.name}幫忙保障」邏輯清晰！再湊 ${3 - completed.length} 組不同保險即可胡牌！
            </div>
          `;
        }
        render();
      } else {
        feedbackEl.innerHTML = `
          <div class="feedback-box warn">
            ✕ <strong>搭配再想想看：</strong>「${ci.name}」主要對應的風險與「${cs.name}」或「${cr.name}」較不吻合喔！（提示：車禍→意外險、住院→醫療險、癌症→重疾/癌症險、家人失能→長照險、退休收入不足→年金險）
          </div>
        `;
      }
    });

    resetBtn.addEventListener("click", () => {
      sel = { s: null, r: null, i: null };
      completed = [];
      feedbackEl.innerHTML = "";
      render();
    });

    elderCheck.addEventListener("change", render);
    render();
  }

  /* =========================
     5. ROOM 05: TAIPEI & NEW TAIPEI CAT CAFE POCKET ATLAS
  ========================= */
  function initCatCafeAtlas() {
    const searchInput = document.getElementById("catSearch");
    const distWrap = document.getElementById("catDistrictFilters");
    const tagWrap = document.getElementById("catTagFilters");
    const grid = document.getElementById("catGrid");
    const countText = document.getElementById("catCountText");
    const visitedText = document.getElementById("catVisitedText");
    const spinBtn = document.getElementById("catSpinBtn");
    const spinResult = document.getElementById("catSpinResult");

    const districts = ["全部地區", "台北市", "新北市", ...new Set(CAT_CAFES.map(c => c.district))];
    const specialTags = ["全部條件", "不限時", "插座Wi-Fi", "寫論文推薦", "浪浪中途", "I人友善"];

    let activeDist = "全部地區";
    let activeTag = "全部條件";
    let query = "";

    function getFiltered() {
      return CAT_CAFES.filter(c => {
        if (activeDist === "台北市" || activeDist === "新北市") {
          if (c.city !== activeDist) return false;
        } else if (activeDist !== "全部地區" && c.district !== activeDist) {
          return false;
        }
        if (activeTag !== "全部條件" && !c.tags.includes(activeTag)) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const hay = `${c.name} ${c.district} ${c.city} ${c.note} ${c.addr} ${c.tags.join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function renderFilters() {
      distWrap.innerHTML = districts.map(d => `
        <button class="chip ${d === activeDist ? "active" : ""}" data-dist="${d}" type="button">${d}</button>
      `).join("");

      tagWrap.innerHTML = specialTags.map(t => `
        <button class="chip ${t === activeTag ? "active" : ""}" data-tag="${t}" type="button">#${t}</button>
      `).join("");

      distWrap.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        activeDist = b.dataset.dist;
        renderFilters();
        renderGrid();
      }));

      tagWrap.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        activeTag = b.dataset.tag;
        renderFilters();
        renderGrid();
      }));
    }

    function renderGrid() {
      const list = getFiltered();
      countText.textContent = `目前顯示 ${list.length} / ${CAT_CAFES.length} 間口袋名單`;
      visitedText.textContent = `已踩點：${visitedCats.size} / ${CAT_CAFES.length}`;

      if (!list.length) {
        grid.innerHTML = `<p class="hint-text">找不到符合條件的貓咪咖啡廳，試試看放寬篩選條件吧！</p>`;
        return;
      }

      grid.innerHTML = list.map(c => {
        const isV = visitedCats.has(c.id);
        return `
          <article class="cat-card ${isV ? "visited" : ""}">
            <div>
              <div class="cat-card-top">
                <div>
                  <span class="district-badge">📍 ${c.city} · ${c.district}</span>
                  <h4>${c.name}</h4>
                </div>
                <button class="visit-btn ${isV ? "checked" : ""}" data-cid="${c.id}" type="button">
                  ${isV ? "✓ 已踩點" : "＋ 標記踩點"}
                </button>
              </div>
              <p class="cat-note">${c.note}</p>
            </div>
            <div>
              <p class="cat-addr">${c.addr}</p>
              <div class="cat-tags" style="margin-top:8px;">
                ${c.tags.map(t => `<span class="cat-tag">#${t}</span>`).join("")}
              </div>
            </div>
          </article>
        `;
      }).join("");

      grid.querySelectorAll(".visit-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const cid = btn.dataset.cid;
          if (visitedCats.has(cid)) visitedCats.delete(cid);
          else visitedCats.add(cid);
          safeStore.setItem(STORAGE_KEYS.visitedCats, JSON.stringify([...visitedCats]));
          earnStamp("cats");
          renderGrid();
        });
      });
    }

    spinBtn.addEventListener("click", () => {
      const pool = getFiltered();
      const targetList = pool.length ? pool : CAT_CAFES;
      const pick = targetList[Math.floor(Math.random() * targetList.length)];
      earnStamp("cats");

      spinResult.classList.remove("hidden");
      spinResult.innerHTML = `
        <div>
          <span class="mono-tag">TODAY'S STUDY & CAT PICK · 今日幸運貓咖</span>
          <h4 style="font-family:var(--font-serif); margin:4px 0 4px; font-size:1.2rem;">🐾 ${pick.name}（${pick.district}）</h4>
          <p style="margin:0; font-size:0.9rem; color:var(--ink-soft);">${pick.note}｜${pick.addr}</p>
        </div>
        <a class="btn-primary" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pick.name + " " + pick.addr)}" target="_blank" rel="noopener">
          Google Maps 導航 ↗
        </a>
      `;
    });

    searchInput.addEventListener("input", e => {
      query = e.target.value;
      renderGrid();
    });

    renderFilters();
    renderGrid();
  }

  /* =========================
     6. ROOM 06: FRIENDSHIP QUIZ (5 QUESTIONS & 5 TITLE TIERS)
  ========================= */
  function initFriendshipQuiz() {
    const progressBadge = document.getElementById("quizProgressBadge");
    const bestPill = document.getElementById("quizBestRecord");
    const progressFill = document.getElementById("quizProgressFill");
    const quizBody = document.getElementById("quizBody");
    const ladderWrap = document.getElementById("quizTierLadder");

    const letters = ["A", "B", "C", "D"];
    let curIdx = 0;
    let score = 0;
    let picked = null;
    let finished = false;
    let history = [];
    let bestScore = safeStore.getItem(STORAGE_KEYS.quizBest);
    bestScore = bestScore !== null ? Number(bestScore) : null;

    function getTier(s) {
      return FRIENDSHIP_TIERS.find(t => s >= t.min && s <= t.max) || FRIENDSHIP_TIERS[0];
    }

    function renderLadder(activeLevel = null) {
      ladderWrap.innerHTML = FRIENDSHIP_TIERS.map(t => `
        <div class="tier-row ${activeLevel === t.level ? "active-tier" : ""}">
          <span class="tier-icon">${t.icon}</span>
          <div>
            <strong>Lv.${t.level} ${t.title}</strong>
            <small>${activeLevel === t.level ? "★ 你目前獲得此稱號！" : t.desc.slice(0, 26) + "…"}</small>
          </div>
          <span class="tier-range">${t.rangeLabel}</span>
        </div>
      `).join("");
    }

    function updateBestBadge() {
      if (bestScore === null) {
        bestPill.textContent = "尚未挑戰";
      } else {
        const bt = getTier(bestScore);
        bestPill.textContent = `最高紀錄：${bestScore}/5 · ${bt.icon} ${bt.title}`;
      }
    }

    function render() {
      updateBestBadge();

      if (finished) {
        const tier = getTier(score);
        progressBadge.textContent = `COMPLETED · 測驗完成`;
        progressFill.style.width = "100%";
        renderLadder(tier.level);

        quizBody.innerHTML = `
          <div class="quiz-result-cert">
            <span class="cert-badge-icon">${tier.icon}</span>
            <span class="cert-level-pill">LEVEL ${tier.level} / 5 · ${tier.rangeLabel}</span>
            <h3>${tier.title}</h3>
            <div class="cert-score-big">你的成績：答對 ${score} / ${FRIENDSHIP_QUIZ.length} 題</div>
            <p class="cert-desc">${tier.desc}</p>
            <div class="cert-actions">
              <button id="quizRetryBtn" class="btn-gold" type="button">🔄 再挑戰一次</button>
              <button id="quizCopyBtn" class="btn-table-ghost" type="button">📋 複製稱號結果</button>
            </div>
            <div class="cert-review-list">
              ${history.map((h, i) => `
                <div class="cert-review-item">
                  <span>Q${i + 1}. ${h.topic.split("｜")[1] || h.topic}</span>
                  <strong>${h.correct ? "✓ 答對" : "✕ 答錯（正解：" + h.correctText + "）"}</strong>
                </div>
              `).join("")}
            </div>
          </div>
        `;

        document.getElementById("quizRetryBtn").addEventListener("click", () => {
          curIdx = 0;
          score = 0;
          picked = null;
          finished = false;
          history = [];
          render();
        });

        const copyBtn = document.getElementById("quizCopyBtn");
        copyBtn.addEventListener("click", () => {
          const shareText = `我在張心瑜《#3 反思實踐者的跨界策展館》的「友情大考驗」答對 ${score}/5 題，獲得 Lv.${tier.level}【${tier.icon} ${tier.title}】稱號！`;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareText).then(() => {
              copyBtn.textContent = "✓ 已複製炫耀文案！";
            }).catch(() => {
              copyBtn.textContent = "✓ " + tier.title;
            });
          } else {
            copyBtn.textContent = "✓ " + tier.title;
          }
        });
        return;
      }

      const q = FRIENDSHIP_QUIZ[curIdx];
      progressBadge.textContent = `QUESTION ${curIdx + 1} / ${FRIENDSHIP_QUIZ.length}`;
      progressFill.style.width = `${((curIdx + 1) / FRIENDSHIP_QUIZ.length) * 100}%`;
      renderLadder(null);

      quizBody.innerHTML = `
        <span class="quiz-topic-chip">${q.topic}</span>
        <h3 class="quiz-question-title">${q.question}</h3>
        <div class="quiz-options">
          ${q.options.map((opt, idx) => {
            let cls = "";
            if (picked !== null) {
              if (idx === q.answer) cls = "opt-correct";
              else if (idx === picked) cls = "opt-wrong";
            }
            return `
              <button class="quiz-option ${cls}" data-opt="${idx}" type="button" ${picked !== null ? "disabled" : ""}>
                <span class="opt-letter">${letters[idx]}</span>
                <span>${opt}</span>
              </button>
            `;
          }).join("")}
        </div>
        ${picked !== null ? `
          <div class="quiz-explain ${picked === q.answer ? "ok" : "wrong"}">
            <strong>${picked === q.answer ? "✓ 答對了！" : "✕ 差一點點！正確答案是 " + letters[q.answer] + "「" + q.options[q.answer] + "」"}</strong><br />
            ${q.explanation}
          </div>
        ` : ""}
        <div class="quiz-footer-actions">
          <span class="quiz-score-live">目前答對：${score} / ${curIdx + (picked !== null ? 1 : 0)} 題</span>
          ${picked !== null ? `
            <button id="quizNextBtn" class="btn-primary" type="button">
              ${curIdx === FRIENDSHIP_QUIZ.length - 1 ? "查看我的友情稱號 🏆" : "下一題 →"}
            </button>
          ` : `<span class="hint-text">請點選一個答案</span>`}
        </div>
      `;

      quizBody.querySelectorAll(".quiz-option").forEach(btn => {
        btn.addEventListener("click", () => {
          if (picked !== null) return;
          picked = Number(btn.dataset.opt);
          const isRight = picked === q.answer;
          if (isRight) score += 1;
          history.push({
            topic: q.topic,
            correct: isRight,
            correctText: q.options[q.answer]
          });
          render();
        });
      });

      const nextBtn = document.getElementById("quizNextBtn");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          if (curIdx < FRIENDSHIP_QUIZ.length - 1) {
            curIdx += 1;
            picked = null;
          } else {
            finished = true;
            if (bestScore === null || score > bestScore) {
              bestScore = score;
              safeStore.setItem(STORAGE_KEYS.quizBest, String(bestScore));
            }
            earnStamp("quiz");
          }
          render();
        });
      }
    }

    render();
  }

  /* =========================
     7. PASSPORT STAMP MODAL
  ========================= */
  function renderPassport() {
    const count = earnedStamps.size;
    document.getElementById("passportCount").textContent = `${count}/${PASSPORT_STAMPS.length}`;
    document.getElementById("footerStampText").textContent = `${count} / ${PASSPORT_STAMPS.length} 枚印章`;

    const grid = document.getElementById("passportGrid");
    grid.innerHTML = PASSPORT_STAMPS.map(st => {
      const ok = earnedStamps.has(st.id);
      return `
        <div class="stamp-card ${ok ? "earned" : ""}">
          <span class="stamp-icon">${st.icon}</span>
          <strong>${st.title}</strong>
          <small>${ok ? "✓ 已蓋章收集" : st.desc}</small>
        </div>
      `;
    }).join("");

    document.getElementById("passportBanner").classList.toggle("hidden", count < PASSPORT_STAMPS.length);
  }

  function initPassportModal() {
    const modal = document.getElementById("passportModal");
    const open = () => {
      renderPassport();
      modal.classList.remove("hidden");
    };
    document.getElementById("passportToggleBtn").addEventListener("click", open);
    document.getElementById("footerPassportBtn").addEventListener("click", open);
    document.querySelectorAll('[data-close="passport"]').forEach(el => {
      el.addEventListener("click", () => modal.classList.add("hidden"));
    });
    renderPassport();
  }

  // Boot all modules
  initLensSwitcher();
  initJourneyAtlas();
  initCredentials();
  initPlaybook();
  initGallery();
  initReflectionLab();
  initMahjongGame();
  initCatCafeAtlas();
  initFriendshipQuiz();
  initPassportModal();
})();
