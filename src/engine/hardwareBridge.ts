// Real Web Serial API (RS-232 / RS-485 / USB-UART)
// + Unified Lab Hardware Bridge WebSocket (Meta Quest 3 MR Passthrough <-> PC COM / GPIB / NI-DAQmx)
// + Calibrated IEEE-488.2 / SCPI Responder
import { SerialFlowControl, SerialParity, TerminationChar } from '../types/vi';

export interface SerialOpenConfig {
  baudRate: number;
  dataBits: 7 | 8;
  stopBits: 1 | 2;
  parity: SerialParity;
  flowControl: SerialFlowControl;
  bufferSize: number;
  terminationChar: TerminationChar;
  dtrSignal: boolean;
  rtsSignal: boolean;
}

export interface DiscoveredSerialPort {
  address: string; // e.g. 'COM3', '/dev/ttyUSB0', 'USB 2341:0043'
  description: string;
  source: 'webserial' | 'pc_bridge';
  vidPid?: string;
}

export interface DiscoveredGPIBResource {
  resource: string; // e.g. 'GPIB0::22::INSTR'
  idn: string;
  board: number;
  pad: number;
  sad: number;
}

export interface DiscoveredDAQDevice {
  name: string; // e.g. 'Dev1', 'cDAQ1Mod1'
  productType: string;
  aiChannels: string[];
  aoChannels: string[];
}

export interface MasterBridgeStatus {
  connected: boolean;
  url: string;
  hostLabel: string;
  serialPorts: DiscoveredSerialPort[];
  gpibResources: DiscoveredGPIBResource[];
  daqDevices: DiscoveredDAQDevice[];
  lastError: string;
  lastScanAt: number;
}

export interface SerialPortConnection {
  connected: boolean;
  comAddress: string;
  viaBridge: boolean;
  baudRate: number;
  dataBits: 7 | 8;
  stopBits: 1 | 2;
  parity: SerialParity;
  flowControl: SerialFlowControl;
  terminationChar: TerminationChar;
  dtr: boolean;
  rts: boolean;
  lastRx: string;
  lastNumeric: number;
  rxCount: number;
  txCount: number;
  portLabel: string;
}

export interface GPIBBridgeConnection {
  connected: boolean;
  url: string;
  resource: string;
  lastRx: string;
  lastNumeric: number;
  txCount: number;
  statusByte: number;
}

export interface DAQLiveChannelState {
  channel: string;
  value: number;
  connected: boolean;
  updatedAt: number;
}

interface WebSerialPort {
  open(options: {
    baudRate: number;
    dataBits?: number;
    stopBits?: number;
    parity?: string;
    flowControl?: string;
    bufferSize?: number;
  }): Promise<void>;
  setSignals?: (signals: { dataTerminalReady?: boolean; requestToSend?: boolean }) => Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  getInfo?: () => { usbVendorId?: number; usbProductId?: number };
}

interface NavigatorWithSerial extends Navigator {
  serial?: {
    requestPort: () => Promise<WebSerialPort>;
    getPorts?: () => Promise<WebSerialPort[]>;
  };
}

function getLineEnding(term: TerminationChar): string {
  switch (term) {
    case 'CRLF':
      return '\r\n';
    case 'CR':
      return '\r';
    case 'LF':
      return '\n';
    case 'NONE':
      return '';
  }
}

export function isValidWsBridgeUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'ws:' || parsed.protocol === 'wss:';
  } catch {
    return false;
  }
}

function sanitizeHardwareId(input: string, maxLen = 64): string {
  return String(input ?? '')
    .replace(/[^a-zA-Z0-9_.:/\-?*,+= ]/g, '')
    .trim()
    .slice(0, maxLen);
}

class HardwareIOBridge {
  private serialPorts = new Map<string, WebSerialPort>();
  private serialReaders = new Map<string, ReadableStreamDefaultReader<Uint8Array>>();
  private serialStates = new Map<string, SerialPortConnection>();

  private gpibSockets = new Map<string, WebSocket>();
  private gpibStates = new Map<string, GPIBBridgeConnection>();

  // Unified Master Lab PC Bridge (lets Meta Quest 3 MR Passthrough talk to PC COM, GPIB & NI-DAQmx!)
  private masterSocket: WebSocket | null = null;
  private masterListeners = new Set<() => void>();
  private daqChannelCache = new Map<string, DAQLiveChannelState>();
  private masterStatus: MasterBridgeStatus = {
    connected: false,
    url: 'ws://localhost:8765',
    hostLabel: '',
    serialPorts: [],
    gpibResources: [],
    daqDevices: [],
    lastError: '',
    lastScanAt: 0,
  };

  public subscribe(listener: () => void): () => void {
    this.masterListeners.add(listener);
    return () => this.masterListeners.delete(listener);
  }

