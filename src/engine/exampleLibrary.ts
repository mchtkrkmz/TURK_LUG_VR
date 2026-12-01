import {
  ArrayOpMode,
  DAQSensorProfile,
  DataType,
  GPIBProfile,
  InvokeMethodName,
  LogOp,
  NODE_CATALOG,
  NodeKind,
  NodeParams,
  NumFormatMode,
  PropertyTargetProp,
  RoundOp,
  SerialFlowControl,
  SerialParity,
  StringCaseOp,
  SubVIRoutine,
  TerminationChar,
  TrigOp,
  VIGraph,
  VINode,
  VIWire,
  WaveformType,
} from '../types/vi';

export type ExampleDomain =
  | 'vision'
  | 'convert'
  | 'serial'
  | 'gpib'
  | 'arch'
  | 'cluster'
  | 'pid'
  | 'dsp'
  | 'logic'
  | 'math'
  | 'string'
  | 'daq';

export type ExampleDifficulty = 'basic' | 'intermediate' | 'advanced';

export interface ExampleDomainMeta {
  id: ExampleDomain;
  labelTr: string;
  labelEn: string;
  accent: string;
}

export const EXAMPLE_DOMAINS: ExampleDomainMeta[] = [
  { id: 'vision', labelTr: 'Kamera, IMAQdx & Gerçek Donanım MR', labelEn: 'Camera, IMAQdx Vision & Real MR', accent: '#0ea5e9' },
  { id: 'convert', labelTr: 'Tür Dönüşüm & İleri Dizi/Cluster', labelEn: 'Type Cast, Arrays & Clusters', accent: '#a78bfa' },
  { id: 'serial', labelTr: 'Serial / RS-232 / UART', labelEn: 'Serial / RS-232 / UART', accent: '#f43f5e' },
  { id: 'gpib', labelTr: 'GPIB IEEE-488.2 / SCPI', labelEn: 'GPIB IEEE-488.2 / SCPI', accent: '#ec4899' },
  { id: 'arch', labelTr: 'QMH / SubVI / Property / Global', labelEn: 'QMH / SubVI / Property / Global', accent: '#eab308' },
  { id: 'cluster', labelTr: 'Cluster & Dizi Yapıları', labelEn: 'Clusters & Arrays', accent: '#d97706' },
  { id: 'pid', labelTr: 'PID & Proses Kontrol', labelEn: 'PID & Process Control', accent: '#34d399' },
  { id: 'dsp', labelTr: 'DSP, FFT & Spektrogram', labelEn: 'DSP, FFT & Spectrogram', accent: '#06b6d4' },
  { id: 'logic', labelTr: 'Mantık & PLC Güvenlik', labelEn: 'Boolean Logic & PLC', accent: '#22c55e' },
  { id: 'math', labelTr: 'Matematik & Formül Düğümü', labelEn: 'Math & Formula Node', accent: '#f59e0b' },
  { id: 'string', labelTr: 'String & Protokol Çözücü', labelEn: 'Strings & Protocol Parsing', accent: '#f472b6' },
  { id: 'daq', labelTr: 'DAQmx, Sensör & Göstergeler', labelEn: 'DAQmx, Sensors & Gauges', accent: '#38bdf8' },
];

export interface ExampleCatalogItem {
  id: string;
  domain: ExampleDomain;
  difficulty: ExampleDifficulty;
  name: string;
  nameEn: string;
  summary: string;
  summaryEn: string;
  tags: string[];
  nodeCount: number;
  wireCount: number;
  buildGraph: () => VIGraph;
}

function mkNode(
  id: string,
  kind: NodeKind,
  label: string,
  position: [number, number, number],
  overrides: Partial<NodeParams> = {},
): VINode {
  return {
    id,
    kind,
    label,
    position,
    params: { ...NODE_CATALOG[kind].defaultParams, ...overrides },
  };
}

function mkWire(
  id: string,
  fromNodeId: string,
  fromPortId: string,
  toNodeId: string,
  toPortId: string,
  dataType: DataType,
): VIWire {
  return { id, fromNodeId, fromPortId, toNodeId, toPortId, dataType };
}

function makeItem(
  id: string,
  domain: ExampleDomain,
  difficulty: ExampleDifficulty,
  name: string,
  nameEn: string,
  summary: string,
  summaryEn: string,
  tags: string[],
  buildGraph: () => VIGraph,
): ExampleCatalogItem {
  const sample = buildGraph();
  return {
    id,
    domain,
    difficulty,
    name,
    nameEn,
    summary,
    summaryEn,
    tags,
    nodeCount: sample.nodes.length,
    wireCount: sample.wires.length,
    buildGraph,
  };
}

// ============================================================================
// 1. SERIAL PORT / RS-232 / RS-485 / UART — 24 WORKING EXAMPLES
// ============================================================================
const SERIAL_SPECS: {
  slug: string;
  tr: string;
  en: string;
  descTr: string;
  descEn: string;
  baud: number;
  dataBits: 7 | 8;
  stopBits: 1 | 2;
  parity: SerialParity;
  flow: SerialFlowControl;
  term: TerminationChar;
  cmd: string;
  indicator: 'waveform_scope' | 'seven_seg' | 'numeric_gauge' | 'color_box' | 'thermometer' | 'waveform_strip';
  diff: ExampleDifficulty;
}[] = [
  { slug: 'arduino-115200', tr: 'Arduino MEGA 115200 8N1 Telemetri', en: 'Arduino MEGA 115200 8N1 Telemetry', descTr: 'USB-UART üzerinden gerçek zamanlı sensör verisi okuma ve osiloskop çizimi.', descEn: 'Real-time USB-UART telemetry streamed to oscilloscope and console.', baud: 115200, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'LF', cmd: 'MEAS:VOLT:DC?', indicator: 'waveform_scope', diff: 'basic' },
  { slug: 'rs232-9600-plc', tr: 'RS-232 9600 8E1 PLC İzleme', en: 'RS-232 9600 8E1 PLC Monitor', descTr: 'Çift pariteli endüstriyel RS-232 hattından 7-Segment ekrana veri aktarımı.', descEn: 'Even-parity industrial RS-232 readout on 7-Segment LED bench display.', baud: 9600, dataBits: 8, stopBits: 1, parity: 'even', flow: 'none', term: 'CRLF', cmd: 'MEAS:TEMP?', indicator: 'seven_seg', diff: 'basic' },
  { slug: 'rs485-rts-cts', tr: 'RS-485 Donanım Akış Kontrollü (RTS/CTS)', en: 'RS-485 Hardware Flow Control (RTS/CTS)', descTr: 'RTS/CTS akış kontrollü 38400 baud hattında şerit grafik kaydı.', descEn: 'Hardware handshaking 38400 baud line plotted on dual strip chart.', baud: 38400, dataBits: 8, stopBits: 1, parity: 'none', flow: 'hardware', term: 'CRLF', cmd: 'MEAS:CURR?', indicator: 'waveform_strip', diff: 'intermediate' },
  { slug: 'gps-nmea-4800', tr: 'GPS NMEA-0183 4800 Baud Çözücü', en: 'GPS NMEA-0183 4800 Baud Parser', descTr: '4800 8N1 GPS seri akışından sayısal veri ve konsol günlüğü.', descEn: '4800 8N1 NMEA stream parsed to console and numeric gauge.', baud: 4800, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'CRLF', cmd: '*IDN?', indicator: 'numeric_gauge', diff: 'basic' },
  { slug: 'esp32-921600', tr: 'ESP32 Yüksek Hızlı 921600 Baud Akış', en: 'ESP32 High-Speed 921600 Baud Stream', descTr: 'Maksimum USB-UART hızında düşük gecikmeli osiloskop örneklemesi.', descEn: 'Maximum speed USB-UART streaming into high-rate oscilloscope.', baud: 921600, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'LF', cmd: 'MEAS:VOLT:DC?', indicator: 'waveform_scope', diff: 'intermediate' },
  { slug: 'scale-7e2', tr: 'Laboratuvar Terazi 2400 7E2 Protokolü', en: 'Lab Analytical Scale 2400 7E2', descTr: '7 veri biti, çift parite, 2 stop biti kullanan klasik terazi bağlantısı.', descEn: '7-data-bit, even parity, 2-stop-bit precision balance interface.', baud: 2400, dataBits: 7, stopBits: 2, parity: 'even', flow: 'none', term: 'CRLF', cmd: 'MEAS:RES?', indicator: 'seven_seg', diff: 'intermediate' },
  { slug: 'cnc-grbl-115200', tr: 'CNC GRBL Seri Komut Gönderici', en: 'CNC GRBL Serial G-Code Streamer', descTr: 'Seri porta koordinat/komut gönderen ve geri bildirimi konsolda izleyen VI.', descEn: 'Streams commands over serial port with live terminal echo.', baud: 115200, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'LF', cmd: 'SET:12.5', indicator: 'numeric_gauge', diff: 'basic' },
  { slug: 'thermal-uart-19200', tr: 'UART Sıcaklık Odası 19200 8O1', en: 'UART Thermal Chamber 19200 8O1', descTr: 'Tek pariteli 19200 baud sıcaklık verisini 3B Termometreye bağlar.', descEn: 'Odd-parity 19200 baud thermal chamber feed into 3D Thermometer.', baud: 19200, dataBits: 8, stopBits: 1, parity: 'odd', flow: 'none', term: 'CR', cmd: 'MEAS:TEMP?', indicator: 'thermometer', diff: 'basic' },
  { slug: 'modbus-rtu-57600', tr: 'Modbus RTU 57600 8N2 Seri Köprü', en: 'Modbus RTU 57600 8N2 Serial Bridge', descTr: '2 stop bitli 57600 baud seri kanalından seviye çubuğu izleme.', descEn: '57600 8N2 serial channel driving 12-segment LED VU meter.', baud: 57600, dataBits: 8, stopBits: 2, parity: 'none', flow: 'none', term: 'NONE', cmd: 'MEAS:CURR?', indicator: 'color_box', diff: 'intermediate' },
  { slug: 'stm32-230400', tr: 'STM32 CDC-ACM 230400 Baud DSP', en: 'STM32 CDC-ACM 230400 Baud DSP', descTr: 'STM32 mikrodenetleyiciden gelen veriyi alçak geçiren filtreyle temizler.', descEn: 'Acquires STM32 CDC stream and smooths via low-pass filter.', baud: 230400, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'LF', cmd: 'MEAS:VOLT:DC?', indicator: 'waveform_scope', diff: 'intermediate' },
  { slug: 'lidar-460800', tr: 'LiDAR Tarayıcı 460800 Baud Akış', en: 'LiDAR Scanner 460800 Baud Feed', descTr: 'Yüksek hızlı seri LiDAR mesafe verisi ve hata kümesi kontrolü.', descEn: 'High-rate serial LiDAR feed with Error Cluster verification.', baud: 460800, dataBits: 8, stopBits: 1, parity: 'none', flow: 'hardware', term: 'LF', cmd: 'MEAS:FREQ?', indicator: 'waveform_strip', diff: 'advanced' },
  { slug: 'legacy-1200-modem', tr: 'Eski Tip 1200 Baud Telemetri Hattı', en: 'Legacy 1200 Baud Telemetry Line', descTr: 'Düşük hızda uzun mesafeli 1200 7O1 seri sensör okuması.', descEn: 'Long-haul 1200 7O1 low-speed telemetry monitor.', baud: 1200, dataBits: 7, stopBits: 1, parity: 'odd', flow: 'none', term: 'CR', cmd: 'MEAS:VOLT:DC?', indicator: 'seven_seg', diff: 'basic' },
  { slug: 'dmm-rs232-9600', tr: 'RS-232 Multimetre Voltaj Kaydedici', en: 'RS-232 Bench DMM Voltage Logger', descTr: '9600 8N1 RS-232 portundan gerilim ölçümü ve şerit grafik kaydı.', descEn: '9600 8N1 RS-232 multimeter readout into scrolling strip chart.', baud: 9600, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'CRLF', cmd: 'MEAS:VOLT:DC?', indicator: 'waveform_strip', diff: 'basic' },
  { slug: 'rfid-reader-9600', tr: 'RFID Seri Kart Okuyucu Konsolu', en: 'RFID Serial Tag Reader Console', descTr: 'Seri porttan gelen ASCII kimlik dizilerini konsolda görüntüler.', descEn: 'Captures incoming ASCII serial ID frames on live console.', baud: 9600, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'CR', cmd: '*IDN?', indicator: 'seven_seg', diff: 'basic' },
  { slug: 'inverter-19200', tr: 'Motor Sürücü (VFD) 19200 Hz İzleme', en: 'VFD Motor Drive 19200 Hz Monitor', descTr: 'Frekans konvertörü akım ve hız verilerini kadran üzerinde izler.', descEn: 'Monitors VFD drive frequency and current on analog dial.', baud: 19200, dataBits: 8, stopBits: 1, parity: 'even', flow: 'none', term: 'LF', cmd: 'MEAS:FREQ?', indicator: 'numeric_gauge', diff: 'intermediate' },
  { slug: 'battery-bms-57600', tr: 'Batarya BMS 57600 Hücre Gerilimi', en: 'Battery BMS 57600 Cell Monitor', descTr: 'Lityum batarya paketinden seri gerilim ve LED VU seviye izleme.', descEn: 'Lithium BMS serial voltage monitor with 12-LED bargraph.', baud: 57600, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'CRLF', cmd: 'MEAS:VOLT:DC?', indicator: 'color_box', diff: 'intermediate' },
  { slug: 'solar-mppt-115200', tr: 'Solar MPPT Seri Güç Analizörü', en: 'Solar MPPT Serial Power Analyzer', descTr: 'Güneş invertörü seri port verilerini güç göstergesine aktarır.', descEn: 'Solar MPPT charge controller telemetry on 3D scope & terminal.', baud: 115200, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'LF', cmd: 'MEAS:CURR?', indicator: 'waveform_scope', diff: 'intermediate' },
  { slug: 'cryo-sensor-9600', tr: 'Kriyojenik Sıcaklık Seri Okuyucu', en: 'Cryogenic Temp Serial Reader', descTr: 'Hassas kriyojenik kontrolör 9600 7E1 seri sıcaklık izleme.', descEn: 'Precision 9600 7E1 cryogenic temperature monitor.', baud: 9600, dataBits: 7, stopBits: 1, parity: 'even', flow: 'hardware', term: 'CRLF', cmd: 'MEAS:TEMP?', indicator: 'thermometer', diff: 'advanced' },
  { slug: 'vacuum-gauge-38400', tr: 'Vakum Ölçer 38400 Baud Seri Panel', en: 'Vacuum Gauge 38400 Baud Panel', descTr: 'Vakum odası seri sensör okumasını 7-Segment ekranda izler.', descEn: 'Vacuum chamber serial telemetry on crisp 7-segment display.', baud: 38400, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'CR', cmd: 'MEAS:RES?', indicator: 'seven_seg', diff: 'intermediate' },
  { slug: 'oscillo-uart-230400', tr: 'Gömülü ADC 230400 Baud Osiloskop', en: 'Embedded ADC 230400 Baud Scope', descTr: 'Mikrodenetleyici ADC örneklerini 230400 baud ile canlı çizer.', descEn: 'Streams microcontroller ADC samples at 230400 baud to scope.', baud: 230400, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'LF', cmd: 'MEAS:VOLT:DC?', indicator: 'waveform_scope', diff: 'intermediate' },
  { slug: 'gas-analyzer-19200', tr: 'Gaz Analizörü 19200 8N2 Alarm', en: 'Gas Analyzer 19200 8N2 Alarm', descTr: 'Seri gaz sensör verisini eşik karşılaştırıcı ve alarm LED ile izler.', descEn: 'Serial gas analyzer feed wired to threshold alarm LED.', baud: 19200, dataBits: 8, stopBits: 2, parity: 'none', flow: 'none', term: 'CRLF', cmd: 'MEAS:CURR?', indicator: 'color_box', diff: 'advanced' },
  { slug: 'robot-arm-115200', tr: 'Robot Kol Seri Açı Geri Bildirimi', en: 'Robot Arm Serial Joint Feedback', descTr: 'Seri servodan gelen eklem verisini şerit kayıt grafiğine basar.', descEn: 'Captures robot joint serial feedback onto dual strip chart.', baud: 115200, dataBits: 8, stopBits: 1, parity: 'none', flow: 'hardware', term: 'LF', cmd: 'SET:45.0', indicator: 'waveform_strip', diff: 'advanced' },
  { slug: 'weather-uart-4800', tr: 'Meteoroloji İstasyonu 4800 Baud', en: 'Weather Station 4800 Baud UART', descTr: '4800 baud meteoroloji sensör dizisini termometre ve konsola bağlar.', descEn: '4800 baud weather sensor linked to 3D thermometer & console.', baud: 4800, dataBits: 8, stopBits: 1, parity: 'none', flow: 'none', term: 'CRLF', cmd: 'MEAS:TEMP?', indicator: 'thermometer', diff: 'basic' },
  { slug: 'lab-bus-300', tr: '300 Baud Ultra-Kararlı Kalibrasyon', en: '300 Baud Ultra-Stable Calibration', descTr: '300 8O2 yüksek parazit bağışıklıklı seri kalibrasyon hattı.', descEn: '300 8O2 noise-immune serial calibration link with error check.', baud: 300, dataBits: 8, stopBits: 2, parity: 'odd', flow: 'hardware', term: 'CRLF', cmd: 'MEAS:VOLT:DC?', indicator: 'seven_seg', diff: 'advanced' },
];

const serialExamples: ExampleCatalogItem[] = SERIAL_SPECS.map((s) =>
  makeItem(
    `serial-${s.slug}`,
    'serial',
    s.diff,
    s.tr,
    s.en,
    s.descTr,
    s.descEn,
    ['Serial', 'VISA', `${s.baud}`, s.parity.toUpperCase()],
    () => ({
      name: s.tr,
      nameEn: s.en,
      description: s.descTr,
      nodes: [
        mkNode('s_cmd', 'string_control', 'TX Komut', [-0.95, 1.48, -0.2], { stringValue: s.cmd }),
        mkNode('s_port', 'visa_serial', `VISA ${s.baud}`, [-0.36, 1.42, -0.22], {
          baudRate: s.baud,
          dataBits: s.dataBits,
          stopBits: s.stopBits,
          parity: s.parity,
          flowControl: s.flow,
          terminationChar: s.term,
          scpiCommand: s.cmd,
        }),
        mkNode('s_err', 'error_handler', 'VISA Hata', [0.22, 1.06, -0.2], {}),
        mkNode('s_ind', s.indicator, 'Canlı Ölçüm', [0.42, 1.54, -0.24], { min: -5, max: 50 }),
        mkNode('s_term', 'string_console', 'RX Konsol', [0.96, 1.24, -0.2], {}),
      ],
      wires: [
        mkWire('sw1', 's_cmd', 'out_str', 's_port', 'in_tx', 'STR'),
        mkWire('sw2', 's_port', 'out_val', 's_ind', s.indicator === 'waveform_scope' || s.indicator === 'waveform_strip' ? 'in_ch1' : 'in_val', 'DBL'),
        mkWire('sw3', 's_port', 'out_rx', 's_term', 'in_str', 'STR'),
        mkWire('sw4', 's_port', 'out_err', 's_err', 'in_err', 'ERR'),
      ],
    }),
  ),
);

