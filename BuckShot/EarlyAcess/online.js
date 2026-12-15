(() => {
    'use strict';

    class OnlineManager {
        constructor() {
            this.clientId = this.getOrCreateClientId();
            this.roomCode = null;
            this.role = null; // 'p1' | 'p2'
            this.unsubRoom = null;
            this.unsubRoomsList = null;
            this.onRoomUpdate = null;
            this.onRoomsList = null;
            this.onError = null;
        }

        getOrCreateClientId() {
            const key = 'buckshot_client_id_v1';
            try {
                let id = sessionStorage.getItem(key);
                if (!id) {
                    id = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
                    sessionStorage.setItem(key, id);
                }
                return id;
            } catch {
                return 'u_' + Math.random().toString(36).slice(2, 11);
            }
        }

        isReady() {
            return !!(window.FirebaseRTDB && window.FirebaseRTDB.db);
        }

        get fb() {
            return window.FirebaseRTDB;
        }

        generateCode() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let code = '';
            for (let i = 0; i < 5; i++) {
                code += chars[Math.floor(Math.random() * chars.length)];
            }
            return code;
        }

        watchPublicRooms(cb) {
            this.onRoomsList = cb;
            if (!this.isReady()) return;
            this.stopWatchingPublicRooms();
            const { db, ref, onValue } = this.fb;
            const roomsRef = ref(db, 'buckshot_rooms');
            this.unsubRoomsList = onValue(roomsRef, (snap) => {
                const val = snap.val() || {};
                const now = Date.now();
                const list = Object.values(val)
                    .filter(r => r && r.status === 'waiting' && r.isPublic && r.p1 && r.p1.online !== false && (!r.p2 || r.p2.online === false) && (now - (r.createdAt || 0) < 30 * 60 * 1000))
                    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                if (this.onRoomsList) this.onRoomsList(list);
            }, (err) => {
                if (this.onError) this.onError('Fehler beim Laden der Räume: ' + err.message);
            });
        }

        stopWatchingPublicRooms() {
            if (this.unsubRoomsList) {
                this.unsubRoomsList();
                this.unsubRoomsList = null;
            }
        }

        async createRoom({ name, skin, isPublic = true, maxRounds = 3 }) {
            if (!this.isReady()) throw new Error('Firebase ist noch nicht geladen oder offline.');
            const { db, ref, set, get, onDisconnect } = this.fb;

            let code = this.generateCode();
            for (let i = 0; i < 5; i++) {
                const snap = await get(ref(db, `buckshot_rooms/${code}`));
                if (!snap.exists()) break;
                code = this.generateCode();
            }

            const roomRef = ref(db, `buckshot_rooms/${code}`);
            const roomData = {
                code,
                createdAt: Date.now(),
                status: 'waiting',
                isPublic: !!isPublic,
                round: 1,
                maxRounds,
                maxHP: 4,
                turn: 'p1',
                shells: [],
                shellIndex: 0,
                sawActive: false,
                p1: {
                    id: this.clientId,
                    name: name || 'Spieler 1',
                    skin: skin || 'classic',
                    hp: 4,
                    items: [],
                    skipNext: false,
                    online: true,
                    rematch: false
                },
                p2: null,
                lastEvent: { seq: 0, type: 'created', ts: Date.now() }
            };

            await set(roomRef, roomData);
            this.roomCode = code;
            this.role = 'p1';

            // Clean up waiting room or mark offline on disconnect
            onDisconnect(ref(db, `buckshot_rooms/${code}/p1/online`)).set(false);
            this.subscribeRoom(code);
            return code;
        }

        async joinRoom(rawCode, { name, skin }) {
            if (!this.isReady()) throw new Error('Firebase ist noch nicht geladen oder offline.');
            const code = (rawCode || '').trim().toUpperCase();
            if (!code || code.length < 4) throw new Error('Bitte gültigen Raum-Code eingeben.');

            const { db, ref, get, update, onDisconnect } = this.fb;
            const roomRef = ref(db, `buckshot_rooms/${code}`);
            const snap = await get(roomRef);
            if (!snap.exists()) throw new Error(`Raum "${code}" wurde nicht gefunden.`);

            const room = snap.val();
            if (room.p1 && room.p1.id === this.clientId) {
                this.roomCode = code;
                this.role = 'p1';
                await update(ref(db, `buckshot_rooms/${code}/p1`), { online: true, name, skin });
                onDisconnect(ref(db, `buckshot_rooms/${code}/p1/online`)).set(false);
                this.subscribeRoom(code);
                return code;
            }

            if (room.p2 && room.p2.id !== this.clientId && room.p2.online !== false) {
                throw new Error('Dieser Raum ist bereits voll.');
            }
            if (room.status !== 'waiting' && (!room.p2 || room.p2.id !== this.clientId)) {
                throw new Error('Dieses Spiel läuft bereits.');
            }

            await update(roomRef, {
                p2: {
                    id: this.clientId,
                    name: name || 'Spieler 2',
                    skin: skin || 'cyber',
                    hp: room.maxHP || 4,
                    items: [],
                    skipNext: false,
                    online: true,
                    rematch: false
                }
            });

            this.roomCode = code;
            this.role = 'p2';
            onDisconnect(ref(db, `buckshot_rooms/${code}/p2/online`)).set(false);
            this.subscribeRoom(code);
            return code;
        }

        subscribeRoom(code) {
            this.unsubscribeRoom();
            const { db, ref, onValue } = this.fb;
            const roomRef = ref(db, `buckshot_rooms/${code}`);
            this.unsubRoom = onValue(roomRef, (snap) => {
                const data = snap.val();
                if (this.onRoomUpdate) this.onRoomUpdate(data);
            }, (err) => {
                if (this.onError) this.onError('Verbindungsfehler: ' + err.message);
            });
        }

        unsubscribeRoom() {
            if (this.unsubRoom) {
                this.unsubRoom();
                this.unsubRoom = null;
            }
        }

        async updateRoom(patch) {
            if (!this.isReady() || !this.roomCode) return;
            const { db, ref, update } = this.fb;
            await update(ref(db, `buckshot_rooms/${this.roomCode}`), patch);
        }

        async sendTaunt(text) {
            if (!this.isReady() || !this.roomCode || !this.role) return;
            const { db, ref, update } = this.fb;
            await update(ref(db, `buckshot_rooms/${this.roomCode}`), {
                lastTaunt: {
                    seq: Date.now() + Math.random(),
                    actor: this.role,
                    text
                }
            });
        }

        async leaveRoom() {
            const code = this.roomCode;
            const role = this.role;
            this.unsubscribeRoom();
            this.roomCode = null;
            this.role = null;

            if (!this.isReady() || !code || !role) return;
            const { db, ref, get, remove, update } = this.fb;
            try {
                const roomRef = ref(db, `buckshot_rooms/${code}`);
                const snap = await get(roomRef);
                if (!snap.exists()) return;
                const room = snap.val();
                if (room.status === 'waiting' && role === 'p1') {
                    await remove(roomRef);
                } else {
                    await update(ref(db, `buckshot_rooms/${code}/${role}`), { online: false });
                    // Remove room if both offline
                    const other = role === 'p1' ? room.p2 : room.p1;
                    if (!other || other.online === false) {
                        await remove(roomRef);
                    }
                }
            } catch {}
        }
    }

    window.BuckshotOnline = new OnlineManager();
})();