  private notify() {
    this.masterListeners.forEach((fn) => fn());
  }

  public isWebSerialSupported(): boolean {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  public getMasterStatus(): MasterBridgeStatus {
    return this.masterStatus;
  }

  /**
   * Lists already-authorized Browser Web Serial USB-UART ports combined with PC Bridge COM ports.
   */
  public async scanWebSerialPorts(): Promise<DiscoveredSerialPort[]> {
    const nav = navigator as NavigatorWithSerial;
    const browserPorts: DiscoveredSerialPort[] = [];

    if (nav.serial?.getPorts) {
      try {
        const ports = await nav.serial.getPorts();
        ports.forEach((p, idx) => {
          const info = p.getInfo ? p.getInfo() : {};
          const vid = info.usbVendorId
            ? info.usbVendorId.toString(16).toUpperCase().padStart(4, '0')
            : '';
          const pid = info.usbProductId
            ? info.usbProductId.toString(16).toUpperCase().padStart(4, '0')
            : '';
          browserPorts.push({
            address: vid ? `USB-${vid}:${pid}` : `WebSerial #${idx + 1}`,
            description: vid ? `Web Serial USB Device (${vid}:${pid})` : 'Authorized Web Serial Port',
            source: 'webserial',
            vidPid: vid ? `${vid}:${pid}` : undefined,
          });
        });
      } catch {
        // ignore permission/iframe denial
      }
    }

    const pcPorts = this.masterStatus.serialPorts.filter((p) => p.source === 'pc_bridge');
    const merged = [...pcPorts, ...browserPorts];
    this.masterStatus = {
      ...this.masterStatus,
      serialPorts: merged,
      lastScanAt: Date.now(),
    };
    this.notify();
    return merged;
  }

  /**
   * Connects to the user's PC Hardware Bridge (spatialvi_bridge.py) over localhost or LAN IP (for Meta Quest 3 MR!).
   */
  public connectMasterBridge(url: string, onResult?: (connected: boolean, err?: string) => void) {
    const cleanUrl = url.trim();
    if (!isValidWsBridgeUrl(cleanUrl)) {
      this.masterStatus = {
        ...this.masterStatus,
        connected: false,
        lastError: 'URL must start with ws:// or wss://',
      };
      this.notify();
      onResult?.(false, 'invalid_url');
      return;
    }

    this.disconnectMasterBridge();
    this.masterStatus = {
      ...this.masterStatus,
      url: cleanUrl,
      lastError: '',
    };

    try {
      const ws = new WebSocket(cleanUrl);
      this.masterSocket = ws;

      ws.onopen = () => {
        this.masterStatus = {
          ...this.masterStatus,
          connected: true,
          url: cleanUrl,
          hostLabel: new URL(cleanUrl).host,
          lastError: '',
        };
        this.notify();
        this.requestBridgeScan();
        onResult?.(true);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(String(evt.data ?? '{}')) as Record<string, unknown>;
          this.handleMasterBridgeMessage(msg);
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        this.masterStatus = {
          ...this.masterStatus,
          connected: false,
          lastError: 'Bridge unreachable (start vrvi_bridge.py on PC)',
        };
        this.notify();
        onResult?.(false, 'unreachable');
      };

      ws.onclose = () => {
        if (this.masterSocket === ws) {
          this.masterSocket = null;
        }
        this.masterStatus = {
          ...this.masterStatus,
          connected: false,
        };
        this.notify();
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'failed';
      this.masterStatus = {
        ...this.masterStatus,
        connected: false,
        lastError: errMsg,
      };
      this.notify();
      onResult?.(false, errMsg);
    }
  }

  public disconnectMasterBridge() {
    if (this.masterSocket) {
      try {
        this.masterSocket.close();
      } catch {
        // ignore
      }
      this.masterSocket = null;
    }
    this.masterStatus = {
      ...this.masterStatus,
      connected: false,
    };
    this.notify();
  }

  public requestBridgeScan() {
    if (this.masterSocket && this.masterSocket.readyState === WebSocket.OPEN) {
      this.masterSocket.send(JSON.stringify({ type: 'scan' }));
    }
    void this.scanWebSerialPorts();
  }

  private handleMasterBridgeMessage(msg: Record<string, unknown>) {
    const type = String(msg.type ?? '');

    if (type === 'scan_result') {
      const rawSerial = Array.isArray(msg.serialPorts) ? msg.serialPorts : [];
      const pcPorts: DiscoveredSerialPort[] = rawSerial.map((p: unknown) => {
        const obj = (p ?? {}) as Record<string, unknown>;
        return {
          address: sanitizeHardwareId(String(obj.address ?? 'COM1'), 32),
          description: String(obj.description ?? 'Serial Port').slice(0, 80),
          source: 'pc_bridge',
          vidPid: obj.vidPid ? String(obj.vidPid).slice(0, 20) : undefined,
        };
      });

      const rawGpib = Array.isArray(msg.gpibResources) ? msg.gpibResources : [];
      const gpibResources: DiscoveredGPIBResource[] = rawGpib.map((g: unknown) => {
        const obj = (g ?? {}) as Record<string, unknown>;
        return {
          resource: sanitizeHardwareId(String(obj.resource ?? 'GPIB0::22::INSTR'), 64),
          idn: String(obj.idn ?? 'IEEE-488.2 Instrument').slice(0, 80),
          board: Number(obj.board ?? 0),
          pad: Number(obj.pad ?? 22),
          sad: Number(obj.sad ?? 0),
        };
      });

      const rawDaq = Array.isArray(msg.daqDevices) ? msg.daqDevices : [];
      const daqDevices: DiscoveredDAQDevice[] = rawDaq.map((d: unknown) => {
        const obj = (d ?? {}) as Record<string, unknown>;
        return {
          name: sanitizeHardwareId(String(obj.name ?? 'Dev1'), 32),
          productType: String(obj.productType ?? 'NI-DAQmx').slice(0, 64),
          aiChannels: Array.isArray(obj.aiChannels) ? obj.aiChannels.map(String) : ['Dev1/ai0'],
          aoChannels: Array.isArray(obj.aoChannels) ? obj.aoChannels.map(String) : ['Dev1/ao0'],
        };
      });

      const existingWebSerial = this.masterStatus.serialPorts.filter((p) => p.source === 'webserial');
      this.masterStatus = {
        ...this.masterStatus,
        serialPorts: [...pcPorts, ...existingWebSerial],
        gpibResources,
        daqDevices,
        lastScanAt: Date.now(),
      };
      this.notify();
      return;
    }

    if (type === 'serial_rx') {
      const nodeId = String(msg.nodeId ?? '');
      const text = String(msg.data ?? '').trim();
      const st = this.getSerialState(nodeId);
      st.connected = true;
      st.viaBridge = true;
      st.lastRx = text.slice(0, 56);
      st.rxCount += 1;
      const m = text.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/);
      if (m) {
        const parsed = Number(m[0]);
        if (Number.isFinite(parsed)) st.lastNumeric = parsed;
      }
      return;
    }

    if (type === 'gpib_rx') {
      const nodeId = String(msg.nodeId ?? '');
      const text = String(msg.data ?? '').trim();
      const st = this.getGPIBState(nodeId);
      st.connected = true;
      st.lastRx = text.slice(0, 56);
      const m = text.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/);
      if (m) {
        const parsed = Number(m[0]);
        if (Number.isFinite(parsed)) st.lastNumeric = parsed;
      }
      return;
    }

    if (type === 'daq_ai') {
      const channel = sanitizeHardwareId(String(msg.channel ?? 'Dev1/ai0'), 48);
      const value = Number(msg.value ?? 0);
      if (Number.isFinite(value)) {
        this.daqChannelCache.set(channel, {
          channel,
          value,
          connected: true,
          updatedAt: Date.now(),
        });
      }
    }
  }