// ============================================================================
// 2. GPIB IEEE-488.2 / SCPI BENCH INSTRUMENTS — 24 WORKING EXAMPLES
// ============================================================================
const GPIB_SPECS: {
  slug: string;
  tr: string;
  en: string;
  profile: GPIBProfile;
  board: number;
  pad: number;
  sad: number;
  cmd: string;
  eoi: boolean;
  eos: TerminationChar;
  ind: 'seven_seg' | 'waveform_scope' | 'fft_spectrum' | 'numeric_gauge' | 'color_box' | 'thermometer';
  diff: ExampleDifficulty;
}[] = [
  { slug: 'dmm-34461a-dc', tr: 'Keysight 34461A DC Voltaj (GPIB0::22)', en: 'Keysight 34461A DC Voltage (GPIB0::22)', profile: 'dmm_34461a', board: 0, pad: 22, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'LF', ind: 'seven_seg', diff: 'basic' },
  { slug: 'dmm-34461a-res', tr: 'Keysight 34461A 4-Telli Direnç Ölçümü', en: 'Keysight 34461A 4-Wire Resistance', profile: 'dmm_34461a', board: 0, pad: 22, sad: 0, cmd: 'MEAS:RES?', eoi: true, eos: 'LF', ind: 'seven_seg', diff: 'basic' },
  { slug: 'dmm-34461a-temp', tr: 'Keysight 34461A RTD Sıcaklık Tarama', en: 'Keysight 34461A RTD Temp Scan', profile: 'dmm_34461a', board: 0, pad: 23, sad: 0, cmd: 'MEAS:TEMP?', eoi: true, eos: 'CRLF', ind: 'thermometer', diff: 'basic' },
  { slug: 'dmm-34461a-freq', tr: 'Keysight 34461A Frekans Sayacı', en: 'Keysight 34461A Frequency Counter', profile: 'dmm_34461a', board: 0, pad: 24, sad: 0, cmd: 'MEAS:FREQ?', eoi: true, eos: 'LF', ind: 'numeric_gauge', diff: 'basic' },
  { slug: 'smu-2450-iv', tr: 'Keithley 2450 SMU Akım-Gerilim (GPIB0::18)', en: 'Keithley 2450 SMU I-V Sweep (GPIB0::18)', profile: 'smu_2450', board: 0, pad: 18, sad: 0, cmd: 'MEAS:CURR?', eoi: true, eos: 'LF', ind: 'waveform_scope', diff: 'intermediate' },
  { slug: 'smu-2450-volt', tr: 'Keithley 2450 Kaynak Voltaj Doğrulama', en: 'Keithley 2450 Source Voltage Verify', profile: 'smu_2450', board: 0, pad: 18, sad: 96, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'CRLF', ind: 'seven_seg', diff: 'intermediate' },
  { slug: 'smu-2450-idn', tr: 'Keithley 2450 *IDN? Kimlik & Durum', en: 'Keithley 2450 *IDN? Identity Query', profile: 'smu_2450', board: 0, pad: 19, sad: 0, cmd: '*IDN?', eoi: true, eos: 'LF', ind: 'numeric_gauge', diff: 'basic' },
  { slug: 'smu-2450-stb', tr: 'Keithley 2450 IEEE-488.2 *STB? SRQ Anketi', en: 'Keithley 2450 *STB? Serial Poll', profile: 'smu_2450', board: 0, pad: 20, sad: 0, cmd: '*STB?', eoi: true, eos: 'LF', ind: 'color_box', diff: 'advanced' },
  { slug: 'scope-mso44-wave', tr: 'Tektronix MSO44 Dalga Yakalama (GPIB0::7)', en: 'Tektronix MSO44 Waveform Capture', profile: 'scope_tds', board: 0, pad: 7, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'LF', ind: 'waveform_scope', diff: 'intermediate' },
  { slug: 'scope-mso44-fft', tr: 'Tektronix MSO44 Canlı FFT Spektrum', en: 'Tektronix MSO44 Live FFT Spectrum', profile: 'scope_tds', board: 0, pad: 7, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'LF', ind: 'fft_spectrum', diff: 'advanced' },
  { slug: 'psu-e3631a-12v', tr: 'Keysight E3631A Güç Kaynağı (GPIB0::5)', en: 'Keysight E3631A Power Supply (GPIB0::5)', profile: 'psu_e3631a', board: 0, pad: 5, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'CRLF', ind: 'seven_seg', diff: 'basic' },
  { slug: 'psu-e3631a-curr', tr: 'Keysight E3631A Yük Akımı İzleme', en: 'Keysight E3631A Load Current Monitor', profile: 'psu_e3631a', board: 0, pad: 5, sad: 0, cmd: 'MEAS:CURR?', eoi: true, eos: 'LF', ind: 'color_box', diff: 'basic' },
  { slug: 'fgen-33500b-out', tr: 'Keysight 33500B Sinyal Üreteci (GPIB0::10)', en: 'Keysight 33500B Function Gen (GPIB0::10)', profile: 'fgen_33500b', board: 0, pad: 10, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'LF', ind: 'waveform_scope', diff: 'basic' },
  { slug: 'fgen-33500b-fft', tr: 'Keysight 33500B Harmonik Analizi', en: 'Keysight 33500B Harmonic FFT Analysis', profile: 'fgen_33500b', board: 0, pad: 10, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'LF', ind: 'fft_spectrum', diff: 'intermediate' },
  { slug: 'vna-e5071c-s21', tr: 'Agilent E5071C VNA S21 Kazanç (GPIB1::16)', en: 'Agilent E5071C VNA S21 Gain (GPIB1::16)', profile: 'vna_e5071c', board: 1, pad: 16, sad: 0, cmd: 'CALC:DATA? S21', eoi: true, eos: 'LF', ind: 'waveform_scope', diff: 'advanced' },
  { slug: 'vna-e5071c-meter', tr: 'Agilent E5071C RF Zayıflama Ölçer', en: 'Agilent E5071C RF Attenuation Meter', profile: 'vna_e5071c', board: 1, pad: 16, sad: 98, cmd: 'CALC:DATA? S21', eoi: false, eos: 'CRLF', ind: 'numeric_gauge', diff: 'advanced' },
  { slug: 'gpib-rst-cls', tr: 'IEEE-488.2 *RST / *OPC? Senkronizasyon', en: 'IEEE-488.2 *RST / *OPC? Sync Check', profile: 'dmm_34461a', board: 0, pad: 12, sad: 0, cmd: '*OPC?', eoi: true, eos: 'LF', ind: 'seven_seg', diff: 'intermediate' },
  { slug: 'gpib-syst-err', tr: 'SCPI SYST:ERR? Cihaz Hata Kuyruğu', en: 'SCPI SYST:ERR? Error Queue Poll', profile: 'smu_2450', board: 0, pad: 14, sad: 0, cmd: 'SYST:ERR?', eoi: true, eos: 'LF', ind: 'seven_seg', diff: 'intermediate' },
  { slug: 'gpib1-bus-dmm', tr: 'GPIB1 İkinci Kart Multimetre Hattı', en: 'GPIB1 Secondary Controller Bus DMM', profile: 'dmm_34461a', board: 1, pad: 8, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'CR', ind: 'numeric_gauge', diff: 'intermediate' },
  { slug: 'gpib-sad-102', tr: 'GPIB İkincil Adresli (SAD 102) Ölçüm', en: 'GPIB Secondary Address (SAD 102)', profile: 'scope_tds', board: 0, pad: 4, sad: 102, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'LF', ind: 'waveform_scope', diff: 'advanced' },
  { slug: 'gpib-eoi-off', tr: 'EOI Kapalı / CRLF EOS Modlu Cihaz', en: 'EOI Disabled / CRLF EOS Legacy Mode', profile: 'psu_e3631a', board: 0, pad: 9, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: false, eos: 'CRLF', ind: 'seven_seg', diff: 'advanced' },
  { slug: 'gpib-burnin-temp', tr: 'GPIB Burn-In Fırın Sıcaklık Doğrulama', en: 'GPIB Burn-In Oven Temp Verification', profile: 'dmm_34461a', board: 0, pad: 25, sad: 0, cmd: 'MEAS:TEMP?', eoi: true, eos: 'LF', ind: 'thermometer', diff: 'intermediate' },
  { slug: 'gpib-psu-vu', tr: 'GPIB Güç Rayı VU Seviye Monitörü', en: 'GPIB Power Rail VU Bar Monitor', profile: 'psu_e3631a', board: 2, pad: 6, sad: 0, cmd: 'MEAS:VOLT:DC?', eoi: true, eos: 'LF', ind: 'color_box', diff: 'intermediate' },
  { slug: 'gpib-vna-fft', tr: 'GPIB RF Spektrum & S21 Dalgalanma', en: 'GPIB RF Spectrum & S21 Ripple', profile: 'vna_e5071c', board: 1, pad: 17, sad: 0, cmd: 'CALC:DATA? S21', eoi: true, eos: 'LF', ind: 'fft_spectrum', diff: 'advanced' },
];

const gpibExamples: ExampleCatalogItem[] = GPIB_SPECS.map((g) =>
  makeItem(
    `gpib-${g.slug}`,
    'gpib',
    g.diff,
    g.tr,
    g.en,
    `GPIB${g.board}::${g.pad}${g.sad > 0 ? `::${g.sad}` : ''}::INSTR üzerinde ${g.cmd} SCPI sorgusu ve hata kümesi izleme.`,
    `SCPI query ${g.cmd} over GPIB${g.board}::${g.pad}${g.sad > 0 ? `::${g.sad}` : ''}::INSTR with Error Cluster monitoring.`,
    ['GPIB', 'IEEE-488.2', 'SCPI', `PAD:${g.pad}`],
    () => ({
      name: g.tr,
      nameEn: g.en,
      description: `GPIB${g.board}::${g.pad} ${g.cmd}`,
      nodes: [
        mkNode('g_cmd', 'string_control', 'SCPI Sorgu', [-0.96, 1.48, -0.2], { stringValue: g.cmd }),
        mkNode('g_inst', 'gpib_instrument', `GPIB${g.board}::${g.pad}`, [-0.36, 1.44, -0.22], {
          gpibBoard: g.board,
          gpibAddress: g.pad,
          gpibSecondaryAddress: g.sad,
          gpibProfile: g.profile,
          gpibEoi: g.eoi,
          gpibEosMode: g.eos,
          scpiCommand: g.cmd,
        }),
        mkNode('g_err', 'error_handler', 'IEEE-488 Hata', [0.22, 1.05, -0.2], {}),
        mkNode('g_ind', g.ind, 'Ölçüm Ekranı', [0.42, 1.54, -0.24], { min: -20, max: 40 }),
        mkNode('g_term', 'string_console', 'SCPI Yanıt', [0.96, 1.24, -0.2], {}),
      ],
      wires: [
        mkWire('gw1', 'g_cmd', 'out_str', 'g_inst', 'in_cmd', 'STR'),
        mkWire('gw2', 'g_inst', 'out_val', 'g_ind', g.ind === 'waveform_scope' ? 'in_ch1' : g.ind === 'fft_spectrum' ? 'in_sig' : 'in_val', 'DBL'),
        mkWire('gw3', 'g_inst', 'out_resp', 'g_term', 'in_str', 'STR'),
        mkWire('gw4', 'g_inst', 'out_err', 'g_err', 'in_err', 'ERR'),
      ],
    }),
  ),
);

// ============================================================================
// 3. LABVIEW ARCHITECTURE: QMH, SUBVI, GLOBAL, PROPERTY, INVOKE, SHIFT REG, EVENT — 24 EXAMPLES
// ============================================================================
const SUBVI_LIST: { r: SubVIRoutine; tr: string; en: string; descTr: string; descEn: string }[] = [
  { r: 'kalman_1d', tr: 'SubVI: 1B Kalman Filtresi', en: 'SubVI: 1D Kalman Filter', descTr: 'Gürültülü DAQ sensör sinyalini kapsüllenmiş Kalman SubVI ile kestirir.', descEn: 'Estimates clean signal from noisy DAQ input using a 1D Kalman SubVI.' },
  { r: 'rms_db_converter', tr: 'SubVI: RMS ve Desibel (dB) Dönüştürücü', en: 'SubVI: RMS & Decibel (dB) Converter', descTr: 'Canlı dalganın RMS değerini hesaplayıp referansa göre dB çıkış verir.', descEn: 'Computes sliding RMS and logs 20*log10(RMS/Ref) inside a SubVI.' },
  { r: 'thermocouple_linearize', tr: 'SubVI: Tip-K Termokupl Doğrusallaştırma', en: 'SubVI: Type-K Thermocouple Linearizer', descTr: 'Milivolt sensör sinyalini NIST Tip-K polinomu ile °C sıcaklığa çevirir.', descEn: 'Converts mV input to °C via NIST Type-K polynomial SubVI.' },
  { r: 'butterworth_2nd', tr: 'SubVI: 2. Derece Butterworth Filtre', en: 'SubVI: 2nd-Order Butterworth Filter', descTr: 'İkinci derece alçak geçiren Butterworth filtresini alt VI olarak çalıştırır.', descEn: 'Encapsulated 2nd-order Butterworth IIR filter SubVI.' },
  { r: 'hysteresis_relay', tr: 'SubVI: Histerezis Röle Kontrolörü', en: 'SubVI: Hysteresis Relay Controller', descTr: 'Alt ve üst eşik bandıyla gürültüye dayanıklı Schmitt tetik rölesi.', descEn: 'Noise-immune Schmitt hysteresis relay encapsulated as a SubVI.' },
  { r: 'pwm_modulator', tr: 'SubVI: PWM Darbe Genişlik Modülatörü', en: 'SubVI: PWM Pulse Width Modulator', descTr: 'Analog kontrol sinyalini değişken görev çevrimli PWM çıkışına çevirir.', descEn: 'Converts analog setpoint into variable duty-cycle PWM output.' },
  { r: 'moving_median', tr: 'SubVI: 7-Örnekli Medyan Filtre', en: 'SubVI: 7-Point Moving Median Filter', descTr: 'Ani darbe (spike) gürültülerini medyan penceresiyle bastırır.', descEn: 'Rejects impulse spikes via 7-sample moving median SubVI.' },
  { r: 'unit_converter', tr: 'SubVI: °C / °F / Kelvin Birim Dönüştürücü', en: 'SubVI: °C / °F / Kelvin Unit Converter', descTr: 'Sıcaklık verisini eş zamanlı Fahrenheit ve Kelvin formatlarına çevirir.', descEn: 'Converts Celsius telemetry to Fahrenheit and Kelvin simultaneously.' },
];

const archExamples: ExampleCatalogItem[] = [
  // 8 SubVI examples
  ...SUBVI_LIST.map((sv) =>
    makeItem(
      `arch-subvi-${sv.r}`,
      'arch',
      'intermediate',
      sv.tr,
      sv.en,
      sv.descTr,
      sv.descEn,
      ['SubVI', 'Architecture', sv.r],
      () => ({
        name: sv.tr,
        nameEn: sv.en,
        description: sv.descTr,
        nodes: [
          mkNode('a_src', 'daq_input', 'DAQ Sensör', [-0.96, 1.5, -0.22], { sensorProfile: 'vibration', noiseLevel: 0.9 }),
          mkNode('a_ref', 'numeric_knob', 'Param B', [-0.96, 1.12, -0.18], { value: 2.0, min: 0.2, max: 10 }),
          mkNode('a_sub', 'subvi_node', sv.tr.replace('SubVI: ', ''), [-0.26, 1.38, -0.22], { subviRoutine: sv.r }),
          mkNode('a_scope', 'waveform_strip', 'Ham vs SubVI', [0.54, 1.52, -0.26], { min: -10, max: 10 }),
          mkNode('a_led', 'bool_led', 'SubVI Bayrak', [0.36, 1.06, -0.18], {}),
          mkNode('a_term', 'string_console', 'SubVI Bilgi', [0.96, 1.12, -0.2], {}),
        ],
        wires: [
          mkWire('aw1', 'a_src', 'out_val', 'a_sub', 'in_a', 'DBL'),
          mkWire('aw2', 'a_ref', 'out_val', 'a_sub', 'in_b', 'DBL'),
          mkWire('aw3', 'a_src', 'out_val', 'a_scope', 'in_ch1', 'DBL'),
          mkWire('aw4', 'a_sub', 'out_res', 'a_scope', 'in_ch2', 'DBL'),
          mkWire('aw5', 'a_sub', 'out_bool', 'a_led', 'in_bool', 'BOOL'),
          mkWire('aw6', 'a_sub', 'out_str', 'a_term', 'in_str', 'STR'),
        ],
      }),
    ),
  ),
  // 4 QMH Producer-Consumer Message Handler examples
  ...(['MEASURE', 'CALIBRATE', 'ALARM', 'LOG'] as const).map((topic, i) =>
    makeItem(
      `arch-qmh-${topic.toLowerCase()}`,
      'arch',
      'advanced',
      `QMH Producer-Consumer: ${topic} Kuyruğu`,
      `QMH Producer-Consumer: ${topic} Queue`,
      `Enum durum seçicisi ve Enqueue bloğundan ${topic} mesaj kuyruğu ile Consumer QMH işleyiciye veri aktarımı.`,
      `Producer-Consumer Queued Message Handler dispatching ${topic} packets to Consumer loop.`,
      ['QMH', 'Message Handler', 'Queue', topic],
      () => ({
        name: `QMH ${topic}`,
        nameEn: `QMH ${topic} Handler`,
        description: `Queued Message Handler (${topic})`,
        nodes: [
          mkNode('q_enum', 'enum_ring', 'Komut Seçici', [-1.02, 1.56, -0.2], { enumItems: 'MEASURE,CALIBRATE,ALARM,LOG', enumIndex: i }),
          mkNode('q_sig', 'signal_gen', 'Ölçüm Yükü', [-1.02, 1.18, -0.2], { frequency: 0.7 + i * 0.2, amplitude: 5 }),
          mkNode('q_enq', 'msg_enqueue', 'Enqueue (Üretici)', [-0.36, 1.4, -0.22], { queueName: `Q_${topic}`, messageTopic: topic }),
          mkNode('q_hdl', 'msg_handler', 'QMH İşleyici', [0.3, 1.4, -0.22], { queueName: `Q_${topic}`, filterTopic: topic }),
          mkNode('q_led', 'bool_led', 'Durum Eşleşti', [0.92, 1.56, -0.2], {}),
          mkNode('q_seg', 'seven_seg', 'İşlenen Yük', [0.92, 1.24, -0.2], {}),
          mkNode('q_term', 'string_console', 'QMH Günlüğü', [0.32, 0.98, -0.18], {}),
        ],
        wires: [
          mkWire('qw1', 'q_enum', 'out_str', 'q_enq', 'in_topic', 'STR'),
          mkWire('qw2', 'q_sig', 'out_val', 'q_enq', 'in_val', 'DBL'),
          mkWire('qw3', 'q_enq', 'out_msg', 'q_hdl', 'in_msg', 'MSG'),
          mkWire('qw4', 'q_hdl', 'out_match', 'q_led', 'in_bool', 'BOOL'),
          mkWire('qw5', 'q_hdl', 'out_val', 'q_seg', 'in_val', 'DBL'),
          mkWire('qw6', 'q_hdl', 'out_cmd', 'q_term', 'in_str', 'STR'),
        ],
      }),
    ),
  ),
  // 3 Global Variable Bus examples
  ...([
    { key: 'DAQ.TempBus', tr: 'Global Variable: Kablosuz Sıcaklık Otobüsü', en: 'Global Variable: Wireless Temp Bus' },
    { key: 'System.PowerBus', tr: 'Global Variable: Sistem Güç Dağıtım Kanalı', en: 'Global Variable: System Power Bus' },
    { key: 'Safety.Interlock', tr: 'Global Variable: Çoklu Döngü Güvenlik Bayrağı', en: 'Global Variable: Cross-Loop Safety Flag' },
  ]).map((g, idx) =>
    makeItem(
      `arch-global-${idx + 1}`,
      'arch',
      'intermediate',
      g.tr,
      g.en,
      `${g.key} adlı Global Değişkene kablosuz veri yazan ve ayrı bir alt devreden okuyan LabVIEW mimarisi.`,
      `Decoupled LabVIEW Global Variable write/read bus over channel ${g.key}.`,
      ['Global Variable', 'Wireless Bus', g.key],
      () => ({
        name: g.tr,
        nameEn: g.en,
        description: `Global Variable Bus ${g.key}`,
        nodes: [
          mkNode('gv_src', 'signal_gen', 'Üretici Sinyal', [-0.98, 1.48, -0.22], { frequency: 0.6 + idx * 0.3, amplitude: 6 }),
          mkNode('gv_sw', 'bool_switch', 'Yayın Bayrağı', [-0.98, 1.12, -0.18], { boolValue: true }),
          mkNode('gv_wr', 'global_var_write', `Yaz: ${g.key}`, [-0.36, 1.38, -0.22], { globalVarName: g.key }),
          mkNode('gv_rd', 'global_var_read', `Oku: ${g.key}`, [0.34, 1.38, -0.22], { globalVarName: g.key }),
          mkNode('gv_seg', 'seven_seg', 'Global Değer', [0.94, 1.5, -0.2], {}),
          mkNode('gv_led', 'bool_led', 'Global Bayrak', [0.94, 1.16, -0.18], {}),
        ],
        wires: [
          mkWire('gvw1', 'gv_src', 'out_val', 'gv_wr', 'in_val', 'DBL'),
          mkWire('gvw2', 'gv_sw', 'out_bool', 'gv_wr', 'in_bool', 'BOOL'),
          mkWire('gvw3', 'gv_rd', 'out_val', 'gv_seg', 'in_val', 'DBL'),
          mkWire('gvw4', 'gv_rd', 'out_bool', 'gv_led', 'in_bool', 'BOOL'),
        ],
      }),
    ),
  ),
  // 3 Property Node examples
  ...([
    { prop: 'Amplitude' as PropertyTargetProp, tr: 'Property Node: Dinamik Genlik Kontrolü', en: 'Property Node: Dynamic Amplitude Control' },
    { prop: 'Frequency' as PropertyTargetProp, tr: 'Property Node: Dinamik Frekans Modülasyonu', en: 'Property Node: Dynamic Frequency Control' },
    { prop: 'ScaleMax' as PropertyTargetProp, tr: 'Property Node: Otomatik Ölçek (AutoScale)', en: 'Property Node: Dynamic ScaleMax Adjust' },
  ]).map((p) =>
    makeItem(
      `arch-prop-${p.prop.toLowerCase()}`,
      'arch',
      'advanced',
      p.tr,
      p.en,
      `Sürgü kontrolünden gelen değerle hedef bloğun ${p.prop} özelliğini çalışma anında değiştiren Property Node.`,
      `Uses a LabVIEW Property Node to dynamically update target block ${p.prop} at runtime.`,
      ['Property Node', 'VI Server', p.prop],
      () => ({
        name: p.tr,
        nameEn: p.en,
        description: `Property Node (${p.prop})`,
        nodes: [
          mkNode('pr_ctl', 'numeric_slider', `${p.prop} Ayarı`, [-0.98, 1.52, -0.2], { value: 3.5, min: 0.5, max: 10 }),
          mkNode('pr_node', 'property_node', `Prop.${p.prop}`, [-0.32, 1.52, -0.22], { targetNodeId: 'pr_sig', propertyName: p.prop, propertyMode: 'write' }),
          mkNode('pr_sig', 'signal_gen', 'Hedef Üreteç', [-0.32, 1.12, -0.22], { frequency: 1.0, amplitude: 4.0 }),
          mkNode('pr_scope', 'waveform_scope', 'Canlı Çıkış', [0.56, 1.38, -0.24], { min: -10, max: 10 }),
          mkNode('pr_err', 'error_handler', 'VI Server Hata', [0.56, 1.02, -0.18], {}),
        ],
        wires: [
          mkWire('prw1', 'pr_ctl', 'out_val', 'pr_node', 'in_val', 'DBL'),
          mkWire('prw2', 'pr_sig', 'out_val', 'pr_scope', 'in_ch1', 'DBL'),
          mkWire('prw3', 'pr_node', 'out_err', 'pr_err', 'in_err', 'ERR'),
        ],
      }),
    ),
  ),
  // 3 Invoke Node examples
  ...([
    { m: 'ResetHistory' as InvokeMethodName, tr: 'Invoke Node: Grafik Geçmişi Sıfırlama', en: 'Invoke Node: Reset Graph History' },
    { m: 'ClearConsole' as InvokeMethodName, tr: 'Invoke Node: Konsol Temizleme Metodu', en: 'Invoke Node: Clear Terminal Method' },
    { m: 'ReinitToDefault' as InvokeMethodName, tr: 'Invoke Node: Varsayılan Değerlere Dön', en: 'Invoke Node: Reinit All To Default' },
  ]).map((iv) =>
    makeItem(
      `arch-invoke-${iv.m.toLowerCase()}`,
      'arch',
      'advanced',
      iv.tr,
      iv.en,
      `3B basmalı buton tetiklendiğinde hedef blok üzerinde ${iv.m} VI Server metodunu çalıştırır.`,
      `Calls VI Server method ${iv.m} on target block whenever the 3D push button is clicked.`,
      ['Invoke Node', 'VI Server', iv.m],
      () => ({
        name: iv.tr,
        nameEn: iv.en,
        description: `Invoke Node (${iv.m})`,
        nodes: [
          mkNode('iv_btn', 'bool_push', 'Metot Tetikle', [-0.96, 1.5, -0.18], { boolValue: false }),
          mkNode('iv_node', 'invoke_node', `Invoke.${iv.m}`, [-0.32, 1.5, -0.22], { targetNodeId: 'iv_target', invokeMethod: iv.m }),
          mkNode('iv_sig', 'signal_gen', 'Sinyal Kaynağı', [-0.96, 1.12, -0.22], { frequency: 1.2, amplitude: 5 }),
          mkNode('iv_target', 'waveform_scope', 'Hedef Osiloskop', [0.46, 1.34, -0.24], { min: -10, max: 10 }),
          mkNode('iv_led', 'bool_led', 'Çağrıldı', [0.46, 1.0, -0.18], {}),
        ],
        wires: [
          mkWire('ivw1', 'iv_btn', 'out_bool', 'iv_node', 'in_trig', 'BOOL'),
          mkWire('ivw2', 'iv_sig', 'out_val', 'iv_target', 'in_ch1', 'DBL'),
          mkWire('ivw3', 'iv_node', 'out_done', 'iv_led', 'in_bool', 'BOOL'),
        ],
      }),
    ),
  ),
  // 2 Multi-Tap Shift Register examples
  makeItem(
    'arch-shift-fir',
    'arch',
    'advanced',
    'Çoklu Shift Register (t-1, t-2, t-3) FIR Filtre',
    'Multi-Tap Shift Register (t-1..t-3) FIR',
    'Döngü geçmişinin son 3 adımını (t-1, t-2, t-3) çıkaran LabVIEW Shift Register ve çubuk dizi grafiği.',
    'Stacked LabVIEW Shift Register extracting t-1, t-2, t-3 taps into a 3D bar graph.',
    ['Shift Register', 'FIR', 'Memory'],
    () => ({
      name: 'Çoklu Shift Register',
      nameEn: 'Multi-Tap Shift Register',
      description: 't-1, t-2, t-3 taps',
      nodes: [
        mkNode('sr_sig', 'signal_gen', 'Giriş Dalgası', [-0.96, 1.42, -0.22], { frequency: 0.65, amplitude: 6 }),
        mkNode('sr_reg', 'shift_register_adv', 'Shift Reg (t-1..3)', [-0.28, 1.42, -0.22], {}),
        mkNode('sr_bar', 'bar_array_graph', 'Gecikme Kademeleri', [0.54, 1.54, -0.24], { min: -8, max: 8 }),
        mkNode('sr_strip', 'waveform_strip', 't vs t-2 Karşılaştır', [0.54, 1.12, -0.22], { min: -8, max: 8 }),
      ],
      wires: [
        mkWire('srw1', 'sr_sig', 'out_val', 'sr_reg', 'in_val', 'DBL'),
        mkWire('srw2', 'sr_reg', 'out_arr', 'sr_bar', 'in_arr', 'ARR'),
        mkWire('srw3', 'sr_sig', 'out_val', 'sr_strip', 'in_ch1', 'DBL'),
        mkWire('srw4', 'sr_reg', 'out_t2', 'sr_strip', 'in_ch2', 'DBL'),
      ],
    }),
  ),
  // 2 Event Structure examples
  makeItem(
    'arch-event-structure',
    'arch',
    'intermediate',
    'Event Structure: Değer Değişimi & Timeout',
    'Event Structure: Value Change & Timeout',
    'Kadran değişimini, buton basımını ve 1000ms zaman aşımını yakalayan LabVIEW Event Structure.',
    'LabVIEW Event Structure reacting to Value Change, Button Press, and 1000ms Timeout.',
    ['Event Structure', 'UI Events', 'Timeout'],
    () => ({
      name: 'Event Structure',
      nameEn: 'Event Structure Demo',
      description: 'Value Change & Timeout',
      nodes: [
        mkNode('ev_knob', 'numeric_knob', 'İzlenen Kontrol', [-0.96, 1.52, -0.2], { value: 2.5, min: 0, max: 10 }),
        mkNode('ev_btn', 'bool_push', 'Olay Butonu', [-0.96, 1.14, -0.18], { boolValue: false }),
        mkNode('ev_st', 'event_structure', 'Event Structure', [-0.26, 1.38, -0.22], { timeoutMs: 1000 }),
        mkNode('ev_cnt', 'seven_seg', 'Olay Sayacı', [0.48, 1.52, -0.2], {}),
        mkNode('ev_term', 'string_console', 'Olay Günlüğü', [0.64, 1.14, -0.22], {}),
      ],
      wires: [
        mkWire('evw1', 'ev_knob', 'out_val', 'ev_st', 'in_val', 'DBL'),
        mkWire('evw2', 'ev_btn', 'out_bool', 'ev_st', 'in_bool', 'BOOL'),
        mkWire('evw3', 'ev_st', 'out_count', 'ev_cnt', 'in_val', 'DBL'),
        mkWire('evw4', 'ev_st', 'out_str', 'ev_term', 'in_str', 'STR'),
      ],
    }),
  ),
  makeItem(
    'arch-shift-delta',
    'arch',
    'intermediate',
    'Shift Register Kayan Ortalama (t + t-1)',
    'Shift Register Moving Average',
    'Anlık değer ile Shift Register (t-1) çıkışını toplayarak 2-örnekli yumuşatma uygular.',
    'Averages current sample with Shift Register t-1 output for 2-tap smoothing.',
    ['Shift Register', 'Filter', 'Loop'],
    () => ({
      name: 'Shift Register Ortalama',
      nameEn: 'Shift Register Moving Avg',
      description: '2-tap moving average',
      nodes: [
        mkNode('sd_src', 'daq_input', 'Gürültülü DAQ', [-0.98, 1.44, -0.22], { sensorProfile: 'pressure', noiseLevel: 1.1 }),
        mkNode('sd_sr', 'shift_register', 'Shift Register', [-0.36, 1.52, -0.22], {}),
        mkNode('sd_add', 'math_add', 'x + x(t-1)', [0.16, 1.42, -0.22], {}),
        mkNode('sd_scope', 'waveform_strip', 'Ham vs Toplam', [0.8, 1.4, -0.24], { min: -2, max: 20 }),
      ],
      wires: [
        mkWire('sdw1', 'sd_src', 'out_val', 'sd_sr', 'in_val', 'DBL'),
        mkWire('sdw2', 'sd_src', 'out_val', 'sd_add', 'in_a', 'DBL'),
        mkWire('sdw3', 'sd_sr', 'out_prev', 'sd_add', 'in_b', 'DBL'),
        mkWire('sdw4', 'sd_src', 'out_val', 'sd_scope', 'in_ch1', 'DBL'),
        mkWire('sdw5', 'sd_add', 'out_res', 'sd_scope', 'in_ch2', 'DBL'),
      ],
    }),
  ),
];

