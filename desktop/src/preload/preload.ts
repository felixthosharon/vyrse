import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from 'electron'

import type { AppInfo, UpdateProgress, AlexaStatus, EchoSkillStatus, OverlayMessage, PhoneBridgeStatus, SnapPhoto, QuickUpdate, BackendConnection, BackendStatus, OrbState, VyrseBridge } from '../shared/backend-types'

// Sandboxed preloads cannot require local modules, so channel names are inlined
// here; they must match IPC_CHANNELS in shared/backend-types.ts.
const CH = {
  getConnection: 'vyrse:backend:get-connection',
  getStatus: 'vyrse:backend:get-status',
  restart: 'vyrse:backend:restart',
  setup: 'vyrse:backend:setup',
  installHermes: 'vyrse:backend:install-hermes',
  openSecurity: 'vyrse:backend:open-security',
  openModelsFolder: 'vyrse:backend:open-models-folder',
  status: 'vyrse:backend:status',
  presence: 'vyrse:presence',
  orbState: 'vyrse:orb-state',
  windowShown: 'vyrse:window-shown',
  showMain: 'vyrse:show-main',
  orbInteractive: 'vyrse:orb-interactive',
  setTalkShortcut: 'vyrse:set-talk-shortcut',
  talkShortcut: 'vyrse:talk-shortcut',
  setDictateShortcut: 'vyrse:set-dictate-shortcut',
  dictateShortcut: 'vyrse:dictate-shortcut',
  typeText: 'vyrse:type-text',
  alexa: 'vyrse:alexa',
  alexaStatus: 'vyrse:alexa-status',
  echoSkill: 'vyrse:echo-skill',
  echoSkillStatus: 'vyrse:echo-skill-status',
  echoAsk: 'vyrse:echo-ask',
  echoAnswer: 'vyrse:echo-answer',
  copyText: 'vyrse:copy-text',
  setQuickShortcut: 'vyrse:set-quick-shortcut',
  quickAsk: 'vyrse:quick-ask',
  quickForward: 'vyrse:quick-forward',
  quickAnswer: 'vyrse:quick-answer',
  quickUpdate: 'vyrse:quick-update',
  quickResize: 'vyrse:quick-resize',
  quickShow: 'vyrse:quick-show',
  quickHide: 'vyrse:quick-hide',
  quickHideRequest: 'vyrse:quick-hide-request',
  quickOpenMain: 'vyrse:quick-open-main',
  phone: 'vyrse:phone',
  phoneStatus: 'vyrse:phone-status',
  overlay: 'vyrse:overlay',
  overlayShow: 'vyrse:overlay-show',
  overlayIdle: 'vyrse:overlay-idle',
  overlayStop: 'vyrse:overlay-stop',
  overlayClicked: 'vyrse:overlay-clicked',
  snap: 'vyrse:snap',
  appInfo: 'vyrse:app-info',
  savePaste: 'vyrse:save-paste',
  installUpdate: 'vyrse:install-update',
  updateProgress: 'vyrse:update-progress',
  setExplainShortcut: 'vyrse:set-explain-shortcut',
  explainStart: 'vyrse:explain-start',
  explainRegion: 'vyrse:explain-region',
} as const