  public getDAQChannelLive(channel: string): DAQLiveChannelState | null {
    const clean = sanitizeHardwareId(channel, 48);
    const entry = this.daqChannelCache.get(clean);
    if (!entry) return null;
    if (Date.now() - entry.updatedAt > 4000) return null;
    return entry;
  }

  public pollDAQInput(
    channel: string,
    terminalConfig: 'RSE' | 'NRSE' | 'DIFF',
    sampleRate: number,
    minV: number,
    maxV: number,
  ) {
    if (!this.masterSocket || this.masterSocket.readyState !== WebSocket.OPEN) return;
    this.masterSocket.send(
      JSON.stringify({
        type: 'daq_read',
        channel: sanitizeHardwareId(channel, 48),
        terminalConfig,
        sampleRate: Math.max(10, Math.min(100000, sampleRate)),
        minV,
        maxV,
      }),
    );
  }

  public writeDAQOutput(channel: string, value: number) {
    if (!this.masterSocket || this.masterSocket.readyState !== WebSocket.OPEN) return;
    this.masterSocket.send(
      JSON.stringify({
        type: 'daq_write',
        channel: sanitizeHardwareId(channel, 48),
        value: Number(value.toFixed(4)),
      }),
    );
  }

  public getSerialState(nodeId: string): SerialPortConnection {
    let st = this.serialStates.get(nodeId);
    if (!st) {
      st = {
        connected: false,
        comAddress: 'COM3',
        viaBridge: false,
        baudRate: 115200,
        dataBits: 8,
        stopBits: 1,
        parity: 'none',
        flowControl: 'none',
        terminationChar: 'LF',
        dtr: true,
        rts: true,
        lastRx: 'READY',
        lastNumeric: 0,
        rxCount: 0,
        txCount: 0,
        portLabel: 'COM / Virtual',
      };
      this.serialStates.set(nodeId, st);
    }
    return st;
  }

