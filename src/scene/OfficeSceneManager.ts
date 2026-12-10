import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  LeaderLiveState,
  OfficeEntityId,
  OfficePhase,
  OfficeViewMode,
  PptPhase,
  PptWorkerId,
  WorkerId,
  WorkerLiveState
} from '../utils/csvProfiler';
import { buildOfficeDiorama, FLOOR2_Y, OfficeDiorama } from './officeModels';
import { createOfficeTextures, OfficeTextureSet } from './officeTextures';
import {
  createInitialAgents,
  createInitialFloor2Agents,
  FLOOR2_SPACE,
  lerpAngle,
  stepAgentDeliverToTable,
  stepSingleAgentAtDesk,
  stepSingleAgentIdleRoam,
  stepWorkerLocomotion,
  WorkerLocomotionAgent
} from './workerLocomotion';

export type LightingMode = 'daylight' | 'evening';
export type SimulationSpeed = 1 | 2;

export interface SceneCallbacks {
  onSelectWorker: (entityId: OfficeEntityId | null) => void;
  onHoverWorker: (entityId: OfficeEntityId | null) => void;
  onActiveStageChange: (workerId: WorkerId) => void;
  onPhaseChange: (phase: OfficePhase) => void;
  onWorkerStatesChange: (states: Record<WorkerId, WorkerLiveState>) => void;
  onLeaderStateChange: (state: LeaderLiveState) => void;
  onDeliveredChange: (delivered: Record<WorkerId, boolean>) => void;
  onPptPhaseChange: (phase: PptPhase) => void;
  onPptActiveStageChange: (workerId: PptWorkerId) => void;
  onPptWorkerStatesChange: (states: Record<PptWorkerId, WorkerLiveState>) => void;
  onPptDeliveredChange: (delivered: Record<PptWorkerId, boolean>) => void;
  onContextLost: (lost: boolean) => void;
}

const STAGE_ORDER: WorkerId[] = ['parser', 'quality', 'stats', 'summary'];
const PPT_STAGE_ORDER: PptWorkerId[] = ['architect', 'designer', 'crafter'];

const OVERVIEW_CAMERA_POS = new THREE.Vector3(2.2, 10.9, 18.8);
const OVERVIEW_TARGET_POS = new THREE.Vector3(-0.25, 1.55, 0.0);
const FLOOR1_CAMERA_POS = new THREE.Vector3(1.1, 4.75, 14.1);
const FLOOR1_TARGET_POS = new THREE.Vector3(-0.45, 0.85, -0.35);
const FLOOR2_CAMERA_POS = new THREE.Vector3(1.2, FLOOR2_Y + 6.5, 12.1);
const FLOOR2_TARGET_POS = new THREE.Vector3(-0.95, FLOOR2_Y + 0.85, -0.35);

const DAYLIGHT_BG = new THREE.Color(0xeae1d4);
const EVENING_BG = new THREE.Color(0x2f2a27);
const DAYLIGHT_WINDOW_EMISSIVE = new THREE.Color(0xffe4b8);
const EVENING_WINDOW_EMISSIVE = new THREE.Color(0x56647a);

// Reusable scratch vectors to ensure zero GC inside tick()
const _scratchPos = new THREE.Vector3();
const _scratchTarget = new THREE.Vector3();
const _packetPos = new THREE.Vector3();
const _transferMidPos = new THREE.Vector3(3.45, FLOOR2_Y + 0.55, 1.85);
const _pointerNdc = new THREE.Vector2();
const _bgColor = new THREE.Color(0xeae1d4);