// ============================================================================
// 4. CLUSTERS & ARRAYS — 24 WORKING EXAMPLES
// ============================================================================
const clusterExamples: ExampleCatalogItem[] = [
  // 8 Cluster Bundle/Unbundle/Display variations
  ...[
    { tag: 'TEMP_CH1', tr: 'Cluster Bundle & Ön Panel Kartı (Sıcaklık)', en: 'Cluster Bundle & Front Panel Card (Temp)', wf: 'sine' as WaveformType, freq: 0.6 },
    { tag: 'PRESS_BAR', tr: 'Cluster Paketleme: Basınç Sensörü', en: 'Cluster Bundle: Pressure Transmitter', wf: 'triangle' as WaveformType, freq: 0.8 },
    { tag: 'VOLT_RAIL', tr: 'Cluster Unbundle By Name Ayrıştırıcı', en: 'Cluster Unbundle By Name Extractor', wf: 'square' as WaveformType, freq: 0.5 },
    { tag: 'MOTOR_RPM', tr: 'Motor Telemetri Cluster + 7-Segment', en: 'Motor Telemetry Cluster + 7-Segment', wf: 'sawtooth' as WaveformType, freq: 0.9 },
    { tag: 'BATTERY_01', tr: 'Batarya Hücre Cluster & Durum LED', en: 'Battery Cell Cluster & Status LED', wf: 'sine' as WaveformType, freq: 0.4 },
    { tag: 'RF_POWER', tr: 'RF Güç Cluster Paketi + VU Metre', en: 'RF Power Cluster Bundle + VU Meter', wf: 'triangle' as WaveformType, freq: 1.2 },
    { tag: 'GPS_FIX', tr: 'Navigasyon Cluster + Pusula Kadranı', en: 'Navigation Cluster + Compass Dial', wf: 'sawtooth' as WaveformType, freq: 0.3 },
    { tag: 'LAB_TEST', tr: 'Test Raporu Cluster & Konsol Yazıcı', en: 'Test Report Cluster & Console Logger', wf: 'sine' as WaveformType, freq: 1.0 },
  ].map((c, idx) =>
    makeItem(
      `cluster-bundle-${idx + 1}`,
      'cluster',
      idx < 3 ? 'basic' : 'intermediate',
      c.tr,
      c.en,
      `${c.tag} etiketli DBL + BOOL + STR sinyallerini Cluster (CLST) kablosunda birleştirir, görüntüler ve Unbundle ile açar.`,
      `Bundles DBL + BOOL + STR into a ${c.tag} Cluster wire, renders on Cluster Display, and unbundles.`,
      ['Cluster', 'Bundle', 'Unbundle', c.tag],
      () => ({
        name: c.tr,
        nameEn: c.en,
        description: `Cluster ${c.tag}`,
        nodes: [
          mkNode('c_sig', 'signal_gen', 'Sayısal Alan', [-1.02, 1.58, -0.22], { waveform: c.wf, frequency: c.freq, amplitude: 6 }),
          mkNode('c_sw', 'bool_switch', 'Bayrak Alanı', [-1.02, 1.24, -0.18], { boolValue: true }),
          mkNode('c_str', 'string_control', 'Etiket Alanı', [-1.02, 0.96, -0.18], { stringValue: c.tag }),
          mkNode('c_bnd', 'cluster_bundle', 'Bundle (CLST)', [-0.34, 1.38, -0.22], { clusterTag: c.tag }),
          mkNode('c_disp', 'cluster_display', 'Cluster Paneli', [0.34, 1.56, -0.22], {}),
          mkNode('c_unb', 'cluster_unbundle', 'Unbundle Aç', [0.34, 1.14, -0.22], {}),
          mkNode('c_seg', 'seven_seg', 'Açılan Değer', [0.96, 1.24, -0.2], {}),
        ],
        wires: [
          mkWire('cw1', 'c_sig', 'out_val', 'c_bnd', 'in_val', 'DBL'),
          mkWire('cw2', 'c_sw', 'out_bool', 'c_bnd', 'in_bool', 'BOOL'),
          mkWire('cw3', 'c_str', 'out_str', 'c_bnd', 'in_str', 'STR'),
          mkWire('cw4', 'c_bnd', 'out_clst', 'c_disp', 'in_clst', 'CLST'),
          mkWire('cw5', 'c_bnd', 'out_clst', 'c_unb', 'in_clst', 'CLST'),
          mkWire('cw6', 'c_unb', 'out_val', 'c_seg', 'in_val', 'DBL'),
        ],
      }),
    ),
  ),
  // 4 Array of Clusters examples
  ...([
    { tagA: 'CH_A', tagB: 'CH_B', tr: 'Array of Clusters: Çift Sensör Dizisi', en: 'Array of Clusters: Dual Sensor Array' },
    { tagA: 'X_AXIS', tagB: 'Y_AXIS', tr: 'Array of Clusters: 2-Eksen İvme Dizisi', en: 'Array of Clusters: 2-Axis Accel Array' },
    { tagA: 'INLET', tagB: 'OUTLET', tr: 'Array of Clusters: Giriş/Çıkış Basınç', en: 'Array of Clusters: Inlet/Outlet Pressure' },
    { tagA: 'V_BUS', tagB: 'I_BUS', tr: 'Array of Clusters: Gerilim & Akım Kaydı', en: 'Array of Clusters: Voltage & Current Log' },
  ]).map((ac, i) =>
    makeItem(
      `cluster-array-${i + 1}`,
      'cluster',
      'advanced',
      ac.tr,
      ac.en,
      `İki ayrı Cluster paketini (${ac.tagA} ve ${ac.tagB}) Array of Clusters bloğunda toplayıp 1B Dizi grafiğine ve konsola aktarır.`,
      `Aggregates ${ac.tagA} and ${ac.tagB} Clusters into an Array of Clusters for charting and terminal dump.`,
      ['Array of Clusters', 'Cluster', 'Array'],
      () => ({
        name: ac.tr,
        nameEn: ac.en,
        description: `Array of Clusters (${ac.tagA}, ${ac.tagB})`,
        nodes: [
          mkNode('ac_s1', 'signal_gen', ac.tagA, [-1.02, 1.56, -0.22], { frequency: 0.6 + i * 0.2, amplitude: 5 }),
          mkNode('ac_s2', 'signal_gen', ac.tagB, [-1.02, 1.14, -0.22], { waveform: 'triangle', frequency: 0.9 + i * 0.15, amplitude: 4 }),
          mkNode('ac_c1', 'cluster_bundle', `Clst ${ac.tagA}`, [-0.42, 1.56, -0.22], { clusterTag: ac.tagA }),
          mkNode('ac_c2', 'cluster_bundle', `Clst ${ac.tagB}`, [-0.42, 1.14, -0.22], { clusterTag: ac.tagB }),
          mkNode('ac_arr', 'array_cluster', 'Cluster Dizisi', [0.22, 1.38, -0.22], {}),
          mkNode('ac_bar', 'bar_array_graph', 'Dizi Grafiği', [0.88, 1.54, -0.24], { min: -8, max: 8 }),
          mkNode('ac_term', 'string_console', 'Cluster Özet', [0.88, 1.12, -0.2], {}),
        ],
        wires: [
          mkWire('acw1', 'ac_s1', 'out_val', 'ac_c1', 'in_val', 'DBL'),
          mkWire('ac_w2', 'ac_s2', 'out_val', 'ac_c2', 'in_val', 'DBL'),
          mkWire('ac_w3', 'ac_c1', 'out_clst', 'ac_arr', 'in_c1', 'CLST'),
          mkWire('ac_w4', 'ac_c2', 'out_clst', 'ac_arr', 'in_c2', 'CLST'),
          mkWire('ac_w5', 'ac_arr', 'out_arr', 'ac_bar', 'in_arr', 'ARR'),
          mkWire('ac_w6', 'ac_arr', 'out_str', 'ac_term', 'in_str', 'STR'),
        ],
      }),
    ),
  ),
  // 12 Array Operations (Sort, Reverse, Subset, Build, Index, Scale, Stats, For-Loop)
  ...([
    { op: 'sort_asc' as ArrayOpMode, n: 12, tr: '1B Dizi: Artan Sıralama (Sort Asc)', en: '1D Array: Sort Ascending' },
    { op: 'sort_desc' as ArrayOpMode, n: 12, tr: '1B Dizi: Azalan Sıralama (Sort Desc)', en: '1D Array: Sort Descending' },
    { op: 'reverse' as ArrayOpMode, n: 16, tr: '1B Dizi: Ters Çevirme (Reverse Array)', en: '1D Array: Reverse Elements' },
    { op: 'subset' as ArrayOpMode, n: 20, tr: '1B Dizi: Alt Dizi Dilimleme (Array Subset)', en: '1D Array: Extract Array Subset' },
    { op: 'sort_asc' as ArrayOpMode, n: 8, tr: 'For Döngüsü 8-Elemanlı Dizi Üretimi', en: 'For Loop 8-Element Array Gen' },
    { op: 'sort_desc' as ArrayOpMode, n: 24, tr: 'For Döngüsü 24-Elemanlı Rampa Dizisi', en: 'For Loop 24-Element Ramp Array' },
    { op: 'reverse' as ArrayOpMode, n: 10, tr: 'Sinyal Dizisi Ters Zaman Aynası', en: 'Waveform Array Time-Reversal' },
    { op: 'subset' as ArrayOpMode, n: 16, tr: '1B Dizi Pencereleme & İstatistik', en: '1D Array Windowing & Stats' },
    { op: 'sort_asc' as ArrayOpMode, n: 14, tr: 'Dizi Ölçekleme & Sıralama Boru Hattı', en: 'Array Scale & Sort Pipeline' },
    { op: 'sort_desc' as ArrayOpMode, n: 18, tr: 'Tepe Değer Sıralamalı Dizi Analizi', en: 'Peak-Sorted Array Analyzer' },
    { op: 'reverse' as ArrayOpMode, n: 12, tr: 'Build Array (3 Kanal) + Ters Sıra', en: 'Build Array (3-Ch) + Reverse' },
    { op: 'subset' as ArrayOpMode, n: 15, tr: 'Index Array ile Eleman Seçici', en: 'Index Array Element Extractor' },
  ]).map((ar, idx) =>
    makeItem(
      `array-op-${idx + 1}`,
      'cluster',
      idx < 4 ? 'basic' : 'intermediate',
      ar.tr,
      ar.en,
      `For Döngüsü (${ar.n} eleman) veya sinyal dizisi üzerinde ${ar.op} işlemi yapıp Dizi Grafiği ve istatistiklerini hesaplar.`,
      `Applies ${ar.op} across a ${ar.n}-element 1D Array with live bar graph and statistics.`,
      ['Array', ar.op, `N=${ar.n}`],
      () => ({
        name: ar.tr,
        nameEn: ar.en,
        description: `1D Array ${ar.op}`,
        nodes: [
          mkNode('ar_src', 'for_loop_n', `For Loop (N=${ar.n})`, [-0.96, 1.48, -0.22], { loopCountN: ar.n }),
          mkNode('ar_k', 'numeric_knob', 'Kazanç', [-0.96, 1.12, -0.18], { value: 1.5 + (idx % 4) * 0.4, min: 0.2, max: 5 }),
          mkNode('ar_sc', 'array_scale', 'Dizi Ölçekle', [-0.36, 1.42, -0.22], {}),
          mkNode('ar_op', 'array_subset', `İşlem: ${ar.op}`, [0.22, 1.42, -0.22], { arrayOpMode: ar.op, subsetOffset: 2, subsetLength: 8 }),
          mkNode('ar_bar', 'bar_array_graph', 'Sonuç Dizisi', [0.88, 1.54, -0.24], { min: 0, max: 12 }),
          mkNode('ar_st', 'array_stats', 'Dizi İstatistik', [0.88, 1.1, -0.2], {}),
        ],
        wires: [
          mkWire('arw1', 'ar_src', 'out_arr', 'ar_sc', 'in_arr', 'ARR'),
          mkWire('arw2', 'ar_k', 'out_val', 'ar_sc', 'in_gain', 'DBL'),
          mkWire('arw3', 'ar_sc', 'out_arr', 'ar_op', 'in_arr', 'ARR'),
          mkWire('arw4', 'ar_op', 'out_arr', 'ar_bar', 'in_arr', 'ARR'),
          mkWire('arw5', 'ar_op', 'out_arr', 'ar_st', 'in_arr', 'ARR'),
        ],
      }),
    ),
  ),
];