  public getGPIBState(nodeId: string): GPIBBridgeConnection {
    let st = this.gpibStates.get(nodeId);
    if (!st) {
      st = {
        connected: false,
        url: 'ws://localhost:8765',
        resource: 'GPIB0::22::INSTR',
        lastRx: 'IEEE-488.2 IDLE',
        lastNumeric: 0,
        txCount: 0,
        statusByte: 0,
      };
      this.gpibStates.set(nodeId, st);
    }
    return st;
  }

  /**
   * Opens a physical COM port via PC Hardware Bridge (for Quest 3 MR / Windows COM3 / Linux /dev/ttyUSB0)
   * OR directly via Browser Web Serial API.
   */
  public async connectSerialNode(
    nodeId: string,
    comPort: string,
    config: SerialOpenConfig,
  ): Promise<{ ok: boolean; error?: string; mode?: 'pc_bridge' | 'webserial' }> {
    const cleanPort = sanitizeHardwareId(comPort, 32);

    // If Master PC Hardware Bridge is connected and a physical COM/tty address is specified, route via PC Bridge!
    if (
      this.masterSocket &&
      this.masterSocket.readyState === WebSocket.OPEN &&
      cleanPort &&
      !cleanPort.startsWith('WebSerial')
    ) {
      this.masterSocket.send(
        JSON.stringify({
          type: 'serial_open',
          nodeId,
          port: cleanPort,
          ...config,
        }),
      );
      const st = this.getSerialState(nodeId);
      st.connected = true;
      st.viaBridge = true;
      st.comAddress = cleanPort;
      st.baudRate = config.baudRate;
      st.dataBits = config.dataBits;
      st.stopBits = config.stopBits;
      st.parity = config.parity;
      st.flowControl = config.flowControl;
      st.terminationChar = config.terminationChar;
      st.dtr = config.dtrSignal;
      st.rts = config.rtsSignal;
      st.portLabel = `${cleanPort} (MR Bridge)`;
      st.lastRx = `BRIDGE OPEN ${cleanPort}`;
      this.notify();
      return { ok: true, mode: 'pc_bridge' };
    }

    const res = await this.connectWebSerial(nodeId, config);
    return { ...res, mode: 'webserial' };
  }

