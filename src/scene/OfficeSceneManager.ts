import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OfficePhase, WorkerId, WorkerLiveState } from '../utils/csvProfiler';
import { buildOfficeDiorama, OfficeDiorama } from './officeModels';
import { createOfficeTextures, OfficeTextureSet } from './officeTextures';
import {
  createInitialAgents,
  stepAgentDeliverToTable,
  stepSingleAgentAtDesk,
  stepSingleAgentIdleRoam,
  stepWorkerLocomotion,
  WorkerLocomotionAgent
} from './workerLocomotion';

export type LightingMode = 'daylight' | 'evening';
export type SimulationSpeed = 1 | 2;

export interface SceneCallbacks {
  onSelectWorker: (workerId: WorkerId | null) => void;
  onHoverWorker: (workerId: WorkerId | null) => void;
  onActiveStageChange: (workerId: WorkerId) => void;
  onPhaseChange: (phase: OfficePhase) => void;
  onWorkerStatesChange: (states: Record<WorkerId, WorkerLiveState>) => void;
  onContextLost: (lost: boolean) => void;
}

const STAGE_ORDER: WorkerId[] = ['parser', 'quality', 'stats', 'summary'];

const DEFAULT_CAMERA_POS = new THREE.Vector3(7.6, 6.2, 8.6);
const DEFAULT_TARGET_POS = new THREE.Vector3(0, 0.75, -0.2);

const DAYLIGHT_BG = new THREE.Color(0xeae1d4);
const EVENING_BG = new THREE.Color(0x2f2a27);
const DAYLIGHT_WINDOW_EMISSIVE = new THREE.Color(0xffe4b8);
const EVENING_WINDOW_EMISSIVE = new THREE.Color(0x56647a);

// Reusable scratch vectors to ensure zero GC inside tick()
const _scratchPos = new THREE.Vector3();
const _scratchTarget = new THREE.Vector3();
const _packetPos = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _bgColor = new THREE.Color(0xeae1d4);

const DESK_WORK_DURATION_SEC = 1.55;
const PLACE_PAUSE_DURATION_SEC = 0.28;
const COMBINE_DURATION_SEC = 2.1;