// ============================================================================
// 5. PID & PROCESS CONTROL — 24 WORKING EXAMPLES
// ============================================================================
const pidExamples: ExampleCatalogItem[] = [
  { slug: 'tank-balanced', tr: '3B Tank Seviye PID (Dengeli)', en: '3D Tank Level PID (Balanced)', sp: 65, kp: 1.4, ki: 0.45, kd: 0.12, prof: 'pressure' as DAQSensorProfile, ind: 'tank_level' as const },
  { slug: 'tank-fast', tr: '3B Tank Seviye PID (Hızlı Tepki)', en: '3D Tank Level PID (Fast Response)', sp: 80, kp: 2.8, ki: 0.9, kd: 0.2, prof: 'pressure' as DAQSensorProfile, ind: 'tank_level' as const },
  { slug: 'tank-p-only', tr: 'Sadece P Kontrolör (Kalıcı Hata Analizi)', en: 'Proportional-Only Controller (Offset Demo)', sp: 50, kp: 1.6, ki: 0, kd: 0, prof: 'pressure' as DAQSensorProfile, ind: 'tank_level' as const },
  { slug: 'tank-pi', tr: 'PI Seviye Kontrolörü (D=0)', en: 'PI Level Controller (Zero Derivative)', sp: 70, kp: 1.2, ki: 0.75, kd: 0, prof: 'pressure' as DAQSensorProfile, ind: 'tank_level' as const },
  { slug: 'oven-thermal', tr: 'Endüstriyel Fırın Sıcaklık PID + Termometre', en: 'Industrial Oven Thermal PID + Thermometer', sp: 60, kp: 1.8, ki: 0.5, kd: 0.15, prof: 'thermocouple' as DAQSensorProfile, ind: 'thermometer' as const },
  { slug: 'reactor-temp', tr: 'Kimyasal Reaktör 75°C PID Kontrolü', en: 'Chemical Reactor 75°C PID Control', sp: 75, kp: 2.1, ki: 0.65, kd: 0.25, prof: 'thermocouple' as DAQSensorProfile, ind: 'thermometer' as const },
  { slug: 'hvac-22c', tr: 'HVAC İklimlendirme 22°C PID', en: 'HVAC Climate 22°C PID Controller', sp: 22, kp: 1.1, ki: 0.35, kd: 0.08, prof: 'thermocouple' as DAQSensorProfile, ind: 'thermometer' as const },
  { slug: 'servo-heading', tr: 'Servo Yönelim PID + 360° Pusula Kadranı', en: 'Servo Heading PID + 360° Compass Dial', sp: 180, kp: 1.9, ki: 0.3, kd: 0.22, prof: 'strain' as DAQSensorProfile, ind: 'compass_dial' as const },
  { slug: 'drone-yaw', tr: 'İHA Yaw Açısı Stabilizasyon PID', en: 'UAV Yaw Angle Stabilization PID', sp: 90, kp: 2.4, ki: 0.4, kd: 0.35, prof: 'vibration' as DAQSensorProfile, ind: 'compass_dial' as const },
  { slug: 'gimbal-pitch', tr: 'Kamera Gimbal Eksen PID + Pusula', en: 'Camera Gimbal Pitch PID + Compass', sp: 270, kp: 3.0, ki: 0.5, kd: 0.4, prof: 'vibration' as DAQSensorProfile, ind: 'compass_dial' as const },
  { slug: 'boiler-press', tr: 'Kazan Basınç PID + Analog Kadran', en: 'Boiler Pressure PID + Analog Gauge', sp: 6.5, kp: 1.5, ki: 0.55, kd: 0.1, prof: 'pressure' as DAQSensorProfile, ind: 'numeric_gauge' as const },
  { slug: 'hydraulic-valve', tr: 'Hidrolik Valf Basınç Regülatörü', en: 'Hydraulic Valve Pressure Regulator', sp: 8.0, kp: 2.2, ki: 0.8, kd: 0.18, prof: 'pressure' as DAQSensorProfile, ind: 'numeric_gauge' as const },
  { slug: 'motor-torque', tr: 'DC Motor Tork PID + LED VU Metre', en: 'DC Motor Torque PID + LED VU Meter', sp: 5.0, kp: 1.7, ki: 0.6, kd: 0.12, prof: 'strain' as DAQSensorProfile, ind: 'color_box' as const },
  { slug: 'conveyor-speed', tr: 'Konveyör Bant Hız PID + 7-Segment', en: 'Conveyor Belt Speed PID + 7-Segment', sp: 4.5, kp: 1.3, ki: 0.5, kd: 0.08, prof: 'vibration' as DAQSensorProfile, ind: 'seven_seg' as const },
  { slug: 'extruder-zone1', tr: 'Plastik Ekstrüder Bölge-1 PID', en: 'Plastic Extruder Zone-1 Thermal PID', sp: 85, kp: 2.0, ki: 0.4, kd: 0.2, prof: 'thermocouple' as DAQSensorProfile, ind: 'thermometer' as const },
  { slug: 'bioreactor-ph', tr: 'Biyoreaktör Dozaj PID + Tank', en: 'Bioreactor Dosing PID + Tank', sp: 55, kp: 0.9, ki: 0.3, kd: 0.05, prof: 'pressure' as DAQSensorProfile, ind: 'tank_level' as const },
  { slug: 'cnc-spindle', tr: 'CNC İş Mili Devir PID Regülatörü', en: 'CNC Spindle RPM PID Regulator', sp: 7.2, kp: 2.5, ki: 0.7, kd: 0.15, prof: 'vibration' as DAQSensorProfile, ind: 'seven_seg' as const },
  { slug: 'solar-tracker', tr: 'Güneş Takip Sistemi Açı PID', en: 'Solar Tracker Azimuth PID', sp: 135, kp: 1.6, ki: 0.25, kd: 0.14, prof: 'strain' as DAQSensorProfile, ind: 'compass_dial' as const },
  { slug: 'water-pump', tr: 'Su Pompası Debi PID + Tank', en: 'Water Pump Flow Rate PID + Tank', sp: 45, kp: 1.35, ki: 0.6, kd: 0.08, prof: 'pressure' as DAQSensorProfile, ind: 'tank_level' as const },
  { slug: 'kiln-ceramic', tr: 'Seramik Fırın Rampa PID', en: 'Ceramic Kiln Ramp Thermal PID', sp: 90, kp: 1.5, ki: 0.25, kd: 0.18, prof: 'thermocouple' as DAQSensorProfile, ind: 'thermometer' as const },
  { slug: 'cleanroom-dp', tr: 'Temiz Oda Fark Basınç PID', en: 'Cleanroom Differential Pressure PID', sp: 4.0, kp: 1.8, ki: 0.9, kd: 0.12, prof: 'pressure' as DAQSensorProfile, ind: 'numeric_gauge' as const },
  { slug: 'tension-roll', tr: 'Kağıt/Tekstil Gerginlik PID + VU', en: 'Web Tension Control PID + VU Bar', sp: 6.0, kp: 2.3, ki: 0.55, kd: 0.28, prof: 'strain' as DAQSensorProfile, ind: 'color_box' as const },
  { slug: 'underdamped-zn', tr: 'Ziegler-Nichols Salınımlı PID Testi', en: 'Ziegler-Nichols Underdamped PID Test', sp: 60, kp: 4.2, ki: 1.4, kd: 0.05, prof: 'pressure' as DAQSensorProfile, ind: 'tank_level' as const },
  { slug: 'overdamped-safe', tr: 'Aşırı Sönümlü Güvenli PID (Aşmasız)', en: 'Overdamped Zero-Overshoot PID', sp: 40, kp: 0.75, ki: 0.18, kd: 0.35, prof: 'thermocouple' as DAQSensorProfile, ind: 'thermometer' as const },
].map((p, idx) =>
  makeItem(
    `pid-${p.slug}`,
    'pid',
    idx < 6 ? 'basic' : idx < 16 ? 'intermediate' : 'advanced',
    p.tr,
    p.en,
    `Kp=${p.kp}, Ki=${p.ki}, Kd=${p.kd} ayarlı kapalı çevrim PID kontrolör ve canlı şerit grafik tepki analizi.`,
    `Closed-loop PID (Kp=${p.kp}, Ki=${p.ki}, Kd=${p.kd}) with live strip chart response.`,
    ['PID', 'Control', `Kp=${p.kp}`],
    () => ({
      name: p.tr,
      nameEn: p.en,
      description: `PID Kp=${p.kp} Ki=${p.ki} Kd=${p.kd}`,
      nodes: [
        mkNode('p_sp', 'numeric_slider', 'Hedef (SP)', [-1.0, 1.54, -0.2], { value: p.sp, min: 0, max: Math.max(100, p.sp * 1.4) }),
        mkNode('p_pv', 'daq_input', 'Proses (PV)', [-1.0, 1.14, -0.22], { sensorProfile: p.prof, noiseLevel: 0.3 }),
        mkNode('p_pid', 'pid_controller', 'PID Kontrolör', [-0.32, 1.38, -0.22], { kp: p.kp, ki: p.ki, kd: p.kd }),
        mkNode('p_ind', p.ind, 'Aktüatör / Seviye', [0.4, 1.48, -0.24], { min: 0, max: Math.max(100, p.sp * 1.4) }),
        mkNode('p_strip', 'waveform_strip', 'SP vs PID Çıkış', [0.92, 1.24, -0.22], { min: -20, max: Math.max(100, p.sp * 1.4) }),
      ],
      wires: [
        mkWire('pw1', 'p_sp', 'out_val', 'p_pid', 'in_sp', 'DBL'),
        mkWire('pw2', 'p_pv', 'out_val', 'p_pid', 'in_pv', 'DBL'),
        mkWire('pw3', 'p_pid', 'out_cv', 'p_ind', 'in_val', 'DBL'),
        mkWire('pw4', 'p_sp', 'out_val', 'p_strip', 'in_ch1', 'DBL'),
        mkWire('pw5', 'p_pid', 'out_cv', 'p_strip', 'in_ch2', 'DBL'),
      ],
    }),
  ),
);

// ============================================================================
// 6. DSP, FFT, SPECTROGRAM & LISSAJOUS — 24 WORKING EXAMPLES
// ============================================================================
const dspExamples: ExampleCatalogItem[] = [
  // 8 FFT & Spectrogram mixes
  ...([
    { f1: 0.8, f2: 2.4, w1: 'sine' as WaveformType, w2: 'sine' as WaveformType, tr: 'Çift Tonlu Sinüs FFT + Şelale Spektrogram', en: 'Dual-Tone Sine FFT + Waterfall Spectrogram' },
    { f1: 0.5, f2: 1.5, w1: 'square' as WaveformType, w2: 'sine' as WaveformType, tr: 'Kare Dalga Tek Harmonik FFT Analizi', en: 'Square Wave Odd Harmonics FFT' },
    { f1: 0.7, f2: 2.1, w1: 'sawtooth' as WaveformType, w2: 'triangle' as WaveformType, tr: 'Testere + Üçgen Spektral İçerik', en: 'Sawtooth + Triangle Spectral Content' },
    { f1: 1.2, f2: 3.1, w1: 'sine' as WaveformType, w2: 'square' as WaveformType, tr: 'Yüksek Frekanslı Karışım 2B Spektrogram', en: 'High-Frequency Mix 2D Spectrogram' },
    { f1: 0.4, f2: 2.8, w1: 'triangle' as WaveformType, w2: 'sine' as WaveformType, tr: 'Taşıyıcı + Modülatör Spektral İnceleme', en: 'Carrier + Modulator Spectral Inspection' },
    { f1: 1.0, f2: 2.0, w1: 'sine' as WaveformType, w2: 'sawtooth' as WaveformType, tr: 'Oktav Harmonik Analizörü (1:2)', en: 'Octave Harmonic Analyzer (1:2)' },
    { f1: 0.6, f2: 1.8, w1: 'square' as WaveformType, w2: 'triangle' as WaveformType, tr: '3. Harmonik Bozulma (THD) Spektrumu', en: '3rd Harmonic Distortion (THD) Spectrum' },
    { f1: 1.5, f2: 3.0, w1: 'sine' as WaveformType, w2: 'sine' as WaveformType, tr: 'Akustik Titreşim FFT & Şelale', en: 'Acoustic Vibration FFT & Waterfall' },
  ]).map((d, idx) =>
    makeItem(
      `dsp-fft-${idx + 1}`,
      'dsp',
      idx < 3 ? 'basic' : 'intermediate',
      d.tr,
      d.en,
      `${d.f1} Hz ve ${d.f2} Hz sinyallerini toplayıp canlı FFT Spektrum ve 2B Şelale Spektrogramında analiz eder.`,
      `Sums ${d.f1} Hz and ${d.f2} Hz waveforms into live FFT Spectrum and 2D Waterfall Spectrogram.`,
      ['DSP', 'FFT', 'Spectrogram'],
      () => ({
        name: d.tr,
        nameEn: d.en,
        description: `FFT ${d.f1}Hz + ${d.f2}Hz`,
        nodes: [
          mkNode('d_s1', 'signal_gen', `Ton 1 (${d.f1}Hz)`, [-1.02, 1.56, -0.22], { waveform: d.w1, frequency: d.f1, amplitude: 4.5 }),
          mkNode('d_s2', 'signal_gen', `Ton 2 (${d.f2}Hz)`, [-1.02, 1.14, -0.22], { waveform: d.w2, frequency: d.f2, amplitude: 2.8 }),
          mkNode('d_sum', 'math_add', 'Sinyal Mikser', [-0.36, 1.38, -0.22], {}),
          mkNode('d_fft', 'fft_spectrum', 'FFT Spektrum', [0.36, 1.56, -0.24], {}),
          mkNode('d_spec', 'intensity_chart', '2B Spektrogram', [0.36, 1.08, -0.22], {}),
          mkNode('d_sc', 'waveform_scope', 'Zaman Alanı', [0.98, 1.38, -0.22], { min: -10, max: 10 }),
        ],
        wires: [
          mkWire('dw1', 'd_s1', 'out_val', 'd_sum', 'in_a', 'DBL'),
          mkWire('dw2', 'd_s2', 'out_val', 'd_sum', 'in_b', 'DBL'),
          mkWire('dw3', 'd_sum', 'out_res', 'd_fft', 'in_sig', 'DBL'),
          mkWire('dw4', 'd_sum', 'out_res', 'd_spec', 'in_sig', 'DBL'),
          mkWire('dw5', 'd_sum', 'out_res', 'd_sc', 'in_ch1', 'DBL'),
        ],
      }),
    ),
  ),
  // 8 Filter / Derivative / Integrator / Running Stats DSP chains
  ...([
    { kind: 'lowpass_filter' as NodeKind, a: 0.08, tr: 'Alçak Geçiren Filtre (α=0.08 Güçlü)', en: 'Low-Pass Filter (α=0.08 Heavy)' },
    { kind: 'lowpass_filter' as NodeKind, a: 0.25, tr: 'Alçak Geçiren Filtre (α=0.25 Hızlı)', en: 'Low-Pass Filter (α=0.25 Fast)' },
    { kind: 'highpass_filter' as NodeKind, a: 0.12, tr: 'Yüksek Geçiren DC Engelleyici Filtre', en: 'High-Pass DC Blocker Filter' },
    { kind: 'highpass_filter' as NodeKind, a: 0.35, tr: 'Yüksek Geçiren Titreşim Ayırıcı', en: 'High-Pass Vibration Extractor' },
    { kind: 'derivative_dt' as NodeKind, a: 0.1, tr: 'Türev Bloğu (dx/dt) Hız Hesabı', en: 'Derivative (dx/dt) Velocity Estimator' },
    { kind: 'integrator_dt' as NodeKind, a: 0.1, tr: 'İntegral Bloğu (∫x dt) Konum / Alan', en: 'Integrator (∫x dt) Displacement / Area' },
    { kind: 'running_stats' as NodeKind, a: 0.1, tr: 'Canlı Ortalama & RMS Sinyal Ölçer', en: 'Live Running Mean & RMS Meter' },
    { kind: 'subvi_node' as NodeKind, a: 0.1, tr: 'AM Genlik Modülasyonu & Zarf Analizi', en: 'AM Amplitude Modulation & Envelope' },
  ]).map((f, idx) =>
    makeItem(
      `dsp-filter-${idx + 1}`,
      'dsp',
      'intermediate',
      f.tr,
      f.en,
      `Gürültülü sinyal üzerinde ${f.tr} işlemini gerçek zamanlı uygulayıp ham ve işlenmiş kanalı karşılaştırır.`,
      `Applies ${f.en} to a live signal and plots raw vs processed channels side-by-side.`,
      ['DSP', 'Filter', f.kind],
      () => ({
        name: f.tr,
        nameEn: f.en,
        description: f.tr,
        nodes: [
          mkNode('f_in', 'daq_input', 'Ham Sinyal', [-0.96, 1.42, -0.22], { sensorProfile: 'vibration', noiseLevel: 0.95 }),
          mkNode('f_blk', f.kind, 'DSP İşlemci', [-0.26, 1.42, -0.22], { smoothing: f.a, subviRoutine: 'butterworth_2nd' }),
          mkNode('f_strip', 'waveform_strip', 'Ham vs İşlenmiş', [0.54, 1.46, -0.24], { min: -10, max: 10 }),
          mkNode('f_seg', 'seven_seg', 'Çıkış Değeri', [0.54, 1.04, -0.18], {}),
        ],
        wires: [
          mkWire('fw1', 'f_in', 'out_val', 'f_blk', f.kind === 'subvi_node' ? 'in_a' : 'in_val', 'DBL'),
          mkWire('fw2', 'f_in', 'out_val', 'f_strip', 'in_ch1', 'DBL'),
          mkWire('fw3', 'f_blk', f.kind === 'running_stats' ? 'out_rms' : f.kind === 'subvi_node' ? 'out_res' : 'out_val', 'f_strip', 'in_ch2', 'DBL'),
          mkWire('fw4', 'f_blk', f.kind === 'running_stats' ? 'out_mean' : f.kind === 'subvi_node' ? 'out_res' : 'out_val', 'f_seg', 'in_val', 'DBL'),
        ],
      }),
    ),
  ),
  // 8 Lissajous XY Graph Phase Figures
  ...([
    { fx: 1.0, fy: 1.0, ph: 90, tr: 'XY Grafik: 1:1 Daire Faz Portresi (90°)', en: 'XY Graph: 1:1 Circle Phase Plot (90°)' },
    { fx: 1.0, fy: 1.0, ph: 45, tr: 'XY Grafik: 1:1 Elips Faz Farkı (45°)', en: 'XY Graph: 1:1 Ellipse Phase Shift (45°)' },
    { fx: 1.0, fy: 2.0, ph: 90, tr: 'XY Grafik: 1:2 Lissajous Papyon', en: 'XY Graph: 1:2 Lissajous Figure-8' },
    { fx: 2.0, fy: 3.0, ph: 90, tr: 'XY Grafik: 2:3 Harmonik Lissajous', en: 'XY Graph: 2:3 Harmonic Lissajous' },
    { fx: 3.0, fy: 4.0, ph: 60, tr: 'XY Grafik: 3:4 Örgülü Faz Deseni', en: 'XY Graph: 3:4 Braided Phase Pattern' },
    { fx: 3.0, fy: 5.0, ph: 90, tr: 'XY Grafik: 3:5 Karmaşık Lissajous', en: 'XY Graph: 3:5 Complex Lissajous' },
    { fx: 1.0, fy: 3.0, ph: 0, tr: 'XY Grafik: 1:3 Chebyshev Eğrisi', en: 'XY Graph: 1:3 Chebyshev Curve' },
    { fx: 2.0, fy: 5.0, ph: 45, tr: 'XY Grafik: 2:5 Yıldız Faz Yörüngesi', en: 'XY Graph: 2:5 Star Phase Orbit' },
  ]).map((l, idx) =>
    makeItem(
      `dsp-xy-${idx + 1}`,
      'dsp',
      idx < 3 ? 'basic' : 'intermediate',
      l.tr,
      l.en,
      `X (${l.fx} Hz) ve Y (${l.fy} Hz, ${l.ph}° faz) kanallarıyla XY Grafik ve 360° Faz Açısı analizi.`,
      `Plots X (${l.fx} Hz) vs Y (${l.fy} Hz, ${l.ph}° phase) on XY Graph with live Atan2 compass angle.`,
      ['XY Graph', 'Lissajous', 'Phase'],
      () => ({
        name: l.tr,
        nameEn: l.en,
        description: `Lissajous ${l.fx}:${l.fy}`,
        nodes: [
          mkNode('l_x', 'signal_gen', `X (${l.fx}Hz)`, [-0.96, 1.54, -0.22], { frequency: l.fx * 0.6, amplitude: 6, phase: 0 }),
          mkNode('l_y', 'signal_gen', `Y (${l.fy}Hz)`, [-0.96, 1.14, -0.22], { frequency: l.fy * 0.6, amplitude: 6, phase: l.ph }),
          mkNode('l_xy', 'xy_graph', 'XY Lissajous', [-0.14, 1.4, -0.24], { min: -8, max: 8 }),
          mkNode('l_ang', 'math_atan2', 'Faz Açısı', [0.46, 1.14, -0.2], {}),
          mkNode('l_cmp', 'compass_dial', '360° Vektör', [0.96, 1.42, -0.22], { min: -180, max: 180 }),
        ],
        wires: [
          mkWire('lw1', 'l_x', 'out_val', 'l_xy', 'in_x', 'DBL'),
          mkWire('lw2', 'l_y', 'out_val', 'l_xy', 'in_y', 'DBL'),
          mkWire('lw3', 'l_y', 'out_val', 'l_ang', 'in_y', 'DBL'),
          mkWire('lw4', 'l_x', 'out_val', 'l_ang', 'in_x', 'DBL'),
          mkWire('lw5', 'l_ang', 'out_res', 'l_cmp', 'in_val', 'DBL'),
        ],
      }),
    ),
  ),
];