  public async connectWebSerial(
    nodeId: string,
    config: SerialOpenConfig,
  ): Promise<{ ok: boolean; error?: string }> {
    const nav = navigator as NavigatorWithSerial;
    if (!nav.serial) {
      return { ok: false, error: 'unsupported' };
    }

    try {
      await this.disconnectWebSerial(nodeId);
      const port = await nav.serial.requestPort();
      await port.open({
        baudRate: config.baudRate,
        dataBits: config.dataBits,
        stopBits: config.stopBits,
        parity: config.parity,
        flowControl: config.flowControl,
        bufferSize: config.bufferSize,
      });

      if (port.setSignals) {
        await port
          .setSignals({
            dataTerminalReady: config.dtrSignal,
            requestToSend: config.rtsSignal,
          })
          .catch(() => {});
      }

      this.serialPorts.set(nodeId, port);

      const info = port.getInfo ? port.getInfo() : {};
      const label = info.usbVendorId
        ? `USB ${info.usbVendorId.toString(16).toUpperCase()}:${(info.usbProductId ?? 0).toString(16).toUpperCase()}`
        : 'Web Serial';

      const st = this.getSerialState(nodeId);
      st.connected = true;
      st.viaBridge = false;
      st.comAddress = label;
      st.baudRate = config.baudRate;
      st.dataBits = config.dataBits;
      st.stopBits = config.stopBits;
      st.parity = config.parity;
      st.flowControl = config.flowControl;
      st.terminationChar = config.terminationChar;
      st.dtr = config.dtrSignal;
      st.rts = config.rtsSignal;
      st.portLabel = label;
      const pChar = config.parity === 'none' ? 'N' : config.parity === 'even' ? 'E' : 'O';
      st.lastRx = `OPEN ${config.baudRate} ${config.dataBits}${pChar}${config.stopBits}`;

      this.startSerialReadLoop(nodeId, port);
      void this.scanWebSerialPorts();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'failed' };
    }
  }

  public async setSerialSignals(nodeId: string, dtr: boolean, rts: boolean): Promise<void> {
    const st = this.getSerialState(nodeId);
    st.dtr = dtr;
    st.rts = rts;
    if (st.viaBridge && this.masterSocket && this.masterSocket.readyState === WebSocket.OPEN) {
      this.masterSocket.send(
        JSON.stringify({ type: 'serial_signals', nodeId, port: st.comAddress, dtr, rts }),
      );
      return;
    }
    const port = this.serialPorts.get(nodeId);
    if (port && port.setSignals && st.connected) {
      await port.setSignals({ dataTerminalReady: dtr, requestToSend: rts }).catch(() => {});
    }
  }

  private async startSerialReadLoop(nodeId: string, port: WebSerialPort) {
    if (!port.readable) return;
    const reader = port.readable.getReader();
    this.serialReaders.set(nodeId, reader);
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n|\r/);
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            const st = this.getSerialState(nodeId);
            st.lastRx = trimmed.slice(0, 52);
            st.rxCount += 1;
            const match = trimmed.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/);
            if (match) {
              const parsed = Number(match[0]);
              if (Number.isFinite(parsed)) st.lastNumeric = parsed;
            }
          }
        }
      }
    } catch {
      // Port closed or unplugged
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
      this.serialReaders.delete(nodeId);
    }
  }

  public async writeSerial(
    nodeId: string,
    text: string,
    termination: TerminationChar = 'LF',
  ): Promise<void> {
    const st = this.getSerialState(nodeId);
    st.txCount += 1;

    if (st.viaBridge && this.masterSocket && this.masterSocket.readyState === WebSocket.OPEN) {
      this.masterSocket.send(
        JSON.stringify({
          type: 'serial_write',
          nodeId,
          port: st.comAddress,
          data: text.slice(0, 256),
          termination,
        }),
      );
      return;
    }

    const port = this.serialPorts.get(nodeId);
    if (!port || !port.writable || !st.connected) {
      return;
    }

    try {
      const writer = port.writable.getWriter();
      const suffix = getLineEnding(termination);
      const payload = suffix && !text.endsWith(suffix) ? `${text}${suffix}` : text;
      const encoded = new TextEncoder().encode(payload);
      await writer.write(encoded);
      writer.releaseLock();
    } catch {
      // Ignore transient write failures
    }
  }

  public async disconnectWebSerial(nodeId: string): Promise<void> {
    const st = this.getSerialState(nodeId);
    if (st.viaBridge && this.masterSocket && this.masterSocket.readyState === WebSocket.OPEN) {
      this.masterSocket.send(
        JSON.stringify({ type: 'serial_close', nodeId, port: st.comAddress }),
      );
    }

    const reader = this.serialReaders.get(nodeId);
    if (reader) {
      try {
        await reader.cancel();
      } catch {
        // ignore
      }
      this.serialReaders.delete(nodeId);
    }
    const port = this.serialPorts.get(nodeId);
    if (port) {
      try {
        await port.close();
      } catch {
        // ignore
      }
      this.serialPorts.delete(nodeId);
    }
    st.connected = false;
    st.viaBridge = false;
    st.portLabel = 'COM / Virtual';
  }

  public connectGPIBBridge(nodeId: string, url: string, onStatus: (connected: boolean) => void) {
    // Also link to Master Bridge if same URL is already connected!
    if (this.masterSocket && this.masterSocket.readyState === WebSocket.OPEN) {
      const st = this.getGPIBState(nodeId);
      st.connected = true;
      st.url = this.masterStatus.url;
      st.lastRx = 'MR VISA BRIDGE OK';
      onStatus(true);
      return;
    }

    this.disconnectGPIBBridge(nodeId);
    if (!isValidWsBridgeUrl(url)) {
      onStatus(false);
      return;
    }

    const st = this.getGPIBState(nodeId);
    st.url = url.trim();
    try {
      const ws = new WebSocket(st.url);
      this.gpibSockets.set(nodeId, ws);

      ws.onopen = () => {
        st.connected = true;
        st.lastRx = 'VISA BRIDGE OK';
        onStatus(true);
      };

      ws.onmessage = (evt) => {
        const msg = String(evt.data ?? '').trim();
        if (!msg) return;
        st.lastRx = msg.slice(0, 56);
        const match = msg.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/);
        if (match) {
          const parsed = Number(match[0]);
          if (Number.isFinite(parsed)) st.lastNumeric = parsed;
        }
      };

      ws.onerror = () => {
        st.connected = false;
        onStatus(false);
      };

      ws.onclose = () => {
        st.connected = false;
        this.gpibSockets.delete(nodeId);
        onStatus(false);
      };
    } catch {
      st.connected = false;
      onStatus(false);
    }
  }

  public sendGPIBQuery(
    nodeId: string,
    opts: {
      board: number;
      pad: number;
      sad: number;
      resourceOverride?: string;
      command: string;
      eoi: boolean;
      eos: TerminationChar;
      timeoutMs: number;
      ren: boolean;
    },
  ) {
    const st = this.getGPIBState(nodeId);
    st.txCount += 1;
    const defaultResource =
      opts.sad > 0
        ? `GPIB${opts.board}::${opts.pad}::${opts.sad}::INSTR`
        : `GPIB${opts.board}::${opts.pad}::INSTR`;
    const resource = sanitizeHardwareId(opts.resourceOverride || defaultResource, 64);
    st.resource = resource;

    const payload = JSON.stringify({
      type: 'gpib_query',
      nodeId,
      resource,
      command: sanitizeHardwareId(opts.command, 128),
      eoi: opts.eoi,
      eos: opts.eos,
      timeoutMs: opts.timeoutMs,
      ren: opts.ren,
    });

    if (this.masterSocket && this.masterSocket.readyState === WebSocket.OPEN) {
      this.masterSocket.send(payload);
      return;
    }

    const ws = this.gpibSockets.get(nodeId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }

  public disconnectGPIBBridge(nodeId: string) {
    const ws = this.gpibSockets.get(nodeId);
    if (ws) {
      try {
        ws.close();
      } catch {
        // ignore
      }
      this.gpibSockets.delete(nodeId);
    }
    const st = this.getGPIBState(nodeId);
    st.connected = false;
  }

  /**
   * Calibrated IEEE-488.2 / SCPI responder used when physical USB-Serial or PC Hardware Bridge is offline.
   */
  public evaluateVirtualSCPI(
    command: string,
    profile: string,
    gpibAddr: number,
    simTime: number,
    injectedInput?: string,
    board = 0,
    sad = 0,
  ): { text: string; value: number } {
    const cmd = (injectedInput || command || 'MEAS:VOLT:DC?').trim().toUpperCase();
    const addrStr = sad > 0 ? `GPIB${board}::${gpibAddr}::${sad}` : `GPIB${board}::${gpibAddr}`;

    if (cmd.includes('*IDN?')) {
      const idns: Record<string, string> = {
        dmm_34461a: `KEYSIGHT,34461A,${addrStr},v3.0`,
        smu_2450: `KEITHLEY,2450-SMU,${addrStr},v1.7`,
        scope_tds: `TEKTRONIX,MSO44,${addrStr},v2.1`,
        psu_e3631a: `KEYSIGHT,E3631A-PSU,${addrStr},v2.4`,
        fgen_33500b: `KEYSIGHT,33500B-FG,${addrStr},v2.0`,
        vna_e5071c: `AGILENT,E5071C-VNA,${addrStr},v4.2`,
        serial_mcu: `ARDUINO-DAQ,MEGA2560,UART,v1.4`,
      };
      return { text: idns[profile] ?? `VISA,INSTR,${addrStr},1.0`, value: gpibAddr };
    }

    if (cmd === '*RST') return { text: 'OK *RST (DEFAULT)', value: 0 };
    if (cmd === '*CLS') return { text: 'OK *CLS (QUEUE CLR)', value: 0 };
    if (cmd === '*OPC?') return { text: '1', value: 1 };
    if (cmd === '*STB?') {
      const stb = Math.sin(simTime * 0.8) > 0.7 ? 64 : 16;
      return { text: `STB=${stb} (MAV)`, value: stb };
    }
    if (cmd.includes('SYST:ERR?')) return { text: '+0,"No error"', value: 0 };

    if (cmd.includes('TEMP')) {
      const v = 24.5 + Math.sin(simTime * 0.45) * 1.8 + Math.sin(simTime * 2.1) * 0.15;
      return { text: `+${v.toFixed(3)} C`, value: v };
    }

    if (cmd.includes('FREQ')) {
      const v = 50.0 + Math.sin(simTime * 0.7) * 0.35;
      return { text: `${v.toFixed(4)}E+00 Hz`, value: v };
    }

    if (cmd.includes('CURR')) {
      const v = 0.42 + Math.sin(simTime * 1.3) * 0.18 + Math.cos(simTime * 3.1) * 0.03;
      return { text: `+${v.toFixed(4)} A`, value: v };
    }

    if (cmd.includes('RES')) {
      const v = 998.4 + Math.sin(simTime * 0.5) * 3.2;
      return { text: `${v.toFixed(2)} OHM`, value: v };
    }

    if (cmd.includes('S21') || cmd.includes('CALC:DATA?')) {
      const v = -12.4 + Math.sin(simTime * 1.2) * 6.2;
      return { text: `${v.toFixed(2)} dB`, value: v };
    }

    const numMatch = cmd.match(/[-+]?\d*\.?\d+/);
    if ((cmd.startsWith('SET:') || cmd.startsWith('APPL')) && numMatch) {
      const v = Number(numMatch[0]);
      return { text: `ACK ${cmd}`, value: Number.isFinite(v) ? v : 0 };
    }

    const baseV =
      profile === 'smu_2450'
        ? 5.0 + Math.sin(simTime * 1.1) * 1.6
        : profile === 'psu_e3631a'
          ? 12.0 + Math.sin(simTime * 0.5) * 0.15
          : profile === 'fgen_33500b'
            ? 2.5 * Math.sin(simTime * 3.2)
            : profile === 'vna_e5071c'
              ? -8.5 + Math.cos(simTime * 1.5) * 4.2
              : profile === 'scope_tds'
                ? Math.sin(simTime * 2.8) * 3.8 + Math.sin(simTime * 8.4) * 0.9
                : 3.3 + Math.sin(simTime * 0.9) * 1.2 + Math.sin(simTime * 4.5) * 0.12;

    return {
      text: `${baseV >= 0 ? '+' : ''}${baseV.toFixed(4)} V`,
      value: baseV,
    };
  }

  public disposeAll() {
    this.disconnectMasterBridge();
    for (const id of Array.from(this.serialPorts.keys())) {
      this.disconnectWebSerial(id);
    }
    for (const id of Array.from(this.gpibSockets.keys())) {
      this.disconnectGPIBBridge(id);
    }
  }
}