const bridge: VyrseBridge = {
  backend: {
    getConnection: () => ipcRenderer.invoke(CH.getConnection) as Promise<BackendConnection | null>,
    getStatus: () => ipcRenderer.invoke(CH.getStatus) as Promise<BackendStatus>,
    restart: () => ipcRenderer.invoke(CH.restart) as Promise<void>,
    setup: () => ipcRenderer.invoke(CH.setup) as Promise<void>,
    installHermes: () => ipcRenderer.invoke(CH.installHermes) as Promise<void>,
    openSecurity: () => ipcRenderer.invoke(CH.openSecurity) as Promise<void>,
    openModelsFolder: () => ipcRenderer.invoke(CH.openModelsFolder) as Promise<string>,
    onStatus(callback) {
      const listener = (_event: IpcRendererEvent, status: BackendStatus) => callback(status)
      ipcRenderer.on(CH.status, listener)
      return () => ipcRenderer.removeListener(CH.status, listener)
    },
  },
  desktop: {
    pathForFile: file => webUtils.getPathForFile(file),
    presence: state => ipcRenderer.send(CH.presence, state),
    onOrbState(callback) {
      const listener = (_event: IpcRendererEvent, state: OrbState) => callback(state)
      ipcRenderer.on(CH.orbState, listener)
      return () => ipcRenderer.removeListener(CH.orbState, listener)
    },
    onWindowShown(callback) {
      const listener = (_event: IpcRendererEvent, shown: boolean) => callback(Boolean(shown))
      ipcRenderer.on(CH.windowShown, listener)
      return () => ipcRenderer.removeListener(CH.windowShown, listener)
    },
    showMain: () => ipcRenderer.send(CH.showMain),
    setInteractive: interactive => ipcRenderer.send(CH.orbInteractive, interactive),
    setTalkShortcut: accelerator => ipcRenderer.invoke(CH.setTalkShortcut, accelerator) as Promise<boolean>,
    onTalkShortcut(callback) {
      const listener = () => callback()
      ipcRenderer.on(CH.talkShortcut, listener)
      return () => ipcRenderer.removeListener(CH.talkShortcut, listener)
    },
    setDictateShortcut: accelerator => ipcRenderer.invoke(CH.setDictateShortcut, accelerator) as Promise<boolean>,
    onDictateShortcut(callback) {
      const listener = () => callback()
      ipcRenderer.on(CH.dictateShortcut, listener)
      return () => ipcRenderer.removeListener(CH.dictateShortcut, listener)
    },
    typeText: text => ipcRenderer.invoke(CH.typeText, text) as Promise<boolean>,
    alexa: (op, args) => ipcRenderer.invoke(CH.alexa, op, args) as Promise<unknown>,
    onAlexaStatus(callback) {
      const listener = (_event: IpcRendererEvent, status: AlexaStatus) => callback(status)
      ipcRenderer.on(CH.alexaStatus, listener)
      return () => ipcRenderer.removeListener(CH.alexaStatus, listener)
    },
    echoSkill: (op, args) => ipcRenderer.invoke(CH.echoSkill, op, args) as Promise<unknown>,
    onEchoSkillStatus(callback) {
      const listener = (_event: IpcRendererEvent, status: EchoSkillStatus) => callback(status)
      ipcRenderer.on(CH.echoSkillStatus, listener)
      return () => ipcRenderer.removeListener(CH.echoSkillStatus, listener)
    },
    onEchoAsk(callback) {
      const listener = (_event: IpcRendererEvent, ask: { id: string; text: string }) => callback(ask)
      ipcRenderer.on(CH.echoAsk, listener)
      return () => ipcRenderer.removeListener(CH.echoAsk, listener)
    },
    echoAnswer: (id, text) => ipcRenderer.send(CH.echoAnswer, { id, text }),
    copyText: text => ipcRenderer.invoke(CH.copyText, text) as Promise<boolean>,
    setQuickShortcut: accelerator => ipcRenderer.invoke(CH.setQuickShortcut, accelerator) as Promise<boolean>,
    onQuickAsk(callback) {
      const listener = (_event: IpcRendererEvent, ask: { id: string; text: string }) => callback(ask)
      ipcRenderer.on(CH.quickForward, listener)
      return () => ipcRenderer.removeListener(CH.quickForward, listener)
    },
    quickAnswer: update => ipcRenderer.send(CH.quickAnswer, update),
    phone: (op, args) => ipcRenderer.invoke(CH.phone, op, args) as Promise<unknown>,
    onPhoneStatus(callback) {
      const listener = (_event: IpcRendererEvent, status: PhoneBridgeStatus) => callback(status)
      ipcRenderer.on(CH.phoneStatus, listener)
      return () => ipcRenderer.removeListener(CH.phoneStatus, listener)
    },
    overlay: message => ipcRenderer.send(CH.overlay, message),
    onOverlayStop(callback) {
      const listener = () => callback()
      ipcRenderer.on(CH.overlayStop, listener)
      return () => ipcRenderer.removeListener(CH.overlayStop, listener)
    },
    onOverlayClicked(callback) {
      const listener = () => callback()
      ipcRenderer.on(CH.overlayClicked, listener)
      return () => ipcRenderer.removeListener(CH.overlayClicked, listener)
    },
    onSnap(callback) {
      const listener = (_event: IpcRendererEvent, photo: SnapPhoto) => callback(photo)
      ipcRenderer.on(CH.snap, listener)
      return () => ipcRenderer.removeListener(CH.snap, listener)
    },
    appInfo: check => ipcRenderer.invoke(CH.appInfo, check === true) as Promise<AppInfo | null>,
    savePaste: (mime, bytes) => ipcRenderer.invoke(CH.savePaste, mime, bytes) as Promise<string | null>,
    setExplainShortcut: accelerator => ipcRenderer.invoke(CH.setExplainShortcut, accelerator) as Promise<boolean>,
    explainStart: () => ipcRenderer.send(CH.explainStart),
    onExplainRegion(callback) {
      const listener = (_event: IpcRendererEvent, file: string) => callback(file)
      ipcRenderer.on(CH.explainRegion, listener)
      return () => ipcRenderer.removeListener(CH.explainRegion, listener)
    },
    installUpdate: () => ipcRenderer.invoke(CH.installUpdate) as Promise<{ ok: boolean; error?: string }>,
    onUpdateProgress(callback) {
      const listener = (_event: IpcRendererEvent, progress: UpdateProgress) => callback(progress)
      ipcRenderer.on(CH.updateProgress, listener)
      return () => ipcRenderer.removeListener(CH.updateProgress, listener)
    },
  },
  overlayPage: {
    onShow(callback) {
      const listener = (_event: IpcRendererEvent, message: OverlayMessage) => callback(message)
      ipcRenderer.on(CH.overlayShow, listener)
      return () => ipcRenderer.removeListener(CH.overlayShow, listener)
    },
    idle: () => ipcRenderer.send(CH.overlayIdle),
  },
  quick: {
    ask: (id, text) => ipcRenderer.send(CH.quickAsk, { id, text }),
    onUpdate(callback) {
      const listener = (_event: IpcRendererEvent, update: QuickUpdate) => callback(update)
      ipcRenderer.on(CH.quickUpdate, listener)
      return () => ipcRenderer.removeListener(CH.quickUpdate, listener)
    },
    onShow(callback) {
      const listener = () => callback()
      ipcRenderer.on(CH.quickShow, listener)
      return () => ipcRenderer.removeListener(CH.quickShow, listener)
    },
    onHide(callback) {
      const listener = () => callback()
      ipcRenderer.on(CH.quickHide, listener)
      return () => ipcRenderer.removeListener(CH.quickHide, listener)
    },
    resize: height => ipcRenderer.send(CH.quickResize, height),
    hide: () => ipcRenderer.send(CH.quickHideRequest),
    openMain: () => ipcRenderer.send(CH.quickOpenMain),
  },
}

contextBridge.exposeInMainWorld('vyrse', bridge)