export function detectWebGLSupport(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export class OfficeSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: OfficeTextureSet;
  private diorama: OfficeDiorama;
  private envTexture: THREE.Texture;
  private raycaster: THREE.Raycaster;

  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;

  private agents: WorkerLocomotionAgent[];
  private seedCounter = { value: 1 };

  private frameId = 0;
  private disposed = false;
  private officePhase: OfficePhase = 'IDLE_ROAM';
  private lightingMode: LightingMode = 'daylight';
  private speedMultiplier: SimulationSpeed = 1;
  private isPlaying = true;

  private activeStageIdx = 0;
  private stageSubPhase: 'DESK_WORK' | 'DELIVERING' = 'DESK_WORK';
  private stageTimerSec = 0;
  private placePauseSec = 0;
  private packetDelivered: Record<WorkerId, boolean> = {
    parser: false,
    quality: false,
    stats: false,
    summary: false
  };
  private combineProgress = 0;

  private lastStageId: WorkerId = 'parser';
  private selectedWorkerId: WorkerId | null = null;
  private hoveredWorkerId: WorkerId | null = null;
  private lastTimeMs = 0;
  private elapsedSec = 0;
  private lastRaycastMs = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private lastStatesSignature = '';

  // Smooth camera transition targets
  private cameraTransitionActive = false;
  private desiredCamPos = DEFAULT_CAMERA_POS.clone();
  private desiredTargetPos = DEFAULT_TARGET_POS.clone();

  constructor(
    container: HTMLElement,
    isSoftwareGl: boolean,
    callbacks: SceneCallbacks
  ) {
    this.container = container;
    this.isSoftwareGl = isSoftwareGl;
    this.callbacks = callbacks;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(isSoftwareGl ? 0.8 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    container.appendChild(this.renderer.domElement);

    // Scene + warm cozy background & matching fog
    this.scene = new THREE.Scene();
    this.scene.background = _bgColor.clone();
    this.scene.fog = new THREE.Fog(0xeae1d4, 24, 46);

    // Procedural Studio Environment (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.camera.position.copy(DEFAULT_CAMERA_POS);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(DEFAULT_TARGET_POS);
    this.controls.enableDamping = !isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 19.5;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 0.9;
    this.controls.panSpeed = 0.65;
    this.controls.update();

    this.controls.addEventListener('start', this.handleOrbitStart);
    this.controls.addEventListener('change', this.clampPanTarget);

    this.setupLighting();

    this.textures = createOfficeTextures(this.renderer);
    this.diorama = buildOfficeDiorama(this.textures);
    this.scene.add(this.diorama.root);

    this.agents = createInitialAgents(
      STAGE_ORDER.map((id) => {
        const st = this.diorama.stations[id];
        return {
          id,
          seatX: st.seatWorldPos.x,
          seatZ: st.seatWorldPos.z,
          seatEntryX: st.seatEntryWorldPos.x,
          seatEntryZ: st.seatEntryWorldPos.z,
          deskFacingYaw: st.deskFacingYaw,
          dropOffX: st.dropOffPos.x,
          dropOffZ: st.dropOffPos.z,
          dropOffYaw: st.dropOffYaw
        };
      })
    );
    this.syncAgentsToMeshes(null);

    this.raycaster = new THREE.Raycaster();
    this.raycaster.layers.set(1);

    if (!isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitWorkerStatesIfChanged('parser');
    this.lastTimeMs = performance.now();
    this.tick();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xe4eff9, 0xd4b693, 0.95);
    this.hemiLight.position.set(0, 12, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d9, 1.65);
    this.keyLight.position.set(7.5, 11, 6.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 30;
    const d = 8.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0xffe4c4, 0.45);
    this.fillLight.position.set(-7, 6, -5);
    this.scene.add(this.fillLight);
  }

  private handleOrbitStart = (): void => {
    this.cameraTransitionActive = false;
  };

  private clampPanTarget = (): void => {
    this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -4.4, 4.4);
    this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0.3, 2.4);
    this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -3.5, 3.5);
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.render(this.scene, this.camera);
  };

  private updatePointerNdc(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  private handlePointerUp = (event: PointerEvent): void => {
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    this.updatePointerNdc(event);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.diorama.interactiveProxies, false);

    if (hits.length > 0) {
      const workerId = hits[0].object.userData.workerId as WorkerId | undefined;
      if (workerId) {
        this.callbacks.onSelectWorker(workerId);
      }
    }
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastRaycastMs < 60) return;
    this.lastRaycastMs = now;

    this.updatePointerNdc(event);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.diorama.interactiveProxies, false);

    const nextHover =
      hits.length > 0 ? ((hits[0].object.userData.workerId as WorkerId) ?? null) : null;

    if (nextHover !== this.hoveredWorkerId) {
      this.hoveredWorkerId = nextHover;
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      this.callbacks.onHoverWorker(nextHover);
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost(false);
  };

  private clearTablePackets(): void {
    for (const id of STAGE_ORDER) {
      this.packetDelivered[id] = false;
      const pkt = this.diorama.stations[id].packetMesh;
      pkt.visible = false;
      pkt.rotation.set(0, 0, 0);
      pkt.scale.setScalar(1);
    }
    this.diorama.combineGlowMaterial.opacity = 0;
    this.diorama.combineGlowRing.scale.setScalar(1);
    this.diorama.finalReportGroup.visible = false;
    this.diorama.finalReportGroup.scale.setScalar(1);
    this.diorama.finalReportGroup.position.copy(this.diorama.centerTablePos);
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  public setLightingMode(mode: LightingMode): void {
    this.lightingMode = mode;
  }

  public setSpeedMultiplier(speed: SimulationSpeed): void {
    this.speedMultiplier = speed;
  }

  public startCsvJob(): void {
    this.activeStageIdx = 0;
    this.stageSubPhase = 'DESK_WORK';
    this.stageTimerSec = 0;
    this.placePauseSec = 0;
    this.combineProgress = 0;
    this.lastStageId = 'parser';
    this.isPlaying = true;
    this.officePhase = 'RUSH_TO_DESK';
    this.clearTablePackets();
    for (const agent of this.agents) {
      agent.arrivedAtDesk = false;
      agent.pauseTimer = 0;
    }
    this.callbacks.onPhaseChange('RUSH_TO_DESK');
    this.callbacks.onActiveStageChange('parser');
    this.emitWorkerStatesIfChanged('parser');
  }

  public resetToIdle(): void {
    this.activeStageIdx = 0;
    this.stageSubPhase = 'DESK_WORK';
    this.stageTimerSec = 0;
    this.placePauseSec = 0;
    this.combineProgress = 0;
    this.lastStageId = 'parser';
    this.isPlaying = true;
    this.officePhase = 'IDLE_ROAM';
    this.clearTablePackets();
    for (const agent of this.agents) {
      agent.arrivedAtDesk = false;
      agent.pauseTimer = 0.25;
    }
    this.callbacks.onPhaseChange('IDLE_ROAM');
    this.callbacks.onActiveStageChange('parser');
    this.emitWorkerStatesIfChanged('parser');
  }

  public focusWorker(workerId: WorkerId | null): void {
    this.selectedWorkerId = workerId;
    if (workerId) {
      const station = this.diorama.stations[workerId];
      const agent = this.agents.find((a) => a.id === workerId);
      const isSeatedOrHeadingToDesk =
        agent && (agent.arrivedAtDesk || agent.seatedBlend > 0.35);
      if (isSeatedOrHeadingToDesk) {
        this.desiredCamPos.copy(station.focusCameraPos);
        this.desiredTargetPos.copy(station.focusTargetPos);
      } else if (agent) {
        const camOffsetX = agent.x < 0 ? 2.4 : -2.4;
        this.desiredTargetPos.set(agent.x, 0.78, agent.z);
        this.desiredCamPos.set(
          THREE.MathUtils.clamp(agent.x + camOffsetX, -4.6, 5.2),
          2.65,
          THREE.MathUtils.clamp(agent.z + 2.9, -1.8, 6.2)
        );
      }
    } else {
      this.desiredCamPos.copy(DEFAULT_CAMERA_POS);
      this.desiredTargetPos.copy(DEFAULT_TARGET_POS);
    }
    this.cameraTransitionActive = true;
  }

  public resetCamera(): void {
    this.selectedWorkerId = null;
    this.desiredCamPos.copy(DEFAULT_CAMERA_POS);
    this.desiredTargetPos.copy(DEFAULT_TARGET_POS);
    this.cameraTransitionActive = true;
  }

  private emitWorkerStatesIfChanged(activeStage: WorkerId): void {
    const nextStates = {} as Record<WorkerId, WorkerLiveState>;

    for (let i = 0; i < STAGE_ORDER.length; i++) {
      const id = STAGE_ORDER[i];
      const agent = this.agents[i];
      if (this.officePhase === 'IDLE_ROAM') {
        nextStates[id] = 'IDLE_ROAM';
      } else if (this.officePhase === 'RUSH_TO_DESK') {
        nextStates[id] = agent.arrivedAtDesk ? 'WAITING_TEAM' : 'RUSH_TO_DESK';
      } else if (this.officePhase === 'COMBINING' || this.officePhase === 'COMPLETED_IDLE') {
        nextStates[id] = 'DONE';
      } else {
        if (i < this.activeStageIdx) {
          nextStates[id] = 'DONE';
        } else if (i === this.activeStageIdx) {
          nextStates[id] =
            this.stageSubPhase === 'DELIVERING' ? 'DELIVERING' : 'ACTIVE_WORKING';
        } else {
          nextStates[id] = 'QUEUED';
        }
      }
    }

    const sig = STAGE_ORDER.map((id) => `${id}:${nextStates[id]}:${activeStage}`).join('|');
    if (sig !== this.lastStatesSignature) {
      this.lastStatesSignature = sig;
      this.callbacks.onWorkerStatesChange(nextStates);
    }
  }

  private syncAgentsToMeshes(activeStage: WorkerId | null): void {
    for (let i = 0; i < this.agents.length; i++) {
      const agent = this.agents[i];
      const station = this.diorama.stations[agent.id];

      station.workerGroup.position.set(agent.x, 0, agent.z);
      station.workerGroup.rotation.y = agent.yaw;

      const s = agent.seatedBlend;
      const speedMag = Math.hypot(agent.vx, agent.vz);
      const isMoving = speedMag > 0.15 && s < 0.25;
      const strideAmp =
        this.officePhase === 'RUSH_TO_DESK'
          ? 0.56
          : this.officePhase === 'WORKING' &&
              i === this.activeStageIdx &&
              this.stageSubPhase === 'DELIVERING'
            ? 0.48
            : 0.38;
      const walkSwing = isMoving ? Math.sin(agent.walkCycle) * strideAmp : 0;
      const walkBob = isMoving ? Math.abs(Math.sin(agent.walkCycle)) * 0.025 : 0;

      // Blend body vertical drop from standing (0) to seated on chair (-0.055)
      station.bodyPivot.position.y = THREE.MathUtils.lerp(walkBob, -0.055, s);

      // Blend hips & knees from standing/walking stride -> 90 deg seated pose
      station.leftHip.rotation.x = THREE.MathUtils.lerp(walkSwing, -Math.PI / 2, s);
      station.rightHip.rotation.x = THREE.MathUtils.lerp(-walkSwing, -Math.PI / 2, s);
      station.leftKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, s);
      station.rightKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, s);

      // Role-specific desk animations vs carrying packet vs idle arm sway
      const isStageWorkingAtDesk =
        this.officePhase === 'WORKING' &&
        agent.id === activeStage &&
        this.stageSubPhase === 'DESK_WORK';
      const isCarryingToTable =
        this.officePhase === 'WORKING' &&
        agent.id === activeStage &&
        this.stageSubPhase === 'DELIVERING' &&
        s < 0.25;

      const t = this.elapsedSec * (this.speedMultiplier === 2 ? 1.5 : 1);

      let workLeftArmX = -Math.PI / 2.6 + Math.sin(t * 2.5 + i) * 0.03;
      let workRightArmX = -Math.PI / 2.6 + Math.cos(t * 2.5 + i) * 0.03;
      let workLeftArmZ = 0;
      let workRightArmZ = 0;
      let workHeadYaw = Math.sin(t * 1.1 + i) * 0.04;
      let workHeadPitch = 0.04;
      let workHeadRoll = 0;

      if (isStageWorkingAtDesk) {
        if (agent.id === 'parser') {
          workLeftArmX = -Math.PI / 2.55 + Math.sin(t * 9.0) * 0.12;
          workRightArmX = -Math.PI / 2.55 + Math.cos(t * 9.0) * 0.12;
          workHeadYaw = Math.sin(t * 2.2) * 0.22;
          workHeadPitch = 0.08 + Math.sin(t * 4.4) * 0.04;
        } else if (agent.id === 'quality') {
          workRightArmX = -Math.PI / 2.1 + Math.sin(t * 2.4) * 0.05;
          workLeftArmX = -Math.PI / 2.6 + Math.sin(t * 5.2) * 0.1;
          workHeadYaw = Math.sin(t * 3.0) * 0.18;
          workHeadRoll = Math.sin(t * 2.0) * 0.08;
        } else if (agent.id === 'stats') {
          workLeftArmX = -Math.PI / 2.5;
          workLeftArmZ = -0.1 + Math.sin(t * 3.6) * 0.18;
          workRightArmX = -Math.PI / 2.4 + Math.cos(t * 4.0) * 0.09;
          workRightArmZ = 0.08 + Math.sin(t * 3.6) * 0.14;
          workHeadYaw = Math.sin(t * 2.4) * 0.16;
        } else if (agent.id === 'summary') {
          const stackWave = Math.sin(t * 4.2);
          workLeftArmX = -Math.PI / 2.45 + stackWave * 0.14;
          workRightArmX = -Math.PI / 2.45 + stackWave * 0.14;
          workLeftArmZ = 0.1 * stackWave;
          workRightArmZ = -0.1 * stackWave;
          workHeadPitch = 0.1 + Math.abs(stackWave) * 0.06;
        }
      }

      const idleArmSwing = isMoving
        ? walkSwing * 0.85
        : Math.sin(this.elapsedSec * 1.4 + i) * 0.04;
      const carryLeftX = isCarryingToTable ? -0.82 : -idleArmSwing;
      const carryRightX = isCarryingToTable ? -0.82 : idleArmSwing;
      const carryLeftZ = isCarryingToTable ? -0.16 : 0;
      const carryRightZ = isCarryingToTable ? 0.16 : 0;

      station.leftArm.rotation.x = THREE.MathUtils.lerp(carryLeftX, workLeftArmX, s);
      station.rightArm.rotation.x = THREE.MathUtils.lerp(carryRightX, workRightArmX, s);
      station.leftArm.rotation.z = THREE.MathUtils.lerp(carryLeftZ, workLeftArmZ, s);
      station.rightArm.rotation.z = THREE.MathUtils.lerp(carryRightZ, workRightArmZ, s);

      const idleHeadYaw =
        agent.idleLookYawOffset + Math.sin(this.elapsedSec * 1.1 + i * 1.7) * 0.08;
      const idleHeadPitch = isMoving ? 0.02 : Math.sin(this.elapsedSec * 1.5 + i) * 0.03;

      station.headGroup.rotation.y = THREE.MathUtils.lerp(idleHeadYaw, workHeadYaw, s);
      station.headGroup.rotation.x = THREE.MathUtils.lerp(idleHeadPitch, workHeadPitch, s);
      station.headGroup.rotation.z = THREE.MathUtils.lerp(0, workHeadRoll, s);
    }
  }

  private updateAtmosphereAndStationLights(activeStage: WorkerId | null, delta: number): void {
    const isEvening = this.lightingMode === 'evening';
    const targetBg = isEvening ? EVENING_BG : DAYLIGHT_BG;
    _bgColor.lerp(targetBg, 1 - Math.exp(-4.5 * delta));

    (this.scene.background as THREE.Color).copy(_bgColor);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(_bgColor);
    }

    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      isEvening ? 0.36 : 0.95,
      4.5,
      delta
    );
    this.keyLight.intensity = THREE.MathUtils.damp(
      this.keyLight.intensity,
      isEvening ? 0.45 : 1.65,
      4.5,
      delta
    );
    this.fillLight.intensity = THREE.MathUtils.damp(
      this.fillLight.intensity,
      isEvening ? 0.2 : 0.45,
      4.5,
      delta
    );
    this.scene.environmentIntensity = THREE.MathUtils.damp(
      this.scene.environmentIntensity,
      isEvening ? 0.34 : 0.96,
      4.5,
      delta
    );

    const targetWindowColor = isEvening ? EVENING_WINDOW_EMISSIVE : DAYLIGHT_WINDOW_EMISSIVE;
    this.diorama.windowGlassMaterial.emissive.lerp(targetWindowColor, 1 - Math.exp(-4.5 * delta));
    this.diorama.windowGlassMaterial.emissiveIntensity = THREE.MathUtils.damp(
      this.diorama.windowGlassMaterial.emissiveIntensity,
      isEvening ? 0.2 : 0.42,
      4.5,
      delta
    );

    this.diorama.floorShadeMaterial.emissiveIntensity = THREE.MathUtils.damp(
      this.diorama.floorShadeMaterial.emissiveIntensity,
      isEvening ? 1.15 : 0.38,
      4.5,
      delta
    );
    this.diorama.floorLampLight.intensity = THREE.MathUtils.damp(
      this.diorama.floorLampLight.intensity,
      isEvening ? 2.25 : 0.15,
      4.5,
      delta
    );

    let highlightedStationId: WorkerId | null = null;
    if (this.officePhase === 'WORKING' && activeStage) {
      highlightedStationId = activeStage;
    } else if (this.selectedWorkerId) {
      highlightedStationId = this.selectedWorkerId;
    }

    if (this.officePhase === 'COMBINING') {
      this.diorama.activeDeskLight.position.lerp(this.diorama.centerTableLightPos, 0.25);
    } else if (highlightedStationId) {
      const targetStation = this.diorama.stations[highlightedStationId];
      this.diorama.activeDeskLight.position.lerp(targetStation.lampLightWorldPos, 0.25);
    }

    const targetActiveLightIntensity =
      this.officePhase === 'COMBINING'
        ? isEvening
          ? 2.4
          : 1.45
        : highlightedStationId
          ? isEvening
            ? 2.35
            : 1.45
          : 0;
    this.diorama.activeDeskLight.intensity = THREE.MathUtils.damp(
      this.diorama.activeDeskLight.intensity,
      targetActiveLightIntensity,
      6,
      delta
    );

    for (const id of STAGE_ORDER) {
      const station = this.diorama.stations[id];
      const isStageActive =
        this.officePhase === 'WORKING' &&
        id === activeStage &&
        this.stageSubPhase === 'DESK_WORK';
      const isSelected = id === this.selectedWorkerId;
      const isHovered = id === this.hoveredWorkerId;

      const targetEmissive = isStageActive
        ? 0.56
        : isSelected
          ? 0.42
          : isEvening
            ? 0.28
            : 0.16;
      station.screenMaterial.emissiveIntensity = THREE.MathUtils.damp(
        station.screenMaterial.emissiveIntensity,
        targetEmissive,
        6,
        delta
      );

      const targetBulb = isStageActive
        ? 1.35
        : isSelected
          ? 0.95
          : isEvening
            ? 0.58
            : 0.22;
      station.lampBulbMaterial.emissiveIntensity = THREE.MathUtils.damp(
        station.lampBulbMaterial.emissiveIntensity,
        targetBulb,
        6,
        delta
      );

      const targetPoolOpacity = isStageActive
        ? isEvening
          ? 0.34
          : 0.24
        : isSelected
          ? 0.18
          : isEvening
            ? 0.12
            : 0.04;
      station.deskGlowPoolMaterial.opacity = THREE.MathUtils.damp(
        station.deskGlowPoolMaterial.opacity,
        targetPoolOpacity,
        6,
        delta
      );

      const ringMat = station.accentRing.material as THREE.MeshBasicMaterial;
      const targetRingOpacity = isSelected
        ? 0.58
        : isStageActive
          ? 0.46
          : isHovered
            ? 0.3
            : 0.1;
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, targetRingOpacity, 7, delta);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      let polls = 0;
      const poll = () => {
        if (this.disposed) return;
        polls += 1;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && polls < 20) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 175);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 175);
    }
  }

  private stepWorkingPhase(delta: number): WorkerId {
    const activeId = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, this.activeStageIdx)];

    // 1. Move agents according to their role in the relay
    for (let i = 0; i < this.agents.length; i++) {
      const agent = this.agents[i];
      if (i < this.activeStageIdx) {
        // Finished workers return to relaxed roaming around the open aisles
        stepSingleAgentIdleRoam(agent, this.agents, i, delta, this.seedCounter);
      } else if (i === this.activeStageIdx) {
        if (this.stageSubPhase === 'DESK_WORK') {
          stepSingleAgentAtDesk(agent, delta);
        } else if (this.isPlaying) {
          const substeps = this.speedMultiplier === 2 ? 2 : 1;
          const stepDt = (delta * (this.speedMultiplier === 2 ? 1.45 : 1)) / substeps;
          let arrivedAtTable = false;
          for (let k = 0; k < substeps; k++) {
            arrivedAtTable = stepAgentDeliverToTable(agent, this.agents, i, stepDt);
            if (arrivedAtTable) break;
          }
          if (arrivedAtTable) {
            this.placePauseSec += delta * this.speedMultiplier;
          }
        }
      } else {
        // Queued workers stay seated cleanly at their U-formation desk
        stepSingleAgentAtDesk(agent, delta);
      }
    }

    // 2. Sync already-delivered packets resting on their Center Table slots
    for (const id of STAGE_ORDER) {
      const st = this.diorama.stations[id];
      if (this.packetDelivered[id]) {
        st.packetMesh.visible = true;
        st.packetMesh.position.copy(st.tableSlotPos);
        st.packetMesh.rotation.set(0, 0, 0);
        st.packetMesh.scale.setScalar(1);
      } else if (id !== activeId) {
        st.packetMesh.visible = false;
      }
    }

    // 3. Handle current active worker's DESK_WORK -> DELIVERING -> slot placement
    const activeAgent = this.agents[this.activeStageIdx];
    const activeStation = this.diorama.stations[activeId];

    if (this.stageSubPhase === 'DESK_WORK') {
      activeStation.packetMesh.visible = false;
      if (this.isPlaying) {
        this.stageTimerSec += delta * this.speedMultiplier;
      }
      if (this.stageTimerSec >= DESK_WORK_DURATION_SEC) {
        this.stageSubPhase = 'DELIVERING';
        this.placePauseSec = 0;
        activeAgent.arrivedAtDesk = false;
      }
    } else {
      // DELIVERING: worker carries their packet from desk to Center Table
      activeStation.packetMesh.visible = true;
      const carryX = activeAgent.x + Math.sin(activeAgent.yaw) * 0.34;
      const carryY = 0.78 + Math.abs(Math.sin(activeAgent.walkCycle)) * 0.02;
      const carryZ = activeAgent.z + Math.cos(activeAgent.yaw) * 0.34;

      if (this.placePauseSec <= 0) {
        activeStation.packetMesh.position.set(carryX, carryY, carryZ);
        activeStation.packetMesh.rotation.set(0, activeAgent.yaw, 0);
      } else {
        const p = Math.min(1, this.placePauseSec / PLACE_PAUSE_DURATION_SEC);
        const smoothP = p * p * (3 - 2 * p);
        _packetPos.set(carryX, carryY, carryZ).lerp(activeStation.tableSlotPos, smoothP);
        _packetPos.y += Math.sin(smoothP * Math.PI) * 0.1;
        activeStation.packetMesh.position.copy(_packetPos);
        activeStation.packetMesh.rotation.set(0, activeAgent.yaw * (1 - smoothP), 0);
      }

      if (this.placePauseSec >= PLACE_PAUSE_DURATION_SEC) {
        this.packetDelivered[activeId] = true;
        activeStation.packetMesh.position.copy(activeStation.tableSlotPos);
        activeStation.packetMesh.rotation.set(0, 0, 0);
        activeAgent.arrivedAtDesk = false;
        activeAgent.pauseTimer = 0.35;

        this.activeStageIdx += 1;
        if (this.activeStageIdx < STAGE_ORDER.length) {
          this.stageSubPhase = 'DESK_WORK';
          this.stageTimerSec = 0;
          this.placePauseSec = 0;
          const nextId = STAGE_ORDER[this.activeStageIdx];
          this.lastStageId = nextId;
          this.callbacks.onActiveStageChange(nextId);
          return nextId;
        } else {
          this.officePhase = 'COMBINING';
          this.combineProgress = 0;
          this.callbacks.onPhaseChange('COMBINING');
          return activeId;
        }
      }
    }

    return activeId;
  }

  private stepCombiningPhase(delta: number): void {
    // Workers stroll gently while the 4 delivered packets merge at the Center Table
    stepWorkerLocomotion(this.agents, 'IDLE_ROAM', delta, this.seedCounter);

    if (this.isPlaying) {
      this.combineProgress = Math.min(
        1,
        this.combineProgress + (delta * this.speedMultiplier) / COMBINE_DURATION_SEC
      );
    }

    const mergeSplit = 0.72;
    if (this.combineProgress < mergeSplit) {
      const rawU = this.combineProgress / mergeSplit;
      const u = rawU * rawU * (3 - 2 * rawU);
      const mergeTarget = this.diorama.centerTablePos;

      for (const id of STAGE_ORDER) {
        const st = this.diorama.stations[id];
        st.packetMesh.visible = true;
        _packetPos.copy(st.tableSlotPos).lerp(mergeTarget, u);
        _packetPos.y += Math.sin(u * Math.PI) * 0.22;
        st.packetMesh.position.copy(_packetPos);
        st.packetMesh.rotation.set(0, u * Math.PI * 0.85, 0);
        st.packetMesh.scale.setScalar(1 - u * 0.42);
      }

      this.diorama.combineGlowMaterial.opacity = Math.sin(rawU * Math.PI * 0.85) * 0.56;
      this.diorama.combineGlowRing.scale.setScalar(0.85 + Math.sin(rawU * Math.PI) * 0.32);
      this.diorama.finalReportGroup.visible = false;
    } else {
      for (const id of STAGE_ORDER) {
        this.diorama.stations[id].packetMesh.visible = false;
      }

      const rawR = (this.combineProgress - mergeSplit) / (1 - mergeSplit);
      const easeOut = 1 - Math.pow(1 - rawR, 3);

      this.diorama.finalReportGroup.visible = true;
      this.diorama.finalReportGroup.position.set(
        this.diorama.centerTablePos.x,
        this.diorama.centerTablePos.y + (1 - easeOut) * 0.14,
        this.diorama.centerTablePos.z
      );
      this.diorama.finalReportGroup.scale.setScalar(0.35 + 0.65 * easeOut);

      this.diorama.combineGlowMaterial.opacity = (1 - easeOut) * 0.46;
      this.diorama.combineGlowRing.scale.setScalar(1 + easeOut * 0.25);
    }

    if (this.combineProgress >= 1) {
      this.diorama.combineGlowMaterial.opacity = 0;
      this.diorama.finalReportGroup.visible = true;
      this.diorama.finalReportGroup.position.copy(this.diorama.centerTablePos);
      this.diorama.finalReportGroup.scale.setScalar(1);

      this.officePhase = 'COMPLETED_IDLE';
      this.isPlaying = false;
      this.callbacks.onPhaseChange('COMPLETED_IDLE');
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const delta = Math.min(0.08, Math.max(0.001, (nowMs - this.lastTimeMs) / 1000));
    this.lastTimeMs = nowMs;
    this.elapsedSec += delta;

    let activeStage: WorkerId = this.lastStageId;

    if (this.officePhase === 'IDLE_ROAM') {
      stepWorkerLocomotion(this.agents, 'IDLE_ROAM', delta, this.seedCounter);
      this.clearTablePackets();
    } else if (this.officePhase === 'COMPLETED_IDLE') {
      stepWorkerLocomotion(this.agents, 'IDLE_ROAM', delta, this.seedCounter);
      this.diorama.combineGlowMaterial.opacity = 0;
      this.diorama.finalReportGroup.visible = true;
    } else if (this.officePhase === 'RUSH_TO_DESK') {
      const substeps = this.speedMultiplier === 2 ? 2 : 1;
      const rushDt = (delta * (this.speedMultiplier === 2 ? 1.45 : 1)) / substeps;
      let allArrivedAtDesk = false;
      for (let k = 0; k < substeps; k++) {
        allArrivedAtDesk = stepWorkerLocomotion(
          this.agents,
          'RUSH_TO_DESK',
          rushDt,
          this.seedCounter
        ).allArrivedAtDesk;
        if (allArrivedAtDesk) break;
      }

      const allSeated = allArrivedAtDesk && this.agents.every((a) => a.seatedBlend >= 0.88);
      if (allSeated) {
        this.officePhase = 'WORKING';
        this.activeStageIdx = 0;
        this.stageSubPhase = 'DESK_WORK';
        this.stageTimerSec = 0;
        this.placePauseSec = 0;
        this.lastStageId = 'parser';
        activeStage = 'parser';
        this.callbacks.onPhaseChange('WORKING');
        this.callbacks.onActiveStageChange('parser');
      }
    } else if (this.officePhase === 'WORKING') {
      activeStage = this.stepWorkingPhase(delta);
    } else if (this.officePhase === 'COMBINING') {
      this.stepCombiningPhase(delta);
    }

    this.emitWorkerStatesIfChanged(activeStage);
    this.syncAgentsToMeshes(this.officePhase === 'WORKING' ? activeStage : null);
    this.updateAtmosphereAndStationLights(
      this.officePhase === 'WORKING' ? activeStage : null,
      delta
    );

    if (this.cameraTransitionActive) {
      const lambda = 5.5;
      _scratchPos.set(
        THREE.MathUtils.damp(this.camera.position.x, this.desiredCamPos.x, lambda, delta),
        THREE.MathUtils.damp(this.camera.position.y, this.desiredCamPos.y, lambda, delta),
        THREE.MathUtils.damp(this.camera.position.z, this.desiredCamPos.z, lambda, delta)
      );
      _scratchTarget.set(
        THREE.MathUtils.damp(this.controls.target.x, this.desiredTargetPos.x, lambda, delta),
        THREE.MathUtils.damp(this.controls.target.y, this.desiredTargetPos.y, lambda, delta),
        THREE.MathUtils.damp(this.controls.target.z, this.desiredTargetPos.z, lambda, delta)
      );
      this.camera.position.copy(_scratchPos);
      this.controls.target.copy(_scratchTarget);

      if (
        this.camera.position.distanceTo(this.desiredCamPos) < 0.025 &&
        this.controls.target.distanceTo(this.desiredTargetPos) < 0.025
      ) {
        this.camera.position.copy(this.desiredCamPos);
        this.controls.target.copy(this.desiredTargetPos);
        this.cameraTransitionActive = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.removeEventListener('start', this.handleOrbitStart);
    this.controls.removeEventListener('change', this.clampPanTarget);
    this.controls.dispose();

    this.diorama.dispose();
    this.textures.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
