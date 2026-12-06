// =========================================================================
// Sanjida Maisha — Vintage Parchment Cover & Animated Scrapbook Diary Engine
// Handles 3D Page Turning, Scrapbook Spread Rendering, Direct Inline Editing,
// and Pinning New Student Diary Entries
// =========================================================================

(function () {
    const STORAGE_KEY = 'sanjida_maisha_vintage_diary_v1';

    let portfolioData = loadPortfolioData();
    let currentView = 'cover'; // 'cover' or 0, 1, 2, 3, 4
    let isFlipping = false;
    let isEditMode = false;

    const SPREAD_TITLES = [
        'Study Details & Academics',
        'Achievements & Honors',
        'Passions & Creative Voice',
        'Co-Curricular Works & Leadership',
        'Contact Details & Guestbook'
    ];

    // DOM Elements
    const coverScene = document.getElementById('parchment-cover-scene');
    const deskScene = document.getElementById('diary-desk-scene');
    const flipLeaf = document.getElementById('page-flip-leaf');
    const btnOpenDiary = document.getElementById('btn-open-diary');
    const goldenHandClip = document.getElementById('golden-hand-clip');
    const btnPrevSpread = document.getElementById('btn-prev-spread');
    const btnNextSpread = document.getElementById('btn-next-spread');
    const prevSpreadLabel = document.getElementById('prev-spread-label');
    const nextSpreadLabel = document.getElementById('next-spread-label');
    const spreadIndicatorPill = document.getElementById('spread-indicator-pill');
    const compassNeedle = document.getElementById('compass-rose-needle');

    // Edit & Modal Controls
    const btnToggleEdit = document.getElementById('btn-toggle-edit');
    const btnFinishEdit = document.getElementById('btn-finish-edit');
    const btnResetDefault = document.getElementById('btn-reset-default');
    const btnOpenAddModal = document.getElementById('btn-open-add-modal');
    const addEntryModal = document.getElementById('add-entry-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelModal = document.getElementById('btn-cancel-modal');
    const formAddDiaryEntry = document.getElementById('form-add-diary-entry');

    // =====================================================================
    // 1. LOAD & SAVE DATA (with LocalStorage Persistence)
    // =====================================================================
    function loadPortfolioData() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return deepMerge(structuredClone(DEFAULT_PORTFOLIO_DATA), parsed);
            }
        } catch (err) {
            console.warn('Could not load saved diary data:', err);
        }
        return structuredClone(DEFAULT_PORTFOLIO_DATA);
    }

    function savePortfolioData() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolioData));
        } catch (err) {
            console.warn('Could not save diary data:', err);
        }
    }

    function deepMerge(target, source) {
        if (!source || typeof source !== 'object') return target;
        for (const key of Object.keys(source)) {
            if (Array.isArray(source[key])) {
                target[key] = source[key];
            } else if (source[key] && typeof source[key] === 'object' && target[key] && typeof target[key] === 'object') {
                deepMerge(target[key], source[key]);
            } else {
                target[key] = source[key];
            }
        }
        return target;
    }

    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // Helper SVGs for Scrapbook Botanical Sprigs & Character Sticker
    function getBotanicalSprigSvg() {
        return `
            <svg class="botanical-ink-sprig" viewBox="0 0 100 130" fill="none" aria-hidden="true">
                <path d="M22,122 C34,92 52,54 74,14" stroke="#4a3728" stroke-width="1.8" stroke-linecap="round"/>
                <path d="M34,94 C20,86 14,72 24,66 C34,70 38,84 34,94 Z" stroke="#4a3728" stroke-width="1.4" fill="rgba(164,181,158,0.22)"/>
                <path d="M44,76 C58,72 72,78 66,90 C54,90 46,82 44,76 Z" stroke="#4a3728" stroke-width="1.4" fill="rgba(164,181,158,0.22)"/>
                <path d="M52,58 C38,48 34,34 44,28 C54,34 56,48 52,58 Z" stroke="#4a3728" stroke-width="1.4" fill="rgba(164,181,158,0.22)"/>
                <path d="M62,42 C76,38 88,44 82,56 C70,56 64,48 62,42 Z" stroke="#4a3728" stroke-width="1.4" fill="rgba(164,181,158,0.22)"/>
                <path d="M70,22 C66,10 74,4 84,10 C84,20 76,24 70,22 Z" stroke="#4a3728" stroke-width="1.4" fill="rgba(164,181,158,0.22)"/>
            </svg>
        `;
    }

    function getMiniCalendarHtml(month, day, year, rightMonth) {
        return `
            <div class="scrap-calendar-bar scrap-anim">
                <div class="cal-big-date">
                    <span class="cal-month-name">${escapeHtml(month)}</span>
                    <span class="cal-day-num">${escapeHtml(day)}</span>
                    <span class="cal-year-num">${escapeHtml(year)}</span>
                </div>
                <div class="mini-month-grid" aria-hidden="true">
                    <div class="grid-head">M  T  W  T  F  S  S</div>
                    <div class="grid-row">1  2  3  4  <span class="circled-day">5</span>  6  7</div>
                    <div class="grid-row">8  9 10 11 12 13 14</div>
                    <div class="grid-row">15 16 17 18 19 20 21</div>
                </div>
                <div class="mini-month-grid" aria-hidden="true">
                    <div class="grid-head">${escapeHtml(rightMonth || 'Jun.06')} • M T W T F</div>
                    <div class="grid-row"> 1  2  3  4  5  6  7</div>
                    <div class="grid-row"> 8  9 10 11 <span class="circled-day">12</span> 13 14</div>
                    <div class="grid-row">15 16 17 18 19 20 21</div>
                </div>
            </div>
        `;
    }

    // =====================================================================
    // 2. RENDER FRONT COVER & ALL 5 OPEN DIARY SPREADS
    // =====================================================================
    function renderAll() {
        const c = portfolioData.cover || DEFAULT_PORTFOLIO_DATA.cover;
        const w = portfolioData.welcome || DEFAULT_PORTFOLIO_DATA.welcome;

        // Update Front Cover Text
        const elHandle = document.getElementById('cover-handle');
        const elTitle = document.getElementById('cover-title');
        const elFullname = document.getElementById('cover-fullname');
        const elYears = document.getElementById('cover-years');
        const elTagline = document.getElementById('cover-tagline');
        const navOwner = document.getElementById('nav-owner-name');

        if (elHandle) elHandle.textContent = c.handle;
        if (elTitle) elTitle.textContent = c.title;
        if (elFullname) elFullname.textContent = c.fullName;
        if (elYears) elYears.textContent = c.years;
        if (elTagline) elTagline.textContent = c.tagline;
        if (navOwner) navOwner.textContent = c.fullName;

        renderSpread01Study();
        renderSpread02Achievements();
        renderSpread03Passions();
        renderSpread04Works();
        renderSpread05Contact();

        if (isEditMode) {
            attachEditableListeners();
        }
        attachDeleteListeners();
    }

    // ---------------------------------------------------------------------
    // SPREAD 01: STUDY DETAILS & ACADEMIC CHRONICLE (Pages 01 & 02)
    // ---------------------------------------------------------------------
    function renderSpread01Study() {
        const st = portfolioData.studyDetails;
        const spreadEl = document.getElementById('spread-0');
        if (!spreadEl) return;

        spreadEl.innerHTML = `
            <!-- LEFT PAGE (Page 01) -->
            <div class="diary-page left-page">
                ${getMiniCalendarHtml(st.calendarMonthLeft, st.calendarDayLeft, st.calendarYearLeft, st.calendarMonthRight)}

                <div class="scrap-anim" style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:10px;">
                    <div class="vintage-ticket-stub">
                        <span>ADMIT ONE • SCIENCE '27</span>
                        <strong>GPA 5.00</strong>
                    </div>
                    <div class="circular-postmark">
                        <span>DHAKA BOARD</span>
                        <strong>05-25</strong>
                        <span>ACADEMIC</span>
                    </div>
                </div>

                <div class="handwritten-journal-block scrap-anim">
                    <span class="handwritten-calligraphy-callout" data-editable="studyDetails.leftPageTitle">${escapeHtml(st.leftPageTitle)}</span>
                    <p data-editable="studyDetails.leftHandwrittenNote">${escapeHtml(st.leftHandwrittenNote)}</p>
                </div>

                <!-- Torn Newsprint Academic Bio Clipping -->
                <article class="scrapbook-card newsprint-style scrap-anim">
                    <div class="washi-tape-strip"></div>
                    <div class="scrap-card-header">
                        <span class="scrap-tag-pill">STUDENT PROFILE • HOLY CROSS COLLEGE</span>
                        <span class="bronze-coin-badge">1</span>
                    </div>
                    <p class="scrap-card-desc" style="margin-bottom:8px;" data-editable="studyDetails.bioParagraph1">${escapeHtml(st.bioParagraph1)}</p>
                    <p class="scrap-card-desc" data-editable="studyDetails.bioParagraph2">${escapeHtml(st.bioParagraph2)}</p>
                </article>

                <!-- Postage Stamp Stats Row -->
                <div class="postage-stats-row scrap-anim">
                    ${(st.stats || []).map((item, idx) => `
                        <div class="postage-stat-box">
                            <div class="postage-stat-val" data-editable="studyDetails.stats.${idx}.value">${escapeHtml(item.value)}</div>
                            <div class="postage-stat-lbl" data-editable="studyDetails.stats.${idx}.label">${escapeHtml(item.label)}</div>
                        </div>
                    `).join('')}
                </div>

                <span class="page-folio-num">Page 01 • Study Chronicle</span>
            </div>

            <!-- RIGHT PAGE (Page 02) -->
            <div class="diary-page right-page">
                <!-- Illustrated Student Sticker along Center Spine (Inspired by Image 1) -->
                <svg class="spine-character-sticker" viewBox="0 0 110 240" fill="none" aria-hidden="true">
                    <rect x="6" y="6" width="98" height="228" rx="48" fill="#fdf9f0" stroke="#4a3728" stroke-width="2" stroke-dasharray="4 3"/>
                    <!-- Minimal Vintage Line-Art Student Orator Illustration -->
                    <circle cx="55" cy="48" r="18" fill="#f3DEC3" stroke="#3d2b1f" stroke-width="2"/>
                    <path d="M38,44 C40,26 70,26 72,44" fill="#3d2b1f"/>
                    <path d="M36,72 L74,72 L82,135 L28,135 Z" fill="#b86b52" stroke="#3d2b1f" stroke-width="2"/>
                    <!-- Holding Bouquet / Debate Notes -->
                    <rect x="42" y="88" width="28" height="22" rx="3" transform="rotate(-8 42 88)" fill="#fbf6eb" stroke="#3d2b1f" stroke-width="1.6"/>
                    <path d="M32,135 L78,135 L84,176 L26,176 Z" fill="#f5efe2" stroke="#3d2b1f" stroke-width="2"/>
                    <line x1="46" y1="176" x2="44" y2="220" stroke="#3d2b1f" stroke-width="2.5" stroke-linecap="round"/>
                    <line x1="64" y1="176" x2="66" y2="220" stroke="#3d2b1f" stroke-width="2.5" stroke-linecap="round"/>
                </svg>

                <!-- Top Botanical Ink Sketch + Cutout Quote Strips (Matches Right Page of Image 1) -->
                <div class="scrap-anim" style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px;">
                    <div>
                        <span class="scrap-tag-pill">CURRICULUM &amp; CREDENTIALS</span>
                        <div class="cutout-strips-cluster">
                            ${(st.quoteStrips || []).map((line, i) => `
                                <span class="cutout-word-strip" data-editable="studyDetails.quoteStrips.${i}">${escapeHtml(line)}</span>
                            `).join('')}
                        </div>
                    </div>
                    ${getBotanicalSprigSvg()}
                </div>

                <!-- 6 College Subjects Stamp Cards -->
                <div class="scrap-anim">
                    <div style="font-family:var(--font-typewriter); font-size:0.75rem; color:#7c3528; margin-bottom:4px;">
                        ✦ HOLY CROSS COLLEGE • SCIENCE SUBJECTS (HSC '27)
                    </div>
                    <div class="subjects-ticket-grid">
                        ${(st.subjects || []).map((subj, idx) => `
                            <div class="subject-stamp-card">
                                <button class="delete-entry-btn" data-del-type="subject" data-del-index="${idx}" title="Remove subject">✕</button>
                                <span class="subject-code-tag" data-editable="studyDetails.subjects.${idx}.code">${escapeHtml(subj.code)}</span>
                                <div class="subject-name-title" data-editable="studyDetails.subjects.${idx}.name">${escapeHtml(subj.name)}</div>
                                <div class="subject-note-sub" data-editable="studyDetails.subjects.${idx}.note">${escapeHtml(subj.note)}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Education Timeline Scrapbook Clippings -->
                <div class="scrap-anim">
                    ${(st.educationEntries || []).map((ed, idx) => `
                        <article class="scrapbook-card ${idx % 2 === 0 ? 'kraft-style' : 'blush-style'}">
                            <div class="washi-tape-strip ${idx % 2 === 0 ? 'sage' : 'rose'}"></div>
                            <button class="delete-entry-btn" data-del-type="study" data-del-index="${idx}" title="Remove study entry">✕</button>
                            <div class="scrap-card-header">
                                <span class="scrap-tag-pill" data-editable="studyDetails.educationEntries.${idx}.badge">${escapeHtml(ed.badge)}</span>
                                <span class="scrap-card-period" data-editable="studyDetails.educationEntries.${idx}.period">${escapeHtml(ed.period)}</span>
                            </div>
                            <h3 class="scrap-card-title" data-editable="studyDetails.educationEntries.${idx}.title">${escapeHtml(ed.title)}</h3>
                            <p class="scrap-card-desc" data-editable="studyDetails.educationEntries.${idx}.description">${escapeHtml(ed.description)}</p>
                        </article>
                    `).join('')}
                </div>

                <span class="page-folio-num">Page 02 • Academic Credentials</span>
            </div>
        `;
    }

    // ---------------------------------------------------------------------
    // SPREAD 02: ACHIEVEMENTS & HONORS SCRAPBOOK (Pages 03 & 04)
    // ---------------------------------------------------------------------
    function renderSpread02Achievements() {
        const ach = portfolioData.achievements;
        const spreadEl = document.getElementById('spread-1');
        if (!spreadEl) return;

        const allItems = ach.items || [];
        const midpoint = Math.ceil(allItems.length / 2);
        const leftItems = allItems.slice(0, midpoint);
        const rightItems = allItems.slice(midpoint);

        spreadEl.innerHTML = `
            <!-- LEFT PAGE (Page 03) -->
            <div class="diary-page left-page">
                ${getMiniCalendarHtml(ach.calendarMonthLeft, ach.calendarDayLeft, ach.calendarYearLeft, ach.calendarMonthRight)}

                <div class="scrap-anim" style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">
                    <div>
                        <span class="scrap-tag-pill">02 • HONORS &amp; CO-CURRICULAR AWARDS</span>
                        <h2 style="font-family:var(--font-display); font-size:1.75rem; color:var(--ink-dark); margin-top:4px;" data-editable="achievements.heading">
                            ${escapeHtml(ach.heading)}
                        </h2>
                    </div>
                    <div class="bronze-coin-badge">6</div>
                </div>

                <p class="handwritten-journal-block scrap-anim" data-editable="achievements.handwrittenMargin">
                    ${escapeHtml(ach.handwrittenMargin)}
                </p>

                ${leftItems.map((item, idx) => `
                    <article class="scrapbook-card ${idx % 2 === 1 ? 'kraft-style' : ''} scrap-anim">
                        <div class="washi-tape-strip ${idx % 2 === 0 ? '' : 'rose'}"></div>
                        <button class="delete-entry-btn" data-del-type="achievement" data-del-index="${idx}" title="Remove achievement">✕</button>
                        <div class="scrap-card-header">
                            <span class="scrap-tag-pill" data-editable="achievements.items.${idx}.stampText">${escapeHtml(item.stampText || item.year)}</span>
                            <span class="scrap-card-period" data-editable="achievements.items.${idx}.year">${escapeHtml(item.year)}</span>
                        </div>
                        <h3 class="scrap-card-title" data-editable="achievements.items.${idx}.title">${escapeHtml(item.title)}</h3>
                        <div class="scrap-card-period" data-editable="achievements.items.${idx}.organization">${escapeHtml(item.organization)}</div>
                        <p class="scrap-card-desc" data-editable="achievements.items.${idx}.description">${escapeHtml(item.description)}</p>
                    </article>
                `).join('')}

                <span class="page-folio-num">Page 03 • National &amp; Regional Trophies</span>
            </div>

            <!-- RIGHT PAGE (Page 04) -->
            <div class="diary-page right-page">
                <div class="scrap-anim" style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px;">
                    <div class="vintage-ticket-stub">
                        <span>NATIONAL LIBRARY • BTV • JUDO</span>
                        <strong>CHAMPION</strong>
                    </div>
                    <div class="circular-postmark">
                        <span>LAUREATE</span>
                        <strong>2023-25</strong>
                        <span>ORATORY</span>
                    </div>
                </div>

                ${rightItems.map((item, offsetIdx) => {
                    const realIdx = midpoint + offsetIdx;
                    return `
                        <article class="scrapbook-card ${offsetIdx % 2 === 0 ? 'blush-style' : 'newsprint-style'} scrap-anim">
                            <div class="washi-tape-strip sage"></div>
                            <button class="delete-entry-btn" data-del-type="achievement" data-del-index="${realIdx}" title="Remove achievement">✕</button>
                            <div class="scrap-card-header">
                                <span class="scrap-tag-pill" data-editable="achievements.items.${realIdx}.stampText">${escapeHtml(item.stampText || item.year)}</span>
                                <span class="scrap-card-period" data-editable="achievements.items.${realIdx}.year">${escapeHtml(item.year)}</span>
                            </div>
                            <h3 class="scrap-card-title" data-editable="achievements.items.${realIdx}.title">${escapeHtml(item.title)}</h3>
                            <div class="scrap-card-period" data-editable="achievements.items.${realIdx}.organization">${escapeHtml(item.organization)}</div>
                            <p class="scrap-card-desc" data-editable="achievements.items.${realIdx}.description">${escapeHtml(item.description)}</p>
                        </article>
                    `;
                }).join('')}

                <div class="scrap-anim" style="display:flex; align-items:center; justify-content:space-between; margin-top:16px; padding-top:10px; border-top:1.5px dashed rgba(90,70,50,0.25);">
                    <span style="font-family:var(--font-hand); font-size:1.2rem; color:var(--ink-sepia);">
                        “Every debate stage taught me to listen deeply and speak fearlessly.”
                    </span>
                    <span class="foil-sticker-dot"></span>
                </div>

                <span class="page-folio-num">Page 04 • Oratory &amp; Leadership Medals</span>
            </div>
        `;
    }

    // ---------------------------------------------------------------------
    // SPREAD 03: PASSIONS & CREATIVE VOICE (Pages 05 & 06)
    // ---------------------------------------------------------------------
    function renderSpread03Passions() {
        const pas = portfolioData.passions;
        const spreadEl = document.getElementById('spread-2');
        if (!spreadEl) return;

        const cards = pas.cards || [];
        const leftCards = cards.slice(0, 2);
        const rightCards = cards.slice(2);

        spreadEl.innerHTML = `
            <!-- LEFT PAGE (Page 05) -->
            <div class="diary-page left-page">
                ${getMiniCalendarHtml(pas.calendarMonthLeft, pas.calendarDayLeft, pas.calendarYearLeft, pas.calendarMonthRight)}

                <div class="scrap-anim" style="margin-bottom:14px;">
                    <span class="scrap-tag-pill">03 • WHAT DRIVES MY SPIRIT</span>
                    <h2 style="font-family:var(--font-display); font-size:1.75rem; color:var(--ink-dark); margin-top:4px;" data-editable="passions.heading">
                        ${escapeHtml(pas.heading)}
                    </h2>
                    <p class="handwritten-journal-block" style="margin:6px 0;" data-editable="passions.subtitle">
                        ${escapeHtml(pas.subtitle)}
                    </p>
                </div>

                ${leftCards.map((card, idx) => `
                    <article class="scrapbook-card ${idx % 2 === 1 ? 'kraft-style' : ''} scrap-anim">
                        <div class="washi-tape-strip ${card.tapeColor || ''}"></div>
                        <button class="delete-entry-btn" data-del-type="passion" data-del-index="${idx}" title="Remove passion">✕</button>
                        <div class="taped-photo-frame">
                            <img src="${escapeHtml(card.image)}" alt="${escapeHtml(card.title)}" onerror="this.src='https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=700&q=80'" />
                            <div class="photo-hand-caption" data-editable="passions.cards.${idx}.handwrittenCaption">${escapeHtml(card.handwrittenCaption || card.tag)}</div>
                        </div>
                        <div class="scrap-card-header">
                            <span class="scrap-tag-pill" data-editable="passions.cards.${idx}.tag">${escapeHtml(card.tag)}</span>
                            <span class="bronze-coin-badge">${idx + 1}</span>
                        </div>
                        <h3 class="scrap-card-title" data-editable="passions.cards.${idx}.title">${escapeHtml(card.title)}</h3>
                        <p class="scrap-card-desc" data-editable="passions.cards.${idx}.description">${escapeHtml(card.description)}</p>
                    </article>
                `).join('')}

                <span class="page-folio-num">Page 05 • Passions &amp; Stagecraft</span>
            </div>

            <!-- RIGHT PAGE (Page 06) -->
            <div class="diary-page right-page">
                <div class="scrap-anim" style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:10px;">
                    <div class="cutout-strips-cluster" style="margin:4px 0 12px;">
                        ${(pas.quoteStrips || []).map((q, i) => `
                            <span class="cutout-word-strip" data-editable="passions.quoteStrips.${i}">${escapeHtml(q)}</span>
                        `).join('')}
                    </div>
                    ${getBotanicalSprigSvg()}
                </div>

                ${rightCards.map((card, offsetIdx) => {
                    const realIdx = 2 + offsetIdx;
                    return `
                        <article class="scrapbook-card ${offsetIdx % 2 === 0 ? 'blush-style' : ''} scrap-anim">
                            <div class="washi-tape-strip ${card.tapeColor || 'sage'}"></div>
                            <button class="delete-entry-btn" data-del-type="passion" data-del-index="${realIdx}" title="Remove passion">✕</button>
                            <div class="taped-photo-frame">
                                <img src="${escapeHtml(card.image)}" alt="${escapeHtml(card.title)}" onerror="this.src='https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=700&q=80'" />
                                <div class="photo-hand-caption" data-editable="passions.cards.${realIdx}.handwrittenCaption">${escapeHtml(card.handwrittenCaption || card.tag)}</div>
                            </div>
                            <div class="scrap-card-header">
                                <span class="scrap-tag-pill" data-editable="passions.cards.${realIdx}.tag">${escapeHtml(card.tag)}</span>
                                <span class="bronze-coin-badge">${realIdx + 1}</span>
                            </div>
                            <h3 class="scrap-card-title" data-editable="passions.cards.${realIdx}.title">${escapeHtml(card.title)}</h3>
                            <p class="scrap-card-desc" data-editable="passions.cards.${realIdx}.description">${escapeHtml(card.description)}</p>
                        </article>
                    `;
                }).join('')}

                <span class="page-folio-num">Page 06 • Creative Pursuits</span>
            </div>
        `;
    }

    // ---------------------------------------------------------------------
    // SPREAD 04: CO-CURRICULAR WORKS & LEADERSHIP ROLES (Pages 07 & 08)
    // ---------------------------------------------------------------------
    function renderSpread04Works() {
        const pr = portfolioData.projects;
        const spreadEl = document.getElementById('spread-3');
        if (!spreadEl) return;

        const items = pr.items || [];
        const midpoint = Math.ceil(items.length / 2);
        const leftItems = items.slice(0, midpoint);
        const rightItems = items.slice(midpoint);

        spreadEl.innerHTML = `
            <!-- LEFT PAGE (Page 07) -->
            <div class="diary-page left-page">
                ${getMiniCalendarHtml(pr.calendarMonthLeft, pr.calendarDayLeft, pr.calendarYearLeft, pr.calendarMonthRight)}

                <div class="scrap-anim" style="margin-bottom:14px;">
                    <span class="scrap-tag-pill">04 • LEADERSHIP, MENTORSHIP &amp; EVENTS</span>
                    <h2 style="font-family:var(--font-display); font-size:1.72rem; color:var(--ink-dark); margin-top:4px;" data-editable="projects.heading">
                        ${escapeHtml(pr.heading)}
                    </h2>
                    <p class="handwritten-journal-block" style="margin:6px 0;" data-editable="projects.subtitle">
                        ${escapeHtml(pr.subtitle)}
                    </p>
                </div>

                ${leftItems.map((item, idx) => `
                    <article class="scrapbook-card ${idx % 2 === 1 ? 'kraft-style' : ''} scrap-anim">
                        <div class="washi-tape-strip ${idx % 2 === 0 ? 'rose' : 'sage'}"></div>
                        <button class="delete-entry-btn" data-del-type="work" data-del-index="${idx}" title="Remove work entry">✕</button>
                        <div class="taped-photo-frame">
                            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" onerror="this.src='https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=700&q=80'" />
                            <div class="photo-hand-caption" data-editable="projects.items.${idx}.category">${escapeHtml(item.category)}</div>
                        </div>
                        <div class="scrap-card-header">
                            <span class="scrap-tag-pill" data-editable="projects.items.${idx}.date">${escapeHtml(item.date)}</span>
                            <span class="scrap-card-period">${escapeHtml(item.category)}</span>
                        </div>
                        <h3 class="scrap-card-title" data-editable="projects.items.${idx}.title">${escapeHtml(item.title)}</h3>
                        <p class="scrap-card-desc" data-editable="projects.items.${idx}.description">${escapeHtml(item.description)}</p>
                    </article>
                `).join('')}

                <span class="page-folio-num">Page 07 • Field Notes &amp; Anchoring</span>
            </div>

            <!-- RIGHT PAGE (Page 08) -->
            <div class="diary-page right-page">
                <div class="scrap-anim" style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">
                    <div class="vintage-ticket-stub">
                        <span>SEMINAR HOST • 7,000+ AUDIENCE</span>
                        <strong>LEADERSHIP</strong>
                    </div>
                    <div class="circular-postmark">
                        <span>MENTORSHIP</span>
                        <strong>CL 5-10</strong>
                        <span>DHAKA</span>
                    </div>
                </div>

                ${rightItems.map((item, offsetIdx) => {
                    const realIdx = midpoint + offsetIdx;
                    return `
                        <article class="scrapbook-card ${offsetIdx % 2 === 0 ? 'newsprint-style' : 'blush-style'} scrap-anim">
                            <div class="washi-tape-strip"></div>
                            <button class="delete-entry-btn" data-del-type="work" data-del-index="${realIdx}" title="Remove work entry">✕</button>
                            <div class="taped-photo-frame">
                                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" onerror="this.src='https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=700&q=80'" />
                                <div class="photo-hand-caption" data-editable="projects.items.${realIdx}.category">${escapeHtml(item.category)}</div>
                            </div>
                            <div class="scrap-card-header">
                                <span class="scrap-tag-pill" data-editable="projects.items.${realIdx}.date">${escapeHtml(item.date)}</span>
                                <span class="scrap-card-period">${escapeHtml(item.category)}</span>
                            </div>
                            <h3 class="scrap-card-title" data-editable="projects.items.${realIdx}.title">${escapeHtml(item.title)}</h3>
                            <p class="scrap-card-desc" data-editable="projects.items.${realIdx}.description">${escapeHtml(item.description)}</p>
                        </article>
                    `;
                }).join('')}

                <span class="page-folio-num">Page 08 • Mentorship &amp; Captaincy</span>
            </div>
        `;
    }

    // ---------------------------------------------------------------------
    // SPREAD 05: CONTACT DETAILS & STUDENT GUESTBOOK (Pages 09 & 10)
    // ---------------------------------------------------------------------
    function renderSpread05Contact() {
        const w = portfolioData.welcome;
        const notes = portfolioData.customNotes || [];
        const spreadEl = document.getElementById('spread-4');
        if (!spreadEl) return;

        spreadEl.innerHTML = `
            <!-- LEFT PAGE (Page 09) -->
            <div class="diary-page left-page">
                ${getMiniCalendarHtml('Dec', '30', '2026', 'Jan.01')}

                <div class="scrap-anim" style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px;">
                    <div>
                        <span class="scrap-tag-pill">05 • DIRECTORY &amp; CALLING CARD</span>
                        <h2 style="font-family:var(--font-display); font-size:1.75rem; color:var(--ink-dark); margin-top:4px;">
                            Contact &amp; Student Directory
                        </h2>
                    </div>
                    <div class="circular-postmark">
                        <span>LUFTPOST</span>
                        <strong>DHAKA</strong>
                        <span>EXPRESS</span>
                    </div>
                </div>

                <!-- Vintage Calling Card Clipping -->
                <article class="scrapbook-card kraft-style scrap-anim">
                    <div class="washi-tape-strip"></div>
                    <div class="scrap-card-header">
                        <span class="scrap-tag-pill">OFFICIAL STUDENT CALLING CARD</span>
                        <span class="bronze-coin-badge">✦</span>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
                        <div>
                            <span style="font-family:var(--font-typewriter); font-size:0.7rem; color:#7c3528; display:block;">STUDENT NAME</span>
                            <strong style="font-family:var(--font-display); font-size:1.2rem;" data-editable="welcome.fullName">${escapeHtml(w.fullName)}</strong>
                        </div>
                        <div>
                            <span style="font-family:var(--font-typewriter); font-size:0.7rem; color:#7c3528; display:block;">COLLEGE &amp; ALMA MATER</span>
                            <strong style="font-family:var(--font-serif); font-size:1.05rem;" data-editable="welcome.department">${escapeHtml(w.department)}</strong>
                        </div>
                        <div>
                            <span style="font-family:var(--font-typewriter); font-size:0.7rem; color:#7c3528; display:block;">EMAIL ADDRESS</span>
                            <strong style="font-family:var(--font-typewriter); font-size:0.9rem;" data-editable="welcome.email">${escapeHtml(w.email)}</strong>
                        </div>
                        <div>
                            <span style="font-family:var(--font-typewriter); font-size:0.7rem; color:#7c3528; display:block;">PHONE / CONTACT</span>
                            <strong style="font-family:var(--font-typewriter); font-size:0.9rem;" data-editable="welcome.phone">${escapeHtml(w.phone)}</strong>
                        </div>
                        <div>
                            <span style="font-family:var(--font-typewriter); font-size:0.7rem; color:#7c3528; display:block;">LOCATION</span>
                            <strong style="font-family:var(--font-serif); font-size:1.05rem;" data-editable="welcome.location">${escapeHtml(w.location)}</strong>
                        </div>
                    </div>
                </article>

                <!-- Personal Sticky Notes / Diary Margin Notes -->
                <div class="scrap-anim">
                    <div style="font-family:var(--font-typewriter); font-size:0.74rem; color:#7c3528; margin-bottom:8px;">
                        ✦ PINNED DIARY STICKY NOTES
                    </div>
                    ${notes.map((n, idx) => `
                        <article class="scrapbook-card blush-style">
                            <div class="washi-tape-strip rose"></div>
                            <button class="delete-entry-btn" data-del-type="note" data-del-index="${idx}" title="Remove note">✕</button>
                            <div class="scrap-card-header">
                                <span class="scrap-tag-pill" data-editable="customNotes.${idx}.category">${escapeHtml(n.category)}</span>
                                <span class="scrap-card-period" data-editable="customNotes.${idx}.date">${escapeHtml(n.date)}</span>
                            </div>
                            <p class="handwritten-journal-block" style="margin:4px 0;" data-editable="customNotes.${idx}.text">${escapeHtml(n.text)}</p>
                        </article>
                    `).join('')}
                </div>

                <span class="page-folio-num">Page 09 • Contact Directory</span>
            </div>

            <!-- RIGHT PAGE (Page 10) -->
            <div class="diary-page right-page">
                <div class="scrap-anim" style="display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:14px;">
                    <div>
                        <span class="scrap-tag-pill">PAR AVION • GUESTBOOK POSTCARD</span>
                        <h3 style="font-family:var(--font-display); font-size:1.45rem; color:var(--ink-dark); margin-top:6px;">
                            Leave a Note in My Diary
                        </h3>
                        <p class="handwritten-journal-block" style="margin:4px 0 8px;">
                            Write a message, debate invitation, or academic collaboration note below!
                        </p>
                    </div>
                    ${getBotanicalSprigSvg()}
                </div>

                <!-- Airmail Postcard Contact Form -->
                <form class="guestbook-letter-form scrap-anim" id="diary-guestbook-form">
                    <div class="airmail-border" aria-hidden="true"></div>
                    <input type="text" class="diary-input" id="guest-name" placeholder="Your Name / Institution..." required />
                    <input type="email" class="diary-input" id="guest-email" placeholder="Your Email Address..." required />
                    <input type="text" class="diary-input" id="guest-subject" placeholder="Topic (e.g., Debate Invitation, Seminar, Study Note)..." />
                    <textarea class="diary-input" id="guest-message" rows="4" placeholder="Dear Sanjida, write your note here..." required></textarea>
                    <button type="submit" class="btn-send-postcard">
                        ✉ Stamp &amp; Pin Note into Diary ↗
                    </button>
                </form>

                <div class="scrap-anim" style="margin-top:20px; text-align:center;">
                    <button class="diary-tool-btn" id="btn-back-to-cover-bottom" style="padding:9px 20px;">
                        📜 Close Diary &amp; Return to Front Cover
                    </button>
                </div>

                <span class="page-folio-num">Page 10 • Epilogue &amp; Guestbook</span>
            </div>
        `;

        const guestForm = document.getElementById('diary-guestbook-form');
        if (guestForm) {
            guestForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const sender = document.getElementById('guest-name').value.trim();
                const topic = document.getElementById('guest-subject').value.trim() || 'Guestbook Note';
                const msg = document.getElementById('guest-message').value.trim();

                if (sender && msg) {
                    portfolioData.customNotes = portfolioData.customNotes || [];
                    portfolioData.customNotes.push({
                        id: 'note-' + Date.now(),
                        date: 'From: ' + sender,
                        category: topic,
                        text: `“${msg}”`
                    });
                    savePortfolioData();
                    renderSpread05Contact();
                }
            });
        }

        const btnCloseDiaryBottom = document.getElementById('btn-back-to-cover-bottom');
        if (btnCloseDiaryBottom) {
            btnCloseDiaryBottom.addEventListener('click', () => navigateToView('cover'));
        }
    }

    // =====================================================================
    // 3. 3D PAGE-FLIP NAVIGATION & VIEW CONTROLLER
    // =====================================================================
    function updateActiveNavIndicators(targetView) {
        document.querySelectorAll('[data-spread]').forEach(btn => {
            const val = btn.getAttribute('data-spread');
            btn.classList.toggle('active', String(val) === String(targetView));
        });

        if (typeof targetView === 'number') {
            spreadIndicatorPill.textContent = `Spread 0${targetView + 1} of 05 • ${SPREAD_TITLES[targetView]}`;
            prevSpreadLabel.textContent = targetView === 0 ? 'Back to Front Cover' : `Prev: ${SPREAD_TITLES[targetView - 1].split(' ')[0]}`;
            nextSpreadLabel.textContent = targetView === 4 ? 'Return to Front Cover' : `Next: ${SPREAD_TITLES[targetView + 1].split(' ')[0]}`;
        }
    }

    function navigateToView(target) {
        if (isFlipping) return;

        if (target === 'cover') {
            currentView = 'cover';
            deskScene.classList.remove('diary-open');
            coverScene.classList.remove('cover-flipped-open');
            updateActiveNavIndicators('cover');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        const targetIdx = Number(target);
        if (Number.isNaN(targetIdx) || targetIdx < 0 || targetIdx > 4) return;

        // If coming from the Front Cover, open the diary directly to targetIdx
        if (currentView === 'cover') {
            currentView = targetIdx;
            coverScene.classList.add('cover-flipped-open');
            deskScene.classList.add('diary-open');
            showSpreadElement(targetIdx);
            updateActiveNavIndicators(targetIdx);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        if (targetIdx === currentView) return;

        // Trigger 3D Page Flip Leaf Animation inside the Open Diary
        isFlipping = true;
        const direction = targetIdx > currentView ? 'flipping-next' : 'flipping-prev';
        flipLeaf.classList.remove('flipping-next', 'flipping-prev');
        void flipLeaf.offsetWidth; // force reflow
        flipLeaf.classList.add(direction);

        setTimeout(() => {
            currentView = targetIdx;
            showSpreadElement(targetIdx);
            updateActiveNavIndicators(targetIdx);
        }, 340);

        setTimeout(() => {
            flipLeaf.classList.remove('flipping-next', 'flipping-prev');
            isFlipping = false;
        }, 730);
    }

    function showSpreadElement(spreadIndex) {
        document.querySelectorAll('.diary-spread').forEach((el, idx) => {
            el.classList.toggle('active-spread', idx === spreadIndex);
        });
    }

    // Event Listeners for Navigation
    if (btnOpenDiary) {
        btnOpenDiary.addEventListener('click', () => navigateToView(0));
    }

    if (goldenHandClip) {
        goldenHandClip.addEventListener('click', () => navigateToView('cover'));
    }

    document.querySelectorAll('[data-spread]').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-spread');
            navigateToView(target === 'cover' ? 'cover' : Number(target));
        });
    });

    if (btnPrevSpread) {
        btnPrevSpread.addEventListener('click', () => {
            if (currentView === 'cover') return;
            if (currentView === 0) {
                navigateToView('cover');
            } else {
                navigateToView(currentView - 1);
            }
        });
    }

    if (btnNextSpread) {
        btnNextSpread.addEventListener('click', () => {
            if (currentView === 'cover') {
                navigateToView(0);
            } else if (currentView === 4) {
                navigateToView('cover');
            } else {
                navigateToView(currentView + 1);
            }
        });
    }

    // Keyboard Left/Right Arrow Page Flipping
    window.addEventListener('keydown', (e) => {
        if (isEditMode || addEntryModal.classList.contains('open')) return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

        if (e.key === 'ArrowRight') {
            if (currentView === 'cover') navigateToView(0);
            else if (currentView < 4) navigateToView(currentView + 1);
        } else if (e.key === 'ArrowLeft') {
            if (typeof currentView === 'number') {
                if (currentView === 0) navigateToView('cover');
                else navigateToView(currentView - 1);
            }
        }
    });

    // =====================================================================
    // 4. FRONT PAGE PARALLAX & COMPASS NEEDLE INTERACTION
    // =====================================================================
    window.addEventListener('mousemove', (e) => {
        if (currentView !== 'cover') return;
        const xNorm = (e.clientX / window.innerWidth - 0.5) * 2;
        const yNorm = (e.clientY / window.innerHeight - 0.5) * 2;

        document.querySelectorAll('.parallax-item').forEach(el => {
            const depth = parseFloat(el.getAttribute('data-depth') || '0.03');
            const moveX = xNorm * depth * 320;
            const moveY = yNorm * depth * 320;
            if (el.classList.contains('cover-illust-sun')) {
                el.style.transform = `translate3d(calc(-50% + ${moveX}px), ${moveY}px, 0)`;
            } else {
                el.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
            }
        });

        if (compassNeedle) {
            const angle = Math.atan2(yNorm, xNorm) * (180 / Math.PI) + 45;
            compassNeedle.style.transform = `rotate(${angle.toFixed(1)}deg)`;
        }
    });

    // =====================================================================
    // 5. DIRECT ON-PAGE INLINE EDITING & ADD ENTRY MODAL
    // =====================================================================
    function setNestedValue(obj, path, value) {
        const keys = path.split('.');
        let cur = obj;
        for (let i = 0; i < keys.length - 1; i++) {
            const k = keys[i];
            if (cur[k] === undefined) return;
            cur = cur[k];
        }
        cur[keys[keys.length - 1]] = value;
    }

    function toggleEditMode(forceState) {
        isEditMode = typeof forceState === 'boolean' ? forceState : !isEditMode;
        document.body.classList.toggle('is-editing', isEditMode);
        if (btnToggleEdit) {
            btnToggleEdit.classList.toggle('active', isEditMode);
            btnToggleEdit.innerHTML = isEditMode ? '<span>✓ Editing On</span>' : '<span>✎ Edit Page</span>';
        }
        attachEditableListeners();
    }

    function attachEditableListeners() {
        document.querySelectorAll('[data-editable]').forEach(el => {
            if (isEditMode) {
                el.setAttribute('contenteditable', 'true');
                el.setAttribute('spellcheck', 'false');
            } else {
                el.removeAttribute('contenteditable');
            }

            if (!el.dataset.boundEdit) {
                el.dataset.boundEdit = 'true';
                el.addEventListener('blur', () => {
                    const path = el.getAttribute('data-editable');
                    if (path) {
                        setNestedValue(portfolioData, path, el.textContent.trim());
                        savePortfolioData();
                    }
                });
            }
        });
    }

    function attachDeleteListeners() {
        document.querySelectorAll('[data-del-type]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const type = btn.getAttribute('data-del-type');
                const idx = Number(btn.getAttribute('data-del-index'));
                if (Number.isNaN(idx)) return;

                if (type === 'subject') portfolioData.studyDetails.subjects.splice(idx, 1);
                else if (type === 'study') portfolioData.studyDetails.educationEntries.splice(idx, 1);
                else if (type === 'achievement') portfolioData.achievements.items.splice(idx, 1);
                else if (type === 'passion') portfolioData.passions.cards.splice(idx, 1);
                else if (type === 'work') portfolioData.projects.items.splice(idx, 1);
                else if (type === 'note') portfolioData.customNotes.splice(idx, 1);

                savePortfolioData();
                renderAll();
            });
        });
    }

    if (btnToggleEdit) {
        btnToggleEdit.addEventListener('click', () => toggleEditMode());
    }
    if (btnFinishEdit) {
        btnFinishEdit.addEventListener('click', () => toggleEditMode(false));
    }
    if (btnResetDefault) {
        btnResetDefault.addEventListener('click', () => {
            if (confirm('Reset all diary pages back to Sanjida Maisha’s default information?')) {
                localStorage.removeItem(STORAGE_KEY);
                portfolioData = structuredClone(DEFAULT_PORTFOLIO_DATA);
                renderAll();
            }
        });
    }

    // Add New Diary Entry Modal
    function openAddModal() {
        addEntryModal.classList.add('open');
        addEntryModal.setAttribute('aria-hidden', 'false');
    }

    function closeAddModal() {
        addEntryModal.classList.remove('open');
        addEntryModal.setAttribute('aria-hidden', 'true');
        formAddDiaryEntry.reset();
    }

    if (btnOpenAddModal) btnOpenAddModal.addEventListener('click', openAddModal);
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeAddModal);
    if (btnCancelModal) btnCancelModal.addEventListener('click', closeAddModal);

    if (formAddDiaryEntry) {
        formAddDiaryEntry.addEventListener('submit', (e) => {
            e.preventDefault();
            const cat = document.getElementById('entry-category').value;
            const title = document.getElementById('entry-title').value.trim();
            const period = document.getElementById('entry-period').value.trim();
            const org = document.getElementById('entry-org').value.trim();
            const image = document.getElementById('entry-image').value.trim();
            const desc = document.getElementById('entry-description').value.trim();

            let targetSpread = 0;

            if (cat === 'study') {
                portfolioData.studyDetails.educationEntries.push({
                    number: '0' + (portfolioData.studyDetails.educationEntries.length + 1),
                    badge: org || 'STUDY MILESTONE',
                    title,
                    period,
                    description: desc
                });
                targetSpread = 0;
            } else if (cat === 'subject') {
                portfolioData.studyDetails.subjects.push({
                    code: period || 'SUB-107',
                    name: title,
                    note: desc
                });
                targetSpread = 0;
            } else if (cat === 'achievement') {
                portfolioData.achievements.items.push({
                    number: '0' + (portfolioData.achievements.items.length + 1),
                    title,
                    year: period,
                    organization: org || 'Academic & Co-Curricular Honor',
                    stampText: (org || period).toUpperCase().slice(0, 18),
                    description: desc
                });
                targetSpread = 1;
            } else if (cat === 'passion') {
                portfolioData.passions.cards.push({
                    number: '0' + (portfolioData.passions.cards.length + 1),
                    title,
                    tag: period,
                    tapeColor: 'gold',
                    image: image || 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=700&q=80',
                    handwrittenCaption: org || title,
                    description: desc
                });
                targetSpread = 2;
            } else if (cat === 'work') {
                portfolioData.projects.items.push({
                    number: '0' + (portfolioData.projects.items.length + 1),
                    title,
                    date: period,
                    category: org || 'Student Leadership & Initiative',
                    image: image || 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=700&q=80',
                    description: desc
                });
                targetSpread = 3;
            } else if (cat === 'note') {
                portfolioData.customNotes = portfolioData.customNotes || [];
                portfolioData.customNotes.push({
                    id: 'note-' + Date.now(),
                    date: period,
                    category: title,
                    text: desc
                });
                targetSpread = 4;
            }

            savePortfolioData();
            renderAll();
            closeAddModal();
            navigateToView(targetSpread);
        });
    }

    // Initialize Portfolio
    renderAll();
})();
