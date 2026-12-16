import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LaserSettings, AudioMetrics } from '../types';

export class LaserSceneController {
  private container: HTMLDivElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private animId: number = 0;
  private isSoftwareGl: boolean = false;
  private clock: THREE.Clock;

  // Scene objects
  private shape4DGroup!: THREE.Group;
  private laserProjectorsGroup!: THREE.Group;
  private laserBeamsMesh!: THREE.LineSegments | THREE.Group;
  private particleSystem!: THREE.Points;
  private floorGrid!: THREE.GridHelper;

  // 4D Rotation angles (W-axis planes: xw, yw, zw)
  private thetaXW = 0;
  private thetaYW = 0;
  private thetaZW = 0;

  // Vertices of 4D Tesseract (Hypercube)
  private tesseractVertices: number[][] = [];
  private tesseractEdges: [number, number][] = [];

  private settings: LaserSettings;
  private audioMetrics: AudioMetrics = {
    bass: 0,
    mid: 0,
    treble: 0,
    overall: 0,
    isBeat: false,
    frequencyData: new Uint8Array(128)
  };

  private cameraAngle = 0;

  constructor(container: HTMLDivElement, initialSettings: LaserSettings) {
    this.container = container;
    this.settings = initialSettings;
    this.clock = new THREE.Clock();

    this.initSoftwareGlCheck();
    this.initRenderer();
    this.initScene();
    this.initGeometry4D();
    this.initLaserRig();
    this.initAtmosphere();
    this.initListeners();
    this.startLoop();
  }