// ============================================================================
// 7. BOOLEAN LOGIC, LATCHES & PLC INTERLOCKS — 24 WORKING EXAMPLES
// ============================================================================
const logicExamples: ExampleCatalogItem[] = [
  ...([
    { g: 'logic_and' as NodeKind, tr: 'Mantık Kapısı: AND Güvenlik Kilidi', en: 'Logic Gate: AND Safety Interlock', a: true, b: true },
    { g: 'logic_or' as NodeKind, tr: 'Mantık Kapısı: OR Çift Sensör Alarmı', en: 'Logic Gate: OR Dual Sensor Alarm', a: true, b: false },
    { g: 'logic_xor' as NodeKind, tr: 'Mantık Kapısı: XOR Fark Dedektörü', en: 'Logic Gate: XOR Difference Detector', a: true, b: false },
    { g: 'logic_nand' as NodeKind, tr: 'Mantık Kapısı: NAND Acil Durdurma', en: 'Logic Gate: NAND Emergency Stop', a: true, b: true },
    { g: 'logic_nor' as NodeKind, tr: 'Mantık Kapısı: NOR Sıfır-Hata Onayı', en: 'Logic Gate: NOR Zero-Fault Confirm', a: false, b: false },
    { g: 'logic_xnor' as NodeKind, tr: 'Mantık Kapısı: XNOR Eşitlik Kontrolü', en: 'Logic Gate: XNOR Equivalence Gate', a: true, b: true },
    { g: 'logic_implies' as NodeKind, tr: 'Mantık Kapısı: IMPLIES (A → B) Kuralı', en: 'Logic Gate: IMPLIES (A → B) Rule', a: true, b: true },
    { g: 'sr_latch' as NodeKind, tr: 'SR Flip-Flop: Set/Reset Alarm Mandalı', en: 'SR Flip-Flop: Set/Reset Alarm Latch', a: true, b: false },
  ]).map((lg, idx) =>
    makeItem(
      `logic-gate-${idx + 1}`,
      'logic',
      'basic',
      lg.tr,
      lg.en,
      `İki 3B anahtar ve ${lg.g.toUpperCase()} bloğu ile gerçek zamanlı lojik doğrulama ve 0/1 sayısal dönüşüm.`,
      `Interactive 3D switches driving ${lg.g.toUpperCase()} with LED indicator and numeric 0/1 readout.`,
      ['Logic', 'Boolean', lg.g],
      () => ({
        name: lg.tr,
        nameEn: lg.en,
        description: lg.tr,
        nodes: [
          mkNode('lg_a', 'bool_switch', 'Anahtar A', [-0.96, 1.54, -0.18], { boolValue: lg.a }),
          mkNode('lg_b', 'bool_push', 'Buton B', [-0.96, 1.14, -0.18], { boolValue: lg.b }),
          mkNode('lg_op', lg.g, lg.g.replace('logic_', '').toUpperCase(), [-0.26, 1.38, -0.22], {}),
          mkNode('lg_led', 'bool_led', 'Çıkış LED', [0.42, 1.52, -0.2], {}),
          mkNode('lg_b2n', 'bool_to_num', 'Bool→0/1', [0.42, 1.12, -0.2], {}),
          mkNode('lg_seg', 'seven_seg', 'Lojik Bit', [0.96, 1.12, -0.2], {}),
        ],
        wires: [
          mkWire('lgw1', 'lg_a', 'out_bool', 'lg_op', lg.g === 'sr_latch' ? 'in_s' : 'in_a', 'BOOL'),
          mkWire('lgw2', 'lg_b', 'out_bool', 'lg_op', lg.g === 'sr_latch' ? 'in_r' : 'in_b', 'BOOL'),
          mkWire('lgw3', 'lg_op', lg.g === 'sr_latch' ? 'out_q' : 'out_bool', 'lg_led', 'in_bool', 'BOOL'),
          mkWire('lgw4', 'lg_op', lg.g === 'sr_latch' ? 'out_q' : 'out_bool', 'lg_b2n', 'in_bool', 'BOOL'),
          mkWire('lgw5', 'lg_b2n', 'out_val', 'lg_seg', 'in_val', 'DBL'),
        ],
      }),
    ),
  ),
  // 8 Comparator & Threshold Interlock examples
  ...([
    { cmp: 'compare_gt' as NodeKind, th: 3.0, tr: 'Aşırı Gerilim Alarmı (V > 3.0V)', en: 'Over-Voltage Alarm (V > 3.0V)' },
    { cmp: 'compare_gte' as NodeKind, th: 4.5, tr: 'Yüksek Eşik Koruma (X ≥ 4.5)', en: 'High Threshold Guard (X ≥ 4.5)' },
    { cmp: 'compare_lt' as NodeKind, th: -2.0, tr: 'Düşük Seviye Uyarısı (X < -2.0)', en: 'Low Level Warning (X < -2.0)' },
    { cmp: 'compare_lte' as NodeKind, th: 0.0, tr: 'Negatif Bölge Dedektörü (X ≤ 0)', en: 'Negative Polarity Detector (X ≤ 0)' },
    { cmp: 'compare_eq' as NodeKind, th: 0.0, tr: 'Sıfır Geçiş Karşılaştırıcı (X = 0)', en: 'Zero-Crossing Comparator (X = 0)' },
    { cmp: 'compare_neq' as NodeKind, th: 0.0, tr: 'Aktif Sinyal Algılayıcı (X ≠ 0)', en: 'Non-Zero Signal Presence (X ≠ 0)' },
    { cmp: 'compare_gt' as NodeKind, th: 2.0, tr: 'Yükselen Kenar Algılama (Rising Edge)', en: 'Rising Edge Detector on Signal' },
    { cmp: 'compare_lt' as NodeKind, th: 1.0, tr: 'Case Select: Eşik Bazlı Çıkış Seçimi', en: 'Case Select: Threshold Output Mux' },
  ]).map((cp, idx) =>
    makeItem(
      `logic-cmp-${idx + 1}`,
      'logic',
      'intermediate',
      cp.tr,
      cp.en,
      `Canlı dalgayı ${cp.th} eşiği ile karşılaştırır ve Case / Edge / Alarm LED çıkışlarını sürer.`,
      `Compares live waveform against threshold ${cp.th} driving Case, Edge, and LED indicators.`,
      ['Compare', 'Alarm', cp.cmp],
      () => ({
        name: cp.tr,
        nameEn: cp.en,
        description: cp.tr,
        nodes: [
          mkNode('cp_s', 'signal_gen', 'Sinyal', [-0.98, 1.54, -0.22], { frequency: 0.7, amplitude: 6 }),
          mkNode('cp_k', 'numeric_knob', 'Eşik', [-0.98, 1.14, -0.18], { value: cp.th, min: -8, max: 8 }),
          mkNode('cp_c', cp.cmp, 'Karşılaştır', [-0.32, 1.38, -0.22], {}),
          mkNode('cp_e', 'edge_detect', 'Kenar Algıla', [0.28, 1.54, -0.22], {}),
          mkNode('cp_l1', 'bool_led', 'Eşik LED', [0.28, 1.12, -0.18], {}),
          mkNode('cp_l2', 'bool_led', 'Yükselen Kenar', [0.92, 1.54, -0.18], {}),
        ],
        wires: [
          mkWire('cpw1', 'cp_s', 'out_val', 'cp_c', 'in_a', 'DBL'),
          mkWire('cpw2', 'cp_k', 'out_val', 'cp_c', 'in_b', 'DBL'),
          mkWire('cpw3', 'cp_c', 'out_bool', 'cp_e', 'in_bool', 'BOOL'),
          mkWire('cpw4', 'cp_c', 'out_bool', 'cp_l1', 'in_bool', 'BOOL'),
          mkWire('cpw5', 'cp_e', 'out_rise', 'cp_l2', 'in_bool', 'BOOL'),
        ],
      }),
    ),
  ),
  // 8 PLC / Multi-Gate / Case Structures
  ...([
    { tVal: 10, fVal: 0, tr: 'Case Select: Dijital Röle Anahtarı (0/10V)', en: 'Case Select: Digital Relay Switch (0/10V)' },
    { tVal: 5, fVal: -5, tr: 'Case Select: Bipolar Sürücü (+5V/-5V)', en: 'Case Select: Bipolar Driver (+5V/-5V)' },
    { tVal: 100, fVal: 20, tr: 'Case Select: Hızlı / Yavaş Fan Modu', en: 'Case Select: High / Low Fan Speed' },
    { tVal: 1, fVal: 0, tr: 'NOT Kapısı İnverter + Sayısal Okuma', en: 'NOT Gate Inverter + Numeric Readout' },
    { tVal: 24, fVal: 0, tr: 'PLC 24V Çıkış Kilitleme Devresi', en: 'PLC 24V Output Interlock Circuit' },
    { tVal: 50, fVal: 10, tr: 'While Döngü Saat Darbesi + Case Seçici', en: 'While Loop Clock Pulse + Case Mux' },
    { tVal: 8, fVal: 2, tr: 'Sayı→Boolean (≠0) + NOT + LED', en: 'Num→Bool (≠0) + NOT + LED' },
    { tVal: 9, fVal: 1, tr: 'Çift Şartlı Güvenli Başlatma (AND + Case)', en: 'Dual-Condition Safe Start (AND + Case)' },
  ]).map((pl, idx) =>
    makeItem(
      `logic-plc-${idx + 1}`,
      'logic',
      'intermediate',
      pl.tr,
      pl.en,
      `While saat darbesi veya 3B anahtarlarla Case Select çoklayıcısını sürerek ${pl.tVal} / ${pl.fVal} çıkışlarını seçer.`,
      `Drives Case Select multiplexer (${pl.tVal} / ${pl.fVal}) using 3D switches and clock logic.`,
      ['PLC', 'Case Select', 'Interlock'],
      () => ({
        name: pl.tr,
        nameEn: pl.en,
        description: pl.tr,
        nodes: [
          mkNode('pl_clk', 'while_clock', 'Döngü Saati', [-0.98, 1.56, -0.2], { loopPeriodMs: 400 + idx * 75 }),
          mkNode('pl_sw', 'bool_switch', 'İzin Anahtarı', [-0.98, 1.14, -0.18], { boolValue: true }),
          mkNode('pl_and', 'logic_and', 'AND Kilit', [-0.38, 1.4, -0.22], {}),
          mkNode('pl_t', 'constant', 'TRUE Değeri', [-0.38, 1.02, -0.18], { value: pl.tVal, min: -20, max: 100 }),
          mkNode('pl_f', 'constant', 'FALSE Değeri', [0.1, 1.02, -0.18], { value: pl.fVal, min: -20, max: 100 }),
          mkNode('pl_case', 'case_select', 'Case Select', [0.26, 1.44, -0.22], {}),
          mkNode('pl_seg', 'seven_seg', 'Aktif Çıkış', [0.92, 1.44, -0.2], {}),
        ],
        wires: [
          mkWire('plw1', 'pl_clk', 'out_pulse', 'pl_and', 'in_a', 'BOOL'),
          mkWire('plw2', 'pl_sw', 'out_bool', 'pl_and', 'in_b', 'BOOL'),
          mkWire('plw3', 'pl_and', 'out_bool', 'pl_case', 'in_sel', 'BOOL'),
          mkWire('plw4', 'pl_t', 'out_val', 'pl_case', 'in_t', 'DBL'),
          mkWire('plw5', 'pl_f', 'out_val', 'pl_case', 'in_f', 'DBL'),
          mkWire('plw6', 'pl_case', 'out_val', 'pl_seg', 'in_val', 'DBL'),
        ],
      }),
    ),
  ),
];

// ============================================================================
// 8. MATH, TRIG, LOG & FORMULA NODE — 24 WORKING EXAMPLES
// ============================================================================
const mathExamples: ExampleCatalogItem[] = [
  // 10 Formula Node scientific equations
  ...([
    { expr: 'sin(x) * y + z', tr: 'Formül Düğümü: Modüleli Sinüs (sin(x)*y+z)', en: 'Formula Node: Modulated Sine (sin(x)*y+z)' },
    { expr: 'sqrt(x^2 + y^2)', tr: 'Formül Düğümü: 2B Vektör Büyüklüğü (√(x²+y²))', en: 'Formula Node: 2D Vector Magnitude (√(x²+y²))' },
    { expr: 'x * y / (abs(z) + 1)', tr: 'Formül Düğümü: Ohm & Güç Oranı', en: 'Formula Node: Ohm & Power Ratio' },
    { expr: 'exp(-abs(x) * 0.25) * cos(y * 2)', tr: 'Formül Düğümü: Sönümlü Harmonik Salınım', en: 'Formula Node: Damped Harmonic Oscillator' },
    { expr: '20 * log10(abs(x) + 0.1)', tr: 'Formül Düğümü: Desibel (20·log10|x|)', en: 'Formula Node: Decibel Scale (20·log10|x|)' },
    { expr: 'x^2 - 2*y + z', tr: 'Formül Düğümü: İkinci Derece Polinom', en: 'Formula Node: Quadratic Polynomial' },
    { expr: 'tanh(x * 0.5) * y', tr: 'Formül Düğümü: Yumuşak Doyum (tanh)', en: 'Formula Node: Soft Saturation (tanh)' },
    { expr: '(x + y + z) / 3', tr: 'Formül Düğümü: 3-Kanal Ağırlıksız Ortalama', en: 'Formula Node: 3-Channel Mean' },
    { expr: 'min(max(x * y, -5), 5)', tr: 'Formül Düğümü: Sınırlı Amplifikatör', en: 'Formula Node: Clamped Amplifier' },
    { expr: 'pi * (abs(x) + 1)^2 * 0.1', tr: 'Formül Düğümü: Daire Alanı Hesabı (πr²)', en: 'Formula Node: Circle Area Calculator (πr²)' },
  ]).map((fm, idx) =>
    makeItem(
      `math-formula-${idx + 1}`,
      'math',
      idx < 4 ? 'basic' : 'intermediate',
      fm.tr,
      fm.en,
      `Güvenli Formül Düğümü içinde "${fm.expr}" denklemini gerçek zamanlı çalıştırıp osiloskop ve 7-Segment ekranda gösterir.`,
      `Evaluates "${fm.expr}" live inside LabVIEW Formula Node into scope and 7-segment display.`,
      ['Formula Node', 'Math', 'Equation'],
      () => ({
        name: fm.tr,
        nameEn: fm.en,
        description: fm.expr,
        nodes: [
          mkNode('fm_x', 'signal_gen', 'x(t)', [-0.98, 1.6, -0.22], { frequency: 0.7, amplitude: 4.5 }),
          mkNode('fm_y', 'numeric_knob', 'y Sabiti', [-0.98, 1.28, -0.18], { value: 2.0, min: -5, max: 5 }),
          mkNode('fm_z', 'numeric_slider', 'z Ofset', [-0.98, 0.98, -0.18], { value: 1.0, min: -5, max: 5 }),
          mkNode('fm_fn', 'formula_node', 'Formula Node', [-0.26, 1.38, -0.22], { formulaExpr: fm.expr }),
          mkNode('fm_sc', 'waveform_scope', 'Denklem Grafiği', [0.54, 1.52, -0.24], { min: -10, max: 10 }),
          mkNode('fm_seg', 'seven_seg', 'Sonuç', [0.54, 1.06, -0.18], {}),
        ],
        wires: [
          mkWire('fmw1', 'fm_x', 'out_val', 'fm_fn', 'in_x', 'DBL'),
          mkWire('fmw2', 'fm_y', 'out_val', 'fm_fn', 'in_y', 'DBL'),
          mkWire('fmw3', 'fm_z', 'out_val', 'fm_fn', 'in_z', 'DBL'),
          mkWire('fmw4', 'fm_fn', 'out_res', 'fm_sc', 'in_ch1', 'DBL'),
          mkWire('fmw5', 'fm_fn', 'out_res', 'fm_seg', 'in_val', 'DBL'),
        ],
      }),
    ),
  ),
  // 6 Trig & Hyperbolic ops
  ...(['sin', 'cos', 'tan', 'atan', 'sinh', 'tanh'] as TrigOp[]).map((op, i) =>
    makeItem(
      `math-trig-${op}`,
      'math',
      'basic',
      `Trigonometri: ${op.toUpperCase()}(x) Fonksiyonu`,
      `Trigonometry: ${op.toUpperCase()}(x) Function`,
      `Giriş sinyalini ${op}(x) trigonometrik/hiperbolik bloğundan geçirip osiloskopta çizer.`,
      `Transforms live signal through ${op}(x) trigonometric block into oscilloscope.`,
      ['Math', 'Trig', op],
      () => ({
        name: `${op.toUpperCase()}(x)`,
        nameEn: `${op.toUpperCase()}(x) Trig`,
        description: `Trig ${op}`,
        nodes: [
          mkNode('tr_s', 'signal_gen', 'x (rad)', [-0.94, 1.42, -0.22], { waveform: 'triangle', frequency: 0.4 + i * 0.08, amplitude: 3.14 }),
          mkNode('tr_op', 'math_trig', `${op}(x)`, [-0.26, 1.42, -0.22], { trigOp: op }),
          mkNode('tr_sc', 'waveform_strip', 'x vs f(x)', [0.56, 1.42, -0.24], { min: -6, max: 6 }),
        ],
        wires: [
          mkWire('trw1', 'tr_s', 'out_val', 'tr_op', 'in_val', 'DBL'),
          mkWire('trw2', 'tr_s', 'out_val', 'tr_sc', 'in_ch1', 'DBL'),
          mkWire('trw3', 'tr_op', 'out_res', 'tr_sc', 'in_ch2', 'DBL'),
        ],
      }),
    ),
  ),
  // 4 Log / Exp & 4 Rounding / Clamp / Mod / Pow
  ...(['ln', 'log10', 'log2', 'exp'] as LogOp[]).map((op) =>
    makeItem(
      `math-log-${op}`,
      'math',
      'basic',
      `Logaritma & Üstel: ${op.toUpperCase()}(x)`,
      `Logarithm & Exp: ${op.toUpperCase()}(x)`,
      `Sayısal kontrol veya sinyal üzerinde ${op}(x) dönüşümü ve 7-Segment canlı okuma.`,
      `Applies ${op}(x) logarithm/exponential function with 7-segment display.`,
      ['Math', 'Log', op],
      () => ({
        name: `${op.toUpperCase()}(x)`,
        nameEn: `${op.toUpperCase()}(x) Log`,
        description: `Log ${op}`,
        nodes: [
          mkNode('lg_s', 'numeric_slider', 'Giriş x', [-0.94, 1.42, -0.2], { value: 2.5, min: 0.1, max: 10 }),
          mkNode('lg_op', 'math_log', op.toUpperCase(), [-0.26, 1.42, -0.22], { logOp: op }),
          mkNode('lg_seg', 'seven_seg', `${op}(x)`, [0.46, 1.42, -0.2], {}),
        ],
        wires: [
          mkWire('lgw1', 'lg_s', 'out_val', 'lg_op', 'in_val', 'DBL'),
          mkWire('lgw2', 'lg_op', 'out_res', 'lg_seg', 'in_val', 'DBL'),
        ],
      }),
    ),
  ),
  ...(['round', 'floor', 'ceil', 'trunc'] as RoundOp[]).map((rop) =>
    makeItem(
      `math-round-${rop}`,
      'math',
      'basic',
      `Yuvarlama & Kuantalama: ${rop.toUpperCase()}`,
      `Rounding & Quantizer: ${rop.toUpperCase()}`,
      `Sürekli dalgayı ${rop} bloğuyla basamaklı (kuantalanmış) sinyale dönüştürür.`,
      `Quantizes continuous waveform via ${rop} rounding block on dual strip chart.`,
      ['Math', 'Rounding', rop],
      () => ({
        name: `Kuantalama (${rop})`,
        nameEn: `Quantizer (${rop})`,
        description: `Round ${rop}`,
        nodes: [
          mkNode('rn_s', 'signal_gen', 'Analog Dalga', [-0.96, 1.42, -0.22], { frequency: 0.55, amplitude: 5 }),
          mkNode('rn_op', 'math_round', rop.toUpperCase(), [-0.26, 1.42, -0.22], { roundOp: rop }),
          mkNode('rn_sc', 'waveform_strip', 'Analog vs Basamak', [0.56, 1.42, -0.24], { min: -7, max: 7 }),
        ],
        wires: [
          mkWire('rnw1', 'rn_s', 'out_val', 'rn_op', 'in_val', 'DBL'),
          mkWire('rnw2', 'rn_s', 'out_val', 'rn_sc', 'in_ch1', 'DBL'),
          mkWire('rnw3', 'rn_op', 'out_res', 'rn_sc', 'in_ch2', 'DBL'),
        ],
      }),
    ),
  ),
];

// ============================================================================
// 9. STRINGS, PARSING & PROTOCOL FORMATTING — 24 WORKING EXAMPLES
// ============================================================================
const stringExamples: ExampleCatalogItem[] = [
  // 4 Num-to-Str formats (DEC, HEX, BIN, SCI)
  ...(['dec', 'hex', 'bin', 'sci'] as NumFormatMode[]).map((m) =>
    makeItem(
      `str-num2str-${m}`,
      'string',
      'basic',
      `Sayı → String (${m.toUpperCase()}) Kodlayıcı`,
      `Number → String (${m.toUpperCase()}) Encoder`,
      `Canlı sayısal değeri ${m.toUpperCase()} biçimine çevirip SCPI konsolunda listeler.`,
      `Converts live numeric value to ${m.toUpperCase()} ASCII string on console.`,
      ['String', 'Format', m.toUpperCase()],
      () => ({
        name: `Num→Str (${m.toUpperCase()})`,
        nameEn: `Num→Str (${m.toUpperCase()})`,
        description: `Format ${m}`,
        nodes: [
          mkNode('ns_k', 'numeric_knob', 'Sayısal Değer', [-0.94, 1.44, -0.2], { value: 42, min: 0, max: 255 }),
          mkNode('ns_cv', 'num_to_str', `Format: ${m.toUpperCase()}`, [-0.28, 1.44, -0.22], { numFormatMode: m }),
          mkNode('ns_len', 'string_length', 'Uzunluk', [0.32, 1.12, -0.2], {}),
          mkNode('ns_trm', 'string_console', 'ASCII Çıktı', [0.56, 1.52, -0.22], {}),
        ],
        wires: [
          mkWire('nsw1', 'ns_k', 'out_val', 'ns_cv', 'in_val', 'DBL'),
          mkWire('nsw2', 'ns_cv', 'out_str', 'ns_trm', 'in_str', 'STR'),
          mkWire('nsw3', 'ns_cv', 'out_str', 'ns_len', 'in_str', 'STR'),
        ],
      }),
    ),
  ),
  // 4 String Split & Parse CSV/SCPI
  ...([
    { raw: '24.8,101.3,OK', delim: ',', tr: 'CSV Ayırıcı (Virgül) + Sayıya Çevir', en: 'CSV Split (Comma) + Str-to-Num' },
    { raw: 'VOLT:5.125:V', delim: ':', tr: 'SCPI İki-Nokta (:) Protokol Çözücü', en: 'SCPI Colon (:) Protocol Parser' },
    { raw: 'CH1=3.30;CH2=5.00', delim: ';', tr: 'Noktalı Virgül (;) Çerçeve Ayırıcı', en: 'Semicolon (;) Frame Splitter' },
    { raw: 'TEMP 36.6 C', delim: ' ', tr: 'Boşluk Ayırıcılı Telemetri Okuyucu', en: 'Space-Delimited Telemetry Parser' },
  ]).map((sp, i) =>
    makeItem(
      `str-split-${i + 1}`,
      'string',
      'intermediate',
      sp.tr,
      sp.en,
      `"${sp.raw}" metnini "${sp.delim}" ayırıcısıyla böler ve ilk sayısal alanı 7-Segment ekrana aktarır.`,
      `Splits "${sp.raw}" by "${sp.delim}" and parses numeric fields onto 7-segment & console.`,
      ['String', 'Split', 'Parser'],
      () => ({
        name: sp.tr,
        nameEn: sp.en,
        description: sp.raw,
        nodes: [
          mkNode('sp_in', 'string_control', 'Ham Çerçeve', [-0.98, 1.44, -0.2], { stringValue: sp.raw }),
          mkNode('sp_op', 'string_split', `Split ("${sp.delim}")`, [-0.34, 1.44, -0.22], { delimiter: sp.delim }),
          mkNode('sp_n', 'str_to_num', 'Str→Sayı', [0.28, 1.56, -0.22], {}),
          mkNode('sp_seg', 'seven_seg', 'Okunan Sayı', [0.92, 1.56, -0.2], {}),
          mkNode('sp_trm', 'string_console', 'Kalan Metin', [0.64, 1.12, -0.2], {}),
        ],
        wires: [
          mkWire('spw1', 'sp_in', 'out_str', 'sp_op', 'in_str', 'STR'),
          mkWire('spw2', 'sp_op', 'out_left', 'sp_n', 'in_str', 'STR'),
          mkWire('spw3', 'sp_n', 'out_val', 'sp_seg', 'in_val', 'DBL'),
          mkWire('spw4', 'sp_op', 'out_right', 'sp_trm', 'in_str', 'STR'),
        ],
      }),
    ),
  ),
  // 16 more String Case, Search/Replace, Subset, Concat, Format, Compare examples
  ...([
    { k: 'string_case' as NodeKind, op: 'upper' as StringCaseOp, s: 'meas:volt:dc?', tr: 'String BÜYÜK HARF SCPI Normalleştirici', en: 'String UPPERCASE SCPI Normalizer' },
    { k: 'string_case' as NodeKind, op: 'lower' as StringCaseOp, s: 'SYS_READY_OK', tr: 'String küçük harf Dönüştürücü', en: 'String lowercase Converter' },
    { k: 'string_case' as NodeKind, op: 'trim' as StringCaseOp, s: '  +4.982 V  ', tr: 'String Boşluk Temizleyici (Trim)', en: 'String Whitespace Trimmer' },
    { k: 'string_search' as NodeKind, op: 'upper' as StringCaseOp, s: 'MODE:VR_LAB', tr: 'String Ara & Değiştir (VR → MR)', en: 'String Search & Replace (VR → MR)' },
    { k: 'string_subset' as NodeKind, op: 'upper' as StringCaseOp, s: 'KEYSIGHT_34461A', tr: 'String Dilimleme (Subset 0..8)', en: 'String Subset Extractor (0..8)' },
    { k: 'string_concat' as NodeKind, op: 'upper' as StringCaseOp, s: 'CH1=', tr: 'String Birleştirme (Concatenate)', en: 'String Concatenate Builder' },
    { k: 'string_format' as NodeKind, op: 'upper' as StringCaseOp, s: 'V={v} V', tr: 'Format Into String: Voltaj Raporu', en: 'Format Into String: Voltage Report' },
    { k: 'string_format' as NodeKind, op: 'upper' as StringCaseOp, s: 'T={v} °C', tr: 'Format Into String: Sıcaklık Etiketi', en: 'Format Into String: Temp Label' },
    { k: 'string_format' as NodeKind, op: 'upper' as StringCaseOp, s: 'P={v} bar', tr: 'Format Into String: Basınç Raporu', en: 'Format Into String: Pressure Log' },
    { k: 'string_format' as NodeKind, op: 'upper' as StringCaseOp, s: 'I={v} mA', tr: 'Format Into String: Akım Raporu', en: 'Format Into String: Current Log' },
    { k: 'string_compare' as NodeKind, op: 'upper' as StringCaseOp, s: 'READY', tr: 'String Eşitlik Kontrolü (Handshaking)', en: 'String Compare (Handshake Match)' },
    { k: 'string_length' as NodeKind, op: 'upper' as StringCaseOp, s: 'GPIB0::22::INSTR', tr: 'String Karakter Uzunluğu Ölçer', en: 'String Character Length Meter' },
    { k: 'case_select_str' as NodeKind, op: 'upper' as StringCaseOp, s: 'ALARM', tr: 'Metin Case Seçici (OK / ALARM)', en: 'String Case Select (OK / ALARM)' },
    { k: 'string_search' as NodeKind, op: 'upper' as StringCaseOp, s: 'ERR:001_VR', tr: 'Hata Kodu Metin Düzeltici', en: 'Error Code String Sanitizer' },
    { k: 'string_subset' as NodeKind, op: 'upper' as StringCaseOp, s: 'SN-2026-9981', tr: 'Seri Numarası Alt Alan Okuyucu', en: 'Serial Number Substring Reader' },
    { k: 'string_format' as NodeKind, op: 'upper' as StringCaseOp, s: 'FREQ={v} Hz', tr: 'Format Into String: Frekans Telemetri', en: 'Format Into String: Freq Telemetry' },
  ]).map((st, idx) =>
    makeItem(
      `str-op-${idx + 1}`,
      'string',
      idx < 6 ? 'basic' : 'intermediate',
      st.tr,
      st.en,
      `${st.tr} — metin işleme boru hattı ve canlı ASCII konsol çıkışı.`,
      `${st.en} — real-time LabVIEW string processing pipeline with console output.`,
      ['String', st.k],
      () => {
        if (st.k === 'string_format') {
          return {
            name: st.tr,
            nameEn: st.en,
            description: st.s,
            nodes: [
              mkNode('sf_s', 'signal_gen', 'Ölçüm', [-0.94, 1.44, -0.22], { frequency: 0.6, amplitude: 5 }),
              mkNode('sf_f', 'string_format', 'Format String', [-0.26, 1.44, -0.22], { formatTemplate: st.s }),
              mkNode('sf_t', 'string_console', 'Canlı Rapor', [0.54, 1.44, -0.22], {}),
            ],
            wires: [
              mkWire('sfw1', 'sf_s', 'out_val', 'sf_f', 'in_val', 'DBL'),
              mkWire('sfw2', 'sf_f', 'out_str', 'sf_t', 'in_str', 'STR'),
            ],
          };
        }
        if (st.k === 'string_compare') {
          return {
            name: st.tr,
            nameEn: st.en,
            description: st.s,
            nodes: [
              mkNode('sc_a', 'string_control', 'Gelen Metin', [-0.96, 1.54, -0.2], { stringValue: st.s }),
              mkNode('sc_b', 'string_control', 'Beklenen', [-0.96, 1.14, -0.2], { stringValue: st.s }),
              mkNode('sc_c', 'string_compare', 'Metin Eşit Mi?', [-0.26, 1.38, -0.22], {}),
              mkNode('sc_l', 'bool_led', 'Eşleşme LED', [0.46, 1.38, -0.2], {}),
            ],
            wires: [
              mkWire('scw1', 'sc_a', 'out_str', 'sc_c', 'in_a', 'STR'),
              mkWire('scw2', 'sc_b', 'out_str', 'sc_c', 'in_b', 'STR'),
              mkWire('scw3', 'sc_c', 'out_bool', 'sc_l', 'in_bool', 'BOOL'),
            ],
          };
        }
        if (st.k === 'case_select_str') {
          return {
            name: st.tr,
            nameEn: st.en,
            description: st.tr,
            nodes: [
              mkNode('cs_sw', 'bool_switch', 'Durum', [-0.96, 1.54, -0.18], { boolValue: true }),
              mkNode('cs_t', 'string_control', 'TRUE Metni', [-0.96, 1.24, -0.18], { stringValue: 'SYSTEM OK' }),
              mkNode('cs_f', 'string_control', 'FALSE Metni', [-0.96, 0.94, -0.18], { stringValue: 'ALARM TRIGGERED' }),
              mkNode('cs_c', 'case_select_str', 'Metin Case', [-0.26, 1.34, -0.22], {}),
              mkNode('cs_trm', 'string_console', 'Durum Konsolu', [0.54, 1.34, -0.22], {}),
            ],
            wires: [
              mkWire('csw1', 'cs_sw', 'out_bool', 'cs_c', 'in_sel', 'BOOL'),
              mkWire('csw2', 'cs_t', 'out_str', 'cs_c', 'in_t', 'STR'),
              mkWire('csw3', 'cs_f', 'out_str', 'cs_c', 'in_f', 'STR'),
              mkWire('csw4', 'cs_c', 'out_str', 'cs_trm', 'in_str', 'STR'),
            ],
          };
        }
        if (st.k === 'string_length') {
          return {
            name: st.tr,
            nameEn: st.en,
            description: st.s,
            nodes: [
              mkNode('sl_a', 'string_control', 'Metin', [-0.94, 1.44, -0.2], { stringValue: st.s }),
              mkNode('sl_l', 'string_length', 'Uzunluk', [-0.26, 1.44, -0.22], {}),
              mkNode('sl_s', 'seven_seg', 'Karakter Sayısı', [0.46, 1.44, -0.2], {}),
            ],
            wires: [
              mkWire('slw1', 'sl_a', 'out_str', 'sl_l', 'in_str', 'STR'),
              mkWire('slw2', 'sl_l', 'out_len', 'sl_s', 'in_val', 'DBL'),
            ],
          };
        }
        return {
          name: st.tr,
          nameEn: st.en,
          description: st.s,
          nodes: [
            mkNode('so_a', 'string_control', 'Giriş Metni', [-0.96, 1.46, -0.2], { stringValue: st.s }),
            mkNode('so_b', st.k, 'String İşlem', [-0.28, 1.46, -0.22], { stringCaseOp: st.op, searchPattern: 'VR', replacePattern: 'MR', subsetOffset: 0, subsetLength: 8 }),
            mkNode('so_t', 'string_console', 'Çıktı Konsolu', [0.52, 1.46, -0.22], {}),
          ],
          wires: [
            mkWire('sow1', 'so_a', 'out_str', 'so_b', st.k === 'string_concat' ? 'in_a' : 'in_str', 'STR'),
            mkWire('sow2', 'so_b', 'out_str', 'so_t', 'in_str', 'STR'),
          ],
        };
      },
    ),
  ),
];

