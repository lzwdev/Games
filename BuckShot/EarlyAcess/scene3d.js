(() => {
    'use strict';

    const SKIN_PRESETS = {
        classic: {
            id: 'classic',
            name: 'Der Dealer',
            subtitle: 'Untergrund-Croupier',
            suitColor: '#1b1d24',
            suitStripe: '#2a2d38',
            shirtColor: '#c9c4b8',
            tieColor: '#7a1919',
            skinColor: '#bcb4a8',
            eyeColor: '#fff4d6',
            eyeGlow: '#ffd36b',
            hatType: 'fedora',
            hatColor: '#14151a',
            hatBand: '#b88b35',
            rimColor: '#4e77b8',
            accentColor: '#e0b155',
        },
        cyber: {
            id: 'cyber',
            name: 'Cyber-R15',
            subtitle: 'Taktik-Einheit',
            suitColor: '#1e2630',
            suitStripe: '#2c3d4f',
            shirtColor: '#0e1318',
            tieColor: '#00d9ff',
            skinColor: '#7d8896',
            eyeColor: '#78f5ff',
            eyeGlow: '#00d9ff',
            hatType: 'visor',
            hatColor: '#111820',
            hatBand: '#00d9ff',
            rimColor: '#00c8ff',
            accentColor: '#00d9ff',
        },
        reaper: {
            id: 'reaper',
            name: 'Shadow-Reaper',
            subtitle: 'Phantom im Rauch',
            suitColor: '#121014',
            suitStripe: '#22171b',
            shirtColor: '#1a1215',
            tieColor: '#b31b2c',
            skinColor: '#cfc9c4',
            eyeColor: '#ff5252',
            eyeGlow: '#ff2222',
            hatType: 'hood',
            hatColor: '#0e0c10',
            hatBand: '#a81c28',
            rimColor: '#c92a2a',
            accentColor: '#ff4d4d',
        },
        boss: {
            id: 'boss',
            name: 'Don Oro',
            subtitle: 'Syndikat-Boss',
            suitColor: '#d9d3c7',
            suitStripe: '#bfb6a6',
            shirtColor: '#18181f',
            tieColor: '#cfa144',
            skinColor: '#c8a88d',
            eyeColor: '#ffe082',
            eyeGlow: '#ffb300',
            hatType: 'shades',
            hatColor: '#191716',
            hatBand: '#e0b155',
            rimColor: '#e09a38',
            accentColor: '#ffd77a',
        }
    };

    // =========================================================
    //  PROCEDURAL PBR TEXTURES
    // =========================================================
    function makeCanvas(w, h) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }

    function makeWoodTextures() {
        const albedo = makeCanvas(512, 512);
        const bump = makeCanvas(512, 512);
        const actx = albedo.getContext('2d');
        const bctx = bump.getContext('2d');

        actx.fillStyle = '#2d1c12';
        actx.fillRect(0, 0, 512, 512);
        bctx.fillStyle = '#808080';
        bctx.fillRect(0, 0, 512, 512);

        // Planks & grain
        for (let p = 0; p < 8; p++) {
            const y = p * 64;
            const shade = (p % 2 === 0 ? 6 : -5) + (Math.random() * 8 - 4);
            actx.fillStyle = `rgb(${46 + shade}, ${28 + shade * 0.6}, ${18 + shade * 0.4})`;
            actx.fillRect(0, y, 512, 62);

            // Plank seam
            actx.fillStyle = '#120a05';
            actx.fillRect(0, y + 62, 512, 2);
            bctx.fillStyle = '#181818';
            bctx.fillRect(0, y + 62, 512, 2);

            for (let i = 0; i < 65; i++) {
                const gy = y + Math.random() * 60;
                const alpha = 0.08 + Math.random() * 0.14;
                actx.strokeStyle = i % 3 === 0 ? `rgba(18, 9, 4, ${alpha})` : `rgba(88, 56, 34, ${alpha})`;
                actx.lineWidth = 1 + Math.random() * 2;
                actx.beginPath();
                actx.moveTo(0, gy);
                actx.bezierCurveTo(170, gy + (Math.random() * 6 - 3), 340, gy + (Math.random() * 6 - 3), 512, gy);
                actx.stroke();

                bctx.strokeStyle = `rgba(160,160,160,${alpha})`;
                bctx.lineWidth = 1;
                bctx.beginPath();
                bctx.moveTo(0, gy);
                bctx.lineTo(512, gy);
                bctx.stroke();
            }
        }

        // Subtle table wear / scratches
        for (let s = 0; s < 35; s++) {
            actx.strokeStyle = 'rgba(130, 95, 65, 0.08)';
            actx.lineWidth = 1;
            const sx = Math.random() * 512;
            const sy = Math.random() * 512;
            actx.beginPath();
            actx.moveTo(sx, sy);
            actx.lineTo(sx + Math.random() * 50 - 25, sy + Math.random() * 20 - 10);
            actx.stroke();
        }

        const map = new THREE.CanvasTexture(albedo);
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(2, 2);
        map.encoding = THREE.sRGBEncoding;

        const bumpMap = new THREE.CanvasTexture(bump);
        bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
        bumpMap.repeat.set(2, 2);
        return { map, bumpMap };
    }

    function makeBrickTextures() {
        const albedo = makeCanvas(512, 512);
        const bump = makeCanvas(512, 512);
        const actx = albedo.getContext('2d');
        const bctx = bump.getContext('2d');

        actx.fillStyle = '#0e0f14';
        actx.fillRect(0, 0, 512, 512);
        bctx.fillStyle = '#303030';
        bctx.fillRect(0, 0, 512, 512);

        const rows = 16;
        const cols = 8;
        const bh = 512 / rows;
        const bw = 512 / cols;

        for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (bw / 2);
            for (let c = -1; c <= cols; c++) {
                const x = c * bw + off;
                const y = r * bh;
                const v = 18 + Math.floor(Math.random() * 14);
                actx.fillStyle = `rgb(${v + 4}, ${v}, ${v + 2})`;
                actx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
                bctx.fillStyle = `rgb(${135 + Math.random() * 40}, ${135 + Math.random() * 40}, ${135 + Math.random() * 40})`;
                bctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
            }
        }

        const map = new THREE.CanvasTexture(albedo);
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(4, 2);
        map.encoding = THREE.sRGBEncoding;

        const bumpMap = new THREE.CanvasTexture(bump);
        bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
        bumpMap.repeat.set(4, 2);
        return { map, bumpMap };
    }

    function makeFabricTexture(baseHex, stripeHex) {
        const c = makeCanvas(256, 256);
        const ctx = c.getContext('2d');
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, 256, 256);

        // Fine weave
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        for (let y = 0; y < 256; y += 3) ctx.fillRect(0, y, 256, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        for (let x = 0; x < 256; x += 3) ctx.fillRect(x, 0, 1, 256);

        // Pinstripes
        ctx.fillStyle = stripeHex;
        ctx.globalAlpha = 0.35;
        for (let x = 0; x < 256; x += 24) ctx.fillRect(x, 0, 2, 256);
        ctx.globalAlpha = 1;

        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 2);
        tex.encoding = THREE.sRGBEncoding;
        return tex;
    }

    function makeFaceTexture(skinColor, presetId, mood = 'idle') {
        const c = makeCanvas(512, 256);
        const ctx = c.getContext('2d');
        ctx.fillStyle = skinColor;
        ctx.fillRect(0, 0, 512, 256);

        // Realistic soft Roblox shading: brow shadow, cheek contour, subtle skin grain
        const browGrad = ctx.createLinearGradient(0, 40, 0, 125);
        browGrad.addColorStop(0, 'rgba(0,0,0,0.45)');
        browGrad.addColorStop(0.5, 'rgba(0,0,0,0.18)');
        browGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = browGrad;
        ctx.fillRect(140, 40, 232, 95);

        // Subtle noise pores
        for (let i = 0; i < 1200; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.03)';
            ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
        }

        // Front of cylinder maps around u = 0.5 (x = 256)
        const cx = 256;

        // Reaper skull paint markings
        if (presetId === 'reaper') {
            ctx.fillStyle = 'rgba(15, 10, 12, 0.72)';
            ctx.beginPath();
            ctx.ellipse(cx - 38, 108, 28, 22, 0, 0, Math.PI * 2);
            ctx.ellipse(cx + 38, 108, 28, 22, 0, 0, Math.PI * 2);
            ctx.fill();
            // Nasal cavity
            ctx.beginPath();
            ctx.moveTo(cx, 120);
            ctx.lineTo(cx - 10, 142);
            ctx.lineTo(cx + 10, 142);
            ctx.closePath();
            ctx.fill();
        } else {
            // Realistic eye socket shading
            ctx.fillStyle = 'rgba(10, 8, 12, 0.45)';
            ctx.beginPath();
            ctx.ellipse(cx - 38, 108, 22, 15, -0.1, 0, Math.PI * 2);
            ctx.ellipse(cx + 38, 108, 22, 15, 0.1, 0, Math.PI * 2);
            ctx.fill();

            // Nose bridge subtle shadow
            ctx.fillStyle = 'rgba(0,0,0,0.14)';
            ctx.fillRect(cx - 4, 114, 8, 26);
        }

        // Eyebrows based on mood
        ctx.strokeStyle = '#141215';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (mood === 'think' || mood === 'aim') {
            ctx.moveTo(cx - 58, 86); ctx.lineTo(cx - 18, 96);
            ctx.moveTo(cx + 58, 86); ctx.lineTo(cx + 18, 96);
        } else if (mood === 'hit') {
            ctx.moveTo(cx - 58, 94); ctx.lineTo(cx - 18, 84);
            ctx.moveTo(cx + 58, 94); ctx.lineTo(cx + 18, 84);
        } else {
            ctx.moveTo(cx - 56, 90); ctx.lineTo(cx - 20, 93);
            ctx.moveTo(cx + 56, 90); ctx.lineTo(cx + 20, 93);
        }
        ctx.stroke();

        // Mouth / Grin
        ctx.strokeStyle = '#110d0f';
        ctx.fillStyle = '#0c0809';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        if (mood === 'hit') {
            // Shocked / hurt open mouth
            ctx.ellipse(cx, 174, 24, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else if (mood === 'dead') {
            ctx.moveTo(cx - 32, 176);
            ctx.lineTo(cx + 32, 172);
            ctx.stroke();
        } else if (mood === 'smirk' || mood === 'aim') {
            // Creepy wide Buckshot teeth grin
            ctx.moveTo(cx - 48, 162);
            ctx.quadraticCurveTo(cx, 192, cx + 48, 158);
            ctx.quadraticCurveTo(cx, 176, cx - 48, 162);
            ctx.fill();
            ctx.stroke();
            // Teeth marks
            ctx.strokeStyle = '#d8d2c5';
            ctx.lineWidth = 2;
            for (let tx = -34; tx <= 34; tx += 11) {
                ctx.beginPath();
                ctx.moveTo(cx + tx, 166);
                ctx.lineTo(cx + tx, 178);
                ctx.stroke();
            }
        } else {
            // Classic eerie Roblox Dealer grin
            ctx.moveTo(cx - 38, 166);
            ctx.quadraticCurveTo(cx, 184, cx + 38, 164);
            ctx.stroke();
            // Subtle stitches / smile dimples
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(cx - 42, 160); ctx.lineTo(cx - 36, 172);
            ctx.moveTo(cx + 42, 158); ctx.lineTo(cx + 36, 170);
            ctx.stroke();
        }

        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        return tex;
    }

    // =========================================================
    //  GEOMETRY HELPERS (BEVELED ROBLOX R15 PARTS)
    // =========================================================
    function createBeveledBox(w, h, d, radius = 0.04, bevel = 0.02) {
        const shape = new THREE.Shape();
        const hw = w / 2 - bevel;
        const hh = h / 2 - bevel;
        const r = Math.min(radius, hw * 0.45, hh * 0.45);
        shape.moveTo(-hw + r, -hh);
        shape.lineTo(hw - r, -hh);
        shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
        shape.lineTo(hw, hh - r);
        shape.quadraticCurveTo(hw, hh, hw - r, hh);
        shape.lineTo(-hw + r, hh);
        shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
        shape.lineTo(-hw, -hh + r);
        shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

        const depth = Math.max(0.01, d - bevel * 2);
        const geo = new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: true,
            bevelThickness: bevel,
            bevelSize: bevel,
            bevelSegments: 3,
            curveSegments: 6,
        });
        geo.center();
        geo.computeVertexNormals();
        return geo;
    }

    function createRobloxHeadGeo(radius = 0.29, height = 0.62) {
        // Classic Roblox cylinder-dome head via LatheGeometry
        const pts = [];
        const half = height / 2;
        pts.push(new THREE.Vector2(0.001, -half));
        pts.push(new THREE.Vector2(radius * 0.72, -half));
        pts.push(new THREE.Vector2(radius * 0.94, -half + 0.05));
        pts.push(new THREE.Vector2(radius, -half + 0.13));
        pts.push(new THREE.Vector2(radius, half - 0.15));
        pts.push(new THREE.Vector2(radius * 0.92, half - 0.06));
        pts.push(new THREE.Vector2(radius * 0.68, half - 0.01));
        pts.push(new THREE.Vector2(0.001, half));
        const geo = new THREE.LatheGeometry(pts, 32);
        // Rotate so u=0.5 faces +Z cleanly
        geo.rotateY(-Math.PI / 2);
        return geo;
    }

    // =========================================================
    //  3D SCENE CONTROLLER
    // =========================================================
    class BuckshotScene {
        constructor(container, callbacks = {}) {
            this.container = container;
            this.callbacks = callbacks;
            this.enabled = typeof THREE !== 'undefined';
            this.presetId = 'classic';
            this.mood = 'idle';
            this.gunState = 'table'; // table, player_aim_opp, player_aim_self, dealer_aim_player, dealer_aim_self, dealer_pickup
            this.dealerState = 'idle'; // idle, think, pickup, aim_player, aim_self, hit, dead, smoke, drink
            this.sawed = false;
            this.dealerCuffed = false;
            this.playerCuffed = false;
            this.hpRatio = 1;
            this.dealerHpRatio = 1;
            this.recoilAmount = 0;
            this.shakeAmount = 0;
            this.hitFlash = 0;
            this.lookTarget = { x: 0, y: 0 };
            this.hoverItemIndex = -1;
            this.particles = [];
            this.ejectedShells = [];
            this.playerItemMeshes = [];
            this.dealerItemMeshes = [];
            this.tableShellMeshes = [];
            this.clock = this.enabled ? new THREE.Clock() : null;

            if (this.enabled) {
                try {
                    this.initThree();
                } catch (e) {
                    console.warn('WebGL fallback activated:', e);
                    this.enabled = false;
                    this.initFallback();
                }
            } else {
                this.initFallback();
            }
        }

        initThree() {
            const w = this.container.clientWidth || 900;
            const h = this.container.clientHeight || 520;

            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x050609);
            this.scene.fog = new THREE.FogExp2(0x050609, 0.085);

            this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 40);
            this.camera.position.set(0, 2.02, 3.25);
            this.cameraBase = new THREE.Vector3(0, 2.02, 3.25);
            this.cameraLook = new THREE.Vector3(0, 1.38, -0.75);
            this.camera.lookAt(this.cameraLook);

            this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
            this.renderer.setSize(w, h);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            this.renderer.outputEncoding = THREE.sRGBEncoding;
            this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
            this.renderer.toneMappingExposure = 1.18;

            this.container.innerHTML = '';
            this.container.appendChild(this.renderer.domElement);

            this.raycaster = new THREE.Raycaster();
            this.pointer = new THREE.Vector2();

            this.buildLighting();
            this.buildRoomAndTable();
            this.buildDealer();
            this.buildShotgun();
            this.buildDust();

            this.bindEvents();
            this.animate();
        }

        buildLighting() {
            // Subtle dark ambient bounce
            this.hemiLight = new THREE.HemisphereLight(0x3a4668, 0x1a120d, 0.48);
            this.scene.add(this.hemiLight);

            // Overhead swinging industrial spotlight
            this.lampPivot = new THREE.Group();
            this.lampPivot.position.set(0, 4.4, 0.1);
            this.scene.add(this.lampPivot);

            const cord = new THREE.Mesh(
                new THREE.CylinderGeometry(0.015, 0.015, 1.45, 8),
                new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 })
            );
            cord.position.y = -0.72;
            this.lampPivot.add(cord);

            const shade = new THREE.Mesh(
                new THREE.ConeGeometry(0.45, 0.34, 24, 1, true),
                new THREE.MeshStandardMaterial({ color: 0x1d2026, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide })
            );
            shade.position.y = -1.48;
            this.lampPivot.add(shade);

            const bulb = new THREE.Mesh(
                new THREE.SphereGeometry(0.09, 16, 16),
                new THREE.MeshBasicMaterial({ color: 0xffe4a8 })
            );
            bulb.position.y = -1.55;
            this.lampPivot.add(bulb);

            // Volumetric-like light cone
            const coneGeo = new THREE.ConeGeometry(2.1, 3.3, 32, 1, true);
            const coneMat = new THREE.MeshBasicMaterial({
                color: 0xffd28a,
                transparent: true,
                opacity: 0.038,
                side: THREE.DoubleSide,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });
            this.lightCone = new THREE.Mesh(coneGeo, coneMat);
            this.lightCone.position.y = -3.15;
            this.lampPivot.add(this.lightCone);

            this.spotLight = new THREE.SpotLight(0xffdca3, 3.6, 14, Math.PI / 4.3, 0.58, 1.3);
            this.spotLight.position.set(0, -1.52, 0);
            this.spotLight.target.position.set(0, -3.5, -0.18);
            this.spotLight.castShadow = true;
            this.spotLight.shadow.mapSize.set(2048, 2048);
            this.spotLight.shadow.bias = -0.0004;
            this.spotLight.shadow.camera.near = 0.5;
            this.spotLight.shadow.camera.far = 9;
            this.lampPivot.add(this.spotLight);
            this.lampPivot.add(this.spotLight.target);

            // Rim light behind dealer (Roblox Future Lighting silhouette pop)
            this.rimLight = new THREE.PointLight(0x4e77b8, 2.2, 8);
            this.rimLight.position.set(-1.7, 2.4, -2.5);
            this.scene.add(this.rimLight);

            this.rimLight2 = new THREE.PointLight(0xc93838, 1.6, 7);
            this.rimLight2.position.set(1.9, 2.1, -2.3);
            this.scene.add(this.rimLight2);

            // Dynamic muzzle flash light
            this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 10);
            this.muzzleLight.position.set(0, 1.5, 0.3);
            this.scene.add(this.muzzleLight);
        }

        buildRoomAndTable() {
            const wood = makeWoodTextures();
            const brick = makeBrickTextures();

            // Floor
            const floor = new THREE.Mesh(
                new THREE.PlaneGeometry(18, 18),
                new THREE.MeshStandardMaterial({ color: 0x0a0a0d, roughness: 0.92, metalness: 0.08 })
            );
            floor.rotation.x = -Math.PI / 2;
            floor.receiveShadow = true;
            this.scene.add(floor);

            // Back brick wall
            const backWall = new THREE.Mesh(
                new THREE.PlaneGeometry(14, 7),
                new THREE.MeshStandardMaterial({
                    map: brick.map,
                    bumpMap: brick.bumpMap,
                    bumpScale: 0.04,
                    roughness: 0.88,
                    metalness: 0.05
                })
            );
            backWall.position.set(0, 3.2, -3.6);
            backWall.receiveShadow = true;
            this.scene.add(backWall);

            // Side industrial pipes on back wall
            const pipeMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.82, roughness: 0.36 });
            [-2.8, 2.8].forEach(px => {
                const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 12), pipeMat);
                pipe.position.set(px, 3, -3.48);
                this.scene.add(pipe);
            });

            // Subtle Neon Sign on back wall
            const neonCanvas = makeCanvas(512, 128);
            const nctx = neonCanvas.getContext('2d');
            nctx.clearRect(0, 0, 512, 128);
            nctx.font = 'bold 46px Georgia, serif';
            nctx.textAlign = 'center';
            nctx.shadowColor = '#e5534b';
            nctx.shadowBlur = 22;
            nctx.fillStyle = '#ff7b72';
            nctx.fillText('BUCKSHOT', 256, 68);
            nctx.font = 'bold 18px sans-serif';
            nctx.shadowColor = '#e0b155';
            nctx.shadowBlur = 14;
            nctx.fillStyle = '#ffd77a';
            nctx.fillText('ROULETTE', 256, 98);
            const neonTex = new THREE.CanvasTexture(neonCanvas);
            neonTex.encoding = THREE.sRGBEncoding;
            const neonSign = new THREE.Mesh(
                new THREE.PlaneGeometry(2.2, 0.55),
                new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, opacity: 0.55 })
            );
            neonSign.position.set(0, 2.95, -3.52);
            this.scene.add(neonSign);

            // Table
            this.tableGroup = new THREE.Group();
            this.scene.add(this.tableGroup);

            const tableTop = new THREE.Mesh(
                createBeveledBox(3.4, 0.14, 2.2, 0.08, 0.025),
                new THREE.MeshStandardMaterial({
                    map: wood.map,
                    bumpMap: wood.bumpMap,
                    bumpScale: 0.018,
                    roughness: 0.58,
                    metalness: 0.08
                })
            );
            tableTop.position.set(0, 0.92, 0.25);
            tableTop.castShadow = true;
            tableTop.receiveShadow = true;
            this.tableGroup.add(tableTop);

            // Metal table corner trim
            const trimMat = new THREE.MeshStandardMaterial({ color: 0x2a2d34, metalness: 0.85, roughness: 0.28 });
            const rim = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.06, 2.26), trimMat);
            rim.position.set(0, 0.87, 0.25);
            this.tableGroup.add(rim);

            // Green/charcoal felt center mat
            const feltMat = new THREE.MeshStandardMaterial({ color: 0x14241e, roughness: 0.95, metalness: 0.02 });
            const felt = new THREE.Mesh(createBeveledBox(1.85, 0.018, 1.18, 0.05, 0.005), feltMat);
            felt.position.set(0, 0.995, 0.25);
            felt.receiveShadow = true;
            this.tableGroup.add(felt);

            // Gold border inlay on felt
            const inlay = new THREE.Mesh(
                new THREE.RingGeometry(0.42, 0.44, 48),
                new THREE.MeshStandardMaterial({ color: 0xb58938, metalness: 0.8, roughness: 0.3 })
            );
            inlay.rotation.x = -Math.PI / 2;
            inlay.position.set(0, 1.006, 0.25);
            this.tableGroup.add(inlay);

            // Table legs
            const legGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.9, 12);
            [[-1.45, -0.65], [1.45, -0.65], [-1.45, 1.15], [1.45, 1.15]].forEach(([lx, lz]) => {
                const leg = new THREE.Mesh(legGeo, trimMat);
                leg.position.set(lx, 0.45, lz);
                leg.castShadow = true;
                this.tableGroup.add(leg);
            });

            // Shell Rack on left-front of table
            const rack = new THREE.Mesh(
                createBeveledBox(0.76, 0.04, 0.22, 0.02, 0.006),
                new THREE.MeshStandardMaterial({ color: 0x1a1c22, metalness: 0.7, roughness: 0.35 })
            );
            rack.position.set(-1.18, 1.01, 0.25);
            rack.rotation.y = Math.PI / 2;
            rack.castShadow = true;
            rack.receiveShadow = true;
            this.tableGroup.add(rack);

            // Dynamic groups for shells & items on table
            this.tableShellsGroup = new THREE.Group();
            this.tableGroup.add(this.tableShellsGroup);

            this.playerItemsGroup = new THREE.Group();
            this.tableGroup.add(this.playerItemsGroup);

            this.dealerItemsGroup = new THREE.Group();
            this.tableGroup.add(this.dealerItemsGroup);

            this.ejectedGroup = new THREE.Group();
            this.tableGroup.add(this.ejectedGroup);
        }

        buildDealer() {
            const p = SKIN_PRESETS[this.presetId] || SKIN_PRESETS.classic;
            if (this.dealerRoot) {
                this.scene.remove(this.dealerRoot);
            }

            this.dealerRoot = new THREE.Group();
            this.dealerRoot.position.set(0, 0.0, -1.28);
            this.scene.add(this.dealerRoot);

            const suitTex = makeFabricTexture(p.suitColor, p.suitStripe);
            this.suitMat = new THREE.MeshStandardMaterial({
                map: suitTex,
                roughness: this.presetId === 'cyber' ? 0.38 : 0.72,
                metalness: this.presetId === 'cyber' ? 0.55 : 0.1
            });
            const shirtMat = new THREE.MeshStandardMaterial({ color: p.shirtColor, roughness: 0.65 });
            const tieMat = new THREE.MeshStandardMaterial({
                color: p.tieColor,
                roughness: 0.42,
                metalness: this.presetId === 'cyber' ? 0.4 : 0.15,
                emissive: this.presetId === 'cyber' ? new THREE.Color(p.tieColor) : new THREE.Color(0x000000),
                emissiveIntensity: this.presetId === 'cyber' ? 0.65 : 0
            });
            this.skinMat = new THREE.MeshStandardMaterial({
                map: makeFaceTexture(p.skinColor, p.id, this.mood),
                roughness: 0.52,
                metalness: this.presetId === 'cyber' ? 0.35 : 0.04
            });
            this.handSkinMat = new THREE.MeshStandardMaterial({
                color: p.skinColor,
                roughness: 0.54,
                metalness: this.presetId === 'cyber' ? 0.35 : 0.04
            });
            const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f1014, roughness: 0.7, metalness: 0.2 });
            const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a84a, roughness: 0.25, metalness: 0.9 });

            // Chair behind dealer
            const chairBack = new THREE.Mesh(createBeveledBox(0.92, 1.15, 0.1, 0.04, 0.02), darkMat);
            chairBack.position.set(0, 1.35, -0.35);
            chairBack.castShadow = true;
            this.dealerRoot.add(chairBack);

            // Pelvis / Lower torso (Roblox R15 LowerTorso)
            this.pelvis = new THREE.Mesh(createBeveledBox(0.76, 0.32, 0.42, 0.05, 0.025), this.suitMat);
            this.pelvis.position.set(0, 0.92, 0);
            this.pelvis.castShadow = true;
            this.dealerRoot.add(this.pelvis);

            // Upper torso pivot
            this.torsoPivot = new THREE.Group();
            this.torsoPivot.position.set(0, 1.06, 0);
            this.dealerRoot.add(this.torsoPivot);

            // Upper torso (Roblox R15 UpperTorso)
            const torso = new THREE.Mesh(createBeveledBox(0.86, 0.66, 0.44, 0.06, 0.03), this.suitMat);
            torso.position.set(0, 0.34, 0);
            torso.castShadow = true;
            torso.receiveShadow = true;
            this.torsoPivot.add(torso);

            // Shirt V-front
            const shirt = new THREE.Mesh(createBeveledBox(0.32, 0.52, 0.04, 0.02, 0.01), shirtMat);
            shirt.position.set(0, 0.39, 0.215);
            this.torsoPivot.add(shirt);

            // Tie / Cyber Core
            if (p.id === 'cyber') {
                const core = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), tieMat);
                core.rotation.x = Math.PI / 2;
                core.position.set(0, 0.4, 0.23);
                this.torsoPivot.add(core);
            } else {
                const tie = new THREE.Mesh(createBeveledBox(0.11, 0.44, 0.03, 0.015, 0.008), tieMat);
                tie.position.set(0, 0.37, 0.235);
                this.torsoPivot.add(tie);
                // Gold tie clip
                const clip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.04), goldMat);
                clip.position.set(0, 0.38, 0.242);
                this.torsoPivot.add(clip);
            }

            // Coat lapels + collar
            [-1, 1].forEach(side => {
                const lapel = new THREE.Mesh(createBeveledBox(0.15, 0.52, 0.05, 0.02, 0.01), this.suitMat);
                lapel.position.set(side * 0.19, 0.4, 0.22);
                lapel.rotation.z = side * -0.18;
                this.torsoPivot.add(lapel);
            });
            const collar = new THREE.Mesh(createBeveledBox(0.46, 0.13, 0.36, 0.03, 0.015), this.suitMat);
            collar.position.set(0, 0.67, -0.02);
            this.torsoPivot.add(collar);

            // Neck & Head Pivot
            this.headPivot = new THREE.Group();
            this.headPivot.position.set(0, 0.72, 0.02);
            this.torsoPivot.add(this.headPivot);

            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 16), this.handSkinMat);
            neck.position.set(0, 0.05, 0);
            this.headPivot.add(neck);

            // Authentic Roblox Cylindrical Rounded Head
            this.headMesh = new THREE.Mesh(createRobloxHeadGeo(0.275, 0.56), this.skinMat);
            this.headMesh.position.set(0, 0.34, 0);
            this.headMesh.castShadow = true;
            this.headMesh.receiveShadow = true;
            this.headPivot.add(this.headMesh);

            // Glowing 3D Eyes + Iris
            this.eyesGroup = new THREE.Group();
            this.eyesGroup.position.set(0, 0.36, 0.258);
            this.headPivot.add(this.eyesGroup);

            const eyeMat = new THREE.MeshBasicMaterial({ color: p.eyeColor });
            this.eyeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), eyeMat);
            this.eyeLeft.scale.set(1.15, 0.75, 0.45);
            this.eyeLeft.position.set(-0.095, 0, 0);

            this.eyeRight = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), eyeMat);
            this.eyeRight.scale.set(1.15, 0.75, 0.45);
            this.eyeRight.position.set(0.095, 0, 0);

            this.eyesGroup.add(this.eyeLeft, this.eyeRight);

            // Subtle glow light from eyes
            this.eyeGlowLight = new THREE.PointLight(p.eyeGlow, 0.55, 1.6);
            this.eyeGlowLight.position.set(0, 0.36, 0.42);
            this.headPivot.add(this.eyeGlowLight);

            // Headgear per persona
            const hatMat = new THREE.MeshStandardMaterial({ color: p.hatColor, roughness: 0.55, metalness: 0.2 });
            const bandMat = new THREE.MeshStandardMaterial({
                color: p.hatBand,
                roughness: 0.3,
                metalness: 0.8,
                emissive: p.id === 'cyber' ? new THREE.Color(p.hatBand) : new THREE.Color(0x000000),
                emissiveIntensity: p.id === 'cyber' ? 0.9 : 0
            });

            if (p.hatType === 'fedora') {
                const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.03, 28), hatMat);
                brim.position.set(0, 0.57, 0.01);
                brim.rotation.x = 0.08;
                brim.castShadow = true;
                const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.24, 24), hatMat);
                crown.position.set(0, 0.69, 0);
                crown.rotation.x = 0.08;
                crown.castShadow = true;
                const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.292, 0.045, 24), bandMat);
                band.position.set(0, 0.6, 0.006);
                band.rotation.x = 0.08;
                this.headPivot.add(brim, crown, band);
            } else if (p.hatType === 'visor') {
                const helmet = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.305, 0.22, 24), hatMat);
                helmet.position.set(0, 0.52, 0);
                const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.11, 24, 1, false, -0.9, 1.8), bandMat);
                visor.position.set(0, 0.37, 0.015);
                this.headPivot.add(helmet, visor);
            } else if (p.hatType === 'hood') {
                const hood = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.68), hatMat);
                hood.position.set(0, 0.42, -0.02);
                hood.rotation.x = -0.18;
                hood.castShadow = true;
                this.headPivot.add(hood);
            } else if (p.hatType === 'shades') {
                // Dark sunglasses + slick hair block
                const hair = new THREE.Mesh(createBeveledBox(0.54, 0.16, 0.54, 0.06, 0.03), hatMat);
                hair.position.set(0, 0.6, -0.01);
                const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d0d12, metalness: 0.9, roughness: 0.12 });
                const lensL = new THREE.Mesh(createBeveledBox(0.16, 0.09, 0.03, 0.02, 0.005), glassMat);
                lensL.position.set(-0.095, 0.36, 0.28);
                const lensR = new THREE.Mesh(createBeveledBox(0.16, 0.09, 0.03, 0.02, 0.005), glassMat);
                lensR.position.set(0.095, 0.36, 0.28);
                const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.03), goldMat);
                bridge.position.set(0, 0.38, 0.28);
                this.headPivot.add(hair, lensL, lensR, bridge);
            }

            // Articulated Roblox R15 Arms (Left & Right)
            const buildArm = (side) => {
                const shoulder = new THREE.Group();
                shoulder.position.set(side * 0.55, 0.56, 0.02);
                this.torsoPivot.add(shoulder);

                const upper = new THREE.Mesh(createBeveledBox(0.25, 0.42, 0.25, 0.05, 0.025), this.suitMat);
                upper.position.set(0, -0.18, 0);
                upper.castShadow = true;
                shoulder.add(upper);

                const elbow = new THREE.Group();
                elbow.position.set(0, -0.38, 0);
                shoulder.add(elbow);

                const lower = new THREE.Mesh(createBeveledBox(0.23, 0.38, 0.23, 0.045, 0.02), this.suitMat);
                lower.position.set(0, -0.17, 0);
                lower.castShadow = true;
                elbow.add(lower);

                // Cufflink / shirt cuff
                const cuff = new THREE.Mesh(createBeveledBox(0.21, 0.06, 0.21, 0.03, 0.01), shirtMat);
                cuff.position.set(0, -0.35, 0);
                elbow.add(cuff);

                // Blocky Roblox Hand + Thumb
                const hand = new THREE.Group();
                hand.position.set(0, -0.43, 0);
                elbow.add(hand);

                const palm = new THREE.Mesh(createBeveledBox(0.18, 0.16, 0.18, 0.03, 0.015), this.handSkinMat);
                palm.castShadow = true;
                hand.add(palm);

                // Handcuff ring on wrist (hidden until cuffed)
                const cuffRing = new THREE.Mesh(
                    new THREE.TorusGeometry(0.125, 0.02, 8, 20),
                    new THREE.MeshStandardMaterial({ color: 0xaab4c0, metalness: 0.9, roughness: 0.2 })
                );
                cuffRing.rotation.x = Math.PI / 2;
                cuffRing.position.set(0, 0.09, 0);
                cuffRing.visible = false;
                hand.add(cuffRing);

                return { shoulder, elbow, hand, cuffRing };
            };

            this.armL = buildArm(-1);
            this.armR = buildArm(1);

            // Handcuff chain between wrists
            this.cuffChain = new THREE.Mesh(
                new THREE.CylinderGeometry(0.012, 0.012, 0.55, 8),
                new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.9, roughness: 0.25 })
            );
            this.cuffChain.rotation.z = Math.PI / 2;
            this.cuffChain.position.set(0, 0.05, 0.48);
            this.cuffChain.visible = false;
            this.torsoPivot.add(this.cuffChain);

            // Prop in Dealer's right hand (cigarette / beer)
            this.dealerCig = new THREE.Group();
            const cigBody = new THREE.Mesh(
                new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8),
                new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.8 })
            );
            cigBody.rotation.x = Math.PI / 2;
            const cigTip = new THREE.Mesh(
                new THREE.SphereGeometry(0.014, 8, 8),
                new THREE.MeshBasicMaterial({ color: 0xff5a1f })
            );
            cigTip.position.set(0, 0, 0.07);
            this.dealerCig.add(cigBody, cigTip);
            this.dealerCig.position.set(0, -0.05, 0.12);
            this.dealerCig.visible = false;
            this.armR.hand.add(this.dealerCig);

            this.dealerBeer = new THREE.Mesh(
                new THREE.CylinderGeometry(0.055, 0.055, 0.16, 14),
                new THREE.MeshStandardMaterial({ color: 0xd99b26, metalness: 0.7, roughness: 0.3 })
            );
            this.dealerBeer.position.set(0, -0.04, 0.1);
            this.dealerBeer.visible = false;
            this.armR.hand.add(this.dealerBeer);

            this.rimLight.color.set(p.rimColor);
            this.setHandcuffs(this.playerCuffed, this.dealerCuffed);
        }

        buildShotgun() {
            this.shotgun = new THREE.Group();
            this.scene.add(this.shotgun);

            const gunMetal = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.88, roughness: 0.28 });
            const darkSteel = new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.85, roughness: 0.4 });
            const woodGrip = new THREE.MeshStandardMaterial({ color: 0x5c341c, roughness: 0.62, metalness: 0.08 });
            const brassMat = new THREE.MeshStandardMaterial({ color: 0xd1a043, metalness: 0.9, roughness: 0.22 });

            // Receiver
            const receiver = new THREE.Mesh(createBeveledBox(0.095, 0.13, 0.36, 0.015, 0.008), gunMetal);
            receiver.castShadow = true;
            this.shotgun.add(receiver);

            // Brass shell ejection port
            const port = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.045, 0.11), brassMat);
            port.position.set(0.046, 0.02, 0.02);
            this.shotgun.add(port);

            // Stock (back towards -Z in local gun coords, barrel points +Z)
            const stock = new THREE.Mesh(createBeveledBox(0.075, 0.14, 0.38, 0.02, 0.01), woodGrip);
            stock.position.set(0, -0.03, -0.35);
            stock.rotation.x = 0.12;
            stock.castShadow = true;
            this.shotgun.add(stock);

            // Trigger guard
            const guard = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 16), darkSteel);
            guard.rotation.y = Math.PI / 2;
            guard.position.set(0, -0.08, -0.09);
            this.shotgun.add(guard);

            // Base barrel (always attached)
            const barrelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.025, 0.48, 16), gunMetal);
            barrelBase.rotation.x = Math.PI / 2;
            barrelBase.position.set(0, 0.036, 0.42);
            barrelBase.castShadow = true;
            this.shotgun.add(barrelBase);

            // Saw-off front barrel extension (hidden when Handsaw is active!)
            this.barrelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.024, 0.36, 16), gunMetal);
            this.barrelTip.rotation.x = Math.PI / 2;
            this.barrelTip.position.set(0, 0.036, 0.83);
            this.barrelTip.castShadow = true;
            this.shotgun.add(this.barrelTip);

            // Front sight bead
            const sight = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), brassMat);
            sight.position.set(0, 0.064, 0.99);
            this.barrelTip.add(sight);

            // Magazine tube under barrel
            const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 14), darkSteel);
            magTube.rotation.x = Math.PI / 2;
            magTube.position.set(0, -0.015, 0.46);
            this.shotgun.add(magTube);

            // Pump grip
            this.gunPump = new THREE.Mesh(createBeveledBox(0.072, 0.07, 0.24, 0.02, 0.008), woodGrip);
            this.gunPump.position.set(0, -0.02, 0.46);
            this.gunPump.castShadow = true;
            this.shotgun.add(this.gunPump);

            // Muzzle flash sprite mesh
            const flashCanvas = makeCanvas(128, 128);
            const fctx = flashCanvas.getContext('2d');
            const fg = fctx.createRadialGradient(64, 64, 4, 64, 64, 62);
            fg.addColorStop(0, 'rgba(255,255,255,1)');
            fg.addColorStop(0.25, 'rgba(255,215,100,0.95)');
            fg.addColorStop(0.6, 'rgba(255,95,40,0.45)');
            fg.addColorStop(1, 'rgba(255,60,0,0)');
            fctx.fillStyle = fg;
            fctx.fillRect(0, 0, 128, 128);
            const flashTex = new THREE.CanvasTexture(flashCanvas);
            this.muzzleFlashMesh = new THREE.Mesh(
                new THREE.PlaneGeometry(0.7, 0.7),
                new THREE.MeshBasicMaterial({
                    map: flashTex,
                    transparent: true,
                    opacity: 0,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                })
            );
            this.muzzleFlashMesh.position.set(0, 0.036, 1.05);
            this.shotgun.add(this.muzzleFlashMesh);

            // Default resting on table
            this.shotgun.position.set(0, 1.07, 0.25);
            this.shotgun.rotation.set(0, Math.PI / 2, 0);
        }

        buildDust() {
            const count = 110;
            const geo = new THREE.BufferGeometry();
            const pos = new Float32Array(count * 3);
            for (let i = 0; i < count; i++) {
                pos[i * 3] = (Math.random() - 0.5) * 4.2;
                pos[i * 3 + 1] = 0.8 + Math.random() * 2.8;
                pos[i * 3 + 2] = -2.0 + Math.random() * 4.2;
            }
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            const mat = new THREE.PointsMaterial({
                color: 0xffdfaa,
                size: 0.025,
                transparent: true,
                opacity: 0.32,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            this.dustPoints = new THREE.Points(geo, mat);
            this.scene.add(this.dustPoints);
        }

        // =========================================================
        //  PUBLIC API FOR GAME.JS
        // =========================================================
        setSkin(presetId) {
            if (!SKIN_PRESETS[presetId]) return;
            this.presetId = presetId;
            if (this.enabled) this.buildDealer();
        }

        setMood(mood) {
            if (this.mood === mood) return;
            this.mood = mood;
            if (!this.enabled || !this.skinMat) return;
            const p = SKIN_PRESETS[this.presetId] || SKIN_PRESETS.classic;
            const oldMap = this.skinMat.map;
            this.skinMat.map = makeFaceTexture(p.skinColor, p.id, mood);
            this.skinMat.needsUpdate = true;
            if (oldMap) oldMap.dispose();
        }

        setDealerState(state) {
            this.dealerState = state;
            if (state === 'think') this.setMood('think');
            else if (state === 'aim_player' || state === 'aim_self') this.setMood('aim');
            else if (state === 'hit') this.setMood('hit');
            else if (state === 'dead') this.setMood('dead');
            else if (state === 'smirk') this.setMood('smirk');
            else this.setMood('idle');
        }

        setGunState(state) {
            this.gunState = state;
        }

        setSawed(active) {
            this.sawed = !!active;
            if (this.enabled && this.barrelTip) {
                this.barrelTip.visible = !this.sawed;
                this.muzzleFlashMesh.position.z = this.sawed ? 0.72 : 1.05;
            }
            if (active && this.enabled) {
                this.spawnSparks(new THREE.Vector3(0, 1.15, 0.25), 0xffaa33, 18);
            }
        }

        setHandcuffs(playerCuffed, dealerCuffed) {
            this.playerCuffed = !!playerCuffed;
            this.dealerCuffed = !!dealerCuffed;
            if (!this.enabled) return;
            if (this.armL) this.armL.cuffRing.visible = this.dealerCuffed;
            if (this.armR) this.armR.cuffRing.visible = this.dealerCuffed;
            if (this.cuffChain) this.cuffChain.visible = this.dealerCuffed;
        }

        setDealerProp(prop) {
            if (!this.enabled) return;
            if (this.dealerCig) this.dealerCig.visible = prop === 'cigarette';
            if (this.dealerBeer) this.dealerBeer.visible = prop === 'beer';
        }

        setHealthRatios(playerRatio, dealerRatio) {
            this.hpRatio = playerRatio;
            this.dealerHpRatio = dealerRatio;
        }

        triggerShot(isLive, targetIsDealer) {
            if (!this.enabled) return;
            this.recoilAmount = isLive ? 1.0 : 0.22;
            if (isLive) {
                this.shakeAmount = 1.0;
                this.muzzleLight.intensity = 7.5;
                this.muzzleFlashMesh.material.opacity = 1;
                this.muzzleFlashMesh.rotation.z = Math.random() * Math.PI * 2;
                const worldMuzzle = new THREE.Vector3(0, 0.04, this.sawed ? 0.75 : 1.08);
                this.shotgun.localToWorld(worldMuzzle);
                this.muzzleLight.position.copy(worldMuzzle);
                this.spawnSmoke(worldMuzzle, 14);
                this.spawnSparks(worldMuzzle, 0xffcc55, 22);
                if (targetIsDealer) {
                    this.hitFlash = 1;
                }
            }
            this.ejectShell(isLive);
        }

        ejectShell(isLive) {
            if (!this.enabled) return;
            const matBody = new THREE.MeshStandardMaterial({
                color: isLive ? 0xc92e28 : 0x2d74c4,
                roughness: 0.4,
                metalness: 0.15
            });
            const matBrass = new THREE.MeshStandardMaterial({ color: 0xd1a043, metalness: 0.85, roughness: 0.25 });
            const shell = new THREE.Group();
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 10), matBody);
            const brass = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.022, 10), matBrass);
            brass.position.y = -0.04;
            shell.add(body, brass);

            const origin = this.shotgun.position.clone().add(new THREE.Vector3(0.05, 0.08, 0));
            shell.position.copy(origin);
            this.ejectedGroup.add(shell);

            this.ejectedShells.push({
                mesh: shell,
                vel: new THREE.Vector3(0.7 + Math.random() * 0.5, 1.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.5),
                rotVel: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14),
                life: 4.5
            });

            if (this.ejectedShells.length > 10) {
                const oldest = this.ejectedShells.shift();
                this.ejectedGroup.remove(oldest.mesh);
            }
        }

        updateTableShells(shells, currentIndex, revealedMap) {
            if (!this.enabled) return;
            while (this.tableShellsGroup.children.length > 0) {
                this.tableShellsGroup.remove(this.tableShellsGroup.children[0]);
            }

            const total = shells.length;
            const startZ = 0.25 - ((total - 1) * 0.072) / 2;

            shells.forEach((isLive, i) => {
                if (i < currentIndex) return;
                const isRevealed = !!revealedMap[i];
                const isCurrent = i === currentIndex;

                const bodyColor = isRevealed ? (isLive ? 0xe54840 : 0x3b8ce0) : 0x45423d;
                const g = new THREE.Group();
                const body = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.02, 0.02, 0.068, 12),
                    new THREE.MeshStandardMaterial({
                        color: bodyColor,
                        roughness: 0.35,
                        emissive: isRevealed ? new THREE.Color(bodyColor) : new THREE.Color(0x000000),
                        emissiveIntensity: isRevealed ? 0.35 : 0
                    })
                );
                const cap = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.021, 0.021, 0.022, 12),
                    new THREE.MeshStandardMaterial({
                        color: isCurrent ? 0xffd77a : 0x997836,
                        metalness: 0.85,
                        roughness: 0.22
                    })
                );
                cap.position.y = -0.04;
                g.add(body, cap);
                g.position.set(-1.18, isCurrent ? 1.095 : 1.07, startZ + i * 0.072);
                g.castShadow = true;
                this.tableShellsGroup.add(g);
            });
        }

        updateTableItems(playerItems, dealerItems) {
            if (!this.enabled) return;

            const clearGroup = (grp) => {
                while (grp.children.length > 0) grp.remove(grp.children[0]);
            };
            clearGroup(this.playerItemsGroup);
            clearGroup(this.dealerItemsGroup);
            this.playerItemMeshes = [];

            const makeProp = (type) => {
                const g = new THREE.Group();
                switch (type) {
                    case 'cigarette': {
                        const pack = new THREE.Mesh(
                            createBeveledBox(0.08, 0.028, 0.11, 0.008, 0.003),
                            new THREE.MeshStandardMaterial({ color: 0xb8372e, roughness: 0.55 })
                        );
                        const band = new THREE.Mesh(
                            new THREE.BoxGeometry(0.082, 0.015, 0.03),
                            new THREE.MeshStandardMaterial({ color: 0xf0ebe1, roughness: 0.6 })
                        );
                        band.position.y = 0.008;
                        g.add(pack, band);
                        break;
                    }
                    case 'magnifier': {
                        const ring = new THREE.Mesh(
                            new THREE.TorusGeometry(0.042, 0.008, 8, 18),
                            new THREE.MeshStandardMaterial({ color: 0xd1a043, metalness: 0.85, roughness: 0.25 })
                        );
                        ring.rotation.x = Math.PI / 2;
                        const lens = new THREE.Mesh(
                            new THREE.CylinderGeometry(0.038, 0.038, 0.006, 16),
                            new THREE.MeshStandardMaterial({ color: 0x9bdcff, transparent: true, opacity: 0.55, roughness: 0.1 })
                        );
                        const handle = new THREE.Mesh(
                            new THREE.CylinderGeometry(0.009, 0.011, 0.08, 8),
                            new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.7 })
                        );
                        handle.rotation.x = Math.PI / 2;
                        handle.position.z = 0.075;
                        g.add(ring, lens, handle);
                        break;
                    }
                    case 'beer': {
                        const can = new THREE.Mesh(
                            new THREE.CylinderGeometry(0.038, 0.038, 0.115, 14),
                            new THREE.MeshStandardMaterial({ color: 0xd99b26, metalness: 0.68, roughness: 0.3 })
                        );
                        can.position.y = 0.045;
                        g.add(can);
                        break;
                    }
                    case 'handsaw': {
                        const blade = new THREE.Mesh(
                            new THREE.BoxGeometry(0.01, 0.03, 0.17),
                            new THREE.MeshStandardMaterial({ color: 0xbac2cc, metalness: 0.9, roughness: 0.25 })
                        );
                        const grip = new THREE.Mesh(
                            createBeveledBox(0.025, 0.055, 0.055, 0.008, 0.003),
                            new THREE.MeshStandardMaterial({ color: 0xa63429, roughness: 0.6 })
                        );
                        grip.position.z = 0.095;
                        g.add(blade, grip);
                        break;
                    }
                    case 'handcuffs': {
                        const cMat = new THREE.MeshStandardMaterial({ color: 0xaab4c0, metalness: 0.9, roughness: 0.2 });
                        [-0.04, 0.04].forEach(ox => {
                            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 16), cMat);
                            ring.rotation.x = Math.PI / 2;
                            ring.position.x = ox;
                            g.add(ring);
                        });
                        break;
                    }
                    case 'inverter': {
                        const box = new THREE.Mesh(
                            createBeveledBox(0.085, 0.04, 0.085, 0.01, 0.004),
                            new THREE.MeshStandardMaterial({ color: 0x262f40, metalness: 0.65, roughness: 0.35 })
                        );
                        const led = new THREE.Mesh(
                            new THREE.SphereGeometry(0.013, 8, 8),
                            new THREE.MeshBasicMaterial({ color: 0x5aa9e6 })
                        );
                        led.position.y = 0.023;
                        g.add(box, led);
                        break;
                    }
                    case 'phone': {
                        const phone = new THREE.Mesh(
                            createBeveledBox(0.065, 0.018, 0.115, 0.008, 0.003),
                            new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.4, metalness: 0.5 })
                        );
                        const screen = new THREE.Mesh(
                            new THREE.PlaneGeometry(0.048, 0.06),
                            new THREE.MeshBasicMaterial({ color: 0x45c486 })
                        );
                        screen.rotation.x = -Math.PI / 2;
                        screen.position.set(0, 0.011, -0.01);
                        g.add(phone, screen);
                        break;
                    }
                    case 'adrenaline': {
                        const barrel = new THREE.Mesh(
                            new THREE.CylinderGeometry(0.014, 0.014, 0.11, 10),
                            new THREE.MeshStandardMaterial({ color: 0x56e08a, emissive: 0x1a7a3e, emissiveIntensity: 0.5, roughness: 0.2 })
                        );
                        barrel.rotation.x = Math.PI / 2;
                        g.add(barrel);
                        break;
                    }
                    case 'medicine': {
                        const bottle = new THREE.Mesh(
                            new THREE.CylinderGeometry(0.032, 0.032, 0.095, 12),
                            new THREE.MeshStandardMaterial({ color: 0xb05c28, transparent: true, opacity: 0.88, roughness: 0.25 })
                        );
                        bottle.position.y = 0.035;
                        const cap = new THREE.Mesh(
                            new THREE.CylinderGeometry(0.034, 0.034, 0.022, 12),
                            new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.5 })
                        );
                        cap.position.y = 0.088;
                        g.add(bottle, cap);
                        break;
                    }
                    default: {
                        const fallback = new THREE.Mesh(
                            new THREE.BoxGeometry(0.07, 0.04, 0.07),
                            new THREE.MeshStandardMaterial({ color: 0x888888 })
                        );
                        g.add(fallback);
                    }
                }
                g.traverse(child => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });
                return g;
            };

            // Place Player items along front-right / front-left of table
            playerItems.forEach((item, idx) => {
                const prop = makeProp(item);
                const col = idx % 4;
                const row = Math.floor(idx / 4);
                const x = (col - 1.5) * 0.25 + (col < 2 ? -0.45 : 0.45);
                const z = 0.96 + row * 0.19;
                prop.position.set(x, 1.015, z);
                prop.rotation.y = (idx % 2 === 0 ? 0.14 : -0.18);
                prop.userData = { playerItemIndex: idx };
                this.playerItemsGroup.add(prop);
                this.playerItemMeshes.push(prop);
            });

            // Place Dealer items on dealer's side of table
            dealerItems.forEach((item, idx) => {
                const prop = makeProp(item);
                const col = idx % 4;
                const row = Math.floor(idx / 4);
                const x = (col - 1.5) * 0.25 + (col < 2 ? -0.45 : 0.45);
                const z = -0.44 - row * 0.18;
                prop.position.set(x, 1.015, z);
                prop.rotation.y = Math.PI + (idx % 2 === 0 ? 0.15 : -0.15);
                this.dealerItemsGroup.add(prop);
            });
        }

        spawnSmoke(pos, count = 10) {
            for (let i = 0; i < count; i++) {
                const m = new THREE.Mesh(
                    new THREE.SphereGeometry(0.05 + Math.random() * 0.06, 8, 8),
                    new THREE.MeshBasicMaterial({ color: 0x999999, transparent: true, opacity: 0.35, depthWrite: false })
                );
                m.position.copy(pos);
                this.scene.add(m);
                this.particles.push({
                    mesh: m,
                    vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.35 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6),
                    grow: 1.8,
                    life: 0.9 + Math.random() * 0.5,
                    maxLife: 1.4
                });
            }
        }

        spawnSparks(pos, color, count = 14) {
            for (let i = 0; i < count; i++) {
                const m = new THREE.Mesh(
                    new THREE.BoxGeometry(0.015, 0.015, 0.04),
                    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
                );
                m.position.copy(pos);
                this.scene.add(m);
                this.particles.push({
                    mesh: m,
                    vel: new THREE.Vector3((Math.random() - 0.5) * 2.4, 0.6 + Math.random() * 1.8, (Math.random() - 0.5) * 2.4),
                    gravity: 5.5,
                    grow: 0,
                    life: 0.35 + Math.random() * 0.3,
                    maxLife: 0.65
                });
            }
        }

        // =========================================================
        //  EVENTS & ANIMATION LOOP
        // =========================================================
        bindEvents() {
            this.onResize = () => {
                if (!this.enabled || !this.container) return;
                const w = this.container.clientWidth;
                const h = this.container.clientHeight;
                if (!w || !h) return;
                this.camera.aspect = w / h;
                this.camera.updateProjectionMatrix();
                this.renderer.setSize(w, h);
            };
            window.addEventListener('resize', this.onResize);

            const dom = this.renderer.domElement;
            dom.addEventListener('mousemove', (e) => {
                const rect = dom.getBoundingClientRect();
                const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
                this.lookTarget.x = nx;
                this.lookTarget.y = ny;

                this.pointer.set(nx, ny);
                this.raycaster.setFromCamera(this.pointer, this.camera);
                const hits = this.raycaster.intersectObjects(this.playerItemMeshes, true);
                let foundIdx = -1;
                if (hits.length > 0) {
                    let obj = hits[0].object;
                    while (obj && obj.userData.playerItemIndex === undefined) obj = obj.parent;
                    if (obj) foundIdx = obj.userData.playerItemIndex;
                }
                this.hoverItemIndex = foundIdx;
                dom.style.cursor = foundIdx >= 0 ? 'pointer' : 'default';
            });

            dom.addEventListener('click', () => {
                if (this.hoverItemIndex >= 0 && this.callbacks.onItemClick) {
                    this.callbacks.onItemClick(this.hoverItemIndex);
                }
            });
        }

        animate() {
            if (!this.enabled) return;
            requestAnimationFrame(() => this.animate());

            const dt = Math.min(0.05, this.clock.getDelta());
            const t = this.clock.elapsedTime;

            // Swinging overhead lamp
            if (this.lampPivot) {
                this.lampPivot.rotation.z = Math.sin(t * 0.9) * 0.035;
                this.lampPivot.rotation.x = Math.cos(t * 0.7) * 0.02;
                // Subtle low-HP flicker
                const flicker = this.hpRatio <= 0.35 && Math.sin(t * 23) > 0.85 ? 2.4 : 3.6;
                this.spotLight.intensity += (flicker - this.spotLight.intensity) * 0.25;
            }

            // Dust float
            if (this.dustPoints) {
                this.dustPoints.rotation.y = t * 0.03;
                this.dustPoints.position.y = Math.sin(t * 0.5) * 0.04;
            }

            // Animate Roblox Dealer
            this.updateDealerPose(dt, t);

            // Animate Shotgun
            this.updateShotgunPose(dt, t);

            // Decay muzzle flash & camera shake
            if (this.muzzleLight.intensity > 0.01) {
                this.muzzleLight.intensity *= Math.pow(0.001, dt);
            } else {
                this.muzzleLight.intensity = 0;
            }
            if (this.muzzleFlashMesh.material.opacity > 0.01) {
                this.muzzleFlashMesh.material.opacity = Math.max(0, this.muzzleFlashMesh.material.opacity - dt * 11);
            }
            this.recoilAmount = Math.max(0, this.recoilAmount - dt * 4.5);
            this.shakeAmount = Math.max(0, this.shakeAmount - dt * 2.8);
            this.hitFlash = Math.max(0, this.hitFlash - dt * 3.5);

            // Camera breathing + subtle mouse parallax + recoil shake
            const swayX = Math.sin(t * 0.85) * 0.018 + this.lookTarget.x * 0.09;
            const swayY = Math.cos(t * 1.15) * 0.012 + this.lookTarget.y * 0.045;
            const sx = (Math.random() - 0.5) * 0.14 * this.shakeAmount;
            const sy = (Math.random() - 0.5) * 0.12 * this.shakeAmount;

            this.camera.position.x = this.cameraBase.x + swayX + sx;
            this.camera.position.y = this.cameraBase.y + swayY + sy;
            this.camera.position.z = this.cameraBase.z + this.recoilAmount * 0.12;
            this.camera.lookAt(
                this.cameraLook.x + this.lookTarget.x * 0.07,
                this.cameraLook.y + this.lookTarget.y * 0.05,
                this.cameraLook.z
            );

            // Update particles
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const pt = this.particles[i];
                pt.life -= dt;
                if (pt.life <= 0) {
                    this.scene.remove(pt.mesh);
                    this.particles.splice(i, 1);
                    continue;
                }
                if (pt.gravity) pt.vel.y -= pt.gravity * dt;
                pt.mesh.position.addScaledVector(pt.vel, dt);
                if (pt.grow) pt.mesh.scale.addScalar(pt.grow * dt);
                if (pt.mesh.material.opacity !== undefined) {
                    pt.mesh.material.opacity = Math.max(0, (pt.life / pt.maxLife) * 0.45);
                }
            }

            // Update ejected shells
            for (let i = this.ejectedShells.length - 1; i >= 0; i--) {
                const es = this.ejectedShells[i];
                es.life -= dt;
                if (es.mesh.position.y > 1.02) {
                    es.vel.y -= 7.5 * dt;
                    es.mesh.position.addScaledVector(es.vel, dt);
                    es.mesh.rotation.x += es.rotVel.x * dt;
                    es.mesh.rotation.y += es.rotVel.y * dt;
                    es.mesh.rotation.z += es.rotVel.z * dt;
                } else {
                    es.mesh.position.y = 1.02;
                    es.mesh.rotation.x = Math.PI / 2;
                }
                if (es.life <= 0) {
                    this.ejectedGroup.remove(es.mesh);
                    this.ejectedShells.splice(i, 1);
                }
            }

            // Hover pop on player table items
            this.playerItemMeshes.forEach((m, idx) => {
                const targetY = idx === this.hoverItemIndex ? 1.075 : 1.015;
                m.position.y += (targetY - m.position.y) * 0.22;
            });

            this.renderer.render(this.scene, this.camera);
        }

        updateDealerPose(dt, t) {
            if (!this.torsoPivot || !this.headPivot) return;
            const lerp = (a, b, f) => a + (b - a) * Math.min(1, f * dt * 8);

            let torsoRotX = Math.sin(t * 1.4) * 0.02;
            let torsoRotY = 0;
            let headRotX = 0.04 + Math.sin(t * 1.1) * 0.025;
            let headRotY = this.lookTarget.x * 0.16;
            let headRotZ = 0;

            let shL = [-0.28, 0, -0.14], elL = [-0.95, 0, 0.15];
            let shR = [-0.28, 0, 0.14], elR = [-0.95, 0, -0.15];

            if (this.dealerState === 'think') {
                headRotZ = 0.12;
                headRotX = 0.14;
                shR = [-0.95, -0.25, -0.25];
                elR = [-1.45, 0, -0.2];
            } else if (this.dealerState === 'pickup' || this.dealerState === 'aim_player') {
                torsoRotX = 0.12;
                headRotX = 0.05;
                headRotY = 0;
                shL = [-1.05, 0.35, 0.1];
                elL = [-0.65, 0, 0.2];
                shR = [-1.15, -0.22, -0.05];
                elR = [-0.72, 0, -0.1];
            } else if (this.dealerState === 'aim_self') {
                torsoRotX = -0.08;
                headRotX = -0.18;
                headRotY = 0.12;
                shL = [-1.25, 0.4, 0.2];
                elL = [-1.25, 0, 0.3];
                shR = [-1.35, -0.3, -0.2];
                elR = [-1.45, 0, -0.25];
            } else if (this.dealerState === 'smoke') {
                headRotX = -0.08;
                shR = [-1.15, -0.2, -0.15];
                elR = [-1.55, 0, -0.15];
                if (Math.random() < 0.18) {
                    const smokePos = new THREE.Vector3(0.06, 1.85, -1.0);
                    this.spawnSmoke(smokePos, 1);
                }
            } else if (this.dealerState === 'drink') {
                headRotX = -0.25;
                shR = [-1.25, -0.15, -0.1];
                elR = [-1.5, 0, -0.1];
            } else if (this.dealerState === 'hit') {
                torsoRotX = -0.35;
                headRotX = -0.45;
                headRotZ = 0.22;
                shL = [-0.5, 0, -0.55];
                shR = [-0.5, 0, 0.55];
            } else if (this.dealerState === 'dead') {
                torsoRotX = 0.72;
                headRotX = 0.45;
                headRotZ = 0.25;
                shL = [0.2, 0, -0.3];
                elL = [-0.2, 0, 0];
                shR = [0.2, 0, 0.3];
                elR = [-0.2, 0, 0];
            } else if (this.dealerCuffed) {
                shL = [-0.52, 0.32, 0.12];
                elL = [-0.92, 0.35, 0.25];
                shR = [-0.52, -0.32, -0.12];
                elR = [-0.92, -0.35, -0.25];
            } else {
                // Idle subtle finger tap & breathing
                shR[0] = -0.28 + Math.sin(t * 4.5) * 0.018;
            }

            this.torsoPivot.rotation.x = lerp(this.torsoPivot.rotation.x, torsoRotX, 1);
            this.torsoPivot.rotation.y = lerp(this.torsoPivot.rotation.y, torsoRotY, 1);
            this.headPivot.rotation.x = lerp(this.headPivot.rotation.x, headRotX, 1.2);
            this.headPivot.rotation.y = lerp(this.headPivot.rotation.y, headRotY, 1.2);
            this.headPivot.rotation.z = lerp(this.headPivot.rotation.z, headRotZ, 1.2);

            this.armL.shoulder.rotation.x = lerp(this.armL.shoulder.rotation.x, shL[0], 1.2);
            this.armL.shoulder.rotation.y = lerp(this.armL.shoulder.rotation.y, shL[1], 1.2);
            this.armL.shoulder.rotation.z = lerp(this.armL.shoulder.rotation.z, shL[2], 1.2);
            this.armL.elbow.rotation.x = lerp(this.armL.elbow.rotation.x, elL[0], 1.2);

            this.armR.shoulder.rotation.x = lerp(this.armR.shoulder.rotation.x, shR[0], 1.2);
            this.armR.shoulder.rotation.y = lerp(this.armR.shoulder.rotation.y, shR[1], 1.2);
            this.armR.shoulder.rotation.z = lerp(this.armR.shoulder.rotation.z, shR[2], 1.2);
            this.armR.elbow.rotation.x = lerp(this.armR.elbow.rotation.x, elR[0], 1.2);

            // Blinking & eye intensity
            if (this.eyeLeft && this.eyeRight) {
                const deadScale = this.dealerState === 'dead' ? 0.05 : ((Math.sin(t * 0.9) > 0.985) ? 0.1 : 0.75);
                this.eyeLeft.scale.y = lerp(this.eyeLeft.scale.y, deadScale, 2.5);
                this.eyeRight.scale.y = lerp(this.eyeRight.scale.y, deadScale, 2.5);
                this.eyeGlowLight.intensity = this.dealerState === 'dead' ? 0 : (0.5 + this.hitFlash * 2.5);
            }
        }

        updateShotgunPose(dt, t) {
            if (!this.shotgun) return;
            const lerp = (a, b, f) => a + (b - a) * Math.min(1, f * dt * 9);

            let px = 0, py = 1.07, pz = 0.25;
            let rx = 0, ry = Math.PI / 2, rz = 0;

            if (this.gunState === 'player_aim_opp') {
                px = 0.14; py = 1.54; pz = 1.85;
                rx = -0.04; ry = Math.PI; rz = 0;
            } else if (this.gunState === 'player_aim_self') {
                px = 0.0; py = 1.56; pz = 2.05;
                rx = 0.24; ry = 0.12; rz = 0.08;
            } else if (this.gunState === 'dealer_pickup') {
                px = 0.05; py = 1.46; pz = -0.35;
                rx = 0.18; ry = 0.3; rz = 0;
            } else if (this.gunState === 'dealer_aim_player') {
                px = 0.05; py = 1.56; pz = -0.45;
                rx = -0.04; ry = 0; rz = 0;
            } else if (this.gunState === 'dealer_aim_self') {
                px = 0.0; py = 1.62; pz = -0.32;
                rx = 0.25; ry = Math.PI - 0.14; rz = 0;
            } else {
                // Resting slightly breathing on felt
                py = 1.07 + Math.sin(t * 1.2) * 0.001;
            }

            // Apply recoil kick along current facing
            pz -= Math.cos(ry) * this.recoilAmount * 0.18;
            rx -= this.recoilAmount * 0.22;

            this.shotgun.position.x = lerp(this.shotgun.position.x, px, 1.3);
            this.shotgun.position.y = lerp(this.shotgun.position.y, py, 1.3);
            this.shotgun.position.z = lerp(this.shotgun.position.z, pz, 1.3);

            this.shotgun.rotation.x = lerp(this.shotgun.rotation.x, rx, 1.3);
            this.shotgun.rotation.y = lerp(this.shotgun.rotation.y, ry, 1.3);
            this.shotgun.rotation.z = lerp(this.shotgun.rotation.z, rz, 1.3);
        }

        // =========================================================
        //  2D CANVAS FALLBACK (IF OFFLINE WITHOUT THREE.JS)
        // =========================================================
        initFallback() {
            const canvas = document.createElement('canvas');
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            canvas.style.display = 'block';
            this.container.innerHTML = '';
            this.container.appendChild(canvas);

            const draw = () => {
                const w = canvas.width = this.container.clientWidth || 800;
                const h = canvas.height = this.container.clientHeight || 420;
                const ctx = canvas.getContext('2d');
                const t = performance.now() * 0.001;
                const p = SKIN_PRESETS[this.presetId] || SKIN_PRESETS.classic;

                const bg = ctx.createRadialGradient(w / 2, h * 0.35, 30, w / 2, h * 0.5, w * 0.65);
                bg.addColorStop(0, '#2a2218');
                bg.addColorStop(1, '#07080d');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, w, h);

                // Table
                ctx.fillStyle = '#2b1b11';
                ctx.fillRect(0, h * 0.7, w, h * 0.3);
                ctx.fillStyle = '#15251e';
                ctx.fillRect(w * 0.22, h * 0.72, w * 0.56, h * 0.24);

                // Roblox-style blocky dealer silhouette
                const bob = Math.sin(t * 2) * 3;
                const cx = w / 2;
                const cy = h * 0.44 + bob;
                ctx.fillStyle = p.suitColor;
                ctx.fillRect(cx - 56, cy + 20, 112, 95);
                ctx.fillStyle = p.tieColor;
                ctx.fillRect(cx - 8, cy + 24, 16, 65);
                ctx.fillStyle = p.skinColor;
                ctx.fillRect(cx - 32, cy - 48, 64, 62);
                ctx.fillStyle = p.eyeGlow;
                ctx.fillRect(cx - 20, cy - 26, 12, 6);
                ctx.fillRect(cx + 8, cy - 26, 12, 6);

                if (this.dealerState === 'dead') {
                    ctx.fillStyle = 'rgba(0,0,0,0.6)';
                    ctx.fillRect(0, 0, w, h);
                }
                requestAnimationFrame(draw);
            };
            draw();
        }
    }

    window.BUCKSHOT_SKINS = SKIN_PRESETS;
    window.BuckshotScene = BuckshotScene;
})();