  private initSoftwareGlCheck() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2');
      if (!gl) {
        this.isSoftwareGl = true;
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      this.isSoftwareGl = true;
    }
  }

  private initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030308);
    this.scene.fog = new THREE.FogExp2(0x030308, 0.035);

    this.camera = new THREE.PerspectiveCamera(
      60,
      this.container.clientWidth / this.container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 5, 18);
    this.camera.lookAt(0, 0, 0);

    // Studio Environment map for shiny metallic accents
    try {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();
    } catch (e) {
      console.warn('PMREMGenerator error:', e);
    }
  }

  private initScene() {
    // Ambient / Rim Lighting
    const ambient = new THREE.AmbientLight(0x111122, 1.5);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xff00ff, 3);
    keyLight.position.set(10, 20, 10);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x00ffff, 3);
    fillLight.position.set(-10, 10, -10);
    this.scene.add(fillLight);

    // Stage Floor
    const gridGeo = new THREE.PlaneGeometry(60, 60, 30, 30);
    const gridMat = new THREE.MeshStandardMaterial({
      color: 0x080812,
      roughness: 0.2,
      metalness: 0.8,
      wireframe: true
    });
    const floor = new THREE.Mesh(gridGeo, gridMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4;
    this.scene.add(floor);

    this.floorGrid = new THREE.GridHelper(60, 30, 0xff00ff, 0x00ffff);
    this.floorGrid.position.y = -3.99;
    this.scene.add(this.floorGrid);
  }

  private initGeometry4D() {
    this.shape4DGroup = new THREE.Group();
    this.scene.add(this.shape4DGroup);

    // Build Tesseract vertices (-1 or 1 in 4 dimensions)
    this.tesseractVertices = [];
    for (let i = 0; i < 16; i++) {
      this.tesseractVertices.push([
        (i & 1) ? 1 : -1,
        (i & 2) ? 1 : -1,
        (i & 4) ? 1 : -1,
        (i & 8) ? 1 : -1,
      ]);
    }

    // Tesseract edges (connect vertices that differ in exactly 1 coordinate)
    this.tesseractEdges = [];
    for (let i = 0; i < 16; i++) {
      for (let j = i + 1; j < 16; j++) {
        let diff = 0;
        for (let d = 0; d < 4; d++) {
          if (this.tesseractVertices[i][d] !== this.tesseractVertices[j][d]) diff++;
        }
        if (diff === 1) {
          this.tesseractEdges.push([i, j]);
        }
      }
    }

    this.rebuild4DShapeMesh();
  }

  private rebuild4DShapeMesh() {
    while (this.shape4DGroup.children.length > 0) {
      const child = this.shape4DGroup.children[0];
      this.shape4DGroup.remove(child);
    }

    const paletteColor = this.getPaletteColor(0);
    const lineMat = new THREE.LineBasicMaterial({
      color: paletteColor,
      linewidth: this.settings.beamWidth,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.tesseractEdges.length * 6);
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const lineSegments = new THREE.LineSegments(geometry, lineMat);
    lineSegments.name = 'shape4DLines';
    this.shape4DGroup.add(lineSegments);

    // Glowing core nodes
    const nodeGeo = new THREE.SphereGeometry(0.15, 16, 16);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const instNode = new THREE.InstancedMesh(nodeGeo, nodeMat, 16);
    instNode.name = 'shape4DNodes';
    this.shape4DGroup.add(instNode);
  }

  private initLaserRig() {
    this.laserProjectorsGroup = new THREE.Group();
    this.scene.add(this.laserProjectorsGroup);

    // Create Projector physical housings around the stage
    const count = this.settings.projectorCount;
    const projGeo = new THREE.BoxGeometry(0.6, 0.4, 1.2);
    const projMat = new THREE.MeshStandardMaterial({ color: 0x151520, metalness: 0.9, roughness: 0.2 });

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 12;
      const projector = new THREE.Mesh(projGeo, projMat);
      projector.position.set(
        Math.cos(angle) * radius,
        (i % 2 === 0 ? 5 : -2),
        Math.sin(angle) * radius
      );
      projector.lookAt(0, 0, 0);
      this.laserProjectorsGroup.add(projector);
    }

    this.rebuildLaserBeams();
  }

  private rebuildLaserBeams() {
    if (this.laserBeamsMesh) {
      this.scene.remove(this.laserBeamsMesh);
    }

    const count = this.settings.projectorCount;
    const beamCount = count * 6;
    const positions = new Float32Array(beamCount * 6);
    const colors = new Float32Array(beamCount * 6);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: this.settings.beamIntensity,
      blending: THREE.AdditiveBlending,
      linewidth: this.settings.beamWidth,
    });

    this.laserBeamsMesh = new THREE.LineSegments(geo, mat);
    this.scene.add(this.laserBeamsMesh);
  }

  private initAtmosphere() {
    const particleCount = 1500;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 40;
      positions[i + 1] = (Math.random() - 0.5) * 20;
      positions[i + 2] = (Math.random() - 0.5) * 40;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Procedural canvas texture for glowing particle dots
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(0,255,255,0.8)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.PointsMaterial({
      size: 0.35,
      map: texture,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.particleSystem = new THREE.Points(geo, mat);
    this.scene.add(this.particleSystem);
  }

  private initListeners() {
    window.addEventListener('resize', this.onWindowResize);
  }

  private onWindowResize = () => {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public updateSettings(newSettings: LaserSettings) {
    const oldShape = this.settings.shape4D;
    const oldProj = this.settings.projectorCount;
    const oldPalette = this.settings.colorPalette;

    this.settings = newSettings;

    if (oldShape !== this.settings.shape4D) {
      this.rebuild4DShapeMesh();
    }
    if (oldProj !== this.settings.projectorCount) {
      // Rebuild projector rig
      while (this.laserProjectorsGroup.children.length > 0) {
        this.laserProjectorsGroup.remove(this.laserProjectorsGroup.children[0]);
      }
      const count = this.settings.projectorCount;
      const projGeo = new THREE.BoxGeometry(0.6, 0.4, 1.2);
      const projMat = new THREE.MeshStandardMaterial({ color: 0x151520, metalness: 0.9, roughness: 0.2 });
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const radius = 12;
        const projector = new THREE.Mesh(projGeo, projMat);
        projector.position.set(
          Math.cos(angle) * radius,
          (i % 2 === 0 ? 5 : -2),
          Math.sin(angle) * radius
        );
        projector.lookAt(0, 0, 0);
        this.laserProjectorsGroup.add(projector);
      }
      this.rebuildLaserBeams();
    }
    if (oldPalette !== this.settings.colorPalette) {
      this.rebuild4DShapeMesh();
    }

    if (this.laserBeamsMesh) {
      ((this.laserBeamsMesh as THREE.LineSegments).material as THREE.LineBasicMaterial).opacity = this.settings.beamIntensity;
    }
    if (this.scene.fog) {
      (this.scene.fog as THREE.FogExp2).density = 0.01 + this.settings.hazeDensity * 0.05;
    }
  }

  public updateAudioMetrics(metrics: AudioMetrics) {
    this.audioMetrics = metrics;
  }

  private getPaletteColor(indexFactor: number): THREE.Color {
    const palette = this.settings.colorPalette;
    const colors: Record<string, string[]> = {
      cyber_neon: ['#00ffff', '#ff00ff', '#00ff66', '#ffff00'],
      acid_rave: ['#ccff00', '#ff0055', '#00ffcc', '#9900ff'],
      ultraviolet: ['#8800ff', '#ff00aa', '#00ffff', '#aa00ff'],
      laser_green: ['#00ff33', '#00ffff', '#66ff00', '#ffffff'],
      sunset_gradient: ['#ff3300', '#ff00aa', '#9900ff', '#ffcc00'],
      rainbow_spectrum: ['#ff0000', '#ff7700', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#9900ff'],
      monochrome: ['#ffffff', '#aaaaaa', '#ffffff', '#777777'],
    };

    const paletteList = colors[palette] || colors.cyber_neon;
    const hex = paletteList[Math.floor(indexFactor * paletteList.length) % paletteList.length];
    return new THREE.Color(hex);
  }

  private startLoop = () => {
    const tick = () => {
      this.animId = requestAnimationFrame(tick);
      const delta = this.clock.getDelta();
      const time = this.clock.getElapsedTime();

      // Audio reactive factors
      const react = this.settings.audioReactivity;
      const bass = this.audioMetrics.bass * react;
      const treble = this.audioMetrics.treble * react;
      const isBeat = this.audioMetrics.isBeat;

      // 4D Rotation update
      const rSpeed = this.settings.rotationSpeed4D;
      this.thetaXW += (rSpeed.xw + bass * 0.5) * delta;
      this.thetaYW += (rSpeed.yw + treble * 0.3) * delta;
      this.thetaZW += rSpeed.zw * delta;

      // Project 4D Tesseract to 3D and update vertices
      const lineMesh = this.shape4DGroup.getObjectByName('shape4DLines') as THREE.LineSegments;
      if (lineMesh) {
        const posAttr = lineMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
        const projVertices: [number, number, number][] = [];

        const scale4D = 2.5 + bass * 1.2;

        for (let i = 0; i < this.tesseractVertices.length; i++) {
          let [x, y, z, w] = this.tesseractVertices[i];

          // 4D Rotation in XW plane
          let cos = Math.cos(this.thetaXW), sin = Math.sin(this.thetaXW);
          let x1 = x * cos - w * sin;
          let w1 = x * sin + w * cos;

          // Rotation in YW plane
          cos = Math.cos(this.thetaYW); sin = Math.sin(this.thetaYW);
          let y1 = y * cos - w1 * sin;
          let w2 = y * sin + w1 * cos;

          // Rotation in ZW plane
          cos = Math.cos(this.thetaZW); sin = Math.sin(this.thetaZW);
          let z1 = z * cos - w2 * sin;
          let w3 = z * sin + w2 * cos;

          // Stereographic / perspective projection from 4D to 3D
          const distance4D = 2.5;
          const wScale = 1 / (distance4D - w3 * 0.3);

          projVertices.push([
            x1 * scale4D * wScale,
            y1 * scale4D * wScale,
            z1 * scale4D * wScale
          ]);
        }

        let idx = 0;
        for (const [i, j] of this.tesseractEdges) {
          const v1 = projVertices[i];
          const v2 = projVertices[j];
          posAttr.setXYZ(idx++, v1[0], v1[1], v1[2]);
          posAttr.setXYZ(idx++, v2[0], v2[1], v2[2]);
        }
        posAttr.needsUpdate = true;
      }

      // Update 4D Node spheres
      const instNode = this.shape4DGroup.getObjectByName('shape4DNodes') as THREE.InstancedMesh;
      if (instNode) {
        const dummy = new THREE.Object3D();
        // Just scale node based on audio beat
        const nodeScale = 1 + bass * 0.8;
        instNode.scale.set(nodeScale, nodeScale, nodeScale);
        instNode.rotation.y = time * 0.2;
      }

      // Update Laser Beams shooting from projectors to center / shape
      if (this.laserBeamsMesh && this.laserProjectorsGroup) {
        const lineSegs = this.laserBeamsMesh as THREE.LineSegments;
        const posAttr = lineSegs.geometry.getAttribute('position') as THREE.BufferAttribute;
        const colAttr = lineSegs.geometry.getAttribute('color') as THREE.BufferAttribute;

        const count = this.settings.projectorCount;
        let pIdx = 0;

        for (let i = 0; i < count; i++) {
          const projector = this.laserProjectorsGroup.children[i];
          if (!projector) continue;
          const pPos = projector.position;

          // Scan patterns
          const pattern = this.settings.scanPattern;
          for (let s = 0; s < 6; s++) {
            const tOffset = (s / 6) * Math.PI * 2 + time * 2;
            let targetX = 0, targetY = 0, targetZ = 0;

            if (pattern === 'tunnel') {
              targetX = Math.cos(tOffset) * (3 + bass * 2);
              targetY = Math.sin(tOffset) * (3 + bass * 2);
              targetZ = Math.sin(time + s) * 3;
            } else if (pattern === 'vortex') {
              targetX = Math.cos(tOffset + time * 3) * (4 * Math.sin(time));
              targetY = (s - 3) * 0.8;
              targetZ = Math.sin(tOffset + time * 3) * 4;
            } else if (pattern === 'starburst') {
              targetX = Math.cos(tOffset * 2) * (5 + treble * 3);
              targetY = Math.sin(tOffset * 2) * (5 + treble * 3);
              targetZ = Math.cos(time + s) * 2;
            } else if (pattern === 'lissajous') {
              targetX = Math.sin(time * 2 + s) * 4;
              targetY = Math.cos(time * 3 + s) * 4;
              targetZ = Math.sin(time + s * 0.5) * 4;
            } else {
              // Lattice / DNA
              targetX = Math.sin(time + s) * 3;
              targetY = (s - 3) * 1.2 + Math.cos(time * 2) * bass;
              targetZ = Math.cos(time + s) * 3;
            }

            posAttr.setXYZ(pIdx * 2, pPos.x, pPos.y, pPos.z);
            posAttr.setXYZ(pIdx * 2 + 1, targetX, targetY, targetZ);

            const col1 = this.getPaletteColor(i / count);
            const col2 = this.getPaletteColor((i + s) / (count * 6));

            colAttr.setXYZ(pIdx * 2, col1.r, col1.g, col1.b);
            colAttr.setXYZ(pIdx * 2 + 1, col2.r, col2.g, col2.b);

            pIdx++;
          }
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }

      // Camera movements depending on mode
      const mode = this.settings.cameraMode;
      if (mode === 'auto_fly') {
        this.cameraAngle += 0.2 * delta;
        this.camera.position.x = Math.cos(this.cameraAngle) * 18;
        this.camera.position.z = Math.sin(this.cameraAngle) * 18;
        this.camera.position.y = 4 + Math.sin(time * 0.5) * 3;
        this.camera.lookAt(0, 0, 0);
      } else if (mode === 'beat_shaker' && isBeat) {
        this.camera.position.y += (Math.random() - 0.5) * 1.5;
        this.camera.position.x += (Math.random() - 0.5) * 1.5;
      }

      this.renderer.render(this.scene, this.camera);
    };

    tick();
  }

  public dispose() {
    cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', this.onWindowResize);
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.remove();
      this.renderer.dispose();
    }
  }
}
