(() => {
    'use strict';

    const ITEM_POOL = [
        'cigarette', 'magnifier', 'beer', 'handsaw',
        'handcuffs', 'inverter', 'phone', 'adrenaline', 'medicine'
    ];

    const ITEM_META = {
        cigarette:  { name: 'Zigarette',          icon: '🚬', short: 'HEIL +1',  desc: '+1 HP (bis Max HP)' },
        magnifier:  { name: 'Lupe',               icon: '🔍', short: 'PRÜFEN',   desc: 'Zeigt die nächste Patrone in der Kammer' },
        beer:       { name: 'Bier',               icon: '🍺', short: 'AUSWURF',  desc: 'Wirft die nächste Patrone ungeschossen aus' },
        handsaw:    { name: 'Handsäge',           icon: '🪚', short: '2× DMG',   desc: 'Sägt Lauf ab: Nächster Schuss 2× Schaden' },
        handcuffs:  { name: 'Handschellen',       icon: '⛓️', short: 'FESSELN',  desc: 'Gegner setzt seinen nächsten Zug aus' },
        inverter:   { name: 'Inverter',           icon: '🔄', short: 'UMKEHR',   desc: 'Dreht die nächste Patrone um (Live ↔ Blank)' },
        phone:      { name: 'Burner-Handy',       icon: '📱', short: 'HINWEIS',  desc: 'Verrät eine zukünftige Patrone im Magazin' },
        adrenaline: { name: 'Adrenalin',          icon: '💉', short: 'STEHLEN',  desc: 'Stiehlt ein Dealer-Item & nutzt es sofort' },
        medicine:   { name: 'Alte Medizin',       icon: '💊', short: '+2 / -1',  desc: '50% Chance +2 HP, 50% Chance -1 HP' },
    };

    const DEALER_LINES = {
        roundStart: [
            '„Nimm Platz. Die Regeln sind einfach.“',
            '„Lass uns sehen, wie ruhig deine Hand heute ist.“',
            '„Keine Tricks. Nur Blei und Glück.“'
        ],
        reload: [
            '„Neue Ladung. Zähl gut mit.“',
            '„Frische Patronen. Wer wagt, gewinnt.“',
            '„Die Kammer dreht sich weiter.“'
        ],
        dealerHitPlayer: [
            '„Volltreffer. Tut das weh?“',
            '„Schlechte Entscheidung.“',
            '„Die Statistik war auf meiner Seite.“'
        ],
        playerHitDealer: [
            '„Tch… guter Schuss.“',
            '„Du hast Mut. Noch.“',
            '„Ein Kratzer. Weiter.“'
        ],
        dealerBlankSelf: [
            '„Klick. Ich bleibe dran.“',
            '„Glück? Nein, Kalkül.“',
            '„Noch ein Zug für mich.“'
        ],
        playerBlankSelf: [
            '„Mutig… du behältst die Waffe.“',
            '„Knapp daneben. Du bist wieder.“',
            '„Klick. Dein Herz rast, oder?“'
        ],
        dealerCuffed: [
            '„Kalte Handschellen… genieß die Pause.“',
            '„Das hält mich nicht lange auf.“'
        ],
        playerStolen: [
            '„Finger weg von meinem Zeug!“',
            '„Dreist. Das merk ich mir.“'
        ],
        lowHp: [
            '„Die Kabel hängen am seidenen Faden…“',
            '„Ein falscher Klick und es ist vorbei.“'
        ]
    };

    const ROUND_CONFIG = [
        { maxHP: 4, itemsPerLoad: [2, 3], reward: 15000, title: 'RUNDE 1 — AUFWÄRMEN' },
        { maxHP: 5, itemsPerLoad: [3, 4], reward: 30000, title: 'RUNDE 2 — HOHER EINSATZ' },
        { maxHP: 6, itemsPerLoad: [3, 4], reward: 70000, title: 'RUNDE 3 — FINALE' }
    ];

    const STORAGE_KEY = 'buckshot_roulette_stats_v2';

    const state = {
        playMode: 'bot',         // 'bot' | 'online'
        mode: 'standard',        // 'standard' | 'double'
        difficulty: 'normal',    // 'normal' | 'ruthless'
        skin: 'classic',
        playerName: 'Spieler',
        showOdds: true,
        maxHP: 4,
        playerHP: 4,
        dealerHP: 4,
        shells: [],
        shellIndex: 0,
        playerItems: [],
        dealerItems: [],
        playerSaw: false,
        dealerSaw: false,
        playerSkipNext: false,
        dealerSkipNext: false,
        revealed: {},            // player known shells
        dealerKnown: {},         // dealer AI known shells
        turn: 1,                 // 1 = player, 2 = dealer
        round: 1,
        maxRounds: 3,
        cash: 0,
        doubleStreak: 0,
        busy: false,
        gameOver: false,
        inLobby: true,
        adrenalinePending: false,
        actionToken: 0,
        onlineRoom: null,
        lastSeq: 0,
        lastTauntSeq: 0,
        lastShellSig: '',
        lastOppSkin: null,
        oppDisconnectedShown: false,
        stats: {
            wins: 0,
            losses: 0,
            bestCash: 0,
            shotsFired: 0,
            liveHits: 0
        },
        pendingResolve: null,
    };

    const $ = (id) => document.getElementById(id);
    const el = {
        sceneContainer: $('sceneContainer'),
        flash: $('flash'),
        toast: $('toast'),
        dealerSpeech: $('dealerSpeech'),
        statRound: $('statRound'),
        statMaxRound: $('statMaxRound'),
        statCash: $('statCash'),
        statDiffBadge: $('statDiffBadge'),
        statTotal: $('statTotal'),
        statLive: $('statLive'),
        statBlank: $('statBlank'),
        oddsBar: $('oddsBar'),
        oddsText: $('oddsText'),
        youHp: $('youHp'),
        youMaxHp: $('youMaxHp'),
        youHpBar: $('youHpBar'),
        youEffects: $('youEffects'),
        dealerHp: $('dealerHp'),
        dealerMaxHp: $('dealerMaxHp'),
        dealerHpBar: $('dealerHpBar'),
        dealerEffects: $('dealerEffects'),
        dealerNameLabel: $('dealerNameLabel'),
        dealerItemsPreview: $('dealerItemsPreview'),
        shellsTrack: $('shellsTrack'),
        itemsGrid: $('itemsGrid'),
        invCount: $('invCount'),
        turnBanner: $('turnBanner'),
        logList: $('logList'),
        btnSelf: $('btnSelf'),
        btnOpp: $('btnOpp'),
        btnReset: $('btnReset'),
        btnHelp: $('btnHelp'),
        btnMute: $('btnMute'),
        btnOddsToggle: $('btnOddsToggle'),
        btnLobbyOpen: $('btnLobbyOpen'),
        lobbyOverlay: $('lobbyOverlay'),
        lobbyBox: $('lobbyBox'),
        lobbyStartBtn: $('lobbyStartBtn'),
        lobbyRulesBtn: $('lobbyRulesBtn'),
        skinGrid: $('skinGrid'),
        skinSectionLabel: $('skinSectionLabel'),
        onlineNameInput: $('onlineNameInput'),
        joinCodeInput: $('joinCodeInput'),
        btnJoinRoom: $('btnJoinRoom'),
        btnCreatePublicRoom: $('btnCreatePublicRoom'),
        btnCreatePrivateRoom: $('btnCreatePrivateRoom'),
        publicRoomsList: $('publicRoomsList'),
        fbStatusNote: $('fbStatusNote'),
        waitingOverlay: $('waitingOverlay'),
        waitCodeDisplay: $('waitCodeDisplay'),
        waitStatusText: $('waitStatusText'),
        waitPlayersText: $('waitPlayersText'),
        btnCopyRoomCode: $('btnCopyRoomCode'),
        btnCancelWait: $('btnCancelWait'),
        onlineTauntBar: $('onlineTauntBar'),
        onlineRoomBadge: $('onlineRoomBadge'),
        statBestCash: $('statBestCash'),
        statWinsLosses: $('statWinsLosses'),
        adrenalineOverlay: $('adrenalineOverlay'),
        adrenalineGrid: $('adrenalineGrid'),
        adrenalineCancelBtn: $('adrenalineCancelBtn'),
        overlay: $('overlay'),
        overlayIcon: $('overlayIcon'),
        overlayTitle: $('overlayTitle'),
        overlayText: $('overlayText'),
        overlayBtn: $('overlayBtn'),
        overlayBtnAlt: $('overlayBtnAlt'),
        rulesOverlay: $('rulesOverlay'),
        rulesCloseBtn: $('rulesCloseBtn'),
        rulesStartBtn: $('rulesStartBtn'),
        loadBanner: $('loadBanner'),
        loadBannerTitle: $('loadBannerTitle'),
        loadBannerShells: $('loadBannerShells'),
        srLog: $('srLog'),
    };

    const audio = window.BuckshotAudio;
    const online = window.BuckshotOnline;
    let scene3d = null;
    let onlineEventQueue = Promise.resolve();

    const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
    const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const formatCash = (n) => '$' + n.toLocaleString('de-DE');

    function shuffle(a) {
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // =========================================================
    //  STATS PERSISTENCE
    // =========================================================
    function loadStats() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) Object.assign(state.stats, JSON.parse(raw));
        } catch {}
        updateLobbyStats();
    }

    function saveStats() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state.stats));
        } catch {}
        updateLobbyStats();
    }

    function updateLobbyStats() {
        if (el.statBestCash) el.statBestCash.textContent = formatCash(state.stats.bestCash);
        if (el.statWinsLosses) el.statWinsLosses.textContent = `${state.stats.wins} S / ${state.stats.losses} N`;
    }

    // =========================================================
    //  UI FEEDBACK (TOAST, LOG, SPEECH)
    // =========================================================
    let toastTimer = null;
    function showToast(msg, type = 'info') {
        if (!el.toast) return;
        el.toast.textContent = msg;
        el.toast.className = 'toast show ' + type;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2600);
    }

    let speechTimer = null;
    function sayDealer(categoryOrText, custom = false) {
        if (!el.dealerSpeech) return;
        const text = custom ? categoryOrText : choice(DEALER_LINES[categoryOrText] || ['…']);
        el.dealerSpeech.textContent = text;
        el.dealerSpeech.classList.add('show');
        clearTimeout(speechTimer);
        speechTimer = setTimeout(() => el.dealerSpeech.classList.remove('show'), 3600);
    }

    function addLog(text, tone = 'neutral') {
        if (!el.logList) return;
        const item = document.createElement('div');
        item.className = 'log-entry ' + tone;
        item.textContent = text;
        el.logList.prepend(item);
        while (el.logList.children.length > 24) {
            el.logList.removeChild(el.logList.lastChild);
        }
        if (el.srLog) el.srLog.textContent = text;
    }

    function screenFlash(type) {
        el.flash.classList.remove('fire', 'click', 'damage');
        void el.flash.offsetWidth;
        el.flash.classList.add(type);
    }

    function shakeUI() {
        document.body.classList.remove('shake');
        void document.body.offsetWidth;
        document.body.classList.add('shake');
        setTimeout(() => document.body.classList.remove('shake'), 550);
    }

    function popupDamage(isDealer, amount, isHeal = false) {
        const popup = document.createElement('div');
        popup.className = 'dmg-popup' + (isHeal ? ' heal-popup' : '');
        popup.textContent = isHeal ? `+${amount}` : `-${amount}`;
        popup.style.left = isDealer ? '50%' : '50%';
        popup.style.top = isDealer ? '28%' : '68%';
        el.sceneContainer.appendChild(popup);
        setTimeout(() => popup.remove(), 1100);
    }

    // =========================================================
    //  SHELLS & ITEMS
    // =========================================================
    const shellsLeft = () => state.shells.length - state.shellIndex;
    const liveLeft = () => state.shells.slice(state.shellIndex).filter(Boolean).length;
    const blankLeft = () => shellsLeft() - liveLeft();
    const peekShell = () => (state.shellIndex < state.shells.length ? state.shells[state.shellIndex] : null);

    function nextShell() {
        if (state.shellIndex >= state.shells.length) return null;
        const s = state.shells[state.shellIndex];
        delete state.revealed[state.shellIndex];
        delete state.dealerKnown[state.shellIndex];
        state.shellIndex++;
        return s;
    }

    function reloadShells() {
        const total = rand(4, 8);
        const minLive = total >= 6 ? 2 : 1;
        const maxLive = total - (total >= 6 ? 2 : 1);
        const live = rand(minLive, maxLive);
        const raw = [];
        for (let i = 0; i < total; i++) raw.push(i < live);
        state.shells = shuffle([...raw]);
        state.shellIndex = 0;
        state.revealed = {};
        state.dealerKnown = {};
        return { total, live, blank: total - live };
    }

    function giveItemsToBoth() {
        const cfg = ROUND_CONFIG[Math.min(state.round - 1, ROUND_CONFIG.length - 1)];
        const count = rand(cfg.itemsPerLoad[0], cfg.itemsPerLoad[1]);
        const addTo = (arr) => {
            for (let i = 0; i < count; i++) {
                if (arr.length >= 8) break;
                arr.push(choice(ITEM_POOL));
            }
        };
        addTo(state.playerItems);
        addTo(state.dealerItems);
    }

    async function showLoadBanner(total, live, blank) {
        if (!el.loadBanner) return;
        el.loadBannerTitle.textContent = `${live} SCHARF • ${blank} BLANK`;
        el.loadBannerShells.innerHTML = '';
        for (let i = 0; i < live; i++) {
            const s = document.createElement('span');
            s.className = 'preview-shell live';
            el.loadBannerShells.appendChild(s);
        }
        for (let i = 0; i < blank; i++) {
            const s = document.createElement('span');
            s.className = 'preview-shell blank';
            el.loadBannerShells.appendChild(s);
        }
        el.loadBanner.classList.add('show');
        for (let i = 0; i < Math.min(total, 6); i++) {
            setTimeout(() => audio.playLoadShell(i), i * 90);
        }
        await sleep(1450);
        el.loadBanner.classList.remove('show');
        audio.playPump();
    }

    async function reloadRoundAmmo(announceLoad = true) {
        const { total, live, blank } = reloadShells();
        giveItemsToBoth();
        render();
        addLog(`Magazin geladen: ${live} Scharf, ${blank} Blank.`, 'gold');
        if (announceLoad) {
            sayDealer('reload');
            await showLoadBanner(total, live, blank);
        }
    }

    // =========================================================
    //  RENDER HUD + 3D SYNC
    // =========================================================
    function render() {
        const isOnline = state.playMode === 'online' && state.onlineRoom;
        const myRole = isOnline ? online.role : 'p1';
        const oppRole = myRole === 'p1' ? 'p2' : 'p1';
        const oppData = isOnline ? state.onlineRoom[oppRole] : null;
        const meData = isOnline ? state.onlineRoom[myRole] : null;

        const preset = (window.BUCKSHOT_SKINS && window.BUCKSHOT_SKINS[state.skin]) || { name: 'DEALER' };
        const oppDisplayName = isOnline && oppData ? oppData.name : preset.name;
        if (el.dealerNameLabel) el.dealerNameLabel.textContent = oppDisplayName.toUpperCase();

        el.statRound.textContent = state.round;
        el.statMaxRound.textContent = (!isOnline && state.mode === 'double') ? '∞' : state.maxRounds;

        if (isOnline && meData && oppData) {
            el.statCash.textContent = `${meData.score || 0} : ${oppData.score || 0}`;
            el.statDiffBadge.textContent = 'ONLINE 1v1';
            el.statDiffBadge.className = 'pill-badge';
        } else {
            el.statCash.textContent = formatCash(state.cash);
            el.statDiffBadge.textContent = state.difficulty === 'ruthless' ? 'PROFI' : 'NORMAL';
            el.statDiffBadge.className = 'pill-badge ' + (state.difficulty === 'ruthless' ? 'danger' : '');
        }

        if (el.onlineTauntBar) {
            el.onlineTauntBar.classList.toggle('show', !!(isOnline && !state.inLobby));
            if (isOnline && el.onlineRoomBadge) {
                el.onlineRoomBadge.textContent = `RAUM: ${online.roomCode || '—'}`;
            }
        }
        if (el.btnReset) {
            el.btnReset.textContent = state.playMode === 'online' ? '🚪 RAUM VERLASSEN' : '↻ NEUSTART';
        }

        const left = shellsLeft();
        const live = liveLeft();
        const blank = blankLeft();
        el.statTotal.textContent = left;
        el.statLive.textContent = live;
        el.statBlank.textContent = blank;

        if (el.oddsBar && el.oddsText) {
            el.oddsBar.style.display = state.showOdds ? 'flex' : 'none';
            const pct = left > 0 ? Math.round((live / left) * 100) : 0;
            el.oddsText.textContent = left > 0 ? `SCHARF-CHANCE: ${pct}%` : 'MAGAZIN LEER';
        }

        el.youHp.textContent = Math.max(0, state.playerHP);
        el.youMaxHp.textContent = state.maxHP;
        el.dealerHp.textContent = Math.max(0, state.dealerHP);
        el.dealerMaxHp.textContent = state.maxHP;

        updateHpBar(el.youHpBar, state.playerHP, state.maxHP);
        updateHpBar(el.dealerHpBar, state.dealerHP, state.maxHP);

        renderEffects(el.youEffects, state.playerSaw, state.playerSkipNext);
        renderEffects(el.dealerEffects, state.dealerSaw, state.dealerSkipNext);

        const isYou = state.turn === 1;
        if (state.gameOver) {
            el.turnBanner.textContent = 'RUNDE BEENDET';
            el.turnBanner.className = 'turn-banner dead';
        } else if (state.busy) {
            el.turnBanner.textContent = isYou ? 'AKTION LÄUFT…' : `${oppDisplayName.toUpperCase()} HANDELT…`;
            el.turnBanner.className = 'turn-banner ' + (isYou ? 'you' : 'dealer');
        } else {
            el.turnBanner.textContent = isYou ? 'DEIN ZUG' : `${oppDisplayName.toUpperCase()} AM ZUG`;
            el.turnBanner.className = 'turn-banner ' + (isYou ? 'you' : 'dealer');
        }

        renderShells();
        renderItems();
        renderDealerItemsPreview();

        const canAct = !state.inLobby && !state.busy && !state.gameOver && state.turn === 1 && left > 0;
        el.btnSelf.disabled = !canAct;
        el.btnOpp.disabled = !canAct;

        if (scene3d) {
            scene3d.setSawed(state.playerSaw || state.dealerSaw);
            scene3d.setHandcuffs(state.playerSkipNext, state.dealerSkipNext);
            scene3d.setHealthRatios(state.playerHP / state.maxHP, state.dealerHP / state.maxHP);
            scene3d.updateTableShells(state.shells, state.shellIndex, state.revealed);
            scene3d.updateTableItems(state.playerItems, state.dealerItems);
        }
    }

    function updateHpBar(container, hp, max) {
        if (container.children.length !== max) {
            container.innerHTML = '';
            for (let i = 0; i < max; i++) {
                const seg = document.createElement('div');
                seg.className = 'hp-seg';
                container.appendChild(seg);
            }
        }
        [...container.children].forEach((seg, i) => {
            const full = i < hp;
            const wasFull = seg.classList.contains('full');
            seg.classList.toggle('full', full);
            if (wasFull && !full) {
                seg.classList.add('lost');
                setTimeout(() => seg.classList.remove('lost'), 600);
            }
        });
    }

    function renderEffects(container, saw, cuffed) {
        container.innerHTML = '';
        if (saw) {
            const t = document.createElement('span');
            t.className = 'tag saw';
            t.innerHTML = '🪚 2× SCHADEN';
            container.appendChild(t);
        }
        if (cuffed) {
            const t = document.createElement('span');
            t.className = 'tag skip';
            t.innerHTML = '⛓️ GEFESSELT';
            container.appendChild(t);
        }
    }

    function renderShells() {
        el.shellsTrack.innerHTML = '';
        state.shells.forEach((isLive, i) => {
            const s = document.createElement('div');
            s.className = 'shell';
            if (i < state.shellIndex) {
                s.classList.add('used');
            } else {
                if (i === state.shellIndex) s.classList.add('current');
                if (state.revealed[i]) {
                    s.classList.add('revealed');
                    s.classList.add(isLive ? 'live' : 'blank');
                }
            }
            el.shellsTrack.appendChild(s);
        });
    }

    function renderItems() {
        el.itemsGrid.innerHTML = '';
        el.invCount.textContent = `${state.playerItems.length}/8`;

        if (state.playerItems.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'items-empty';
            empty.textContent = 'KEINE ITEMS';
            el.itemsGrid.appendChild(empty);
            return;
        }

        state.playerItems.forEach((item, idx) => {
            const meta = ITEM_META[item];
            const btn = document.createElement('button');
            btn.className = 'item-card';
            btn.title = `${meta.name} — ${meta.desc}`;
            btn.innerHTML = `
                <span class="key">${idx + 1}</span>
                <span class="icon">${meta.icon}</span>
                <span class="short">${meta.short}</span>
            `;
            const canUse = !state.inLobby && !state.busy && !state.gameOver && state.turn === 1;
            btn.disabled = !canUse;
            btn.addEventListener('click', () => usePlayerItem(idx));
            el.itemsGrid.appendChild(btn);
        });
    }

    function renderDealerItemsPreview() {
        if (!el.dealerItemsPreview) return;
        el.dealerItemsPreview.innerHTML = '';
        if (state.dealerItems.length === 0) {
            const span = document.createElement('span');
            span.className = 'dealer-item-empty';
            span.textContent = 'Leer';
            el.dealerItemsPreview.appendChild(span);
            return;
        }
        state.dealerItems.forEach(item => {
            const meta = ITEM_META[item];
            const chip = document.createElement('span');
            chip.className = 'dealer-item-chip';
            chip.title = `${meta.name}: ${meta.desc}`;
            chip.textContent = meta.icon;
            el.dealerItemsPreview.appendChild(chip);
        });
    }

    // =========================================================
    //  ITEM EXECUTION
    // =========================================================
    async function usePlayerItem(idx) {
        if (state.inLobby || state.busy || state.gameOver || state.turn !== 1) return;
        const item = state.playerItems[idx];
        if (!item) return;

        // Pre-validation so player never wastes blocked items
        if (item === 'handsaw' && state.playerSaw) {
            showToast('Der Lauf ist bereits abgesägt!', 'warn');
            return;
        }
        if (item === 'handcuffs' && state.dealerSkipNext) {
            showToast('Der Dealer ist bereits gefesselt!', 'warn');
            return;
        }
        if (item === 'adrenaline') {
            const stealable = state.dealerItems.filter(it => it !== 'adrenaline');
            if (stealable.length === 0) {
                showToast('Gegner hat keine stehlbaren Items!', 'warn');
                return;
            }
            openAdrenalineModal(idx);
            return;
        }

        if (state.playMode === 'online') {
            await onlineUseItem(idx, null);
            return;
        }

        state.busy = true;
        render();
        state.playerItems.splice(idx, 1);
        await applyItemEffect(item, true);

        if (checkGameOver()) return;

        // If Beer emptied the magazine mid-turn, auto-reload cleanly
        if (shellsLeft() === 0 && !state.gameOver) {
            await sleep(300);
            await reloadRoundAmmo(true);
        }

        state.busy = false;
        render();
    }

    function openAdrenalineModal(adrenalineIdx) {
        state.adrenalinePending = true;
        el.adrenalineGrid.innerHTML = '';
        state.dealerItems.forEach((dItem, dIdx) => {
            if (dItem === 'adrenaline') return;
            const meta = ITEM_META[dItem];
            const btn = document.createElement('button');
            btn.className = 'adrenaline-choice';
            btn.innerHTML = `
                <span class="a-icon">${meta.icon}</span>
                <span class="a-name">${meta.name}</span>
                <span class="a-desc">${meta.desc}</span>
            `;
            btn.addEventListener('click', async () => {
                closeAdrenalineModal();
                // Validate stolen target constraints
                if (dItem === 'handsaw' && state.playerSaw) {
                    showToast('Lauf bereits abgesägt – wähle ein anderes Item!', 'warn');
                    return;
                }
                if (dItem === 'handcuffs' && state.dealerSkipNext) {
                    showToast('Gegner bereits gefesselt – wähle ein anderes Item!', 'warn');
                    return;
                }
                if (state.playMode === 'online') {
                    await onlineUseItem(adrenalineIdx, dIdx);
                    return;
                }
                state.busy = true;
                state.playerItems.splice(adrenalineIdx, 1);
                state.dealerItems.splice(dIdx, 1);
                audio.playItem('adrenaline');
                addLog(`Du injizierst Adrenalin und stiehlst: ${meta.name}!`, 'gold');
                sayDealer('playerStolen');
                render();
                await sleep(350);
                await applyItemEffect(dItem, true);
                if (checkGameOver()) return;
                if (shellsLeft() === 0 && !state.gameOver) {
                    await sleep(300);
                    await reloadRoundAmmo(true);
                }
                state.busy = false;
                render();
            });
            el.adrenalineGrid.appendChild(btn);
        });
        el.adrenalineOverlay.classList.add('show');
    }

    function closeAdrenalineModal() {
        state.adrenalinePending = false;
        el.adrenalineOverlay.classList.remove('show');
    }

    async function applyItemEffect(item, isPlayer) {
        const who = isPlayer ? 'Du' : 'Dealer';
        audio.playItem(item);

        switch (item) {
            case 'cigarette': {
                if (isPlayer) {
                    const before = state.playerHP;
                    state.playerHP = Math.min(state.maxHP, state.playerHP + 1);
                    if (state.playerHP > before) {
                        audio.playHeal();
                        popupDamage(false, 1, true);
                        addLog('Du rauchst eine Zigarette (+1 HP).', 'good');
                    } else {
                        addLog('Du rauchst eine Zigarette (HP bereits voll).', 'neutral');
                    }
                } else {
                    if (scene3d) scene3d.setDealerProp('cigarette');
                    if (scene3d) scene3d.setDealerState('smoke');
                    await sleep(550);
                    const before = state.dealerHP;
                    state.dealerHP = Math.min(state.maxHP, state.dealerHP + 1);
                    if (state.dealerHP > before) {
                        audio.playHeal();
                        popupDamage(true, 1, true);
                        addLog('Dealer raucht eine Zigarette (+1 HP).', 'bad');
                    }
                    if (scene3d) scene3d.setDealerProp(null);
                }
                break;
            }
            case 'magnifier': {
                const s = peekShell();
                if (s === null) break;
                if (isPlayer) {
                    state.revealed[state.shellIndex] = true;
                    showToast(`Lupe: Aktuelle Patrone ist ${s ? '🔴 SCHARF (LIVE)' : '🔵 PLATZPATRONE (BLANK)'}`, s ? 'danger' : 'info');
                    addLog(`Lupe: Aktuelle Patrone ist ${s ? 'SCHARF' : 'BLANK'}.`, s ? 'bad' : 'good');
                } else {
                    state.dealerKnown[state.shellIndex] = s;
                    if (scene3d) scene3d.setDealerState('think');
                    addLog('Dealer prüft geheim die nächste Patrone mit der Lupe.', 'neutral');
                    await sleep(450);
                }
                break;
            }
            case 'beer': {
                const s = nextShell();
                if (s === null) break;
                if (!isPlayer && scene3d) {
                    scene3d.setDealerProp('beer');
                    scene3d.setDealerState('drink');
                }
                if (scene3d) scene3d.ejectShell(s);
                await sleep(420);
                if (!isPlayer && scene3d) scene3d.setDealerProp(null);
                const msg = `${who} trinkt Bier & wirft aus: ${s ? '🔴 SCHARF' : '🔵 BLANK'}.`;
                showToast(msg, s ? 'danger' : 'info');
                addLog(msg, 'neutral');
                break;
            }
            case 'handsaw': {
                if (isPlayer) state.playerSaw = true;
                else state.dealerSaw = true;
                if (scene3d) scene3d.setSawed(true);
                showToast(`${who}: Lauf abgesägt! Nächster Schuss 2× Schaden.`, 'warn');
                addLog(`${who} sägt den Lauf ab (2× Schaden).`, 'gold');
                break;
            }
            case 'handcuffs': {
                if (isPlayer) {
                    state.dealerSkipNext = true;
                    sayDealer('dealerCuffed');
                } else {
                    state.playerSkipNext = true;
                }
                addLog(`${who} legt Handschellen an — Gegner setzt 1× aus!`, 'gold');
                showToast(`${isPlayer ? 'Dealer' : 'Du'} gefesselt!`, 'warn');
                break;
            }
            case 'inverter': {
                if (state.shellIndex >= state.shells.length) break;
                state.shells[state.shellIndex] = !state.shells[state.shellIndex];
                if (state.revealed[state.shellIndex]) {
                    // Player knew previous polarity -> now knows flipped polarity
                }
                if (!isPlayer && state.dealerKnown[state.shellIndex] !== undefined) {
                    state.dealerKnown[state.shellIndex] = state.shells[state.shellIndex];
                }
                addLog(`${who} aktiviert den Inverter (Patrone umgekehrt).`, 'gold');
                showToast('Inverter: Aktuelle Patrone umgekehrt!', 'info');
                break;
            }
            case 'phone': {
                const remainingIndices = [];
                for (let i = state.shellIndex; i < state.shells.length; i++) {
                    if (isPlayer && !state.revealed[i]) remainingIndices.push(i);
                    if (!isPlayer && state.dealerKnown[i] === undefined) remainingIndices.push(i);
                }
                const pool = remainingIndices.length > 0
                    ? remainingIndices
                    : [rand(state.shellIndex, state.shells.length - 1)];
                const targetIdx = choice(pool);
                const posFromNow = targetIdx - state.shellIndex + 1;
                const val = state.shells[targetIdx];

                if (isPlayer) {
                    state.revealed[targetIdx] = true;
                    const txt = `📱 Handy: Patrone #${posFromNow} ist ${val ? '🔴 SCHARF' : '🔵 BLANK'}!`;
                    showToast(txt, val ? 'danger' : 'info');
                    addLog(txt, 'gold');
                } else {
                    state.dealerKnown[targetIdx] = val;
                    addLog('Dealer telefoniert mit einem Wegwerf-Handy…', 'neutral');
                }
                break;
            }
            case 'medicine': {
                const good = Math.random() < 0.5;
                await sleep(300);
                if (good) {
                    audio.playHeal();
                    if (isPlayer) {
                        state.playerHP = Math.min(state.maxHP, state.playerHP + 2);
                        popupDamage(false, 2, true);
                    } else {
                        state.dealerHP = Math.min(state.maxHP, state.dealerHP + 2);
                        popupDamage(true, 2, true);
                    }
                    addLog(`${who} nimmt Medizin: Glück! +2 HP.`, 'good');
                    showToast('Medizin wirkt! +2 HP', 'info');
                } else {
                    audio.playDamage();
                    if (isPlayer) {
                        state.playerHP -= 1;
                        popupDamage(false, 1, false);
                        screenFlash('damage');
                        shakeUI();
                    } else {
                        state.dealerHP -= 1;
                        popupDamage(true, 1, false);
                        if (scene3d) scene3d.setDealerState('hit');
                    }
                    addLog(`${who} nimmt Medizin: Abgelaufen! -1 HP.`, 'bad');
                    showToast('Abgelaufen! -1 HP', 'danger');
                }
                break;
            }
        }
        render();
        await sleep(380);
        if (scene3d && state.dealerHP > 0) scene3d.setDealerState('idle');
    }

    // =========================================================
    //  SHOOTING SEQUENCE (WITH 3D ANIMATION)
    // =========================================================
    async function fire(target, isPlayer) {
        const shell = nextShell();
        if (shell === null) return null;

        const sawActive = isPlayer ? state.playerSaw : state.dealerSaw;
        const damage = shell ? (sawActive ? 2 : 1) : 0;

        if (isPlayer) state.playerSaw = false;
        else state.dealerSaw = false;

        if (scene3d) {
            if (isPlayer) {
                scene3d.setGunState(target === 'self' ? 'player_aim_self' : 'player_aim_opp');
            } else {
                scene3d.setDealerState(target === 'self' ? 'aim_self' : 'aim_player');
                scene3d.setGunState(target === 'self' ? 'dealer_aim_self' : 'dealer_aim_player');
            }
        }

        render();
        await sleep(520);

        state.stats.shotsFired++;
        if (shell) {
            state.stats.liveHits++;
            audio.playShotLive(sawActive);
            screenFlash('fire');
            shakeUI();
            const hitsDealer = (isPlayer && target === 'opp') || (!isPlayer && target === 'self');
            if (scene3d) {
                scene3d.triggerShot(true, hitsDealer);
                if (hitsDealer) scene3d.setDealerState('hit');
                else scene3d.setDealerState('smirk');
            }
        } else {
            audio.playShotBlank();
            screenFlash('click');
            if (scene3d) {
                scene3d.triggerShot(false, false);
            }
        }

        await sleep(360);

        if (shell && damage > 0) {
            if ((isPlayer && target === 'self') || (!isPlayer && target === 'opp')) {
                state.playerHP -= damage;
                popupDamage(false, damage);
                addLog(`💥 PENG! Du erleidest ${damage} Schaden!`, 'bad');
                if (!isPlayer) sayDealer('dealerHitPlayer');
            } else {
                state.dealerHP -= damage;
                popupDamage(true, damage);
                addLog(`💥 PENG! Dealer erleidet ${damage} Schaden!`, 'good');
                if (isPlayer && state.dealerHP > 0) sayDealer('playerHitDealer');
            }
        } else {
            addLog(`Klick — Platzpatrone (${isPlayer ? 'Du' : 'Dealer'} auf ${target === 'self' ? 'sich selbst' : 'Gegner'}).`, 'neutral');
            if (target === 'self') {
                sayDealer(isPlayer ? 'playerBlankSelf' : 'dealerBlankSelf');
            }
        }

        if (state.playerHP <= 2 && state.playerHP > 0 && state.round >= 3) {
            sayDealer('lowHp');
        }

        if (scene3d) {
            scene3d.setSawed(false);
            scene3d.setGunState('table');
            if (state.dealerHP <= 0) scene3d.setDealerState('dead');
            else scene3d.setDealerState('idle');
        }

        saveStats();
        render();
        return shell;
    }

    async function playerTurnAction(target) {
        if (state.inLobby || state.busy || state.gameOver || state.turn !== 1) return;
        if (shellsLeft() === 0) return;
        if (state.playMode === 'online') {
            await onlineFire(target);
            return;
        }
        const token = state.actionToken;
        state.busy = true;
        render();

        const shell = await fire(target, true);
        if (token !== state.actionToken) return;
        await sleep(380);
        if (token !== state.actionToken || checkGameOver()) return;

        const keepTurn = (target === 'self' && shell === false);
        state.busy = false;
        if (keepTurn) {
            showToast('Platzpatrone! Du behältst den Zug.', 'info');
            if (shellsLeft() === 0) await reloadRoundAmmo(true);
            render();
            return;
        }
        await endTurn();
    }

    async function endTurn() {
        if (state.gameOver) return;
        if (shellsLeft() === 0) {
            await reloadRoundAmmo(true);
        }

        state.turn = state.turn === 1 ? 2 : 1;

        if (state.turn === 1 && state.playerSkipNext) {
            state.playerSkipNext = false;
            state.turn = 2;
            showToast('Handschellen! Du setzt aus.', 'warn');
            addLog('Du bist gefesselt und setzt aus.', 'bad');
        } else if (state.turn === 2 && state.dealerSkipNext) {
            state.dealerSkipNext = false;
            state.turn = 1;
            showToast('Dealer ist gefesselt! Du bist nochmal dran.', 'info');
            addLog('Dealer setzt wegen Handschellen aus!', 'good');
        }

        render();
        if (state.turn === 2 && !state.gameOver) {
            setTimeout(() => dealerTurn(), 650);
        }
    }

    // =========================================================
    //  SMART DEALER AI (NORMAL & RUTHLESS)
    // =========================================================
    async function dealerTurn() {
        if (state.inLobby || state.gameOver || state.turn !== 2 || state.busy) return;
        const token = state.actionToken;
        state.busy = true;
        if (scene3d) scene3d.setDealerState('think');
        render();
        await sleep(650);
        if (token !== state.actionToken) return;

        const ruthless = state.difficulty === 'ruthless';
        const maxItemUses = ruthless ? 4 : 2;
        let uses = 0;

        while (uses < maxItemUses && state.dealerItems.length > 0 && shellsLeft() > 0 && !state.gameOver) {
            if (token !== state.actionToken) return;
            const picked = pickDealerItem(ruthless);
            if (picked === -1) break;
            uses++;
            const item = state.dealerItems[picked];
            state.dealerItems.splice(picked, 1);

            if (item === 'adrenaline') {
                const stealIdx = pickDealerStealTarget();
                if (stealIdx !== -1) {
                    const stolen = state.playerItems[stealIdx];
                    state.playerItems.splice(stealIdx, 1);
                    audio.playItem('adrenaline');
                    addLog(`Dealer nutzt Adrenalin & stiehlt dein Item: ${ITEM_META[stolen].name}!`, 'bad');
                    showToast(`Dealer stiehlt ${ITEM_META[stolen].name}!`, 'danger');
                    render();
                    await sleep(450);
                    if (token !== state.actionToken) return;
                    await applyItemEffect(stolen, false);
                }
            } else {
                await applyItemEffect(item, false);
            }

            if (token !== state.actionToken || checkGameOver()) return;
            if (shellsLeft() === 0) {
                await reloadRoundAmmo(true);
            }
            await sleep(420);
            if (token !== state.actionToken) return;
        }

        if (shellsLeft() === 0) await reloadRoundAmmo(true);
        if (token !== state.actionToken) return;

        // Decide target
        const known = state.dealerKnown[state.shellIndex];
        const live = liveLeft();
        const total = shellsLeft();
        const liveRatio = total > 0 ? live / total : 0.5;
        let target;

        if (known !== undefined) {
            target = known ? 'opp' : 'self';
        } else if (live === total) {
            target = 'opp';
        } else if (live === 0) {
            target = 'self';
        } else if (ruthless) {
            target = liveRatio >= 0.5 ? 'opp' : 'self';
        } else {
            target = liveRatio > 0.5 ? (Math.random() < 0.78 ? 'opp' : 'self') : (Math.random() < 0.35 ? 'opp' : 'self');
        }

        const shell = await fire(target, false);
        if (token !== state.actionToken) return;
        await sleep(420);
        if (token !== state.actionToken) return;
        state.busy = false;
        if (checkGameOver()) return;

        if (target === 'self' && shell === false) {
            if (shellsLeft() === 0) await reloadRoundAmmo(true);
            render();
            setTimeout(() => { if (token === state.actionToken) dealerTurn(); }, 600);
            return;
        }
        await endTurn();
    }

    function pickDealerItem(ruthless) {
        const items = state.dealerItems;
        const known = state.dealerKnown[state.shellIndex];
        const live = liveLeft();
        const total = shellsLeft();
        const liveRatio = total > 0 ? live / total : 0;

        // 1. Heal if wounded
        if (state.dealerHP < state.maxHP) {
            const cig = items.indexOf('cigarette');
            if (cig !== -1) return cig;
            if (state.dealerHP <= state.maxHP - 2 && (state.dealerHP > 1 || ruthless)) {
                const med = items.indexOf('medicine');
                if (med !== -1 && (state.dealerHP >= 2 || Math.random() < 0.4)) return med;
            }
        }

        // 2. Gather info if shell unknown and >1 shell left
        if (known === undefined && total > 1) {
            const mag = items.indexOf('magnifier');
            if (mag !== -1) return mag;
            const ph = items.indexOf('phone');
            if (ph !== -1 && total >= 3) return ph;
        }

        // 3. Handcuffs when player isn't cuffed and shot is decent
        if (!state.playerSkipNext && items.includes('handcuffs') && (known === true || liveRatio >= 0.5)) {
            return items.indexOf('handcuffs');
        }

        // 4. Inverter if current shell is known Blank -> flip to Live!
        if (known === false && items.includes('inverter')) {
            return items.indexOf('inverter');
        }

        // 5. Handsaw when shot is known Live (or very likely in ruthless)
        if (!state.dealerSaw && items.includes('handsaw')) {
            if (known === true || (ruthless && liveRatio >= 0.66)) {
                return items.indexOf('handsaw');
            }
        }

        // 6. Adrenaline if player has juicy item
        if (items.includes('adrenaline') && pickDealerStealTarget() !== -1) {
            return items.indexOf('adrenaline');
        }

        // 7. Beer to flush uncertain 50/50 shell
        if (known === undefined && total > 1 && liveRatio > 0 && liveRatio < 1 && items.includes('beer')) {
            if (ruthless ? liveRatio === 0.5 : Math.random() < 0.45) {
                return items.indexOf('beer');
            }
        }

        return -1;
    }

    function pickDealerStealTarget() {
        const priority = ['cigarette', 'handsaw', 'handcuffs', 'magnifier', 'inverter', 'beer', 'medicine', 'phone'];
        for (const p of priority) {
            if (p === 'handsaw' && state.dealerSaw) continue;
            if (p === 'handcuffs' && state.playerSkipNext) continue;
            if (p === 'cigarette' && state.dealerHP >= state.maxHP) continue;
            const idx = state.playerItems.indexOf(p);
            if (idx !== -1) return idx;
        }
        return -1;
    }

    // =========================================================
    //  ROUND & GAME OVER FLOW
    // =========================================================
    function checkGameOver() {
        if (state.playerHP > 0 && state.dealerHP > 0) return false;

        state.gameOver = true;
        render();

        if (state.playerHP <= 0) {
            audio.playLose();
            state.stats.losses++;
            saveStats();
            setTimeout(() => {
                showOverlay(
                    'lose',
                    '💀',
                    'AUSGELÖSCHT',
                    `Du bist in Runde ${state.round} gefallen. Gewinn verloren (${formatCash(state.cash)}).`,
                    'NEU STARTEN',
                    () => resetGame(),
                    'HAUPTMENÜ',
                    () => openLobby()
                );
            }, 650);
            return true;
        }

        // Player won this round!
        audio.playWin();
        const cfg = ROUND_CONFIG[Math.min(state.round - 1, ROUND_CONFIG.length - 1)];
        const roundCash = state.mode === 'double'
            ? (state.round === 1 ? 50000 : state.cash * 2)
            : cfg.reward;

        if (state.mode === 'double') {
            state.cash = state.round === 1 ? 50000 : state.cash * 2;
        } else {
            state.cash += roundCash;
        }
        if (state.cash > state.stats.bestCash) {
            state.stats.bestCash = state.cash;
        }
        saveStats();

        if (state.mode === 'standard' && state.round >= state.maxRounds) {
            state.stats.wins++;
            saveStats();
            setTimeout(() => {
                showOverlay(
                    'win',
                    '🏆',
                    'CHAMPION!',
                    `Du hast alle 3 Runden überlebt! Gesamtgewinn: ${formatCash(state.cash)}. Willst du auscashen oder Double or Nothing wagen?`,
                    'DOUBLE OR NOTHING',
                    () => {
                        state.mode = 'double';
                        state.round++;
                        startRound();
                    },
                    'GEWINN MITNEHMEN',
                    () => openLobby()
                );
            }, 650);
        } else if (state.mode === 'double') {
            state.stats.wins++;
            saveStats();
            setTimeout(() => {
                showOverlay(
                    'win',
                    '💰',
                    `RUNDE ${state.round} ÜBERLEBT!`,
                    `Aktueller Jackpot: ${formatCash(state.cash)}. Noch eine Runde für ${formatCash(state.cash * 2)}?`,
                    'VERDOPPELN!',
                    () => {
                        state.round++;
                        startRound();
                    },
                    `AUSCASHEN (${formatCash(state.cash)})`,
                    () => openLobby()
                );
            }, 650);
        } else {
            setTimeout(() => {
                showOverlay(
                    'win',
                    '⚡',
                    `RUNDE ${state.round} GEWONNEN!`,
                    `+${formatCash(roundCash)} Preisgeld! Nächste Runde wird härter.`,
                    'NÄCHSTE RUNDE',
                    () => {
                        state.round++;
                        startRound();
                    }
                );
            }, 650);
        }
        return true;
    }

    async function startRound() {
        const token = ++state.actionToken;
        const cfg = ROUND_CONFIG[Math.min(state.round - 1, ROUND_CONFIG.length - 1)];
        state.maxHP = state.mode === 'double' ? 6 : cfg.maxHP;
        state.playerHP = state.maxHP;
        state.dealerHP = state.maxHP;
        state.playerItems = [];
        state.dealerItems = [];
        state.playerSaw = false;
        state.dealerSaw = false;
        state.playerSkipNext = false;
        state.dealerSkipNext = false;
        state.gameOver = false;
        state.busy = true;

        if (scene3d) {
            scene3d.setDealerState('idle');
            scene3d.setGunState('table');
            scene3d.setSawed(false);
        }

        addLog(`=== ${state.mode === 'double' ? `DOUBLE OR NOTHING — RUNDE ${state.round}` : cfg.title} ===`, 'gold');
        sayDealer('roundStart');

        await reloadRoundAmmo(true);
        state.turn = Math.random() < 0.5 ? 1 : 2;
        state.busy = false;
        render();

        const starter = state.turn === 1 ? 'Du beginnst!' : 'Der Dealer beginnt!';
        showToast(starter, 'info');
        addLog(starter, 'neutral');

        if (state.turn === 2) {
            setTimeout(() => { if (token === state.actionToken) dealerTurn(); }, 750);
        }
    }

    function resetGame() {
        state.round = 1;
        state.cash = 0;
        if (el.logList) el.logList.innerHTML = '';
        startRound();
    }

    // =========================================================
    //  OVERLAYS & LOBBY
    // =========================================================
    function showOverlay(type, icon, title, text, btnText, cb, altText = null, altCb = null) {
        el.overlayIcon.textContent = icon;
        el.overlayIcon.className = 'overlay-icon ' + type;
        el.overlayTitle.textContent = title;
        el.overlayTitle.className = 'overlay-title ' + type;
        el.overlayText.textContent = text;
        el.overlayBtn.textContent = btnText;
        state.pendingResolve = cb;

        if (altText && altCb) {
            el.overlayBtnAlt.style.display = 'inline-flex';
            el.overlayBtnAlt.textContent = altText;
            el.overlayBtnAlt.onclick = () => {
                el.overlay.classList.remove('show');
                setTimeout(altCb, 200);
            };
        } else {
            el.overlayBtnAlt.style.display = 'none';
        }

        el.overlay.classList.add('show');
    }

    function openLobby() {
        state.actionToken++;
        if (state.playMode === 'online' && online && online.roomCode) {
            online.leaveRoom();
        }
        state.onlineRoom = null;
        state.lastSeq = 0;
        state.oppDisconnectedShown = false;
        state.inLobby = true;
        state.gameOver = true;
        state.busy = false;
        el.loadBanner.classList.remove('show');
        el.waitingOverlay.classList.remove('show');
        el.overlay.classList.remove('show');
        el.lobbyOverlay.classList.add('show');
        if (state.playMode === 'online' && online) {
            online.watchPublicRooms(renderPublicRooms);
        }
        updateLobbyStats();
        render();
    }

    function startFromLobby() {
        audio.ensureContext();
        audio.startAmbient();
        audio.playUiClick();
        if (online) online.stopWatchingPublicRooms();
        state.playMode = 'bot';
        state.inLobby = false;
        el.lobbyOverlay.classList.remove('show');
        if (scene3d) scene3d.setSkin(state.skin);
        resetGame();
    }

    // =========================================================
    //  ONLINE MULTIPLAYER (FIREBASE RTDB 1v1)
    // =========================================================
    function getOnlinePlayerName() {
        const val = (el.onlineNameInput && el.onlineNameInput.value || '').trim();
        const name = val || state.playerName || 'Spieler';
        state.playerName = name;
        try { localStorage.setItem('buckshot_player_name', name); } catch {}
        return name;
    }

    function renderPublicRooms(rooms) {
        if (!el.publicRoomsList) return;
        el.publicRoomsList.innerHTML = '';
        if (!rooms || rooms.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'rooms-empty';
            empty.textContent = 'Keine offenen Räume gefunden — erstelle einen neuen Raum!';
            el.publicRoomsList.appendChild(empty);
            return;
        }
        rooms.forEach(r => {
            const row = document.createElement('div');
            row.className = 'room-row';
            const hostName = (r.p1 && r.p1.name) || 'Host';
            row.innerHTML = `
                <div>
                    <strong>${r.code}</strong>
                    <small>Host: ${hostName}</small>
                </div>
                <button type="button" class="room-join-mini">BEITRETEN</button>
            `;
            row.querySelector('.room-join-mini').addEventListener('click', () => joinOnlineRoom(r.code));
            el.publicRoomsList.appendChild(row);
        });
    }

    async function createOnlineRoom(isPublic) {
        if (!online || !online.isReady()) {
            showToast('Firebase lädt noch oder ist offline.', 'danger');
            return;
        }
        audio.ensureContext();
        audio.startAmbient();
        audio.playUiClick();
        const name = getOnlinePlayerName();
        try {
            state.playMode = 'online';
            state.lastSeq = 0;
            state.lastTauntSeq = 0;
            state.lastOppSkin = null;
            state.oppDisconnectedShown = false;
            online.stopWatchingPublicRooms();
            const code = await online.createRoom({ name, skin: state.skin, isPublic, maxRounds: 3 });
            el.lobbyOverlay.classList.remove('show');
            el.waitCodeDisplay.textContent = code;
            el.waitStatusText.textContent = isPublic
                ? 'Öffentlicher Raum aktiv! Teile den Code oder warte auf einen Mitspieler:'
                : 'Privater Raum aktiv! Teile diesen Code mit deinem Freund:';
            el.waitPlayersText.textContent = `Du (${name}) wartest auf Spieler 2…`;
            el.waitingOverlay.classList.add('show');
        } catch (err) {
            showToast(err.message || 'Raum konnte nicht erstellt werden.', 'danger');
        }
    }

    async function joinOnlineRoom(code) {
        if (!online || !online.isReady()) {
            showToast('Firebase lädt noch oder ist offline.', 'danger');
            return;
        }
        audio.ensureContext();
        audio.startAmbient();
        audio.playUiClick();
        const name = getOnlinePlayerName();
        try {
            state.playMode = 'online';
            state.lastSeq = 0;
            state.lastTauntSeq = 0;
            state.lastOppSkin = null;
            state.oppDisconnectedShown = false;
            online.stopWatchingPublicRooms();
            const joinedCode = await online.joinRoom(code, { name, skin: state.skin });
            el.lobbyOverlay.classList.remove('show');
            el.waitCodeDisplay.textContent = joinedCode;
            el.waitStatusText.textContent = 'Beigetreten! Spiel startet gleich…';
            el.waitPlayersText.textContent = 'Synchronisiere mit Host…';
            el.waitingOverlay.classList.add('show');
        } catch (err) {
            showToast(err.message || 'Beitritt fehlgeschlagen.', 'danger');
        }
    }

    function generateOnlineBatch(existingP1Items, existingP2Items, roundNum) {
        const cfg = ROUND_CONFIG[Math.min(roundNum - 1, ROUND_CONFIG.length - 1)];
        const total = rand(4, 8);
        const minLive = total >= 6 ? 2 : 1;
        const maxLive = total - (total >= 6 ? 2 : 1);
        const live = rand(minLive, maxLive);
        const raw = [];
        for (let i = 0; i < total; i++) raw.push(i < live);
        const shells = shuffle([...raw]);

        const count = rand(cfg.itemsPerLoad[0], cfg.itemsPerLoad[1]);
        const p1Items = [...(existingP1Items || [])];
        const p2Items = [...(existingP2Items || [])];
        for (let i = 0; i < count; i++) {
            if (p1Items.length < 8) p1Items.push(choice(ITEM_POOL));
            if (p2Items.length < 8) p2Items.push(choice(ITEM_POOL));
        }
        return { shells, total, live, blank: total - live, p1Items, p2Items, maxHP: cfg.maxHP };
    }

    async function startOnlineRound(room, roundNum, p1Score, p2Score, resetLog = false) {
        const batch = generateOnlineBatch([], [], roundNum);
        const nextSeq = ((room.lastEvent && room.lastEvent.seq) || 0) + 1;
        const starter = Math.random() < 0.5 ? 'p1' : 'p2';
        if (resetLog && el.logList) el.logList.innerHTML = '';

        await online.updateRoom({
            status: 'playing',
            round: roundNum,
            maxRounds: 3,
            maxHP: batch.maxHP,
            turn: starter,
            shells: batch.shells,
            shellIndex: 0,
            sawActive: false,
            'p1/hp': batch.maxHP,
            'p1/items': batch.p1Items,
            'p1/skipNext': false,
            'p1/score': p1Score,
            'p1/rematch': false,
            'p2/hp': batch.maxHP,
            'p2/items': batch.p2Items,
            'p2/skipNext': false,
            'p2/score': p2Score,
            'p2/rematch': false,
            lastEvent: {
                seq: nextSeq,
                type: 'roundStart',
                round: roundNum,
                total: batch.total,
                live: batch.live,
                blank: batch.blank,
                starter,
                ts: Date.now()
            }
        });
    }

    async function onlineReloadMagazine(room) {
        const batch = generateOnlineBatch(room.p1 && room.p1.items, room.p2 && room.p2.items, room.round || 1);
        const nextSeq = ((room.lastEvent && room.lastEvent.seq) || 0) + 1;
        await online.updateRoom({
            shells: batch.shells,
            shellIndex: 0,
            sawActive: false,
            'p1/items': batch.p1Items,
            'p2/items': batch.p2Items,
            lastEvent: {
                seq: nextSeq,
                type: 'reload',
                total: batch.total,
                live: batch.live,
                blank: batch.blank,
                ts: Date.now()
            }
        });
    }

    async function onlineUseItem(idx, stolenIdx) {
        const room = state.onlineRoom;
        if (!room || state.busy || state.gameOver) return;
        const myRole = online.role;
        const oppRole = myRole === 'p1' ? 'p2' : 'p1';
        if (room.turn !== myRole) return;

        const me = room[myRole];
        const opp = room[oppRole];
        const myItems = [...(me.items || [])];
        const oppItems = [...(opp.items || [])];
        const rawItem = myItems[idx];
        if (!rawItem) return;

        let activeItem = rawItem;
        let stolenName = null;
        myItems.splice(idx, 1);

        if (rawItem === 'adrenaline') {
            if (stolenIdx === null || stolenIdx === undefined || !oppItems[stolenIdx]) return;
            activeItem = oppItems[stolenIdx];
            stolenName = activeItem;
            oppItems.splice(stolenIdx, 1);
        }

        const shells = [...(room.shells || [])];
        let shellIdx = room.shellIndex || 0;
        let sawActive = !!room.sawActive;
        let myHP = me.hp;
        let oppSkip = !!opp.skipNext;
        let shellResult = null;
        let deltaHP = 0;

        switch (activeItem) {
            case 'cigarette': {
                const before = myHP;
                myHP = Math.min(room.maxHP, myHP + 1);
                deltaHP = myHP - before;
                break;
            }
            case 'magnifier': {
                if (shellIdx < shells.length) {
                    state.revealed[shellIdx] = true;
                    const s = shells[shellIdx];
                    showToast(`Lupe: Aktuelle Patrone ist ${s ? '🔴 SCHARF' : '🔵 BLANK'}`, s ? 'danger' : 'info');
                }
                break;
            }
            case 'beer': {
                if (shellIdx < shells.length) {
                    shellResult = shells[shellIdx];
                    shellIdx++;
                }
                break;
            }
            case 'handsaw': {
                sawActive = true;
                break;
            }
            case 'handcuffs': {
                oppSkip = true;
                break;
            }
            case 'inverter': {
                if (shellIdx < shells.length) {
                    shells[shellIdx] = !shells[shellIdx];
                }
                break;
            }
            case 'phone': {
                const rem = [];
                for (let i = shellIdx; i < shells.length; i++) {
                    if (!state.revealed[i]) rem.push(i);
                }
                const pool = rem.length > 0 ? rem : [rand(shellIdx, shells.length - 1)];
                const pick = choice(pool);
                if (pick !== undefined && shells[pick] !== undefined) {
                    state.revealed[pick] = true;
                    const pos = pick - shellIdx + 1;
                    showToast(`📱 Handy: Patrone #${pos} ist ${shells[pick] ? '🔴 SCHARF' : '🔵 BLANK'}!`, shells[pick] ? 'danger' : 'info');
                }
                break;
            }
            case 'medicine': {
                const good = Math.random() < 0.5;
                if (good) {
                    const before = myHP;
                    myHP = Math.min(room.maxHP, myHP + 2);
                    deltaHP = myHP - before;
                } else {
                    myHP -= 1;
                    deltaHP = -1;
                }
                break;
            }
        }

        const nextSeq = ((room.lastEvent && room.lastEvent.seq) || 0) + 1;
        state.busy = true;
        render();

        await online.updateRoom({
            shells,
            shellIndex: shellIdx,
            sawActive,
            [`${myRole}/hp`]: myHP,
            [`${myRole}/items`]: myItems,
            [`${oppRole}/items`]: oppItems,
            [`${oppRole}/skipNext`]: oppSkip,
            lastEvent: {
                seq: nextSeq,
                type: 'item',
                actor: myRole,
                item: activeItem,
                stolenFrom: stolenName ? rawItem : null,
                shellResult,
                deltaHP,
                ts: Date.now()
            }
        });
    }

    async function onlineFire(target) {
        const room = state.onlineRoom;
        if (!room || state.busy || state.gameOver) return;
        const myRole = online.role;
        const oppRole = myRole === 'p1' ? 'p2' : 'p1';
        if (room.turn !== myRole) return;

        const shells = [...(room.shells || [])];
        const idx = room.shellIndex || 0;
        if (idx >= shells.length) return;

        const shell = !!shells[idx];
        const damage = shell ? (room.sawActive ? 2 : 1) : 0;
        const newIdx = idx + 1;

        let p1HP = room.p1.hp;
        let p2HP = room.p2.hp;
        const hitRole = target === 'self' ? myRole : oppRole;
        if (hitRole === 'p1') p1HP -= damage;
        else p2HP -= damage;

        let nextTurn = room.turn;
        let p1Skip = !!room.p1.skipNext;
        let p2Skip = !!room.p2.skipNext;
        const keepTurn = (target === 'self' && shell === false);

        if (!keepTurn) {
            const candidate = oppRole;
            const oppSkip = candidate === 'p1' ? p1Skip : p2Skip;
            if (oppSkip) {
                if (candidate === 'p1') p1Skip = false;
                else p2Skip = false;
                nextTurn = myRole;
            } else {
                nextTurn = candidate;
            }
        }

        const nextSeq = ((room.lastEvent && room.lastEvent.seq) || 0) + 1;
        state.busy = true;
        render();

        await online.updateRoom({
            shellIndex: newIdx,
            sawActive: false,
            turn: nextTurn,
            'p1/hp': p1HP,
            'p2/hp': p2HP,
            'p1/skipNext': p1Skip,
            'p2/skipNext': p2Skip,
            lastEvent: {
                seq: nextSeq,
                type: 'shoot',
                actor: myRole,
                target,
                shellResult: shell,
                damage,
                ts: Date.now()
            }
        });
    }

    async function handleOnlinePostAction(room, ev) {
        if (!room || online.role !== ev.actor) return;
        const p1Dead = room.p1.hp <= 0;
        const p2Dead = room.p2.hp <= 0;

        if (p1Dead || p2Dead) {
            let p1Score = room.p1.score || 0;
            let p2Score = room.p2.score || 0;
            let winnerRole = null;
            if (p1Dead && !p2Dead) { p2Score++; winnerRole = 'p2'; }
            else if (p2Dead && !p1Dead) { p1Score++; winnerRole = 'p1'; }

            const matchOver = p1Score >= 2 || p2Score >= 2 || (room.round || 1) >= (room.maxRounds || 3);
            const nextSeq = ((room.lastEvent && room.lastEvent.seq) || 0) + 1;

            await online.updateRoom({
                status: matchOver ? 'finished' : 'playing',
                'p1/score': p1Score,
                'p2/score': p2Score,
                lastEvent: {
                    seq: nextSeq,
                    type: matchOver ? 'matchEnd' : 'roundWin',
                    winnerRole,
                    p1Score,
                    p2Score,
                    round: room.round || 1,
                    ts: Date.now()
                }
            });
            return;
        }

        const shells = room.shells || [];
        if ((room.shellIndex || 0) >= shells.length) {
            await sleep(450);
            await onlineReloadMagazine(room);
        }
    }

    function handleOnlineRoomUpdate(room) {
        if (!room) {
            if (state.playMode === 'online' && !state.inLobby) {
                showToast('Der Raum wurde geschlossen.', 'warn');
                openLobby();
            }
            return;
        }
        state.onlineRoom = room;

        if (room.status === 'waiting') {
            if (online.role === 'p1' && room.p2 && room.p2.online) {
                el.waitPlayersText.textContent = `${room.p2.name} ist beigetreten! Runde 1 startet…`;
                startOnlineRound(room, 1, 0, 0, true);
            }
            return;
        }

        onlineEventQueue = onlineEventQueue.then(() => processOnlineSnapshot(room)).catch(err => {
            console.warn('Online sync err:', err);
        });
    }

    async function processOnlineSnapshot(room) {
        if (state.playMode !== 'online') return;
        const myRole = online.role;
        const oppRole = myRole === 'p1' ? 'p2' : 'p1';
        const me = room[myRole];
        const opp = room[oppRole];
        if (!me || !opp) return;

        state.inLobby = false;
        el.lobbyOverlay.classList.remove('show');
        el.waitingOverlay.classList.remove('show');

        if (opp.skin && opp.skin !== state.lastOppSkin) {
            state.lastOppSkin = opp.skin;
            if (scene3d) scene3d.setSkin(opp.skin);
        }

        if (opp.online === false && !state.oppDisconnectedShown && (room.status === 'playing' || room.status === 'finished')) {
            state.oppDisconnectedShown = true;
            showToast(`⚠️ ${opp.name} hat den Raum verlassen.`, 'danger');
            addLog(`⚠️ ${opp.name} ist offline.`, 'bad');
        }

        if (room.lastTaunt && room.lastTaunt.seq !== state.lastTauntSeq) {
            state.lastTauntSeq = room.lastTaunt.seq;
            if (room.lastTaunt.actor !== myRole) {
                sayDealer(`${opp.name}: ${room.lastTaunt.text}`, true);
            }
        }

        const shells = Array.isArray(room.shells) ? room.shells : [];
        const shellSig = JSON.stringify(shells);
        if (shellSig !== state.lastShellSig) {
            state.lastShellSig = shellSig;
            state.revealed = {};
        }

        const ev = room.lastEvent;
        if (ev && ev.seq > state.lastSeq) {
            state.lastSeq = ev.seq;
            state.busy = true;

            if (ev.type === 'roundStart' || ev.type === 'reload') {
                el.overlay.classList.remove('show');
                syncOnlineStateFields(room, me, opp, myRole);
                state.gameOver = false;
                render();
                const prefix = ev.type === 'roundStart' ? `=== RUNDE ${ev.round} === ` : '';
                addLog(`${prefix}Magazin geladen: ${ev.live} Scharf, ${ev.blank} Blank.`, 'gold');
                await showLoadBanner(ev.total, ev.live, ev.blank);
                if (ev.type === 'roundStart') {
                    const starterMsg = ev.starter === myRole ? 'Du beginnst!' : `${opp.name} beginnt!`;
                    showToast(starterMsg, 'info');
                    addLog(starterMsg, 'neutral');
                }
            } else if (ev.type === 'item') {
                const isActorMe = ev.actor === myRole;
                const actorName = isActorMe ? 'Du' : opp.name;
                audio.playItem(ev.item);

                if (ev.stolenFrom) {
                    addLog(`${actorName} nutzt Adrenalin & stiehlt: ${ITEM_META[ev.item].name}!`, isActorMe ? 'gold' : 'bad');
                    if (!isActorMe) showToast(`${opp.name} stiehlt ${ITEM_META[ev.item].name}!`, 'danger');
                }

                if (!isActorMe && scene3d) {
                    if (ev.item === 'cigarette') { scene3d.setDealerProp('cigarette'); scene3d.setDealerState('smoke'); }
                    if (ev.item === 'beer') { scene3d.setDealerProp('beer'); scene3d.setDealerState('drink'); }
                    if (ev.item === 'magnifier' || ev.item === 'phone') scene3d.setDealerState('think');
                }
                if (ev.item === 'beer' && scene3d) {
                    scene3d.ejectShell(!!ev.shellResult);
                }

                await sleep(420);
                if (scene3d) { scene3d.setDealerProp(null); scene3d.setDealerState('idle'); }

                syncOnlineStateFields(room, me, opp, myRole);

                if (ev.item === 'cigarette' && ev.deltaHP > 0) {
                    audio.playHeal();
                    popupDamage(!isActorMe, ev.deltaHP, true);
                    addLog(`${actorName} raucht Zigarette (+1 HP).`, isActorMe ? 'good' : 'bad');
                } else if (ev.item === 'medicine') {
                    if (ev.deltaHP > 0) {
                        audio.playHeal();
                        popupDamage(!isActorMe, ev.deltaHP, true);
                        addLog(`${actorName} nimmt Medizin: +${ev.deltaHP} HP!`, isActorMe ? 'good' : 'bad');
                    } else {
                        audio.playDamage();
                        popupDamage(!isActorMe, 1, false);
                        if (isActorMe) { screenFlash('damage'); shakeUI(); }
                        addLog(`${actorName} nimmt Medizin: Abgelaufen (-1 HP)!`, isActorMe ? 'bad' : 'good');
                    }
                } else if (ev.item === 'beer') {
                    const msg = `${actorName} trinkt Bier & wirft aus: ${ev.shellResult ? '🔴 SCHARF' : '🔵 BLANK'}.`;
                    showToast(msg, ev.shellResult ? 'danger' : 'info');
                    addLog(msg, 'neutral');
                } else if (ev.item === 'handsaw') {
                    addLog(`${actorName} sägt den Lauf ab (2× Schaden).`, 'gold');
                    showToast(`${actorName}: 2× Schaden aktiv!`, 'warn');
                } else if (ev.item === 'handcuffs') {
                    addLog(`${actorName} legt Handschellen an!`, 'gold');
                    showToast(isActorMe ? `${opp.name} gefesselt!` : 'Du wurdest gefesselt!', 'warn');
                } else if (ev.item === 'inverter') {
                    addLog(`${actorName} nutzt Inverter (Patrone umgekehrt).`, 'gold');
                    showToast('Patrone umgekehrt!', 'info');
                } else if (!isActorMe && (ev.item === 'magnifier' || ev.item === 'phone')) {
                    addLog(`${opp.name} nutzt ${ITEM_META[ev.item].name}.`, 'neutral');
                }

                render();
                await sleep(240);
                await handleOnlinePostAction(room, ev);
            } else if (ev.type === 'shoot') {
                const isActorMe = ev.actor === myRole;
                const actorName = isActorMe ? 'Du' : opp.name;
                const hitsOpp = (isActorMe && ev.target === 'opp') || (!isActorMe && ev.target === 'self');

                if (scene3d) {
                    if (isActorMe) {
                        scene3d.setGunState(ev.target === 'self' ? 'player_aim_self' : 'player_aim_opp');
                    } else {
                        scene3d.setDealerState(ev.target === 'self' ? 'aim_self' : 'aim_player');
                        scene3d.setGunState(ev.target === 'self' ? 'dealer_aim_self' : 'dealer_aim_player');
                    }
                }
                await sleep(520);

                if (ev.shellResult) {
                    audio.playShotLive(ev.damage > 1);
                    screenFlash('fire');
                    shakeUI();
                    if (scene3d) {
                        scene3d.triggerShot(true, hitsOpp);
                        scene3d.setDealerState(hitsOpp ? 'hit' : 'smirk');
                    }
                } else {
                    audio.playShotBlank();
                    screenFlash('click');
                    if (scene3d) scene3d.triggerShot(false, false);
                }

                await sleep(340);
                syncOnlineStateFields(room, me, opp, myRole);

                if (ev.shellResult && ev.damage > 0) {
                    popupDamage(hitsOpp, ev.damage, false);
                    addLog(`💥 PENG! ${hitsOpp ? opp.name : 'Du'} erleidest ${ev.damage} Schaden!`, hitsOpp ? 'good' : 'bad');
                } else {
                    addLog(`Klick — Platzpatrone (${actorName} auf ${ev.target === 'self' ? 'sich selbst' : 'Gegner'}).`, 'neutral');
                    if (ev.target === 'self') {
                        showToast(isActorMe ? 'Blank! Du behältst den Zug.' : `Blank! ${opp.name} bleibt dran.`, 'info');
                    }
                }

                if (scene3d) {
                    scene3d.setSawed(false);
                    scene3d.setGunState('table');
                    scene3d.setDealerState(state.dealerHP <= 0 ? 'dead' : 'idle');
                }
                render();
                await sleep(300);
                await handleOnlinePostAction(room, ev);
            } else if (ev.type === 'roundWin') {
                syncOnlineStateFields(room, me, opp, myRole);
                state.gameOver = true;
                render();
                const iWon = ev.winnerRole === myRole;
                const msg = ev.winnerRole
                    ? (iWon ? `🏆 Du gewinnst Runde ${ev.round}!` : `💀 ${opp.name} gewinnt Runde ${ev.round}!`)
                    : `🤝 Runde ${ev.round} Unentschieden!`;
                showToast(msg, iWon ? 'info' : 'danger');
                addLog(msg, iWon ? 'good' : 'bad');
                if (iWon) audio.playWin(); else audio.playLose();

                if (online.role === 'p1') {
                    await sleep(2200);
                    if (state.playMode === 'online' && online.roomCode) {
                        await startOnlineRound(room, (ev.round || 1) + 1, ev.p1Score, ev.p2Score, false);
                    }
                }
            } else if (ev.type === 'matchEnd') {
                syncOnlineStateFields(room, me, opp, myRole);
                state.gameOver = true;
                render();
                const iWon = ev.p1Score === ev.p2Score ? null : (myRole === 'p1' ? ev.p1Score > ev.p2Score : ev.p2Score > ev.p1Score);
                if (iWon === true) { audio.playWin(); state.stats.wins++; }
                else if (iWon === false) { audio.playLose(); state.stats.losses++; }
                saveStats();

                const title = iWon === true ? 'ONLINE-SIEG!' : (iWon === false ? 'NIEDERLAGE' : 'UNENTSCHIEDEN');
                const icon = iWon === true ? '🏆' : (iWon === false ? '💀' : '🤝');
                const type = iWon === true ? 'win' : 'lose';
                showOverlay(
                    type,
                    icon,
                    title,
                    `Endstand gegen ${opp.name}: ${myRole === 'p1' ? ev.p1Score : ev.p2Score} : ${myRole === 'p1' ? ev.p2Score : ev.p1Score}`,
                    '🔄 REMATCH',
                    async () => {
                        await online.updateRoom({ [`${myRole}/rematch`]: true });
                        showToast('Rematch angefragt — warte auf Gegner…', 'info');
                    },
                    'HAUPTMENÜ',
                    () => openLobby()
                );
            }

            state.busy = false;
            render();
        } else {
            // Sync rematch readiness when finished
            if (room.status === 'finished' && online.role === 'p1' && room.p1.rematch && room.p2.rematch) {
                await startOnlineRound(room, 1, 0, 0, true);
            } else {
                syncOnlineStateFields(room, me, opp, myRole);
                render();
            }
        }
    }

    function syncOnlineStateFields(room, me, opp, myRole) {
        state.round = room.round || 1;
        state.maxRounds = room.maxRounds || 3;
        state.maxHP = room.maxHP || 4;
        state.shells = Array.isArray(room.shells) ? room.shells : [];
        state.shellIndex = room.shellIndex || 0;
        state.playerHP = me.hp;
        state.dealerHP = opp.hp;
        state.playerItems = Array.isArray(me.items) ? me.items : [];
        state.dealerItems = Array.isArray(opp.items) ? opp.items : [];
        state.playerSkipNext = !!me.skipNext;
        state.dealerSkipNext = !!opp.skipNext;
        state.turn = room.turn === myRole ? 1 : 2;
        state.playerSaw = !!(room.sawActive && room.turn === myRole);
        state.dealerSaw = !!(room.sawActive && room.turn !== myRole);

        // Prune local revealed indices already fired
        Object.keys(state.revealed).forEach(k => {
            if (Number(k) < state.shellIndex) delete state.revealed[k];
        });
    }

    function buildSkinSelector() {
        if (!el.skinGrid || !window.BUCKSHOT_SKINS) return;
        el.skinGrid.innerHTML = '';
        Object.values(window.BUCKSHOT_SKINS).forEach(skin => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'skin-card' + (state.skin === skin.id ? ' selected' : '');
            card.innerHTML = `
                <span class="skin-dot" style="background:${skin.accentColor}; box-shadow:0 0 12px ${skin.accentColor}"></span>
                <span class="skin-info">
                    <strong>${skin.name}</strong>
                    <small>${skin.subtitle}</small>
                </span>
            `;
            card.addEventListener('click', () => {
                audio.playUiClick();
                state.skin = skin.id;
                [...el.skinGrid.children].forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                if (scene3d && state.playMode === 'bot') scene3d.setSkin(skin.id);
                render();
            });
            el.skinGrid.appendChild(card);
        });
    }

    // =========================================================
    //  EVENT BINDINGS & INIT
    // =========================================================
    function bindUI() {
        el.btnSelf.addEventListener('click', () => playerTurnAction('self'));
        el.btnOpp.addEventListener('click', () => playerTurnAction('opp'));
        el.btnReset.addEventListener('click', () => {
            if (state.inLobby) return;
            if (state.playMode === 'online') {
                if (confirm('Online-Match wirklich verlassen?')) openLobby();
            } else {
                if (confirm('Aktuelle Runde abbrechen und neu starten?')) resetGame();
            }
        });
        el.btnLobbyOpen.addEventListener('click', () => openLobby());
        el.btnHelp.addEventListener('click', () => el.rulesOverlay.classList.add('show'));
        el.rulesCloseBtn.addEventListener('click', () => el.rulesOverlay.classList.remove('show'));
        el.rulesStartBtn.addEventListener('click', () => {
            el.rulesOverlay.classList.remove('show');
            if (state.inLobby && state.playMode === 'bot') startFromLobby();
        });

        el.btnMute.addEventListener('click', () => {
            const muted = audio.toggleMute();
            el.btnMute.textContent = muted ? '🔇' : '🔊';
            el.btnMute.title = muted ? 'Ton einschalten (M)' : 'Ton stummschalten (M)';
        });

        el.btnOddsToggle.addEventListener('click', () => {
            state.showOdds = !state.showOdds;
            el.btnOddsToggle.classList.toggle('active', state.showOdds);
            render();
        });

        el.overlayBtn.addEventListener('click', () => {
            el.overlay.classList.remove('show');
            const cb = state.pendingResolve;
            state.pendingResolve = null;
            if (cb) setTimeout(cb, 200);
        });

        el.adrenalineCancelBtn.addEventListener('click', closeAdrenalineModal);
        el.lobbyStartBtn.addEventListener('click', startFromLobby);
        el.lobbyRulesBtn.addEventListener('click', () => el.rulesOverlay.classList.add('show'));

        // Bot vs Online toggle
        document.querySelectorAll('[data-playmode]').forEach(btn => {
            btn.addEventListener('click', () => {
                audio.playUiClick();
                state.playMode = btn.dataset.playmode;
                document.querySelectorAll('[data-playmode]').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                const isOnline = state.playMode === 'online';
                el.lobbyBox.classList.toggle('lobby-mode-online', isOnline);
                el.skinSectionLabel.textContent = isOnline
                    ? 'Dein Roblox-Avatar (für Gegner sichtbar)'
                    : 'Roblox-Gegner-Look';
                if (isOnline && online) {
                    online.watchPublicRooms(renderPublicRooms);
                } else if (online) {
                    online.stopWatchingPublicRooms();
                }
            });
        });

        // Online Room buttons
        if (el.btnCreatePublicRoom) {
            el.btnCreatePublicRoom.addEventListener('click', () => createOnlineRoom(true));
        }
        if (el.btnCreatePrivateRoom) {
            el.btnCreatePrivateRoom.addEventListener('click', () => createOnlineRoom(false));
        }
        if (el.btnJoinRoom) {
            el.btnJoinRoom.addEventListener('click', () => joinOnlineRoom(el.joinCodeInput.value));
        }
        if (el.joinCodeInput) {
            el.joinCodeInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') joinOnlineRoom(el.joinCodeInput.value);
            });
        }
        if (el.btnCopyRoomCode) {
            el.btnCopyRoomCode.addEventListener('click', async () => {
                const code = el.waitCodeDisplay.textContent;
                try {
                    await navigator.clipboard.writeText(code);
                    showToast(`Code ${code} kopiert!`, 'info');
                } catch {
                    showToast(`Raum-Code: ${code}`, 'info');
                }
            });
        }
        if (el.btnCancelWait) {
            el.btnCancelWait.addEventListener('click', () => openLobby());
        }

        // Quick Taunts
        document.querySelectorAll('[data-taunt]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (state.playMode === 'online' && online && online.roomCode) {
                    online.sendTaunt(btn.dataset.taunt);
                    showToast('Nachricht gesendet', 'info');
                }
            });
        });

        // Mode & Difficulty toggle buttons in Lobby
        document.querySelectorAll('[data-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                audio.playUiClick();
                state.mode = btn.dataset.mode;
                document.querySelectorAll('[data-mode]').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });

        document.querySelectorAll('[data-diff]').forEach(btn => {
            btn.addEventListener('click', () => {
                audio.playUiClick();
                state.difficulty = btn.dataset.diff;
                document.querySelectorAll('[data-diff]').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (el.adrenalineOverlay.classList.contains('show')) { closeAdrenalineModal(); return; }
                if (el.rulesOverlay.classList.contains('show')) { el.rulesOverlay.classList.remove('show'); return; }
            }
            if (e.key === '?' || e.key.toLowerCase() === 'h') {
                if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
                el.rulesOverlay.classList.toggle('show');
                return;
            }
            if (e.key.toLowerCase() === 'm') {
                if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
                el.btnMute.click();
                return;
            }
            if (state.inLobby || state.adrenalinePending || state.busy || state.gameOver || state.turn !== 1) return;
            if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
            if (e.key.toLowerCase() === 's' || e.key === 'q') {
                if (!el.btnSelf.disabled) el.btnSelf.click();
            } else if (e.key.toLowerCase() === 'd' || e.key === 'e') {
                if (!el.btnOpp.disabled) el.btnOpp.click();
            } else {
                const num = parseInt(e.key, 10);
                if (num >= 1 && num <= 8 && state.playerItems[num - 1]) {
                    usePlayerItem(num - 1);
                }
            }
        });
    }

    function init() {
        loadStats();
        try {
            const savedName = localStorage.getItem('buckshot_player_name');
            state.playerName = savedName || ('Spieler-' + rand(100, 999));
        } catch {
            state.playerName = 'Spieler-' + rand(100, 999);
        }
        if (el.onlineNameInput) el.onlineNameInput.value = state.playerName;

        if (online) {
            online.onRoomUpdate = handleOnlineRoomUpdate;
            online.onError = (msg) => showToast(msg, 'danger');
        }

        const updateFbNote = (msg) => {
            if (el.fbStatusNote) el.fbStatusNote.textContent = msg;
        };
        if (online && online.isReady()) {
            updateFbNote('🟢 Firebase Realtime-Server verbunden');
        } else {
            updateFbNote('🟡 Verbinde mit Firebase…');
            window.addEventListener('firebase-ready', () => {
                updateFbNote('🟢 Firebase Realtime-Server verbunden');
                if (state.playMode === 'online' && state.inLobby && online) {
                    online.watchPublicRooms(renderPublicRooms);
                }
            });
            window.addEventListener('firebase-error', (e) => {
                updateFbNote('🔴 Firebase-Verbindung blockiert (' + (e.detail || 'Offline') + ')');
            });
        }

        buildSkinSelector();
        scene3d = new window.BuckshotScene(el.sceneContainer, {
            onItemClick: (idx) => usePlayerItem(idx)
        });
        bindUI();
        render();
    }

    init();
})();