// ============================================================================
// 10. DAQMX, SENSORS, MODBUS TCP & DIVERSE FRONT PANEL INDICATORS — 24 EXAMPLES
// ============================================================================
const daqExamples: ExampleCatalogItem[] = [
  ...([
    { prof: 'thermocouple' as DAQSensorProfile, ind: 'thermometer' as NodeKind, tr: 'DAQmx Tip-K Termokupl + 3B Termometre', en: 'DAQmx Type-K Thermocouple + 3D Thermometer' },
    { prof: 'pressure' as DAQSensorProfile, ind: 'tank_level' as NodeKind, tr: 'DAQmx 4-20mA Basınç + 3B Tank Seviyesi', en: 'DAQmx 4-20mA Pressure + 3D Tank Level' },
    { prof: 'vibration' as DAQSensorProfile, ind: 'fft_spectrum' as NodeKind, tr: 'DAQmx İvmeölçer + Canlı FFT Titreşim', en: 'DAQmx Accelerometer + Live Vibration FFT' },
    { prof: 'vibration' as DAQSensorProfile, ind: 'intensity_chart' as NodeKind, tr: 'DAQmx Rulman Arıza 2B Spektrogramı', en: 'DAQmx Bearing Fault 2D Spectrogram' },
    { prof: 'strain' as DAQSensorProfile, ind: 'seven_seg' as NodeKind, tr: 'DAQmx Wheatstone Gerinim Köprüsü + 7-Seg', en: 'DAQmx Wheatstone Strain Bridge + 7-Seg' },
    { prof: 'pressure' as DAQSensorProfile, ind: 'numeric_gauge' as NodeKind, tr: 'DAQmx Pnömatik Hat Kadranı (bar)', en: 'DAQmx Pneumatic Line Gauge (bar)' },
    { prof: 'thermocouple' as DAQSensorProfile, ind: 'waveform_strip' as NodeKind, tr: 'DAQmx Sıcaklık Şerit Kayıt Cihazı', en: 'DAQmx Temperature Strip Chart Recorder' },
    { prof: 'vibration' as DAQSensorProfile, ind: 'color_box' as NodeKind, tr: 'DAQmx Akustik Desibel VU Seviye Çubuğu', en: 'DAQmx Acoustic dB LED VU Bargraph' },
    { prof: 'strain' as DAQSensorProfile, ind: 'compass_dial' as NodeKind, tr: 'DAQmx Döner Enkoder 360° Açı Kadranı', en: 'DAQmx Rotary Encoder 360° Compass Dial' },
    { prof: 'thermocouple' as DAQSensorProfile, ind: 'seven_seg' as NodeKind, tr: 'DAQmx Kalibrasyon Fırını 7-Segment', en: 'DAQmx Calibration Oven 7-Segment' },
    { prof: 'pressure' as DAQSensorProfile, ind: 'color_box' as NodeKind, tr: 'DAQmx Hidrolik Basınç LED Barı', en: 'DAQmx Hydraulic Pressure LED Bar' },
    { prof: 'vibration' as DAQSensorProfile, ind: 'waveform_scope' as NodeKind, tr: 'DAQmx Sismik Dalga Osiloskobu', en: 'DAQmx Seismic Waveform Oscilloscope' },
  ]).map((dq, idx) =>
    makeItem(
      `daq-sensor-${idx + 1}`,
      'daq',
      idx < 4 ? 'basic' : 'intermediate',
      dq.tr,
      dq.en,
      `NI-DAQmx ${dq.prof} kanalından veri toplayıp Hata Kümesi (ERR) kontrolüyle 3B göstergeye aktarır.`,
      `Acquires NI-DAQmx ${dq.prof} telemetry with Error Cluster monitoring into 3D indicator.`,
      ['DAQmx', dq.prof, dq.ind],
      () => ({
        name: dq.tr,
        nameEn: dq.en,
        description: `DAQmx ${dq.prof}`,
        nodes: [
          mkNode('dq_in', 'daq_input', `DAQ ${dq.prof}`, [-0.94, 1.46, -0.22], { sensorProfile: dq.prof, noiseLevel: 0.35 }),
          mkNode('dq_flt', 'lowpass_filter', 'Gürültü Filtresi', [-0.32, 1.52, -0.22], { smoothing: 0.16 }),
          mkNode('dq_ind', dq.ind, '3B Gösterge', [0.46, 1.5, -0.24], { min: -10, max: 80 }),
          mkNode('dq_err', 'error_handler', 'DAQ Hata', [0.22, 1.04, -0.2], {}),
          mkNode('dq_trm', 'string_console', 'DAQ Kanal Log', [0.94, 1.12, -0.2], {}),
        ],
        wires: [
          mkWire('dqw1', 'dq_in', 'out_val', 'dq_flt', 'in_val', 'DBL'),
          mkWire('dqw2', 'dq_flt', 'out_val', 'dq_ind', dq.ind === 'waveform_scope' || dq.ind === 'waveform_strip' ? 'in_ch1' : dq.ind === 'fft_spectrum' || dq.ind === 'intensity_chart' ? 'in_sig' : 'in_val', 'DBL'),
          mkWire('dqw3', 'dq_in', 'out_err', 'dq_err', 'in_err', 'ERR'),
          mkWire('dqw4', 'dq_in', 'out_str', 'dq_trm', 'in_str', 'STR'),
        ],
      }),
    ),
  ),
  // 12 Modbus TCP SCADA & DAQ Output & Multi-Indicator Bench examples
  ...([
    { reg: 40001, tr: 'Modbus TCP SCADA: Holding Register 40001', en: 'Modbus TCP SCADA: Holding Reg 40001' },
    { reg: 40010, tr: 'Modbus TCP: Kazan Sıcaklık HR[40010]', en: 'Modbus TCP: Boiler Temp HR[40010]' },
    { reg: 40025, tr: 'Modbus TCP: Motor Akımı HR[40025]', en: 'Modbus TCP: Motor Current HR[40025]' },
    { reg: 40100, tr: 'Modbus TCP: PLC Setpoint Yazma HR[40100]', en: 'Modbus TCP: PLC Setpoint Write HR[40100]' },
    { reg: 40200, tr: 'Modbus TCP: Güç Sayacı HR[40200] + 7-Seg', en: 'Modbus TCP: Power Meter HR[40200] + 7-Seg' },
    { reg: 40500, tr: 'Modbus TCP: Tank Seviyesi HR[40500]', en: 'Modbus TCP: Tank Level HR[40500]' },
    { reg: 41001, tr: 'DAQmx Analog Çıkış (ao0) + Sınır Koruması', en: 'DAQmx Analog Output (ao0) + Range Guard' },
    { reg: 41002, tr: 'Çoklu Gösterge Tezgahı: 7-Seg + VU + Kadran', en: 'Multi-Indicator Bench: 7-Seg + VU + Dial' },
    { reg: 41003, tr: '360° Faz & Rüzgar Gülü Pusula İstasyonu', en: '360° Phase & Wind Vane Compass Station' },
    { reg: 41004, tr: 'Stüdyo Ses Seviyesi VU Bar + Şerit Grafik', en: 'Studio Audio VU Bar + Strip Chart' },
    { reg: 41005, tr: 'Endüstriyel Hata Kümesi (Error Cluster) Testi', en: 'Industrial Error Cluster Fault Test' },
    { reg: 41006, tr: 'Tam Donanımlı LabVIEW Sanal Laboratuvar', en: 'Full-Featured LabVIEW Virtual Bench' },
  ]).map((mb, idx) =>
    makeItem(
      `daq-modbus-${idx + 1}`,
      'daq',
      idx < 6 ? 'intermediate' : 'advanced',
      mb.tr,
      mb.en,
      `${mb.tr} — SCADA register okuma/yazma, DAQmx analog çıkış ve çoklu 3B ön panel göstergeleri.`,
      `${mb.en} — SCADA register I/O, DAQmx analog out, and multi-indicator 3D front panel.`,
      ['Modbus TCP', 'SCADA', 'Indicators'],
      () => ({
        name: mb.tr,
        nameEn: mb.en,
        description: mb.tr,
        nodes: [
          mkNode('mb_sl', 'numeric_slider', 'Yazma Değeri', [-0.98, 1.5, -0.2], { value: 45 + idx * 3, min: 0, max: 100 }),
          mkNode('mb_tcp', 'modbus_tcp', `Modbus ${mb.reg}`, [-0.34, 1.44, -0.22], { modbusRegister: mb.reg }),
          mkNode('mb_ao', 'daq_output', 'DAQmx ao0', [0.3, 1.06, -0.2], { min: 0, max: 80 }),
          mkNode('mb_seg', 'seven_seg', '7-Segment', [0.34, 1.56, -0.2], {}),
          mkNode('mb_vu', 'color_box', 'VU Seviye', [0.92, 1.44, -0.22], { min: 0, max: 100 }),
          mkNode('mb_err', 'error_handler', 'Hata Durumu', [0.92, 1.04, -0.18], {}),
        ],
        wires: [
          mkWire('mbw1', 'mb_sl', 'out_val', 'mb_tcp', 'in_write', 'DBL'),
          mkWire('mbw2', 'mb_tcp', 'out_reg', 'mb_seg', 'in_val', 'DBL'),
          mkWire('mbw3', 'mb_tcp', 'out_reg', 'mb_vu', 'in_val', 'DBL'),
          mkWire('mbw4', 'mb_tcp', 'out_reg', 'mb_ao', 'in_val', 'DBL'),
          mkWire('mbw5', 'mb_ao', 'out_err', 'mb_err', 'in_err', 'ERR'),
        ],
      }),
    ),
  ),
];