const DELEGATION_DURATION_SEC = 1.65;
const DESK_WORK_DURATION_SEC = 1.55;
const PLACE_PAUSE_DURATION_SEC = 0.28;
const COMBINE_DURATION_SEC = 2.1;
const TRANSFER_DURATION_SEC = 1.35;
const PPT_DELEGATION_DURATION_SEC = 0.95;
const PPT_DESK_WORK_DURATION_SEC = 1.4;
const PPT_COMBINE_DURATION_SEC = 1.95;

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

  private agents: Array<WorkerLocomotionAgent<WorkerId>>;
  private pptAgents: Array<WorkerLocomotionAgent<PptWorkerId>>;
  private seedCounter = { value: 1 };
  private pptSeedCounter = { value: 11 };

  private leaderActor = {
    x: 8.23,
    z: -1.88,
    yaw: -0.32,
    seatedBlend: 1,
    walkCycle: 0,
    isMoving: false
  };

  private frameId = 0;
  private disposed = false;
  private officePhase: OfficePhase = 'IDLE_ROAM';
  private pptPhase: PptPhase = 'IDLE_ROAM';
  private activeViewMode: OfficeViewMode = 'overview';
  private lightingMode: LightingMode = 'daylight';
  private speedMultiplier: SimulationSpeed = 1;
  private isPlaying = true;

  private delegationTimerSec = 0;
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

  // Floor 2 Creative PPT Studio State
  private transferProgress = 0;
  private pptDelegationTimerSec = 0;
  private pptStageIdx = 0;
  private pptSubPhase: 'DESK_WORK' | 'DELIVERING' = 'DESK_WORK';
  private pptStageTimerSec = 0;
  private pptPlacePauseSec = 0;
  private pptDelivered: Record<PptWorkerId, boolean> = {
    architect: false,
    designer: false,
    crafter: false
  };
  private pptCombineProgress = 0;
  private lastPptStageId: PptWorkerId = 'architect';
  private lastPptStatesSignature = '';
  private lastPptDeliveredSignature = '';

  private lastStageId: WorkerId = 'parser';
  private selectedEntityId: WorkerId | PptWorkerId | null = null;
  private isLeaderFocused = false;
  private hoveredEntityId: OfficeEntityId | null = null;
  private floor2GhostAlpha = 1;
  private floor2TargetAlpha = 1;

  private lastTimeMs = 0;
  private elapsedSec = 0;
  private lastRaycastMs = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private lastStatesSignature = '';
  private lastLeaderState: LeaderLiveState | null = null;
  private lastDeliveredSignature = '';

  // Smooth camera transition targets
  private cameraTransitionActive = false;
  private desiredCamPos = OVERVIEW_CAMERA_POS.clone();
  private desiredTargetPos = OVERVIEW_TARGET_POS.clone();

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
    this.scene.fog = new THREE.Fog(0xeae1d4, 28, 58);

    // Procedural Studio Environment (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.camera.position.copy(OVERVIEW_CAMERA_POS);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(OVERVIEW_TARGET_POS);
    this.controls.enableDamping = !isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 3.8;
    this.controls.maxDistance = 28.5;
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

    this.leaderActor.x = this.diorama.leader.seatWorldPos.x;
    this.leaderActor.z = this.diorama.leader.seatWorldPos.z;
    this.leaderActor.yaw = this.diorama.leader.deskFacingYaw;
    this.leaderActor.seatedBlend = 1;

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

    this.pptAgents = createInitialFloor2Agents(
      PPT_STAGE_ORDER.map((id) => {
        const st = this.diorama.floor2Stations[id];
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
    this.syncPptAgentsToMeshes(null);
    this.syncLeaderMesh(null);

    this.raycaster = new THREE.Raycaster();
    this.raycaster.layers.set(1);

    if (!isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitWorkerStatesIfChanged('parser');
    this.emitPptStatesIfChanged('architect');
    this.emitLeaderAndDeliveredIfChanged();
    this.lastTimeMs = performance.now();
    this.tick();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xe4eff9, 0xd4b693, 0.95);
    this.hemiLight.position.set(0, 12, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d9, 1.65);
    this.keyLight.position.set(8.5, 11.5, 7.0);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 34;
    const d = 14;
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
    this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -4.6, 8.8);
    this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0.3, 4.4);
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

  private pickInteractiveEntity(): OfficeEntityId | null {
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.diorama.interactiveProxies, false);
    const allowFloor2 = this.floor2GhostAlpha >= 0.45;
    for (const hit of hits) {
      if (!allowFloor2 && this.diorama.floor2Proxies.includes(hit.object as THREE.Mesh)) {
        continue;
      }
      const entityId = hit.object.userData.workerId as OfficeEntityId | undefined;
      if (entityId) return entityId;
    }
    return null;
  }

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  private handlePointerUp = (event: PointerEvent): void => {
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    this.updatePointerNdc(event);
    const entityId = this.pickInteractiveEntity();
    if (entityId) {
      this.callbacks.onSelectWorker(entityId);
    }
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastRaycastMs < 60) return;
    this.lastRaycastMs = now;

    this.updatePointerNdc(event);
    const nextHover = this.pickInteractiveEntity();

    if (nextHover !== this.hoveredEntityId) {
      this.hoveredEntityId = nextHover;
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
    this.diorama.leader.delegationPulseMaterial.opacity = 0;
    this.diorama.leader.delegationPulseRing.scale.setScalar(1);
    this.diorama.finalReportGroup.visible = false;
    this.diorama.finalReportGroup.scale.setScalar(1);
    this.diorama.finalReportGroup.position.copy(this.diorama.centerTablePos);
  }

  private clearStudioPackets(): void {
    for (const id of PPT_STAGE_ORDER) {
      this.pptDelivered[id] = false;
      const pkt = this.diorama.floor2Stations[id].packetMesh;
      pkt.visible = false;
      pkt.rotation.set(0, 0, 0);
      pkt.scale.setScalar(1);
    }
    this.diorama.crossFloorTransferPacket.visible = false;
    this.diorama.studioCombineGlowMaterial.opacity = 0;
    this.diorama.studioCombineGlowRing.scale.setScalar(1);
    this.diorama.finalDeckGroup.visible = false;
    this.diorama.finalDeckGroup.scale.setScalar(1);
    this.diorama.finalDeckGroup.position.copy(this.diorama.studioTablePos);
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
    this.delegationTimerSec = 0;
    this.activeStageIdx = 0;
    this.stageSubPhase = 'DESK_WORK';
    this.stageTimerSec = 0;
    this.placePauseSec = 0;
    this.combineProgress = 0;
    this.lastStageId = 'parser';
    this.isPlaying = true;
    this.officePhase = 'DELEGATING';
    this.clearTablePackets();
    for (const agent of this.agents) {
      agent.arrivedAtDesk = false;
      agent.pauseTimer = 0;
    }
    this.callbacks.onPhaseChange('DELEGATING');
    this.callbacks.onActiveStageChange('parser');
    this.emitWorkerStatesIfChanged('parser');
    this.emitLeaderAndDeliveredIfChanged();
  }

  public startPptJob(options?: { fromProfiling?: boolean }): void {
    const fromProfiling = Boolean(options?.fromProfiling);
    this.transferProgress = 0;
    this.pptDelegationTimerSec = 0;
    this.pptStageIdx = 0;
    this.pptSubPhase = 'DESK_WORK';
    this.pptStageTimerSec = 0;
    this.pptPlacePauseSec = 0;
    this.pptCombineProgress = 0;
    this.lastPptStageId = 'architect';
    this.isPlaying = true;
    this.clearStudioPackets();

    for (const agent of this.pptAgents) {
      agent.arrivedAtDesk = false;
      agent.pauseTimer = 0;
    }

    const initialPhase: PptPhase = fromProfiling ? 'RECEIVING_TRANSFER' : 'DELEGATING';
    this.pptPhase = initialPhase;
    this.callbacks.onPptPhaseChange(initialPhase);
    this.callbacks.onPptActiveStageChange('architect');
    this.emitPptStatesIfChanged('architect');
    this.emitPptDeliveredIfChanged();
  }

  public resetToIdle(): void {
    this.delegationTimerSec = 0;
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
    this.emitLeaderAndDeliveredIfChanged();
  }

  public resetPptToIdle(): void {
    this.transferProgress = 0;
    this.pptDelegationTimerSec = 0;
    this.pptStageIdx = 0;
    this.pptSubPhase = 'DESK_WORK';
    this.pptStageTimerSec = 0;
    this.pptPlacePauseSec = 0;
    this.pptCombineProgress = 0;
    this.lastPptStageId = 'architect';
    this.pptPhase = 'IDLE_ROAM';
    this.clearStudioPackets();
    for (const agent of this.pptAgents) {
      agent.arrivedAtDesk = false;
      agent.pauseTimer = 0.25;
    }
    this.callbacks.onPptPhaseChange('IDLE_ROAM');
    this.callbacks.onPptActiveStageChange('architect');
    this.emitPptStatesIfChanged('architect');
    this.emitPptDeliveredIfChanged();
  }

  public focusView(view: OfficeViewMode): void {
    this.activeViewMode = view;
    this.selectedEntityId = null;
    this.isLeaderFocused = view === 'leader';

    if (view === 'leader') {
      this.floor2TargetAlpha = 0.06;
      this.desiredCamPos.copy(this.diorama.leader.focusCameraPos);
      this.desiredTargetPos.copy(this.diorama.leader.focusTargetPos);
    } else if (view === 'floor1') {
      this.floor2TargetAlpha = 0.06;
      this.desiredCamPos.copy(FLOOR1_CAMERA_POS);
      this.desiredTargetPos.copy(FLOOR1_TARGET_POS);
    } else if (view === 'floor2') {
      this.floor2TargetAlpha = 1.0;
      this.desiredCamPos.copy(FLOOR2_CAMERA_POS);
      this.desiredTargetPos.copy(FLOOR2_TARGET_POS);
    } else {
      this.floor2TargetAlpha = 1.0;
      this.desiredCamPos.copy(OVERVIEW_CAMERA_POS);
      this.desiredTargetPos.copy(OVERVIEW_TARGET_POS);
    }
    this.cameraTransitionActive = true;
  }

  public focusLeaderOffice(): void {
    this.focusView('leader');
  }

  public focusWorker(workerId: WorkerId | PptWorkerId | null): void {
    this.isLeaderFocused = false;
    this.selectedEntityId = workerId;

    if (!workerId) {
      this.focusView(this.activeViewMode);
      return;
    }

    const isFloor2 =
      workerId === 'architect' || workerId === 'designer' || workerId === 'crafter';

    if (isFloor2) {
      this.activeViewMode = 'floor2';
      this.floor2TargetAlpha = 1.0;
      const station = this.diorama.floor2Stations[workerId];
      const agent = this.pptAgents.find((a) => a.id === workerId);
      const isSeatedOrHeadingToDesk =
        agent && (agent.arrivedAtDesk || agent.seatedBlend > 0.35);
      if (isSeatedOrHeadingToDesk) {
        this.desiredCamPos.copy(station.focusCameraPos);
        this.desiredTargetPos.copy(station.focusTargetPos);
      } else if (agent) {
        const camOffsetX = agent.x < 0 ? 2.3 : -2.3;
        this.desiredTargetPos.set(agent.x, FLOOR2_Y + 0.78, agent.z);
        this.desiredCamPos.set(
          THREE.MathUtils.clamp(agent.x + camOffsetX, -4.6, 5.2),
          FLOOR2_Y + 2.65,
          THREE.MathUtils.clamp(agent.z + 2.9, -1.8, 6.2)
        );
      }
    } else {
      this.activeViewMode = 'overview';
      this.floor2TargetAlpha = 1.0;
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
          2.05,
          THREE.MathUtils.clamp(agent.z + 2.85, -1.35, 6.2)
        );
      }
    }
    this.cameraTransitionActive = true;
  }

  public resetCamera(): void {
    this.focusView(this.activeViewMode);
  }

  private emitWorkerStatesIfChanged(activeStage: WorkerId): void {
    const nextStates = {} as Record<WorkerId, WorkerLiveState>;

    for (let i = 0; i < STAGE_ORDER.length; i++) {
      const id = STAGE_ORDER[i];
      const agent = this.agents[i];
      if (this.officePhase === 'IDLE_ROAM' || this.officePhase === 'DELEGATING') {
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

  private emitPptStatesIfChanged(activeStage: PptWorkerId): void {
    const nextStates = {} as Record<PptWorkerId, WorkerLiveState>;

    for (let i = 0; i < PPT_STAGE_ORDER.length; i++) {
      const id = PPT_STAGE_ORDER[i];
      const agent = this.pptAgents[i];
      if (
        this.pptPhase === 'IDLE_ROAM' ||
        this.pptPhase === 'RECEIVING_TRANSFER' ||
        this.pptPhase === 'DELEGATING'
      ) {
        nextStates[id] = 'IDLE_ROAM';
      } else if (this.pptPhase === 'RUSH_TO_DESK') {
        nextStates[id] = agent.arrivedAtDesk ? 'WAITING_TEAM' : 'RUSH_TO_DESK';
      } else if (this.pptPhase === 'COMBINING' || this.pptPhase === 'COMPLETED_IDLE') {
        nextStates[id] = 'DONE';
      } else {
        if (i < this.pptStageIdx) {
          nextStates[id] = 'DONE';
        } else if (i === this.pptStageIdx) {
          nextStates[id] =
            this.pptSubPhase === 'DELIVERING' ? 'DELIVERING' : 'ACTIVE_WORKING';
        } else {
          nextStates[id] = 'QUEUED';
        }
      }
    }

    const sig = PPT_STAGE_ORDER.map((id) => `${id}:${nextStates[id]}:${activeStage}`).join('|');
    if (sig !== this.lastPptStatesSignature) {
      this.lastPptStatesSignature = sig;
      this.callbacks.onPptWorkerStatesChange(nextStates);
    }
  }

  private emitPptDeliveredIfChanged(): void {
    const delivSig = PPT_STAGE_ORDER.map((id) => (this.pptDelivered[id] ? '1' : '0')).join('');
    if (delivSig !== this.lastPptDeliveredSignature) {
      this.lastPptDeliveredSignature = delivSig;
      this.callbacks.onPptDeliveredChange({ ...this.pptDelivered });
    }
  }

  private emitLeaderAndDeliveredIfChanged(): void {
    let leaderState: LeaderLiveState = 'IDLE_STANDBY';
    if (this.officePhase === 'DELEGATING' || this.pptPhase === 'RECEIVING_TRANSFER') {
      leaderState = 'DELEGATING';
    } else if (this.officePhase === 'RUSH_TO_DESK' || this.officePhase === 'WORKING') {
      leaderState = 'SUPERVISING';
    } else if (this.officePhase === 'COMBINING') {
      leaderState = 'COMBINING';
    } else if (this.officePhase === 'COMPLETED_IDLE') {
      leaderState = 'COMPLETED';
    }

    if (leaderState !== this.lastLeaderState) {
      this.lastLeaderState = leaderState;
      this.callbacks.onLeaderStateChange(leaderState);
    }

    const delivSig = STAGE_ORDER.map((id) => (this.packetDelivered[id] ? '1' : '0')).join('');
    if (delivSig !== this.lastDeliveredSignature) {
      this.lastDeliveredSignature = delivSig;
      this.callbacks.onDeliveredChange({ ...this.packetDelivered });
    }
  }

  private stepLeaderActor(delta: number): void {
    const leader = this.diorama.leader;
    const isDelegating = this.officePhase === 'DELEGATING';

    const targetX = isDelegating ? leader.delegateStandPos.x : leader.seatWorldPos.x;
    const targetZ = isDelegating ? leader.delegateStandPos.z : leader.seatWorldPos.z;
    const targetYaw = isDelegating ? leader.delegateFacingYaw : leader.deskFacingYaw;

    const dx = targetX - this.leaderActor.x;
    const dz = targetZ - this.leaderActor.z;
    const dist = Math.hypot(dx, dz);

    if (isDelegating) {
      this.leaderActor.seatedBlend = Math.max(0, this.leaderActor.seatedBlend - delta * 6.0);
      if (this.leaderActor.seatedBlend < 0.25 && dist > 0.04) {
        const step = Math.min(dist, delta * 2.1);
        this.leaderActor.x += (dx / dist) * step;
        this.leaderActor.z += (dz / dist) * step;
        this.leaderActor.walkCycle += delta * 9.5;
        this.leaderActor.isMoving = true;
        this.leaderActor.yaw = lerpAngle(
          this.leaderActor.yaw,
          Math.atan2(dx, dz),
          1 - Math.exp(-10 * delta)
        );
      } else {
        this.leaderActor.isMoving = false;
        this.leaderActor.yaw = lerpAngle(
          this.leaderActor.yaw,
          targetYaw,
          1 - Math.exp(-10 * delta)
        );
      }
    } else {
      if (dist > 0.04) {
        this.leaderActor.seatedBlend = Math.max(0, this.leaderActor.seatedBlend - delta * 5.0);
        const step = Math.min(dist, delta * 1.85);
        this.leaderActor.x += (dx / dist) * step;
        this.leaderActor.z += (dz / dist) * step;
        this.leaderActor.walkCycle += delta * 8.5;
        this.leaderActor.isMoving = true;
        this.leaderActor.yaw = lerpAngle(
          this.leaderActor.yaw,
          Math.atan2(dx, dz),
          1 - Math.exp(-10 * delta)
        );
      } else {
        this.leaderActor.x = targetX;
        this.leaderActor.z = targetZ;
        this.leaderActor.isMoving = false;
        this.leaderActor.yaw = lerpAngle(
          this.leaderActor.yaw,
          targetYaw,
          1 - Math.exp(-9 * delta)
        );
        this.leaderActor.seatedBlend = Math.min(1, this.leaderActor.seatedBlend + delta * 4.8);
      }
    }
  }

  private syncLeaderMesh(activeStage: WorkerId | null): void {
    const leader = this.diorama.leader;
    leader.workerGroup.position.set(this.leaderActor.x, 0, this.leaderActor.z);
    leader.workerGroup.rotation.y = this.leaderActor.yaw;

    const s = this.leaderActor.seatedBlend;
    const walkSwing = this.leaderActor.isMoving
      ? Math.sin(this.leaderActor.walkCycle) * 0.38
      : 0;
    const walkBob = this.leaderActor.isMoving
      ? Math.abs(Math.sin(this.leaderActor.walkCycle)) * 0.025
      : 0;

    leader.bodyPivot.position.y = THREE.MathUtils.lerp(walkBob, -0.02, s);
    leader.leftHip.rotation.x = THREE.MathUtils.lerp(walkSwing, -Math.PI / 2, s);
    leader.rightHip.rotation.x = THREE.MathUtils.lerp(-walkSwing, -Math.PI / 2, s);
    leader.leftKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, s);
    leader.rightKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, s);

    if (leader.handheldTablet) {
      leader.handheldTablet.visible = s < 0.45 && this.officePhase === 'DELEGATING';
    }

    const t = this.elapsedSec * (this.speedMultiplier === 2 ? 1.4 : 1);

    if (this.officePhase === 'DELEGATING' && s < 0.35 && !this.leaderActor.isMoving) {
      // Confident delegation gesture facing the glass partition & main team
      leader.rightArm.rotation.x = -1.65 + Math.sin(t * 7.0) * 0.14;
      leader.rightArm.rotation.z = 0.18;
      leader.leftArm.rotation.x = -0.55 + Math.sin(t * 3.0) * 0.06;
      leader.leftArm.rotation.z = -0.1;
      leader.headGroup.rotation.y = Math.sin(t * 3.2) * 0.18;
      leader.headGroup.rotation.x = 0.04;
    } else {
      const idleSwing = this.leaderActor.isMoving
        ? walkSwing * 0.85
        : Math.sin(this.elapsedSec * 1.2) * 0.03;
      // Seated forearms & hands rest cleanly above the executive desk surface (y > 0.774)
      const deskLeftX = -1.67 + Math.sin(t * 1.8) * 0.03;
      const deskRightX = -1.67 + Math.cos(t * 1.8) * 0.03;

      leader.leftArm.rotation.x = THREE.MathUtils.lerp(-idleSwing, deskLeftX, s);
      leader.rightArm.rotation.x = THREE.MathUtils.lerp(idleSwing, deskRightX, s);
      leader.leftArm.rotation.z = THREE.MathUtils.lerp(0, -0.08, s);
      leader.rightArm.rotation.z = THREE.MathUtils.lerp(0, 0.08, s);

      // Subtle executive gaze toward active station or center table
      let lookTargetYaw = Math.sin(this.elapsedSec * 0.85) * 0.12;
      if (this.officePhase === 'WORKING' && activeStage) {
        const idx = STAGE_ORDER.indexOf(activeStage);
        lookTargetYaw = -0.15 + idx * 0.08;
      } else if (this.officePhase === 'COMBINING') {
        lookTargetYaw = 0.18;
      }
      leader.headGroup.rotation.y = THREE.MathUtils.lerp(0, lookTargetYaw, s);
      leader.headGroup.rotation.x = THREE.MathUtils.lerp(0.02, 0.05, s);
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

      station.bodyPivot.position.y = THREE.MathUtils.lerp(walkBob, -0.025, s);

      station.leftHip.rotation.x = THREE.MathUtils.lerp(walkSwing, -Math.PI / 2, s);
      station.rightHip.rotation.x = THREE.MathUtils.lerp(-walkSwing, -Math.PI / 2, s);
      station.leftKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, s);
      station.rightKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, s);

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

      let workLeftArmX = -1.67 + Math.sin(t * 2.5 + i) * 0.025;
      let workRightArmX = -1.67 + Math.cos(t * 2.5 + i) * 0.025;
      let workLeftArmZ = -0.06;
      let workRightArmZ = 0.06;
      let workHeadYaw = Math.sin(t * 1.1 + i) * 0.04;
      let workHeadPitch = 0.04;
      let workHeadRoll = 0;

      if (isStageWorkingAtDesk) {
        if (agent.id === 'parser') {
          workLeftArmX = -1.7 + Math.sin(t * 9.0) * 0.06;
          workRightArmX = -1.7 + Math.cos(t * 9.0) * 0.06;
          workHeadYaw = Math.sin(t * 2.2) * 0.22;
          workHeadPitch = 0.08 + Math.sin(t * 4.4) * 0.04;
        } else if (agent.id === 'quality') {
          workRightArmX = -1.85 + Math.sin(t * 2.4) * 0.05;
          workLeftArmX = -1.68 + Math.sin(t * 5.2) * 0.05;
          workHeadYaw = Math.sin(t * 3.0) * 0.18;
          workHeadRoll = Math.sin(t * 2.0) * 0.08;
        } else if (agent.id === 'stats') {
          workLeftArmX = -1.68;
          workLeftArmZ = -0.1 + Math.sin(t * 3.6) * 0.15;
          workRightArmX = -1.7 + Math.cos(t * 4.0) * 0.06;
          workRightArmZ = 0.08 + Math.sin(t * 3.6) * 0.12;
          workHeadYaw = Math.sin(t * 2.4) * 0.16;
        } else if (agent.id === 'summary') {
          const stackWave = Math.sin(t * 4.2);
          workLeftArmX = -1.72 + stackWave * 0.07;
          workRightArmX = -1.72 + stackWave * 0.07;
          workLeftArmZ = 0.08 * stackWave;
          workRightArmZ = -0.08 * stackWave;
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

  private syncPptAgentsToMeshes(activeStage: PptWorkerId | null): void {
    for (let i = 0; i < this.pptAgents.length; i++) {
      const agent = this.pptAgents[i];
      const station = this.diorama.floor2Stations[agent.id];

      station.workerGroup.position.set(agent.x, FLOOR2_Y, agent.z);
      station.workerGroup.rotation.y = agent.yaw;

      const s = agent.seatedBlend;
      const speedMag = Math.hypot(agent.vx, agent.vz);
      const isMoving = speedMag > 0.15 && s < 0.25;
      const strideAmp =
        this.pptPhase === 'RUSH_TO_DESK'
          ? 0.56
          : this.pptPhase === 'WORKING' &&
              i === this.pptStageIdx &&
              this.pptSubPhase === 'DELIVERING'
            ? 0.48
            : 0.38;
      const walkSwing = isMoving ? Math.sin(agent.walkCycle) * strideAmp : 0;
      const walkBob = isMoving ? Math.abs(Math.sin(agent.walkCycle)) * 0.025 : 0;

      station.bodyPivot.position.y = THREE.MathUtils.lerp(walkBob, -0.025, s);

      station.leftHip.rotation.x = THREE.MathUtils.lerp(walkSwing, -Math.PI / 2, s);
      station.rightHip.rotation.x = THREE.MathUtils.lerp(-walkSwing, -Math.PI / 2, s);
      station.leftKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, s);
      station.rightKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, s);

      const isStageWorkingAtDesk =
        this.pptPhase === 'WORKING' &&
        agent.id === activeStage &&
        this.pptSubPhase === 'DESK_WORK';
      const isCarryingToTable =
        this.pptPhase === 'WORKING' &&
        agent.id === activeStage &&
        this.pptSubPhase === 'DELIVERING' &&
        s < 0.25;

      const t = this.elapsedSec * (this.speedMultiplier === 2 ? 1.5 : 1);
      let workLeftArmX = -1.67 + Math.sin(t * 2.5 + i) * 0.025;
      let workRightArmX = -1.67 + Math.cos(t * 2.5 + i) * 0.025;
      let workLeftArmZ = -0.06;
      let workRightArmZ = 0.06;
      let workHeadYaw = Math.sin(t * 1.1 + i) * 0.04;
      let workHeadPitch = 0.04;

      if (isStageWorkingAtDesk) {
        workLeftArmX = -1.7 + Math.sin(t * 7.5 + i) * 0.06;
        workRightArmX = -1.7 + Math.cos(t * 7.5 + i) * 0.06;
        workHeadYaw = Math.sin(t * 2.5 + i) * 0.2;
        workHeadPitch = 0.08 + Math.sin(t * 4.2) * 0.04;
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
      station.headGroup.rotation.z = 0;
    }
  }

  private updateFloor2Ghosting(delta: number): void {
    this.floor2GhostAlpha = THREE.MathUtils.damp(
      this.floor2GhostAlpha,
      this.floor2TargetAlpha,
      8.5,
      delta
    );
    const alpha = this.floor2GhostAlpha;
    const isGhosted = alpha < 0.96;

    for (const handle of this.diorama.floor2FadeMaterials) {
      handle.material.transparent = isGhosted || handle.baseTransparent;
      handle.material.opacity = handle.baseOpacity * alpha;
      handle.material.depthWrite = isGhosted ? false : handle.baseDepthWrite;
    }

    for (const id of PPT_STAGE_ORDER) {
      const st = this.diorama.floor2Stations[id];
      st.workerGroup.visible = alpha > 0.28;
    }
  }

  private updateAtmosphereAndStationLights(
    activeStage: WorkerId | null,
    pptActiveStage: PptWorkerId | null,
    delta: number
  ): void {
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
    this.diorama.studioWindowGlassMaterial.emissive.lerp(targetWindowColor, 1 - Math.exp(-4.5 * delta));
    this.diorama.studioWindowGlassMaterial.emissiveIntensity =
      this.diorama.windowGlassMaterial.emissiveIntensity;

    this.diorama.floorShadeMaterial.emissiveIntensity = THREE.MathUtils.damp(
      this.diorama.floorShadeMaterial.emissiveIntensity,
      isEvening ? 1.15 : 0.38,
      4.5,
      delta
    );
    this.diorama.studioShadeMaterial.emissiveIntensity = THREE.MathUtils.damp(
      this.diorama.studioShadeMaterial.emissiveIntensity,
      isEvening ? 1.32 : 0.56,
      4.5,
      delta
    );
    const targetSconceEmissive = isEvening ? 1.25 : 0.52;
    this.diorama.studioSconceMaterials.forEach((mat) => {
      mat.emissiveIntensity = THREE.MathUtils.damp(
        mat.emissiveIntensity,
        targetSconceEmissive,
        4.5,
        delta
      );
    });
    this.diorama.floorLampLight.intensity = THREE.MathUtils.damp(
      this.diorama.floorLampLight.intensity,
      isEvening ? 2.25 : 0.15,
      4.5,
      delta
    );
    const targetLanternEmissive = isEvening ? 1.85 : 0.22;
    this.diorama.exteriorLanternMaterials.forEach((mat) => {
      mat.emissiveIntensity = THREE.MathUtils.damp(
        mat.emissiveIntensity,
        targetLanternEmissive,
        4.5,
        delta
      );
    });
    const targetLanternPool = isEvening ? 0.22 : 0.02;
    this.diorama.exteriorLanternPools.forEach((poolMat) => {
      poolMat.opacity = THREE.MathUtils.damp(poolMat.opacity, targetLanternPool, 4.5, delta);
    });

    let highlightedStationId: WorkerId | null = null;
    if (this.officePhase === 'WORKING' && activeStage) {
      highlightedStationId = activeStage;
    } else if (
      this.selectedEntityId === 'parser' ||
      this.selectedEntityId === 'quality' ||
      this.selectedEntityId === 'stats' ||
      this.selectedEntityId === 'summary'
    ) {
      highlightedStationId = this.selectedEntityId;
    }

    const leaderActive = this.officePhase === 'DELEGATING' || this.isLeaderFocused;

    if (this.officePhase === 'COMBINING') {
      this.diorama.activeDeskLight.position.lerp(this.diorama.centerTableLightPos, 0.25);
    } else if (leaderActive && this.officePhase !== 'WORKING') {
      this.diorama.activeDeskLight.position.lerp(this.diorama.leader.lampLightWorldPos, 0.25);
    } else if (highlightedStationId) {
      const targetStation = this.diorama.stations[highlightedStationId];
      this.diorama.activeDeskLight.position.lerp(targetStation.lampLightWorldPos, 0.25);
    }

    const targetActiveLightIntensity =
      this.officePhase === 'COMBINING' || highlightedStationId || leaderActive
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

    // Floor 2 Studio active light & warm cozy baseline glow
    let highlightedPptId: PptWorkerId | null = null;
    if (this.pptPhase === 'WORKING' && pptActiveStage) {
      highlightedPptId = pptActiveStage;
    } else if (
      this.selectedEntityId === 'architect' ||
      this.selectedEntityId === 'designer' ||
      this.selectedEntityId === 'crafter'
    ) {
      highlightedPptId = this.selectedEntityId;
    }

    if (this.pptPhase === 'COMBINING') {
      this.diorama.studioActiveLight.position.lerp(this.diorama.studioTableLightPos, 0.25);
    } else if (highlightedPptId) {
      this.diorama.studioActiveLight.position.lerp(
        this.diorama.floor2Stations[highlightedPptId].lampLightWorldPos,
        0.25
      );
    } else {
      this.diorama.studioActiveLight.position.lerp(this.diorama.studioTableLightPos, 0.08);
    }
    const baseStudioWarmth = isEvening ? 1.12 : 0.36;
    const rawStudioLight =
      this.pptPhase === 'COMBINING' || highlightedPptId
        ? isEvening
          ? 2.25
          : 1.45
        : baseStudioWarmth;
    const targetStudioLight = rawStudioLight * this.floor2GhostAlpha;
    this.diorama.studioActiveLight.intensity = THREE.MathUtils.damp(
      this.diorama.studioActiveLight.intensity,
      targetStudioLight,
      6,
      delta
    );

    this.diorama.studioPreviewMaterial.emissiveIntensity = THREE.MathUtils.damp(
      this.diorama.studioPreviewMaterial.emissiveIntensity,
      this.pptPhase === 'WORKING' || this.pptPhase === 'COMBINING'
        ? 0.55
        : this.pptPhase === 'COMPLETED_IDLE'
          ? 0.42
          : isEvening
            ? 0.28
            : 0.2,
      5,
      delta
    );

    // Update Leader office desk lamp & screen glow
    const leader = this.diorama.leader;
    const isLeaderHover = this.hoveredEntityId === 'leader';
    const isDelegating =
      this.officePhase === 'DELEGATING' || this.pptPhase === 'RECEIVING_TRANSFER';
    leader.screenMaterial.emissiveIntensity = THREE.MathUtils.damp(
      leader.screenMaterial.emissiveIntensity,
      isDelegating ? 0.58 : this.isLeaderFocused ? 0.44 : isEvening ? 0.28 : 0.18,
      6,
      delta
    );
    leader.lampBulbMaterial.emissiveIntensity = THREE.MathUtils.damp(
      leader.lampBulbMaterial.emissiveIntensity,
      leaderActive ? 1.25 : isEvening ? 0.65 : 0.25,
      6,
      delta
    );
    leader.deskGlowPoolMaterial.opacity = THREE.MathUtils.damp(
      leader.deskGlowPoolMaterial.opacity,
      leaderActive ? (isEvening ? 0.34 : 0.24) : isEvening ? 0.14 : 0.05,
      6,
      delta
    );
    leader.tabletGlowMaterial.emissiveIntensity = THREE.MathUtils.damp(
      leader.tabletGlowMaterial.emissiveIntensity,
      isDelegating ? 0.85 : 0.18,
      7,
      delta
    );
    const leaderRingMat = leader.accentRing.material as THREE.MeshBasicMaterial;
    leaderRingMat.opacity = THREE.MathUtils.damp(
      leaderRingMat.opacity,
      isDelegating ? 0.6 : this.isLeaderFocused ? 0.52 : isLeaderHover ? 0.34 : 0.14,
      7,
      delta
    );

    for (const id of STAGE_ORDER) {
      const station = this.diorama.stations[id];
      const isStageActive =
        this.officePhase === 'WORKING' &&
        id === activeStage &&
        this.stageSubPhase === 'DESK_WORK';
      const isSelected = id === this.selectedEntityId;
      const isHovered = id === this.hoveredEntityId;

      station.screenMaterial.emissiveIntensity = THREE.MathUtils.damp(
        station.screenMaterial.emissiveIntensity,
        isStageActive ? 0.56 : isSelected ? 0.42 : isEvening ? 0.28 : 0.16,
        6,
        delta
      );
      station.lampBulbMaterial.emissiveIntensity = THREE.MathUtils.damp(
        station.lampBulbMaterial.emissiveIntensity,
        isStageActive ? 1.35 : isSelected ? 0.95 : isEvening ? 0.58 : 0.22,
        6,
        delta
      );
      station.deskGlowPoolMaterial.opacity = THREE.MathUtils.damp(
        station.deskGlowPoolMaterial.opacity,
        isStageActive ? (isEvening ? 0.34 : 0.24) : isSelected ? 0.18 : isEvening ? 0.12 : 0.04,
        6,
        delta
      );

      const ringMat = station.accentRing.material as THREE.MeshBasicMaterial;
      ringMat.opacity = THREE.MathUtils.damp(
        ringMat.opacity,
        isSelected ? 0.58 : isStageActive ? 0.46 : isHovered ? 0.3 : 0.1,
        7,
        delta
      );
    }

    for (const id of PPT_STAGE_ORDER) {
      const station = this.diorama.floor2Stations[id];
      const isStageActive =
        this.pptPhase === 'WORKING' &&
        id === pptActiveStage &&
        this.pptSubPhase === 'DESK_WORK';
      const isSelected = id === this.selectedEntityId;
      const isHovered = id === this.hoveredEntityId;

      station.screenMaterial.emissiveIntensity = THREE.MathUtils.damp(
        station.screenMaterial.emissiveIntensity,
        isStageActive ? 0.56 : isSelected ? 0.42 : isEvening ? 0.28 : 0.16,
        6,
        delta
      );
      station.lampBulbMaterial.emissiveIntensity = THREE.MathUtils.damp(
        station.lampBulbMaterial.emissiveIntensity,
        isStageActive ? 1.35 : isSelected ? 0.95 : isEvening ? 0.58 : 0.22,
        6,
        delta
      );
      station.deskGlowPoolMaterial.opacity = THREE.MathUtils.damp(
        station.deskGlowPoolMaterial.opacity,
        isStageActive ? (isEvening ? 0.34 : 0.24) : isSelected ? 0.18 : isEvening ? 0.12 : 0.04,
        6,
        delta
      );
      const ringMat = station.accentRing.material as THREE.MeshBasicMaterial;
      ringMat.opacity = THREE.MathUtils.damp(
        ringMat.opacity,
        isSelected ? 0.58 : isStageActive ? 0.46 : isHovered ? 0.3 : 0.1,
        7,
        delta
      );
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

  private stepDelegatingPhase(delta: number): void {
    // Workers pause and turn to acknowledge the Lead Delegator's signal across the glass partition
    const leadPos = this.diorama.leader.delegateStandPos;
    for (const agent of this.agents) {
      agent.vx = 0;
      agent.vz = 0;
      agent.seatedBlend = Math.max(0, agent.seatedBlend - delta * 4.5);
      const lookYaw = Math.atan2(leadPos.x - agent.x, leadPos.z - agent.z);
      agent.yaw = lerpAngle(agent.yaw, lookYaw, 1 - Math.exp(-8 * delta));
    }

    if (this.isPlaying) {
      this.delegationTimerSec += delta * this.speedMultiplier;
    }

    const progress = Math.min(1, this.delegationTimerSec / DELEGATION_DURATION_SEC);
    const pulseWave = Math.sin(progress * Math.PI);
    this.diorama.leader.delegationPulseMaterial.opacity = pulseWave * 0.52;
    this.diorama.leader.delegationPulseRing.scale.setScalar(0.8 + progress * 1.45);

    if (this.delegationTimerSec >= DELEGATION_DURATION_SEC) {
      this.diorama.leader.delegationPulseMaterial.opacity = 0;
      this.officePhase = 'RUSH_TO_DESK';
      this.callbacks.onPhaseChange('RUSH_TO_DESK');
    }
  }

  private stepWorkingPhase(delta: number): WorkerId {
    const activeId = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, this.activeStageIdx)];

    for (let i = 0; i < this.agents.length; i++) {
      const agent = this.agents[i];
      if (i < this.activeStageIdx) {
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
        stepSingleAgentAtDesk(agent, delta);
      }
    }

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
      const pptBusy =
        this.pptPhase !== 'IDLE_ROAM' && this.pptPhase !== 'COMPLETED_IDLE';
      if (!pptBusy) {
        this.isPlaying = false;
      }
      this.callbacks.onPhaseChange('COMPLETED_IDLE');
    }
  }

  private stepPptTransferPhase(delta: number): void {
    stepWorkerLocomotion(
      this.pptAgents,
      'IDLE_ROAM',
      delta,
      this.pptSeedCounter,
      FLOOR2_SPACE
    );

    if (this.isPlaying) {
      this.transferProgress = Math.min(
        1,
        this.transferProgress + (delta * this.speedMultiplier) / TRANSFER_DURATION_SEC
      );
    }

    const u = this.transferProgress;
    const pkt = this.diorama.crossFloorTransferPacket;
    pkt.visible = true;

    if (u < 0.5) {
      const s = (u / 0.5);
      const ease = s * s * (3 - 2 * s);
      _packetPos.copy(this.diorama.centerTablePos).lerp(_transferMidPos, ease);
      _packetPos.y += Math.sin(ease * Math.PI) * 0.45;
    } else {
      const s = (u - 0.5) / 0.5;
      const ease = s * s * (3 - 2 * s);
      _packetPos.copy(_transferMidPos).lerp(this.diorama.studioTablePos, ease);
      _packetPos.y += Math.sin(ease * Math.PI) * 0.42;
    }
    pkt.position.copy(_packetPos);
    pkt.rotation.y = u * Math.PI * 2;

    if (this.transferProgress >= 1) {
      pkt.visible = false;
      this.pptPhase = 'DELEGATING';
      this.pptDelegationTimerSec = 0;
      this.callbacks.onPptPhaseChange('DELEGATING');
    }
  }

  private stepPptDelegatingPhase(delta: number): void {
    // Floor 2 studio crew pauses and faces studio center table to receive brief
    const center = this.diorama.studioTablePos;
    for (const agent of this.pptAgents) {
      agent.vx = 0;
      agent.vz = 0;
      agent.seatedBlend = Math.max(0, agent.seatedBlend - delta * 4.5);
      const lookYaw = Math.atan2(center.x - agent.x, center.z - agent.z);
      agent.yaw = lerpAngle(agent.yaw, lookYaw, 1 - Math.exp(-8 * delta));
    }

    if (this.isPlaying) {
      this.pptDelegationTimerSec += delta * this.speedMultiplier;
    }

    const p = Math.min(1, this.pptDelegationTimerSec / PPT_DELEGATION_DURATION_SEC);
    this.diorama.studioCombineGlowMaterial.opacity = Math.sin(p * Math.PI) * 0.38;
    this.diorama.studioCombineGlowRing.scale.setScalar(0.85 + p * 0.65);

    if (this.pptDelegationTimerSec >= PPT_DELEGATION_DURATION_SEC) {
      this.diorama.studioCombineGlowMaterial.opacity = 0;
      this.pptPhase = 'RUSH_TO_DESK';
      this.callbacks.onPptPhaseChange('RUSH_TO_DESK');
    }
  }

  private stepPptWorkingPhase(delta: number): PptWorkerId {
    const activeId = PPT_STAGE_ORDER[Math.min(PPT_STAGE_ORDER.length - 1, this.pptStageIdx)];

    for (let i = 0; i < this.pptAgents.length; i++) {
      const agent = this.pptAgents[i];
      if (i < this.pptStageIdx) {
        stepSingleAgentIdleRoam(
          agent,
          this.pptAgents,
          i,
          delta,
          this.pptSeedCounter,
          FLOOR2_SPACE
        );
      } else if (i === this.pptStageIdx) {
        if (this.pptSubPhase === 'DESK_WORK') {
          stepSingleAgentAtDesk(agent, delta);
        } else if (this.isPlaying) {
          const substeps = this.speedMultiplier === 2 ? 2 : 1;
          const stepDt = (delta * (this.speedMultiplier === 2 ? 1.45 : 1)) / substeps;
          let arrived = false;
          for (let k = 0; k < substeps; k++) {
            arrived = stepAgentDeliverToTable(
              agent,
              this.pptAgents,
              i,
              stepDt,
              FLOOR2_SPACE
            );
            if (arrived) break;
          }
          if (arrived) {
            this.pptPlacePauseSec += delta * this.speedMultiplier;
          }
        }
      } else {
        stepSingleAgentAtDesk(agent, delta);
      }
    }

    for (const id of PPT_STAGE_ORDER) {
      const st = this.diorama.floor2Stations[id];
      if (this.pptDelivered[id]) {
        st.packetMesh.visible = true;
        st.packetMesh.position.copy(st.tableSlotPos);
        st.packetMesh.rotation.set(0, 0, 0);
        st.packetMesh.scale.setScalar(1);
      } else if (id !== activeId) {
        st.packetMesh.visible = false;
      }
    }

    const activeAgent = this.pptAgents[this.pptStageIdx];
    const activeStation = this.diorama.floor2Stations[activeId];

    if (this.pptSubPhase === 'DESK_WORK') {
      activeStation.packetMesh.visible = false;
      if (this.isPlaying) {
        this.pptStageTimerSec += delta * this.speedMultiplier;
      }
      if (this.pptStageTimerSec >= PPT_DESK_WORK_DURATION_SEC) {
        this.pptSubPhase = 'DELIVERING';
        this.pptPlacePauseSec = 0;
        activeAgent.arrivedAtDesk = false;
      }
    } else {
      activeStation.packetMesh.visible = true;
      const carryX = activeAgent.x + Math.sin(activeAgent.yaw) * 0.34;
      const carryY = FLOOR2_Y + 0.78 + Math.abs(Math.sin(activeAgent.walkCycle)) * 0.02;
      const carryZ = activeAgent.z + Math.cos(activeAgent.yaw) * 0.34;

      if (this.pptPlacePauseSec <= 0) {
        activeStation.packetMesh.position.set(carryX, carryY, carryZ);
        activeStation.packetMesh.rotation.set(0, activeAgent.yaw, 0);
      } else {
        const p = Math.min(1, this.pptPlacePauseSec / PLACE_PAUSE_DURATION_SEC);
        const smoothP = p * p * (3 - 2 * p);
        _packetPos.set(carryX, carryY, carryZ).lerp(activeStation.tableSlotPos, smoothP);
        _packetPos.y += Math.sin(smoothP * Math.PI) * 0.1;
        activeStation.packetMesh.position.copy(_packetPos);
        activeStation.packetMesh.rotation.set(0, activeAgent.yaw * (1 - smoothP), 0);
      }

      if (this.pptPlacePauseSec >= PLACE_PAUSE_DURATION_SEC) {
        this.pptDelivered[activeId] = true;
        activeStation.packetMesh.position.copy(activeStation.tableSlotPos);
        activeStation.packetMesh.rotation.set(0, 0, 0);
        activeAgent.arrivedAtDesk = false;
        activeAgent.pauseTimer = 0.35;

        this.pptStageIdx += 1;
        if (this.pptStageIdx < PPT_STAGE_ORDER.length) {
          this.pptSubPhase = 'DESK_WORK';
          this.pptStageTimerSec = 0;
          this.pptPlacePauseSec = 0;
          const nextId = PPT_STAGE_ORDER[this.pptStageIdx];
          this.lastPptStageId = nextId;
          this.callbacks.onPptActiveStageChange(nextId);
          return nextId;
        } else {
          this.pptPhase = 'COMBINING';
          this.pptCombineProgress = 0;
          this.callbacks.onPptPhaseChange('COMBINING');
          return activeId;
        }
      }
    }

    return activeId;
  }

  private stepPptCombiningPhase(delta: number): void {
    stepWorkerLocomotion(
      this.pptAgents,
      'IDLE_ROAM',
      delta,
      this.pptSeedCounter,
      FLOOR2_SPACE
    );

    if (this.isPlaying) {
      this.pptCombineProgress = Math.min(
        1,
        this.pptCombineProgress + (delta * this.speedMultiplier) / PPT_COMBINE_DURATION_SEC
      );
    }

    const mergeSplit = 0.72;
    if (this.pptCombineProgress < mergeSplit) {
      const rawU = this.pptCombineProgress / mergeSplit;
      const u = rawU * rawU * (3 - 2 * rawU);
      const mergeTarget = this.diorama.studioTablePos;

      for (const id of PPT_STAGE_ORDER) {
        const st = this.diorama.floor2Stations[id];
        st.packetMesh.visible = true;
        _packetPos.copy(st.tableSlotPos).lerp(mergeTarget, u);
        _packetPos.y += Math.sin(u * Math.PI) * 0.22;
        st.packetMesh.position.copy(_packetPos);
        st.packetMesh.rotation.set(0, u * Math.PI * 0.85, 0);
        st.packetMesh.scale.setScalar(1 - u * 0.42);
      }

      this.diorama.studioCombineGlowMaterial.opacity = Math.sin(rawU * Math.PI * 0.85) * 0.56;
      this.diorama.studioCombineGlowRing.scale.setScalar(0.85 + Math.sin(rawU * Math.PI) * 0.32);
      this.diorama.finalDeckGroup.visible = false;
    } else {
      for (const id of PPT_STAGE_ORDER) {
        this.diorama.floor2Stations[id].packetMesh.visible = false;
      }

      const rawR = (this.pptCombineProgress - mergeSplit) / (1 - mergeSplit);
      const easeOut = 1 - Math.pow(1 - rawR, 3);

      this.diorama.finalDeckGroup.visible = true;
      this.diorama.finalDeckGroup.position.set(
        this.diorama.studioTablePos.x,
        this.diorama.studioTablePos.y + (1 - easeOut) * 0.14,
        this.diorama.studioTablePos.z
      );
      this.diorama.finalDeckGroup.scale.setScalar(0.35 + 0.65 * easeOut);

      this.diorama.studioCombineGlowMaterial.opacity = (1 - easeOut) * 0.46;
      this.diorama.studioCombineGlowRing.scale.setScalar(1 + easeOut * 0.25);
    }

    if (this.pptCombineProgress >= 1) {
      this.diorama.studioCombineGlowMaterial.opacity = 0;
      this.diorama.finalDeckGroup.visible = true;
      this.diorama.finalDeckGroup.position.copy(this.diorama.studioTablePos);
      this.diorama.finalDeckGroup.scale.setScalar(1);

      this.pptPhase = 'COMPLETED_IDLE';
      const floor1Busy =
        this.officePhase !== 'IDLE_ROAM' && this.officePhase !== 'COMPLETED_IDLE';
      if (!floor1Busy) {
        this.isPlaying = false;
      }
      this.callbacks.onPptPhaseChange('COMPLETED_IDLE');
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const maxDelta = this.isSoftwareGl ? 0.14 : 0.08;
    const delta = Math.min(maxDelta, Math.max(0.001, (nowMs - this.lastTimeMs) / 1000));
    this.lastTimeMs = nowMs;
    this.elapsedSec += delta;

    let activeStage: WorkerId = this.lastStageId;
    let activePptStage: PptWorkerId = this.lastPptStageId;

    this.stepLeaderActor(delta);

    // Floor 1 Data Profiling Office State Machine
    if (this.officePhase === 'IDLE_ROAM') {
      stepWorkerLocomotion(this.agents, 'IDLE_ROAM', delta, this.seedCounter);
      this.clearTablePackets();
    } else if (this.officePhase === 'DELEGATING') {
      this.stepDelegatingPhase(delta);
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

    // Floor 2 Creative PPT Studio State Machine
    if (this.pptPhase === 'IDLE_ROAM') {
      stepWorkerLocomotion(
        this.pptAgents,
        'IDLE_ROAM',
        delta,
        this.pptSeedCounter,
        FLOOR2_SPACE
      );
      this.clearStudioPackets();
    } else if (this.pptPhase === 'RECEIVING_TRANSFER') {
      this.stepPptTransferPhase(delta);
    } else if (this.pptPhase === 'DELEGATING') {
      this.stepPptDelegatingPhase(delta);
    } else if (this.pptPhase === 'COMPLETED_IDLE') {
      stepWorkerLocomotion(
        this.pptAgents,
        'IDLE_ROAM',
        delta,
        this.pptSeedCounter,
        FLOOR2_SPACE
      );
      this.diorama.studioCombineGlowMaterial.opacity = 0;
      this.diorama.finalDeckGroup.visible = true;
    } else if (this.pptPhase === 'RUSH_TO_DESK') {
      const substeps = this.speedMultiplier === 2 ? 2 : 1;
      const rushDt = (delta * (this.speedMultiplier === 2 ? 1.45 : 1)) / substeps;
      let allArrivedAtDesk = false;
      for (let k = 0; k < substeps; k++) {
        allArrivedAtDesk = stepWorkerLocomotion(
          this.pptAgents,
          'RUSH_TO_DESK',
          rushDt,
          this.pptSeedCounter,
          FLOOR2_SPACE
        ).allArrivedAtDesk;
        if (allArrivedAtDesk) break;
      }

      const allSeated = allArrivedAtDesk && this.pptAgents.every((a) => a.seatedBlend >= 0.88);
      if (allSeated) {
        this.pptPhase = 'WORKING';
        this.pptStageIdx = 0;
        this.pptSubPhase = 'DESK_WORK';
        this.pptStageTimerSec = 0;
        this.pptPlacePauseSec = 0;
        this.lastPptStageId = 'architect';
        activePptStage = 'architect';
        this.callbacks.onPptPhaseChange('WORKING');
        this.callbacks.onPptActiveStageChange('architect');
      }
    } else if (this.pptPhase === 'WORKING') {
      activePptStage = this.stepPptWorkingPhase(delta);
    } else if (this.pptPhase === 'COMBINING') {
      this.stepPptCombiningPhase(delta);
    }

    this.emitWorkerStatesIfChanged(activeStage);
    this.emitPptStatesIfChanged(activePptStage);
    this.emitPptDeliveredIfChanged();
    this.emitLeaderAndDeliveredIfChanged();

    this.syncAgentsToMeshes(this.officePhase === 'WORKING' ? activeStage : null);
    this.syncPptAgentsToMeshes(this.pptPhase === 'WORKING' ? activePptStage : null);
    this.syncLeaderMesh(this.officePhase === 'WORKING' ? activeStage : null);
    this.updateFloor2Ghosting(delta);
    this.updateAtmosphereAndStationLights(
      this.officePhase === 'WORKING' ? activeStage : null,
      this.pptPhase === 'WORKING' ? activePptStage : null,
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