export const hardwareBridge = new HardwareIOBridge();

/**
 * Generates a ready-to-run Python 3 Hardware Bridge for Windows/Linux/macOS lab PCs.
 * Connects physical COM Serial Ports (pyserial), GPIB/USB-TMC/VXI-11 Instruments (pyvisa),
 * and NI-DAQmx Chassis/Cards (nidaqmx) to Meta Quest 3 Mixed Reality over LAN WebSockets.
 */
export function generateLabBridgePythonScript(): string {
  return `#!/usr/bin/env python3
"""
VR.vi Lab Hardware Bridge (COM Serial + GPIB/NI-VISA + NI-DAQmx -> Meta Quest 3 MR)
Developer: Mücahit Korkmaz
Install dependencies on your lab PC:
  pip install websockets pyserial pyvisa nidaqmx
Run:
  python vrvi_bridge.py
Then connect from VR.vi (PC: ws://localhost:8765 or Quest 3 MR: ws://<PC-LAN-IP>:8765)
"""

import asyncio
import json
import re
import socket
import websockets

try:
    import serial
    import serial.tools.list_ports
except ImportError:
    serial = None

try:
    import pyvisa
except ImportError:
    pyvisa = None

try:
    import nidaqmx
    from nidaqmx.system import System as DAQSystem
except ImportError:
    nidaqmx = None
    DAQSystem = None

PORT = 8765
open_serial = {}
visa_rm = pyvisa.ResourceManager() if pyvisa else None


def get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def scan_hardware():
    serial_ports = []
    if serial:
        for p in serial.tools.list_ports.comports():
            vid_pid = f"{p.vid:04X}:{p.pid:04X}" if p.vid and p.pid else None
            serial_ports.append({
                "address": p.device,
                "description": p.description or "Serial Port",
                "vidPid": vid_pid,
            })

    gpib_resources = []
    if visa_rm:
        try:
            for res in visa_rm.list_resources():
                idn = "VISA Instrument"
                board, pad, sad = 0, 22, 0
                m = re.match(r"GPIB(\\d+)::(\\d+)(?:::(\\d+))?", res, re.I)
                if m:
                    board = int(m.group(1))
                    pad = int(m.group(2))
                    sad = int(m.group(3)) if m.group(3) else 0
                try:
                    inst = visa_rm.open_resource(res)
                    inst.timeout = 1000
                    idn = inst.query("*IDN?").strip()
                    inst.close()
                except Exception:
                    pass
                gpib_resources.append({
                    "resource": res,
                    "idn": idn,
                    "board": board,
                    "pad": pad,
                    "sad": sad,
                })
        except Exception:
            pass

    daq_devices = []
    if DAQSystem:
        try:
            for dev in DAQSystem.local().devices:
                daq_devices.append({
                    "name": dev.name,
                    "productType": dev.product_type,
                    "aiChannels": [c.name for c in dev.ai_physical_chans][:16],
                    "aoChannels": [c.name for c in dev.ao_physical_chans][:8],
                })
        except Exception:
            pass

    return {
        "type": "scan_result",
        "serialPorts": serial_ports,
        "gpibResources": gpib_resources,
        "daqDevices": daq_devices,
    }


async def handle_client(ws):
    print("[VR.vi Bridge] Client connected:", ws.remote_address)
    await ws.send(json.dumps(scan_hardware()))

    async def serial_poller():
        while True:
            for node_id, ser in list(open_serial.items()):
                try:
                    if ser.is_open and ser.in_waiting > 0:
                        line = ser.readline().decode("utf-8", errors="ignore").strip()
                        if line:
                            await ws.send(json.dumps({
                                "type": "serial_rx",
                                "nodeId": node_id,
                                "data": line,
                            }))
                except Exception:
                    pass
            await asyncio.sleep(0.05)

    poll_task = asyncio.create_task(serial_poller())
    try:
        async for raw in ws:
            msg = json.loads(raw)
            mtype = msg.get("type", "")

            if mtype == "scan":
                await ws.send(json.dumps(scan_hardware()))

            elif mtype == "serial_open" and serial:
                node_id = str(msg.get("nodeId", ""))
                port_name = str(msg.get("port", ""))
                baud = int(msg.get("baudRate", 115200))
                if node_id in open_serial:
                    try:
                        open_serial[node_id].close()
                    except Exception:
                        pass
                parity_map = {"none": serial.PARITY_NONE, "even": serial.PARITY_EVEN, "odd": serial.PARITY_ODD}
                ser = serial.Serial(
                    port=port_name,
                    baudrate=baud,
                    bytesize=int(msg.get("dataBits", 8)),
                    stopbits=int(msg.get("stopBits", 1)),
                    parity=parity_map.get(msg.get("parity", "none"), serial.PARITY_NONE),
                    rtscts=(msg.get("flowControl") == "hardware"),
                    timeout=0.1,
                )
                ser.dtr = bool(msg.get("dtrSignal", True))
                ser.rts = bool(msg.get("rtsSignal", True))
                open_serial[node_id] = ser
                await ws.send(json.dumps({"type": "serial_rx", "nodeId": node_id, "data": f"OPEN {port_name}@{baud}"}))

            elif mtype == "serial_write" and serial:
                node_id = str(msg.get("nodeId", ""))
                ser = open_serial.get(node_id)
                if ser and ser.is_open:
                    term_map = {"LF": "\\n", "CRLF": "\\r\\n", "CR": "\\r", "NONE": ""}
                    term = term_map.get(msg.get("termination", "LF"), "\\n")
                    ser.write((str(msg.get("data", "")) + term).encode("utf-8"))

            elif mtype == "serial_signals" and serial:
                ser = open_serial.get(str(msg.get("nodeId", "")))
                if ser and ser.is_open:
                    ser.dtr = bool(msg.get("dtr", True))
                    ser.rts = bool(msg.get("rts", True))

            elif mtype == "serial_close":
                ser = open_serial.pop(str(msg.get("nodeId", "")), None)
                if ser:
                    ser.close()

            elif mtype == "gpib_query" and visa_rm:
                node_id = str(msg.get("nodeId", ""))
                res = str(msg.get("resource", ""))
                cmd = str(msg.get("command", "*IDN?"))
                try:
                    inst = visa_rm.open_resource(res)
                    inst.timeout = int(msg.get("timeoutMs", 2000))
                    reply = inst.query(cmd).strip() if "?" in cmd else (inst.write(cmd) and "OK")
                    inst.close()
                    await ws.send(json.dumps({"type": "gpib_rx", "nodeId": node_id, "data": str(reply)}))
                except Exception as exc:
                    await ws.send(json.dumps({"type": "gpib_rx", "nodeId": node_id, "data": f"ERR: {exc}"}))

            elif mtype == "daq_read" and nidaqmx:
                ch = str(msg.get("channel", "Dev1/ai0"))
                try:
                    with nidaqmx.Task() as task:
                        task.ai_channels.add_ai_voltage_chan(
                            ch,
                            min_val=float(msg.get("minV", -10.0)),
                            max_val=float(msg.get("maxV", 10.0)),
                        )
                        val = float(task.read())
                    await ws.send(json.dumps({"type": "daq_ai", "channel": ch, "value": val}))
                except Exception:
                    pass

            elif mtype == "daq_write" and nidaqmx:
                ch = str(msg.get("channel", "Dev1/ao0"))
                val = float(msg.get("value", 0.0))
                try:
                    with nidaqmx.Task() as task:
                        task.ao_channels.add_ao_voltage_chan(ch)
                        task.write(val)
                except Exception:
                    pass
    finally:
        poll_task.cancel()
        print("[SpatialVI Bridge] Client disconnected")


async def main():
    lan_ip = get_lan_ip()
    print("===========================================================")
    print(" VR.vi Hardware Bridge Active (COM / GPIB / NI-DAQmx)")
    print(f" PC Local URL : ws://localhost:{PORT}")
    print(f" Quest 3 MR   : ws://{lan_ip}:{PORT}")
    print("===========================================================")
    async with websockets.serve(handle_client, "0.0.0.0", PORT):
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
`;
}
