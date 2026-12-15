(() => {
    'use strict';

    class SoundEngine {
        constructor() {
            this.ctx = null;
            this.master = null;
            this.ambientGain = null;
            this.ambientStarted = false;
            this.muted = false;
            this.volume = 0.65;
            this.heartbeatTimer = null;
        }

        ensureContext() {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                this.ctx = new AudioCtx();
                this.master = this.ctx.createGain();
                this.master.gain.value = this.muted ? 0 : this.volume;
                this.master.connect(this.ctx.destination);
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        setMuted(muted) {
            this.muted = !!muted;
            if (this.master && this.ctx) {
                this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
            }
        }

        toggleMute() {
            this.setMuted(!this.muted);
            return this.muted;
        }

        startAmbient() {
            const ctx = this.ensureContext();
            if (!ctx || this.ambientStarted) return;
            this.ambientStarted = true;

            this.ambientGain = ctx.createGain();
            this.ambientGain.gain.value = 0.14;
            this.ambientGain.connect(this.master);

            // Deep dark underground room drone
            const osc1 = ctx.createOscillator();
            osc1.type = 'sawtooth';
            osc1.frequency.value = 46;

            const osc2 = ctx.createOscillator();
            osc2.type = 'triangle';
            osc2.frequency.value = 69;

            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 125;
            filter.Q.value = 2.5;

            // Slow LFO modulating drone cutoff
            const lfo = ctx.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.value = 0.12;
            const lfoGain = ctx.createGain();
            lfoGain.gain.value = 45;
            lfo.connect(lfoGain);
            lfoGain.connect(filter.frequency);

            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(this.ambientGain);

            osc1.start();
            osc2.start();
            lfo.start();
        }

        noiseBuffer(duration) {
            const ctx = this.ctx;
            const len = Math.floor(ctx.sampleRate * duration);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            return buf;
        }

        playShotLive(sawed = false) {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;

            // Sub-bass chest punch
            const sub = ctx.createOscillator();
            const subGain = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(sawed ? 150 : 120, t);
            sub.frequency.exponentialRampToValueAtTime(28, t + (sawed ? 0.45 : 0.35));
            subGain.gain.setValueAtTime(1.1, t);
            subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
            sub.connect(subGain);
            subGain.connect(this.master);
            sub.start(t);
            sub.stop(t + 0.52);

            // Crack + booming blast noise
            const noise = ctx.createBufferSource();
            noise.buffer = this.noiseBuffer(0.95);
            const bp = ctx.createBiquadFilter();
            bp.type = 'lowpass';
            bp.frequency.setValueAtTime(sawed ? 5200 : 3800, t);
            bp.frequency.exponentialRampToValueAtTime(220, t + 0.7);

            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime(0.95, t);
            nGain.gain.exponentialRampToValueAtTime(0.18, t + 0.14);
            nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);

            noise.connect(bp);
            bp.connect(nGain);
            nGain.connect(this.master);
            noise.start(t);

            // Metallic ring afterblast
            setTimeout(() => this.playShellDrop(), 360);
        }

        playShotBlank() {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;

            // Crisp firing pin click
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(1900, t);
            osc.frequency.exponentialRampToValueAtTime(420, t + 0.045);
            g.gain.setValueAtTime(0.32, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
            osc.connect(g);
            g.connect(this.master);
            osc.start(t);
            osc.stop(t + 0.06);

            const clickNoise = ctx.createBufferSource();
            clickNoise.buffer = this.noiseBuffer(0.06);
            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 1800;
            const ng = ctx.createGain();
            ng.gain.setValueAtTime(0.28, t);
            ng.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
            clickNoise.connect(hp);
            hp.connect(ng);
            ng.connect(this.master);
            clickNoise.start(t);
        }

        playPump() {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;
            [0, 0.12].forEach((offset, idx) => {
                const n = ctx.createBufferSource();
                n.buffer = this.noiseBuffer(0.09);
                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.value = idx === 0 ? 1200 : 1650;
                bp.Q.value = 3;
                const g = ctx.createGain();
                g.gain.setValueAtTime(0.28, t + offset);
                g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.08);
                n.connect(bp);
                bp.connect(g);
                g.connect(this.master);
                n.start(t + offset);
            });
        }

        playShellDrop() {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;
            [0, 0.09].forEach((offset, i) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(i === 0 ? 3100 : 2850, t + offset);
                g.gain.setValueAtTime(0.09, t + offset);
                g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.07);
                osc.connect(g);
                g.connect(this.master);
                osc.start(t + offset);
                osc.stop(t + offset + 0.08);
            });
        }

        playLoadShell(idx = 0) {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(240 + idx * 25, t);
            osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
            g.gain.setValueAtTime(0.25, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
            osc.connect(g);
            g.connect(this.master);
            osc.start(t);
            osc.stop(t + 0.1);
        }

        playItem(type) {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;

            switch (type) {
                case 'cigarette': {
                    // Lighter spark + slow inhale hiss
                    const n = ctx.createBufferSource();
                    n.buffer = this.noiseBuffer(0.45);
                    const bp = ctx.createBiquadFilter();
                    bp.type = 'bandpass';
                    bp.frequency.value = 2400;
                    bp.Q.value = 1.5;
                    const g = ctx.createGain();
                    g.gain.setValueAtTime(0.01, t);
                    g.gain.linearRampToValueAtTime(0.22, t + 0.12);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
                    n.connect(bp); bp.connect(g); g.connect(this.master);
                    n.start(t);
                    break;
                }
                case 'magnifier': {
                    // Mysterious glass chime
                    [660, 990].forEach((freq, i) => {
                        const o = ctx.createOscillator();
                        const g = ctx.createGain();
                        o.type = 'sine';
                        o.frequency.value = freq;
                        g.gain.setValueAtTime(0.16, t + i * 0.07);
                        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.35);
                        o.connect(g); g.connect(this.master);
                        o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.38);
                    });
                    break;
                }
                case 'beer': {
                    // Can tab hiss + rack
                    const n = ctx.createBufferSource();
                    n.buffer = this.noiseBuffer(0.22);
                    const hp = ctx.createBiquadFilter();
                    hp.type = 'highpass';
                    hp.frequency.value = 3200;
                    const g = ctx.createGain();
                    g.gain.setValueAtTime(0.25, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
                    n.connect(hp); hp.connect(g); g.connect(this.master);
                    n.start(t);
                    setTimeout(() => this.playPump(), 180);
                    break;
                }
                case 'handsaw': {
                    // Harsh metallic saw rasps
                    [0, 0.14, 0.28].forEach(off => {
                        const o = ctx.createOscillator();
                        const g = ctx.createGain();
                        o.type = 'sawtooth';
                        o.frequency.setValueAtTime(380, t + off);
                        o.frequency.linearRampToValueAtTime(580, t + off + 0.1);
                        g.gain.setValueAtTime(0.18, t + off);
                        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.12);
                        o.connect(g); g.connect(this.master);
                        o.start(t + off); o.stop(t + off + 0.13);
                    });
                    break;
                }
                case 'handcuffs': {
                    // Ratchet metallic lock
                    [0, 0.06, 0.12].forEach((off, i) => {
                        const o = ctx.createOscillator();
                        const g = ctx.createGain();
                        o.type = 'square';
                        o.frequency.value = 1400 + i * 320;
                        g.gain.setValueAtTime(0.16, t + off);
                        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.04);
                        o.connect(g); g.connect(this.master);
                        o.start(t + off); o.stop(t + off + 0.05);
                    });
                    break;
                }
                case 'inverter': {
                    // Electric polarity flip
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    o.type = 'sawtooth';
                    o.frequency.setValueAtTime(220, t);
                    o.frequency.exponentialRampToValueAtTime(920, t + 0.18);
                    o.frequency.exponentialRampToValueAtTime(300, t + 0.34);
                    g.gain.setValueAtTime(0.2, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
                    o.connect(g); g.connect(this.master);
                    o.start(t); o.stop(t + 0.38);
                    break;
                }
                case 'phone': {
                    // Digital burner phone chirp
                    [1180, 1560, 1180].forEach((freq, i) => {
                        const o = ctx.createOscillator();
                        const g = ctx.createGain();
                        o.type = 'sine';
                        o.frequency.value = freq;
                        g.gain.setValueAtTime(0.16, t + i * 0.08);
                        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.06);
                        o.connect(g); g.connect(this.master);
                        o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.07);
                    });
                    break;
                }
                case 'adrenaline': {
                    // Sharp riser
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    o.type = 'triangle';
                    o.frequency.setValueAtTime(300, t);
                    o.frequency.exponentialRampToValueAtTime(1400, t + 0.25);
                    g.gain.setValueAtTime(0.25, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
                    o.connect(g); g.connect(this.master);
                    o.start(t); o.stop(t + 0.3);
                    break;
                }
                case 'medicine': {
                    // Pill rattle
                    [0, 0.07, 0.14].forEach(off => {
                        const o = ctx.createOscillator();
                        const g = ctx.createGain();
                        o.type = 'sine';
                        o.frequency.value = 520 + Math.random() * 240;
                        g.gain.setValueAtTime(0.15, t + off);
                        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.05);
                        o.connect(g); g.connect(this.master);
                        o.start(t + off); o.stop(t + off + 0.06);
                    });
                    break;
                }
                default:
                    this.playUiClick();
            }
        }

        playHeal() {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;
            [440, 554.37, 659.25].forEach((f, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'sine';
                o.frequency.value = f;
                g.gain.setValueAtTime(0.14, t + i * 0.07);
                g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.3);
                o.connect(g); g.connect(this.master);
                o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.32);
            });
        }

        playDamage() {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(160, t);
            o.frequency.exponentialRampToValueAtTime(55, t + 0.28);
            g.gain.setValueAtTime(0.28, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            o.connect(g); g.connect(this.master);
            o.start(t); o.stop(t + 0.32);
        }

        playUiClick() {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(720, t);
            o.frequency.exponentialRampToValueAtTime(380, t + 0.035);
            g.gain.setValueAtTime(0.09, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
            o.connect(g); g.connect(this.master);
            o.start(t); o.stop(t + 0.045);
        }

        playWin() {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;
            [392, 493.88, 587.33, 783.99].forEach((f, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'triangle';
                o.frequency.value = f;
                g.gain.setValueAtTime(0.16, t + i * 0.1);
                g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.5);
                o.connect(g); g.connect(this.master);
                o.start(t + i * 0.1); o.stop(t + i * 0.1 + 0.55);
            });
        }

        playLose() {
            const ctx = this.ensureContext();
            if (!ctx) return;
            const t = ctx.currentTime;
            [293.66, 261.63, 220, 146.83].forEach((f, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'sawtooth';
                o.frequency.value = f;
                const lp = ctx.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.value = 600;
                g.gain.setValueAtTime(0.15, t + i * 0.14);
                g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.55);
                o.connect(lp); lp.connect(g); g.connect(this.master);
                o.start(t + i * 0.14); o.stop(t + i * 0.14 + 0.6);
            });
        }
    }

    window.BuckshotAudio = new SoundEngine();
})();