const convertExamples: ExampleCatalogItem[] = [
  ...(['I8', 'I16', 'I32', 'U8', 'U16', 'U32'] as const).map((intType, idx) =>
    makeItem(
      `conv-dbl-to-${intType.toLowerCase()}`,
      'convert',
      idx < 2 ? 'basic' : 'intermediate',
      `Double → ${intType} Dönüşüm & Taşma`,
      `Double to ${intType} Cast & Overflow`,
      `Sinyal kaynağından gelen ondalıklı DBL değeri ${intType} tam sayısına çevirir, taşma (Ovf) LED'i ve Hex çıktısını gösterir.`,
      `Casts a live Double waveform to ${intType} integer with overflow alarm LED and Hex console readout.`,
      ['dbl_to_int', intType, 'cast', 'hex', 'overflow'],
      () => ({
        name: `DBL → ${intType} Cast`,
        description: `Double to ${intType} conversion`,
        nodes: [
          mkNode('c_sig', 'signal_gen', 'DBL Kaynak', [-1.0, 1.5, -0.2], { amplitude: intType === 'I8' ? 160 : 85, frequency: 0.4 }),
          mkNode('c_cast', 'dbl_to_int', `To ${intType}`, [-0.34, 1.46, -0.22], { intCastType: intType }),
          mkNode('c_i2d', 'int_to_dbl', 'To DBL/SGL', [0.32, 1.56, -0.2], { floatPrecision: idx % 2 === 0 ? 'DBL' : 'SGL', scaleFactor: 0.1 }),
          mkNode('c_ovf', 'bool_led', 'Taşma (OVF)', [0.32, 1.06, -0.18], {}),
          mkNode('c_seg', 'seven_seg', '7-Segment', [0.96, 1.56, -0.22], {}),
          mkNode('c_con', 'string_console', 'Hex Konsol', [0.96, 1.08, -0.2], {}),
        ],
        wires: [
          mkWire('cw1', 'c_sig', 'out_wave', 'c_cast', 'in_val', 'DBL'),
          mkWire('cw2', 'c_cast', 'out_int', 'c_i2d', 'in_val', 'DBL'),
          mkWire('cw3', 'c_cast', 'out_ovf', 'c_ovf', 'in_bool', 'BOOL'),
          mkWire('cw4', 'c_cast', 'out_hex', 'c_con', 'in_str', 'STR'),
          mkWire('cw5', 'c_i2d', 'out_dbl', 'c_seg', 'in_val', 'DBL'),
        ],
      }),
    ),
  ),
  ...([
    { id: 'str-to-dbl-sci', tr: 'String → Double & I32 Ayrıştırıcı', en: 'String to Double & I32 Parser', txt: '4.825e+1 V_DC', fmt: 'sci' as const },
    { id: 'dbl-to-str-eng', tr: 'Double → Mühendislik (Eng) Metni', en: 'Double to Engineering String', txt: '1250.75 mV', fmt: 'eng' as const },
    { id: 'dbl-to-str-hex', tr: 'Double → Hex & Binary Formatlayıcı', en: 'Double to Hex & Binary Formatter', txt: '204.5', fmt: 'hex' as const },
  ]).map((cfg, idx) =>
    makeItem(
      `conv-${cfg.id}`,
      'convert',
      'basic',
      cfg.tr,
      cfg.en,
      `"${cfg.txt}" metnini Double/I32 sayıya çevirir, yeniden ${cfg.fmt.toUpperCase()} formatında metne dönüştürüp ekranda gösterir.`,
      `Parses "${cfg.txt}" to Double/I32, then reformats back to ${cfg.fmt.toUpperCase()} string with validation LED.`,
      ['str_to_dbl', 'dbl_to_str', cfg.fmt, 'parse'],
      () => ({
        name: cfg.tr,
        description: cfg.en,
        nodes: [
          mkNode('cs_in', 'string_control', 'Metin Girişi', [-1.02, 1.48, -0.2], { stringValue: cfg.txt }),
          mkNode('cs_p', 'str_to_dbl', 'STR → DBL', [-0.36, 1.48, -0.22], {}),
          mkNode('cs_f', 'dbl_to_str', `DBL → ${cfg.fmt.toUpperCase()}`, [0.32, 1.54, -0.22], { dblStrFormat: cfg.fmt, decimals: 2 + (idx % 2) }),
          mkNode('cs_ok', 'bool_led', 'Geçerli mi?', [0.32, 1.04, -0.18], {}),
          mkNode('cs_con', 'string_console', 'Format Çıktısı', [0.98, 1.48, -0.22], {}),
        ],
        wires: [
          mkWire('csw1', 'cs_in', 'out_str', 'cs_p', 'in_str', 'STR'),
          mkWire('csw2', 'cs_p', 'out_dbl', 'cs_f', 'in_val', 'DBL'),
          mkWire('csw3', 'cs_p', 'out_ok', 'cs_ok', 'in_bool', 'BOOL'),
          mkWire('csw4', 'cs_f', 'out_str', 'cs_con', 'in_str', 'STR'),
        ],
      }),
    ),
  ),
  makeItem(
    'conv-str-bytes-roundtrip',
    'convert',
    'intermediate',
    'String ↔ Byte Dizisi (U8[]) Dönüşümü',
    'String ↔ U8[] Byte Array Roundtrip',
    'ASCII metni U8 byte dizisine ayırır, çubuk grafikte bayt kodlarını gösterir ve tekrar Stringe çevirir.',
    'Converts ASCII string into U8[] byte array, visualizes byte codes on bar graph, and decodes back to string.',
    ['str_to_bytes', 'bytes_to_str', 'ascii', 'u8'],
    () => ({
      name: 'String ↔ U8[] Byte Array',
      description: 'ASCII byte array conversion pipeline',
      nodes: [
        mkNode('sb_in', 'string_control', 'ASCII Komut', [-1.04, 1.48, -0.2], { stringValue: 'SCPI:OK' }),
        mkNode('sb_enc', 'str_to_bytes', 'STR → U8[]', [-0.38, 1.48, -0.22], {}),
        mkNode('sb_bar', 'bar_array_graph', 'Bayt Grafiği', [0.32, 1.62, -0.22], { min: 0, max: 128 }),
        mkNode('sb_dec', 'bytes_to_str', 'U8[] → STR', [0.32, 1.08, -0.2], {}),
        mkNode('sb_con', 'string_console', 'Çözülen Metin', [0.98, 1.32, -0.22], {}),
      ],
      wires: [
        mkWire('sbw1', 'sb_in', 'out_str', 'sb_enc', 'in_str', 'STR'),
        mkWire('sbw2', 'sb_enc', 'out_arr', 'sb_bar', 'in_arr', 'ARR'),
        mkWire('sbw3', 'sb_enc', 'out_arr', 'sb_dec', 'in_arr', 'ARR'),
        mkWire('sbw4', 'sb_dec', 'out_str', 'sb_con', 'in_str', 'STR'),
      ],
    }),
  ),
  makeItem(
    'conv-num-bit-array',
    'convert',
    'intermediate',
    '8-Bit Binary Ayırıcı & Paketleyici',
    '8-Bit Binary Split & Pack',
    'Kadran değerini 8-bit LED bit dizisine ayırır, LSB/MSB kontrol eder ve tekrar U8 sayıya paketler.',
    'Splits knob integer into an 8-bit binary array with MSB LED and packs bits back to U8.',
    ['num_to_bool_arr', 'bool_arr_to_num', 'binary', 'bits'],
    () => ({
      name: '8-Bit Binary Split & Pack',
      description: 'Number to Boolean Bit Array and back',
      nodes: [
        mkNode('nb_k', 'numeric_knob', 'U8 Giriş', [-1.02, 1.48, -0.2], { value: 173, min: 0, max: 255 }),
        mkNode('nb_s', 'num_to_bool_arr', 'U8 → Bit[8]', [-0.36, 1.48, -0.22], {}),
        mkNode('nb_p', 'bool_arr_to_num', 'Bit[8] → U8', [0.32, 1.54, -0.22], {}),
        mkNode('nb_msb', 'bool_led', 'MSB (Bit 7)', [0.32, 1.04, -0.18], {}),
        mkNode('nb_seg', 'seven_seg', 'Paketli U8', [0.96, 1.54, -0.22], {}),
      ],
      wires: [
        mkWire('nbw1', 'nb_k', 'out_val', 'nb_s', 'in_val', 'DBL'),
        mkWire('nbw2', 'nb_s', 'out_arr', 'nb_p', 'in_arr', 'ARR'),
        mkWire('nbw3', 'nb_s', 'out_msb', 'nb_msb', 'in_bool', 'BOOL'),
        mkWire('nbw4', 'nb_p', 'out_num', 'nb_seg', 'in_val', 'DBL'),
      ],
    }),
  ),
  makeItem(
    'conv-bool-str-roundtrip',
    'convert',
    'basic',
    'Boolean ↔ Özel Metin Etiketi',
    'Boolean ↔ Custom Text Parser',
    'Anahtar durumunu özelleştirilmiş "RUN"/"STOP" metnine çevirir ve tekrar Boolean LED sinyaline ayrıştırır.',
    'Converts switch state to custom "RUN"/"STOP" text and parses back to Boolean LED.',
    ['bool_to_str', 'str_to_bool', 'boolean', 'string'],
    () => ({
      name: 'Boolean ↔ String Roundtrip',
      description: 'Boolean to String and String to Boolean',
      nodes: [
        mkNode('bs_sw', 'bool_switch', 'Sistem Anahtarı', [-1.0, 1.48, -0.2], { boolValue: true }),
        mkNode('bs_b2s', 'bool_to_str', 'BOOL → STR', [-0.36, 1.48, -0.22], { trueText: 'ACTIVE', falseText: 'IDLE' }),
        mkNode('bs_s2b', 'str_to_bool', 'STR → BOOL', [0.3, 1.54, -0.22], {}),
        mkNode('bs_con', 'string_console', 'Durum Metni', [0.3, 1.04, -0.2], {}),
        mkNode('bs_led', 'bool_led', 'Çözülen LED', [0.94, 1.54, -0.2], {}),
      ],
      wires: [
        mkWire('bsw1', 'bs_sw', 'out_bool', 'bs_b2s', 'in_bool', 'BOOL'),
        mkWire('bsw2', 'bs_b2s', 'out_str', 'bs_s2b', 'in_str', 'STR'),
        mkWire('bsw3', 'bs_b2s', 'out_str', 'bs_con', 'in_str', 'STR'),
        mkWire('bsw4', 'bs_s2b', 'out_bool', 'bs_led', 'in_bool', 'BOOL'),
      ],
    }),
  ),
  // 6 Complete Array Structure Examples
  ...([
    { id: 'init-insert', tr: 'Dizi Başlat, Ekle & Boyut Ölç', en: 'Initialize, Insert & Array Size', op: 'insert' as const },
    { id: 'replace-delete', tr: 'Dizi Elemanı Değiştir & Sil', en: 'Replace & Delete From Array', op: 'replace' as const },
    { id: 'concat-interleave', tr: 'İki Diziyi Harmanla (Interleave)', en: 'Interleave Two 1D Arrays', op: 'concat' as const },
    { id: 'search-1d', tr: '1B Dizide Değer Arama (Search 1D)', en: 'Search 1D Array With Tolerance', op: 'search' as const },
    { id: 'reshape-norm', tr: 'Dizi Normalize (0–1) & Kümülatif', en: 'Array Normalize & CumSum', op: 'normalize' as const },
    { id: 'reshape-rotate', tr: 'Dizi Döndür (Rotate) & Fark (Diff)', en: 'Rotate & Difference 1D Array', op: 'rotate' as const },
  ]).map((cfg, idx) =>
    makeItem(
      `arr-adv-${cfg.id}`,
      'convert',
      idx < 2 ? 'basic' : 'intermediate',
      cfg.tr,
      cfg.en,
      `LabVIEW 1B dizi bloklarıyla (${cfg.op}) canlı vektör işleme ve 3B çubuk grafik analizi.`,
      `Live 1D LabVIEW array pipeline (${cfg.op}) with 3D bar graph and bounds telemetry.`,
      ['array', cfg.op, 'array_init', 'array_reshape'],
      () => ({
        name: cfg.tr,
        description: cfg.en,
        nodes:
          cfg.op === 'concat'
            ? [
                mkNode('aa_i1', 'array_init', 'Dizi A (Init)', [-1.04, 1.66, -0.2], { value: 2.5, arrayInitLength: 4 }),
                mkNode('aa_i2', 'array_init', 'Dizi B (Init)', [-1.04, 1.12, -0.2], { value: 7.5, arrayInitLength: 4 }),
                mkNode('aa_cat', 'array_concat', 'Interleave []', [-0.34, 1.42, -0.22], { arrayConcatMode: 'interleave' }),
                mkNode('aa_sz', 'array_size', 'Array Size', [0.34, 1.08, -0.2], {}),
                mkNode('aa_bar', 'bar_array_graph', 'Birleşik Grafik', [0.46, 1.64, -0.22], { min: 0, max: 10 }),
              ]
            : cfg.op === 'search'
              ? [
                  mkNode('as_s1', 'signal_gen', 'Sinyal A', [-1.06, 1.64, -0.2], { amplitude: 5, frequency: 0.4 }),
                  mkNode('as_k', 'numeric_knob', 'Hedef Değer', [-1.06, 1.1, -0.18], { value: 2.5, min: -6, max: 6 }),
                  mkNode('as_b', 'array_build', 'Dizi Kur', [-0.42, 1.56, -0.22], {}),
                  mkNode('as_f', 'array_search', '1B Dizide Ara', [0.24, 1.46, -0.22], { searchTolerance: 0.8 }),
                  mkNode('as_led', 'bool_led', 'Bulundu mu?', [0.92, 1.62, -0.2], {}),
                  mkNode('as_seg', 'seven_seg', 'Bulunan İndis', [0.92, 1.12, -0.2], {}),
                ]
              : [
                  mkNode('ao_sig', 'signal_gen', 'Sinyal', [-1.06, 1.66, -0.2], { amplitude: 4.5, frequency: 0.5 }),
                  mkNode('ao_k', 'numeric_knob', 'Yeni Eleman', [-1.06, 1.12, -0.18], { value: 8.0, min: -10, max: 10 }),
                  mkNode('ao_init', 'array_init', 'Dizi Başlat', [-0.46, 1.62, -0.22], { arrayInitLength: 6 }),
                  mkNode(
                    'ao_op',
                    cfg.op === 'insert'
                      ? 'array_insert'
                      : cfg.op === 'replace'
                        ? 'array_replace'
                        : 'array_reshape',
                    cfg.op === 'insert'
                      ? 'Insert @ 2'
                      : cfg.op === 'replace'
                        ? 'Replace @ 2'
                        : `Array ${cfg.op}`,
                    [0.2, 1.48, -0.22],
                    {
                      arrayIndex: 2,
                      arrayReshapeOp: cfg.op === 'normalize' ? 'normalize' : 'rotate',
                    },
                  ),
                  mkNode('ao_bar', 'bar_array_graph', 'Dizi Çıktısı', [0.92, 1.5, -0.22], { min: -10, max: 10 }),
                ],
        wires:
          cfg.op === 'concat'
            ? [
                mkWire('acw1', 'aa_i1', 'out_arr', 'aa_cat', 'in_a', 'ARR'),
                mkWire('acw2', 'aa_i2', 'out_arr', 'aa_cat', 'in_b', 'ARR'),
                mkWire('acw3', 'aa_cat', 'out_arr', 'aa_bar', 'in_arr', 'ARR'),
                mkWire('acw4', 'aa_cat', 'out_arr', 'aa_sz', 'in_arr', 'ARR'),
              ]
            : cfg.op === 'search'
              ? [
                  mkWire('asw1', 'as_s1', 'out_wave', 'as_b', 'in_a', 'DBL'),
                  mkWire('asw2', 'as_k', 'out_val', 'as_b', 'in_b', 'DBL'),
                  mkWire('asw3', 'as_b', 'out_arr', 'as_f', 'in_arr', 'ARR'),
                  mkWire('asw4', 'as_k', 'out_val', 'as_f', 'in_target', 'DBL'),
                  mkWire('asw5', 'as_f', 'out_found', 'as_led', 'in_bool', 'BOOL'),
                  mkWire('asw6', 'as_f', 'out_idx', 'as_seg', 'in_val', 'DBL'),
                ]
              : [
                  mkWire('aow1', 'ao_sig', 'out_wave', 'ao_init', 'in_val', 'DBL'),
                  mkWire('aow2', 'ao_init', 'out_arr', 'ao_op', 'in_arr', 'ARR'),
                  ...(cfg.op === 'insert' || cfg.op === 'replace'
                    ? [mkWire('aow3', 'ao_k', 'out_val', 'ao_op', 'in_val', 'DBL')]
                    : []),
                  mkWire('aow4', 'ao_op', 'out_arr', 'ao_bar', 'in_arr', 'ARR'),
                ],
      }),
    ),
  ),
  // 6 Complete Cluster Structure & Conversion Examples
  ...([
    { id: 'bundle-by-name', tr: 'Cluster Bundle By Name (Güncelle)', en: 'Cluster Bundle By Name Modify', mode: 'bname' as const },
    { id: 'unbundle-by-name', tr: 'Cluster Unbundle By Name (Alan Seç)', en: 'Cluster Unbundle By Name', mode: 'uname' as const },
    { id: 'cluster-to-arr', tr: 'Cluster ↔ Dizi Çift Yönlü Dönüşüm', en: 'Cluster ↔ Array Conversion', mode: 'c2a' as const },
    { id: 'cluster-compare', tr: 'İki Cluster Karşılaştır (Equal / Δ)', en: 'Compare Two Clusters (Equal / Δ)', mode: 'cmp' as const },
    { id: 'cluster-json', tr: 'Cluster → JSON Telemetri Serileştir', en: 'Flatten Cluster to JSON', mode: 'json' as const },
    { id: 'cluster-xml', tr: 'Cluster → XML Yapısal Çıktı', en: 'Flatten Cluster to XML', mode: 'xml' as const },
  ]).map((cfg) =>
    makeItem(
      `clst-adv-${cfg.id}`,
      'convert',
      'advanced',
      cfg.tr,
      cfg.en,
      `LabVIEW Cluster veri yapısında ${cfg.tr} işlemini canlı 3B kablolar ve ön panel kartı ile uygular.`,
      `Demonstrates LabVIEW ${cfg.en} with live thick CLST wires and 3D telemetry readout.`,
      ['cluster', cfg.mode, 'clst', 'json'],
      () => ({
        name: cfg.tr,
        description: cfg.en,
        nodes:
          cfg.mode === 'c2a'
            ? [
                mkNode('ca_sig', 'signal_gen', 'Sensör', [-1.06, 1.56, -0.2], { amplitude: 6, frequency: 0.4 }),
                mkNode('ca_sw', 'bool_switch', 'Durum', [-1.06, 1.06, -0.18], { boolValue: true }),
                mkNode('ca_b', 'cluster_bundle', 'Bundle', [-0.46, 1.44, -0.22], { clusterTag: 'PACK_1' }),
                mkNode('ca_c2a', 'cluster_to_array', 'CLST → ARR', [0.16, 1.54, -0.22], {}),
                mkNode('ca_a2c', 'array_to_cluster', 'ARR → CLST', [0.16, 1.04, -0.22], { clusterTag: 'REBUILT' }),
                mkNode('ca_disp', 'cluster_display', 'Cluster Panel', [0.88, 1.38, -0.22], {}),
              ]
            : cfg.mode === 'cmp'
              ? [
                  mkNode('cc_k1', 'numeric_knob', 'Ref A', [-1.06, 1.66, -0.2], { value: 5.0 }),
                  mkNode('cc_k2', 'numeric_knob', 'Ölçüm B', [-1.06, 1.12, -0.2], { value: 5.0 }),
                  mkNode('cc_b1', 'cluster_bundle', 'Cluster A', [-0.44, 1.66, -0.22], { clusterTag: 'CH1' }),
                  mkNode('cc_b2', 'cluster_bundle', 'Cluster B', [-0.44, 1.12, -0.22], { clusterTag: 'CH1' }),
                  mkNode('cc_cmp', 'cluster_compare', 'Karşılaştır', [0.26, 1.42, -0.22], {}),
                  mkNode('cc_led', 'bool_led', 'Eşit mi?', [0.94, 1.62, -0.2], {}),
                  mkNode('cc_con', 'string_console', 'Fark Raporu', [0.94, 1.12, -0.2], {}),
                ]
              : [
                  mkNode('cx_sig', 'signal_gen', 'Sensör', [-1.06, 1.6, -0.2], { amplitude: 5, frequency: 0.45 }),
                  mkNode('cx_sw', 'bool_switch', 'Aktif', [-1.06, 1.08, -0.18], { boolValue: true }),
                  mkNode('cx_b', 'cluster_bundle', 'Cluster Kur', [-0.46, 1.44, -0.22], { clusterTag: 'LAB_NODE' }),
                  mkNode(
                    'cx_op',
                    cfg.mode === 'bname'
                      ? 'cluster_bundle_by_name'
                      : cfg.mode === 'uname'
                        ? 'cluster_unbundle_by_name'
                        : 'cluster_to_json',
                    cfg.mode === 'bname'
                      ? 'Bundle By Name'
                      : cfg.mode === 'uname'
                        ? 'Unbundle .val'
                        : `To ${cfg.mode.toUpperCase()}`,
                    [0.24, 1.44, -0.22],
                    {
                      clusterField: 'val',
                      clusterSerializeFormat: cfg.mode === 'xml' ? 'xml' : 'json',
                    },
                  ),
                  cfg.mode === 'bname'
                    ? mkNode('cx_out', 'cluster_display', 'Güncel Cluster', [0.94, 1.44, -0.22], {})
                    : mkNode('cx_out', 'string_console', 'Çıktı Konsol', [0.94, 1.44, -0.22], {}),
                ],
        wires:
          cfg.mode === 'c2a'
            ? [
                mkWire('caw1', 'ca_sig', 'out_wave', 'ca_b', 'in_val', 'DBL'),
                mkWire('caw2', 'ca_sw', 'out_bool', 'ca_b', 'in_bool', 'BOOL'),
                mkWire('caw3', 'ca_b', 'out_clst', 'ca_c2a', 'in_clst', 'CLST'),
                mkWire('caw4', 'ca_c2a', 'out_arr', 'ca_a2c', 'in_arr', 'ARR'),
                mkWire('caw5', 'ca_a2c', 'out_clst', 'ca_disp', 'in_clst', 'CLST'),
              ]
            : cfg.mode === 'cmp'
              ? [
                  mkWire('ccw1', 'cc_k1', 'out_val', 'cc_b1', 'in_val', 'DBL'),
                  mkWire('ccw2', 'cc_k2', 'out_val', 'cc_b2', 'in_val', 'DBL'),
                  mkWire('ccw3', 'cc_b1', 'out_clst', 'cc_cmp', 'in_a', 'CLST'),
                  mkWire('ccw4', 'cc_b2', 'out_clst', 'cc_cmp', 'in_b', 'CLST'),
                  mkWire('ccw5', 'cc_cmp', 'out_eq', 'cc_led', 'in_bool', 'BOOL'),
                  mkWire('ccw6', 'cc_cmp', 'out_str', 'cc_con', 'in_str', 'STR'),
                ]
              : [
                  mkWire('cxw1', 'cx_sig', 'out_wave', 'cx_b', 'in_val', 'DBL'),
                  mkWire('cxw2', 'cx_sw', 'out_bool', 'cx_b', 'in_bool', 'BOOL'),
                  mkWire('cxw3', 'cx_b', 'out_clst', 'cx_op', 'in_clst', 'CLST'),
                  cfg.mode === 'bname'
                    ? mkWire('cxw4', 'cx_op', 'out_clst', 'cx_out', 'in_clst', 'CLST')
                    : mkWire('cxw4', 'cx_op', 'out_str', 'cx_out', 'in_str', 'STR'),
                ],
      }),
    ),
  ),
];

// ============================================================================
// 12. CAMERA, IMAQdx COMPUTER VISION & REAL MR HARDWARE BENCH — 12 EXAMPLES
// ============================================================================
const visionExamples: ExampleCatalogItem[] = [
  makeItem(
    'vision-sobel-edge-pipeline',
    'vision',
    'basic',
    'IMAQdx Canlı Kamera + Sobel Kenar & Histogram',
    'IMAQdx Live Camera + Sobel Edge & Histogram',
    'Gerçek kamera veya optik hedef görüntüsünden Sobel kenar tespiti, 16-bant parlaklık histogramı ve kenar yoğunluğu çıkarır.',
    'Grabs live webcam/Quest camera frames through Sobel edge filter into 16-bin histogram bar graph and edge meter.',
    ['IMAQdx', 'Camera', 'Sobel', 'Histogram', 'IMG'],
    () => ({
      name: 'IMAQdx Sobel Kenar & Histogram',
      nameEn: 'IMAQdx Sobel Edge & Histogram',
      description: 'Live camera -> Sobel edge -> Histogram & Edge meter',
      nodes: [
        mkNode('vc_cam', 'vision_camera', 'IMAQdx Kamera', [-0.95, 1.44, -0.22], {}),
        mkNode('vc_thr', 'numeric_slider', 'Kenar Eşiği', [-0.95, 1.0, -0.18], { value: 85, min: 15, max: 220 }),
        mkNode('vc_flt', 'vision_filter', 'IMAQ Sobel Kenar', [-0.2, 1.44, -0.22], { visionFilterMode: 'sobel_edge', visionThreshold: 85 }),
        mkNode('vc_hist', 'bar_array_graph', 'Görüntü Histogramı', [0.62, 1.54, -0.24], { min: 0, max: 100 }),
        mkNode('vc_edge', 'numeric_gauge', 'Kenar Yoğunluğu %', [0.62, 1.06, -0.2], { min: 0, max: 100 }),
      ],
      wires: [
        mkWire('vcw1', 'vc_cam', 'out_img', 'vc_flt', 'in_img', 'IMG'),
        mkWire('vcw2', 'vc_thr', 'out_val', 'vc_flt', 'in_thresh', 'DBL'),
        mkWire('vcw3', 'vc_flt', 'out_hist', 'vc_hist', 'in_arr', 'ARR'),
        mkWire('vcw4', 'vc_flt', 'out_edge', 'vc_edge', 'in_val', 'DBL'),
      ],
    }),
  ),
  makeItem(
    'vision-blob-centroid-xy',
    'vision',
    'intermediate',
    'IMAQ Nesne / Blob Takip + Canlı XY Koordinat Grafiği',
    'IMAQ Blob Centroid Tracker + Live XY Trajectory',
    'Canlı kameradan parlak veya renkli nesnenin X/Y ağırlık merkezini takip edip XY Grafiği, LED ve Konsola aktarır.',
    'Tracks target X/Y centroid in real time from camera stream into XY Graph, Target Found LED, and Console.',
    ['IMAQdx', 'Blob', 'XY Graph', 'Tracking'],
    () => ({
      name: 'IMAQ Blob Takip + XY',
      nameEn: 'IMAQ Blob Tracking + XY',
      description: 'Camera -> Blob Centroid -> XY Graph & Target LED',
      nodes: [
        mkNode('vb_cam', 'vision_camera', 'IMAQdx Kamera', [-0.96, 1.44, -0.22], {}),
        mkNode('vb_thr', 'numeric_knob', 'Parlaklık Eşiği', [-0.96, 0.98, -0.18], { value: 145, min: 40, max: 245 }),
        mkNode('vb_blob', 'vision_blob', 'IMAQ Blob Takip', [-0.2, 1.42, -0.22], { visionThreshold: 145 }),
        mkNode('vb_xy', 'xy_graph', 'Hedef XY İzleyici', [0.64, 1.56, -0.24], { min: -100, max: 100 }),
        mkNode('vb_led', 'bool_led', 'Hedef Kilit', [0.58, 1.06, -0.18], {}),
        mkNode('vb_con', 'string_console', 'Koordinat Raporu', [1.14, 1.24, -0.22], {}),
      ],
      wires: [
        mkWire('vbw1', 'vb_cam', 'out_img', 'vb_blob', 'in_img', 'IMG'),
        mkWire('vbw2', 'vb_thr', 'out_val', 'vb_blob', 'in_thresh', 'DBL'),
        mkWire('vbw3', 'vb_blob', 'out_x', 'vb_xy', 'in_x', 'DBL'),
        mkWire('vbw4', 'vb_blob', 'out_y', 'vb_xy', 'in_y', 'DBL'),
        mkWire('vbw5', 'vb_blob', 'out_found', 'vb_led', 'in_bool', 'BOOL'),
        mkWire('vbw6', 'vb_blob', 'out_str', 'vb_con', 'in_str', 'STR'),
      ],
    }),
  ),
  makeItem(
    'vision-mr-real-hardware-bench',
    'vision',
    'advanced',
    'Quest 3 MR Gerçek Donanım Tezgahı (COM3 + GPIB + DAQmx)',
    'Quest 3 MR Real Hardware Bench (COM3 + GPIB + DAQmx)',
    'Aynı 3B MR sahnesinde gerçek COM3 Seri Port, GPIB0::22::INSTR DMM ve NI-DAQmx Dev1/ai0 → Dev1/ao0 hatlarını çalıştırır.',
    'Full Mixed Reality bench combining live COM3 Serial, GPIB0::22::INSTR DMM, and NI-DAQmx Dev1/ai0 → Dev1/ao0.',
    ['MR', 'COM3', 'GPIB', 'NI-DAQmx', 'Real Hardware'],
    () => ({
      name: 'Quest 3 MR Gerçek Laboratuvar Tezgahı',
      nameEn: 'Quest 3 MR Real Hardware Bench',
      description: 'COM3 + GPIB0::22::INSTR + NI-DAQmx Dev1/ai0 & Dev1/ao0',
      nodes: [
        mkNode('mr_com', 'visa_serial', 'COM3 MCU Portu', [-0.98, 1.62, -0.2], { comPort: 'COM3', baudRate: 115200, scpiCommand: 'MEAS:TEMP?' }),
        mkNode('mr_gpib', 'gpib_instrument', 'GPIB0::22 DMM', [-0.98, 1.12, -0.2], { visaResource: 'GPIB0::22::INSTR', gpibAddress: 22, scpiCommand: 'MEAS:VOLT:DC?' }),
        mkNode('mr_daq_in', 'daq_input', 'DAQmx Dev1/ai0', [-0.22, 1.62, -0.22], { daqChannel: 'Dev1/ai0', daqSampleRate: 1000, daqTerminalConfig: 'RSE' }),
        mkNode('mr_lpf', 'lowpass_filter', 'Gürültü Filtresi', [-0.22, 1.12, -0.22], { smoothing: 0.2 }),
        mkNode('mr_sc', 'waveform_scope', 'COM3 & DAQmx Scope', [0.56, 1.56, -0.24], { min: -10, max: 60 }),
        mkNode('mr_daq_out', 'daq_output', 'DAQmx Dev1/ao0', [0.56, 1.06, -0.2], { daqChannel: 'Dev1/ao0', min: -10, max: 10 }),
      ],
      wires: [
        mkWire('mrw1', 'mr_com', 'out_val', 'mr_sc', 'in_ch1', 'DBL'),
        mkWire('mrw2', 'mr_daq_in', 'out_val', 'mr_lpf', 'in_sig', 'DBL'),
        mkWire('mrw3', 'mr_lpf', 'out_sig', 'mr_sc', 'in_ch2', 'DBL'),
        mkWire('mrw4', 'mr_gpib', 'out_val', 'mr_daq_out', 'in_val', 'DBL'),
      ],
    }),
  ),
  makeItem(
    'vision-motion-security-serial',
    'vision',
    'intermediate',
    'IMAQ Hareket Dedektörü → COM3 Seri Port & Alarm LED',
    'IMAQ Motion Detector → COM3 Serial Alert & LED',
    'Kamerada hareket algılandığında ROI yüzdesini çizer, alarm LEDini yakar ve COM3 seri portuna tetik mesajı gönderir.',
    'Detects inter-frame camera motion, illuminates alarm LED, formats alert string, and transmits over COM3.',
    ['Motion', 'ROI', 'COM3', 'Alarm'],
    () => ({
      name: 'IMAQ Hareket → COM3 Alarm',
      nameEn: 'IMAQ Motion → COM3 Alert',
      description: 'Camera -> Motion ROI -> LED & COM3 Serial TX',
      nodes: [
        mkNode('vm_cam', 'vision_camera', 'IMAQdx Kamera', [-0.98, 1.44, -0.22], {}),
        mkNode('vm_roi', 'vision_roi', 'Hareket ROI', [-0.26, 1.44, -0.22], { visionThreshold: 12 }),
        mkNode('vm_led', 'bool_led', 'Hareket Alarmı', [0.42, 1.66, -0.2], {}),
        mkNode('vm_fmt', 'string_format', 'Alarm Paketi', [0.42, 1.24, -0.2], { formatTemplate: 'ALERT:MOT={v}%' }),
        mkNode('vm_com', 'visa_serial', 'COM3 Uyarı Hattı', [1.06, 1.38, -0.22], { comPort: 'COM3', baudRate: 115200 }),
      ],
      wires: [
        mkWire('vmw1', 'vm_cam', 'out_img', 'vm_roi', 'in_img', 'IMG'),
        mkWire('vmw2', 'vm_roi', 'out_alert', 'vm_led', 'in_bool', 'BOOL'),
        mkWire('vmw3', 'vm_roi', 'out_motion', 'vm_fmt', 'in_val', 'DBL'),
        mkWire('vmw4', 'vm_fmt', 'out_str', 'vm_com', 'in_tx', 'STR'),
      ],
    }),
  ),
  makeItem(
    'vision-red-color-tracker',
    'vision',
    'intermediate',
    'IMAQ Kırmızı Renk İzolasyonu + Blob Merkezleme',
    'IMAQ Red Color Isolation + Blob Centroiding',
    'Görüntüden kırmızı tonlu hedefi maskeler (Color Red) ve maskelenmiş kareyi Blob Takip bloğuna gönderir.',
    'Isolates red-dominant objects via IMAQ Color Red filter and feeds binary mask into Blob Centroid tracker.',
    ['Color', 'Red Mask', 'Blob', 'Vision'],
    () => ({
      name: 'Kırmızı Nesne Takip Pipeline',
      nameEn: 'Red Object Tracking Pipeline',
      description: 'Camera -> Color Red Filter -> Blob Tracker -> 7-Seg',
      nodes: [
        mkNode('vr_cam', 'vision_camera', 'IMAQdx Kamera', [-1.02, 1.42, -0.22], {}),
        mkNode('vr_flt', 'vision_filter', 'Kırmızı Maske', [-0.32, 1.42, -0.22], { visionFilterMode: 'color_red', visionThreshold: 60 }),
        mkNode('vr_blb', 'vision_blob', 'Kırmızı Blob', [0.38, 1.42, -0.22], { visionThreshold: 120 }),
        mkNode('vr_led', 'bool_led', 'Kırmızı Var?', [1.04, 1.62, -0.2], {}),
        mkNode('vr_seg', 'seven_seg', 'Hedef X', [1.04, 1.18, -0.2], {}),
      ],
      wires: [
        mkWire('vrw1', 'vr_cam', 'out_img', 'vr_flt', 'in_img', 'IMG'),
        mkWire('vrw2', 'vr_flt', 'out_img', 'vr_blb', 'in_img', 'IMG'),
        mkWire('vrw3', 'vr_blb', 'out_found', 'vr_led', 'in_bool', 'BOOL'),
        mkWire('vrw4', 'vr_blb', 'out_x', 'vr_seg', 'in_val', 'DBL'),
      ],
    }),
  ),
  makeItem(
    'vision-binary-threshold-qc',
    'vision',
    'basic',
    'IMAQ İkili Eşikleme (Threshold) Kalite Kontrol',
    'IMAQ Binary Threshold Quality Inspection',
    'Endüstriyel parça kontrolü için canlı ikili eşikleme ve alan/kenar eşik karşılaştırma hattı.',
    'Industrial binary threshold QC pipeline comparing active pixel percentage against pass/fail threshold.',
    ['Threshold', 'QC', 'Inspection', 'Vision'],
    () => ({
      name: 'IMAQ Eşikleme Kalite Kontrol',
      nameEn: 'IMAQ Threshold QC Pass/Fail',
      description: 'Camera -> Binary Threshold -> Compare -> Pass LED',
      nodes: [
        mkNode('vq_cam', 'vision_camera', 'Kamera', [-0.96, 1.44, -0.22], {}),
        mkNode('vq_flt', 'vision_filter', 'İkili Eşik', [-0.26, 1.44, -0.22], { visionFilterMode: 'threshold', visionThreshold: 120 }),
        mkNode('vq_lim', 'constant', 'Min Alan %', [-0.26, 0.98, -0.18], { value: 12, min: 0, max: 100 }),
        mkNode('vq_cmp', 'compare_gt', 'Geçti mi?', [0.42, 1.38, -0.22], {}),
        mkNode('vq_led', 'bool_led', 'QC PASS', [0.98, 1.44, -0.2], {}),
      ],
      wires: [
        mkWire('vqw1', 'vq_cam', 'out_img', 'vq_flt', 'in_img', 'IMG'),
        mkWire('vqw2', 'vq_flt', 'out_edge', 'vq_cmp', 'in_a', 'DBL'),
        mkWire('vqw3', 'vq_lim', 'out_val', 'vq_cmp', 'in_b', 'DBL'),
        mkWire('vqw4', 'vq_cmp', 'out_bool', 'vq_led', 'in_bool', 'BOOL'),
      ],
    }),
  ),
  makeItem(
    'vision-blob-pid-daq-servo',
    'vision',
    'advanced',
    'Görsel Servoing: Kamera Blob X → PID → DAQmx Dev1/ao0',
    'Visual Servoing: Camera Blob X → PID → DAQmx Dev1/ao0',
    'Kameradaki nesnenin X sapmasını PID denetleyiciye verip NI-DAQmx Dev1/ao0 analog aktüatör gerilimi üretir.',
    'Closed-loop visual servoing feeding live Blob X position into PID controller driving NI-DAQmx Dev1/ao0.',
    ['Visual Servo', 'PID', 'DAQmx', 'Blob'],
    () => ({
      name: 'Görsel Servoing (Blob → PID → DAQmx)',
      nameEn: 'Visual Servoing (Blob → PID → DAQmx)',
      description: 'Camera -> Blob X -> PID -> NI-DAQmx Dev1/ao0',
      nodes: [
        mkNode('vs_cam', 'vision_camera', 'IMAQdx Kamera', [-1.04, 1.46, -0.22], {}),
        mkNode('vs_blb', 'vision_blob', 'Hedef Merkez', [-0.36, 1.46, -0.22], { visionThreshold: 150 }),
        mkNode('vs_sp', 'constant', 'Merkez SP=0', [-0.36, 1.0, -0.18], { value: 0, min: -100, max: 100 }),
        mkNode('vs_pid', 'pid_controller', 'Servo PID', [0.34, 1.36, -0.22], { kp: 0.12, ki: 0.04, kd: 0.02 }),
        mkNode('vs_ao', 'daq_output', 'DAQmx Dev1/ao0', [1.0, 1.54, -0.2], { daqChannel: 'Dev1/ao0', min: -10, max: 10 }),
        mkNode('vs_sc', 'waveform_scope', 'Servo Yanıtı', [1.0, 1.08, -0.22], { min: -10, max: 10 }),
      ],
      wires: [
        mkWire('vsw1', 'vs_cam', 'out_img', 'vs_blb', 'in_img', 'IMG'),
        mkWire('vsw2', 'vs_sp', 'out_val', 'vs_pid', 'in_sp', 'DBL'),
        mkWire('vsw3', 'vs_blb', 'out_x', 'vs_pid', 'in_pv', 'DBL'),
        mkWire('vsw4', 'vs_pid', 'out_cv', 'vs_ao', 'in_val', 'DBL'),
        mkWire('vsw5', 'vs_pid', 'out_cv', 'vs_sc', 'in_ch1', 'DBL'),
      ],
    }),
  ),
  makeItem(
    'vision-rgb-colorimeter-bars',
    'vision',
    'basic',
    'IMAQ RGB Kolorimetre & Parlaklık Sütun Grafiği',
    'IMAQ RGB Colorimeter & Luminance Bar Graph',
    'Kamera görüntüsünün ortalama Kırmızı, Yeşil, Mavi ve Parlaklık spektrumunu 3B çubuk grafikte canlı gösterir.',
    'Displays live average Red, Green, Blue, Luminance, and Motion vector on a 3D Bar Array Graph.',
    ['RGB', 'Colorimeter', 'ROI', 'Array'],
    () => ({
      name: 'IMAQ RGB Kolorimetre',
      nameEn: 'IMAQ RGB Colorimeter',
      description: 'Camera -> ROI RGB[5] -> Bar Array Graph & Scope',
      nodes: [
        mkNode('vg_cam', 'vision_camera', 'IMAQdx Kamera', [-0.94, 1.42, -0.22], {}),
        mkNode('vg_roi', 'vision_roi', 'RGB & Hareket ROI', [-0.22, 1.42, -0.22], { visionThreshold: 14 }),
        mkNode('vg_bar', 'bar_array_graph', 'RGB + Luma + M%', [0.58, 1.52, -0.24], { min: 0, max: 255 }),
        mkNode('vg_g', 'numeric_gauge', 'Parlaklık (Luma)', [0.58, 1.02, -0.2], { min: 0, max: 255 }),
      ],
      wires: [
        mkWire('vgw1', 'vg_cam', 'out_img', 'vg_roi', 'in_img', 'IMG'),
        mkWire('vgw2', 'vg_roi', 'out_rgb', 'vg_bar', 'in_arr', 'ARR'),
        mkWire('vgw3', 'vg_roi', 'out_luma', 'vg_g', 'in_val', 'DBL'),
      ],
    }),
  ),
  makeItem(
    'vision-grayscale-invert-compare',
    'vision',
    'basic',
    'IMAQ Çift Filtre: Gri Tonlama vs Tersleme (Invert)',
    'IMAQ Dual Filter: Grayscale vs Negative Invert',
    'Tek kameradan paralel olarak Gri Tonlama ve Negatif (Invert) görüntü hatlarını yan yana 3B monitörlerde işler.',
    'Splits single live camera stream into parallel Grayscale and Negative Invert 3D vision blocks.',
    ['Grayscale', 'Invert', 'Parallel', 'IMG'],
    () => ({
      name: 'Paralel Gri Ton + Negatif',
      nameEn: 'Parallel Grayscale + Invert',
      description: '1 Camera -> 2 Parallel Vision Filters',
      nodes: [
        mkNode('vp_cam', 'vision_camera', 'IMAQdx Kamera', [-0.94, 1.4, -0.22], {}),
        mkNode('vp_gr', 'vision_filter', 'Gri Tonlama', [-0.12, 1.64, -0.22], { visionFilterMode: 'grayscale' }),
        mkNode('vp_inv', 'vision_filter', 'Negatif (Invert)', [-0.12, 1.14, -0.22], { visionFilterMode: 'invert' }),
        mkNode('vp_sc', 'waveform_strip', 'Kenar / Kontrast', [0.68, 1.4, -0.24], { min: 0, max: 100 }),
      ],
      wires: [
        mkWire('vpw1', 'vp_cam', 'out_img', 'vp_gr', 'in_img', 'IMG'),
        mkWire('vpw2', 'vp_cam', 'out_img', 'vp_inv', 'in_img', 'IMG'),
        mkWire('vpw3', 'vp_gr', 'out_edge', 'vp_sc', 'in_ch1', 'DBL'),
        mkWire('vpw4', 'vp_inv', 'out_edge', 'vp_sc', 'in_ch2', 'DBL'),
      ],
    }),
  ),
  makeItem(
    'vision-daqmx-multi-channel',
    'vision',
    'intermediate',
    'NI-DAQmx Çok Kanallı Tarama (Dev1/ai0 + ai1 → Cluster)',
    'NI-DAQmx Multi-Channel Scan (Dev1/ai0 + ai1 → Cluster)',
    'Dev1/ai0 (RSE) ve Dev1/ai1 (DIFF) fiziksel NI-DAQmx kanallarını karşılaştırıp Cluster paketine ve JSON konsola aktarır.',
    'Acquires Dev1/ai0 (RSE) and Dev1/ai1 (DIFF) channels, computes difference, and bundles into JSON Cluster.',
    ['NI-DAQmx', 'Dev1/ai0', 'Dev1/ai1', 'Cluster'],
    () => ({
      name: 'NI-DAQmx Çok Kanallı Cluster',
      nameEn: 'NI-DAQmx Multi-Channel Cluster',
      description: 'Dev1/ai0 + Dev1/ai1 -> Sub -> Cluster -> JSON',
      nodes: [
        mkNode('dq_a0', 'daq_input', 'Dev1/ai0 (RSE)', [-0.96, 1.62, -0.2], { daqChannel: 'Dev1/ai0', daqTerminalConfig: 'RSE', daqSampleRate: 2000 }),
        mkNode('dq_a1', 'daq_input', 'Dev1/ai1 (DIFF)', [-0.96, 1.14, -0.2], { daqChannel: 'Dev1/ai1', daqTerminalConfig: 'DIFF', sensorProfile: 'pressure', daqSampleRate: 2000 }),
        mkNode('dq_sub', 'math_sub', 'Fark (ai0 - ai1)', [-0.32, 1.4, -0.22], {}),
        mkNode('dq_cl', 'cluster_bundle', 'DAQ Paketi', [0.3, 1.4, -0.22], { clusterTag: 'DEV1_SCAN' }),
        mkNode('dq_js', 'cluster_to_json', 'JSON Serileştir', [0.92, 1.4, -0.22], { clusterSerializeFormat: 'json' }),
      ],
      wires: [
        mkWire('dqw1', 'dq_a0', 'out_val', 'dq_sub', 'in_a', 'DBL'),
        mkWire('dqw2', 'dq_a1', 'out_val', 'dq_sub', 'in_b', 'DBL'),
        mkWire('dqw3', 'dq_sub', 'out_res', 'dq_cl', 'in_val', 'DBL'),
        mkWire('dqw4', 'dq_cl', 'out_clst', 'dq_js', 'in_clst', 'CLST'),
      ],
    }),
  ),
  makeItem(
    'vision-com-port-dual-bridge',
    'vision',
    'intermediate',
    'Çift COM Port Haberleşmesi (COM3 Okuma → COM4 Yazma)',
    'Dual COM Port Bridge (COM3 Read → COM4 Write)',
    'COM3 üzerinden gelen sensör değerini ölçekleyip ASCII SCPI komutu olarak COM4 portuna ileten gerçek zamanlı köprü.',
    'Reads live numeric telemetry from COM3, scales value, formats ASCII packet, and transmits to COM4.',
    ['COM3', 'COM4', 'Serial', 'RS-232'],
    () => ({
      name: 'Çift COM Port Köprüsü (COM3 → COM4)',
      nameEn: 'Dual COM Port Bridge (COM3 → COM4)',
      description: 'COM3 RX -> Gain -> Format -> COM4 TX',
      nodes: [
        mkNode('dc_c3', 'visa_serial', 'COM3 Sensör', [-0.98, 1.42, -0.22], { comPort: 'COM3', baudRate: 115200, scpiCommand: 'READ:CH1?' }),
        mkNode('dc_k', 'numeric_knob', 'Ölçek Çarpanı', [-0.98, 0.98, -0.18], { value: 1.5, min: 0.1, max: 5 }),
        mkNode('dc_mul', 'math_mul', 'Ölçekle', [-0.34, 1.36, -0.22], {}),
        mkNode('dc_fmt', 'string_format', 'ASCII Paket', [0.28, 1.36, -0.22], { formatTemplate: 'OUT:SET {v}' }),
        mkNode('dc_c4', 'visa_serial', 'COM4 Aktüatör', [0.96, 1.36, -0.22], { comPort: 'COM4', baudRate: 9600, scpiCommand: 'OUT:SET 0' }),
      ],
      wires: [
        mkWire('dcw1', 'dc_c3', 'out_val', 'dc_mul', 'in_a', 'DBL'),
        mkWire('dcw2', 'dc_k', 'out_val', 'dc_mul', 'in_b', 'DBL'),
        mkWire('dcw3', 'dc_mul', 'out_res', 'dc_fmt', 'in_val', 'DBL'),
        mkWire('dcw4', 'dc_fmt', 'out_str', 'dc_c4', 'in_tx', 'STR'),
      ],
    }),
  ),
  makeItem(
    'vision-gpib-idn-sweep',
    'vision',
    'advanced',
    'GPIB IEEE-488.2 Çoklu Cihaz (PAD 22 DMM + PAD 5 PSU)',
    'GPIB IEEE-488.2 Dual Rack (PAD 22 DMM + PAD 5 PSU)',
    'GPIB0::5::INSTR güç kaynağını sürerken GPIB0::22::INSTR multimetresinden gerçek zamanlı V-I eğrisi (XY) çizer.',
    'Sweeps GPIB0::5::INSTR power supply while measuring voltage on GPIB0::22::INSTR DMM onto XY Graph.',
    ['GPIB', 'IEEE-488.2', 'SCPI', 'XY Graph'],
    () => ({
      name: 'GPIB Çift Cihaz V-I Karakterizasyon',
      nameEn: 'GPIB Dual Instrument V-I Characterization',
      description: 'GPIB0::5 PSU + GPIB0::22 DMM -> XY Curve',
      nodes: [
        mkNode('gp_sw', 'signal_gen', 'Süpürme Rampası', [-1.02, 1.54, -0.2], { waveform: 'triangle', frequency: 0.35, amplitude: 5, offset: 5 }),
        mkNode('gp_fmt', 'string_format', 'PSU SCPI', [-0.42, 1.54, -0.2], { formatTemplate: 'APPL {v},0.5' }),
        mkNode('gp_psu', 'gpib_instrument', 'GPIB0::5 PSU', [0.22, 1.58, -0.22], { visaResource: 'GPIB0::5::INSTR', gpibAddress: 5, gpibProfile: 'psu_e3631a', scpiCommand: 'MEAS:CURR?' }),
        mkNode('gp_dmm', 'gpib_instrument', 'GPIB0::22 DMM', [0.22, 1.06, -0.22], { visaResource: 'GPIB0::22::INSTR', gpibAddress: 22, gpibProfile: 'dmm_34461a', scpiCommand: 'MEAS:VOLT:DC?' }),
        mkNode('gp_xy', 'xy_graph', 'V-I Karakteristik', [0.96, 1.36, -0.24], { min: -1, max: 12 }),
      ],
      wires: [
        mkWire('gpw1', 'gp_sw', 'out_val', 'gp_fmt', 'in_val', 'DBL'),
        mkWire('gpw2', 'gp_fmt', 'out_str', 'gp_psu', 'in_cmd', 'STR'),
        mkWire('gpw3', 'gp_dmm', 'out_val', 'gp_xy', 'in_x', 'DBL'),
        mkWire('gpw4', 'gp_psu', 'out_val', 'gp_xy', 'in_y', 'DBL'),
      ],
    }),
  ),
];

export const EXAMPLE_LIBRARY: ExampleCatalogItem[] = [
  ...visionExamples,
  ...convertExamples,
  ...serialExamples,
  ...gpibExamples,
  ...archExamples,
  ...clusterExamples,
  ...pidExamples,
  ...dspExamples,
  ...logicExamples,
  ...mathExamples,
  ...stringExamples,
  ...daqExamples,
];

// Featured quick presets shown directly in BottomDock's Presets tab
export const FEATURED_EXAMPLE_IDS = [
  'vision-sobel-edge-pipeline',
  'vision-blob-centroid-xy',
  'vision-mr-real-hardware-bench',
  'conv-dbl-to-i16',
  'clst-adv-cluster-json',
  'arch-qmh-measure',
  'gpib-dmm-34461a-dc',
  'serial-arduino-115200',
];
