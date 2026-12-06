export type Language = 'tr' | 'en';

export interface Translations {
  navDiagram: string;
  navFrontPanel: string;
  navPalette: string;
  navHardware: string;
  navExamples: string;
  navFree3d: string;
  navQuestGuide: string;
  xrExit: string;
  xrStartMR: string;
  xrStartVR: string;

  dockShow: string;
  dockHide: string;
  tabRun: string;
  tabAdd: string;
  tabInspect: string;
  tabPresets: string;
  selectedPrefix: string;
  selectedWire: string;
  blocksCount: string;
  wiresCount: string;

  runningContinuous: string;
  run: string;
  singleStep: string;
  dataflowOn: string;
  dataflowOff: string;
  mrPreview: string;
  questVR: string;
  questMR: string;
  vrActive: string;
  mrActive: string;
  recordCsv: string;
  stopCsv: string;
  muteAudio: string;
  unmuteAudio: string;

  // 10 Official LabVIEW Palettes
  catControl: string;
  catMath: string;
  catLogic: string;
  catCompare: string;
  catString: string;
  catConvert: string;
  catSignal: string;
  catArch: string;
  catHardware: string;
  catGraph: string;
  paletteSearch: string;
  paletteDrawerTitle: string;
  paletteOpenFull: string;
  paletteAllTypes: string;
  paletteNoResults: string;
  wireHint: string;

  // Inspector
  blockName: string;
  valueLabel: string;
  minLabel: string;
  maxLabel: string;
  stateOn: string;
  stateOff: string;
  waveformType: string;
  frequency: string;
  amplitude: string;
  phase: string;
  smoothing: string;
  deleteBlock: string;
  deleteWire: string;
  wireSelectedMsg: string;
  inspectEmptyMsg: string;
  trigMode: string;
  logMode: string;
  roundMode: string;
  formulaLabel: string;
  stringValueLabel: string;
  stringCaseLabel: string;
  searchLabel: string;
  replaceLabel: string;
  delimiterLabel: string;
  offsetLabel: string;
  lengthLabel: string;
  numFormatLabel: string;
  loopNLabel: string;
  arrayIndexLabel: string;
  baudRate: string;
  dataBitsLabel: string;
  stopBitsLabel: string;
  parityLabel: string;
  flowControlLabel: string;
  termCharLabel: string;
  timeoutLabel: string;
  bufferSizeLabel: string;
  scpiCommand: string;
  gpibBoardLabel: string;
  gpibAddress: string;
  gpibSadLabel: string;
  gpibEosLabel: string;
  gpibProfile: string;
  wsBridgeUrlLabel: string;
  modbusRegLabel: string;
  connectSerial: string;
  disconnectSerial: string;
  connectWsBridge: string;
  disconnectWsBridge: string;
  sendCommand: string;
  noiseLevel: string;
  sensorProfile: string;
  formatTemplate: string;
  loopPeriod: string;
  // Architecture inspector labels
  globalVarLabel: string;
  targetBlockLabel: string;
  propertyLabel: string;
  propertyModeLabel: string;
  invokeMethodLabel: string;
  subviRoutineLabel: string;
  queueNameLabel: string;
  msgTopicLabel: string;
  filterTopicLabel: string;
  enumItemsLabel: string;
  enumSelectedLabel: string;
  arrayOpLabel: string;
  clusterTagLabel: string;
  intTypeLabel: string;
  precisionLabel: string;
  scaleFactorLabel: string;
  decimalsLabel: string;
  trueTextLabel: string;
  falseTextLabel: string;
  arrayLenLabel: string;
  reshapeOpLabel: string;
  concatModeLabel: string;
  toleranceLabel: string;
  clusterFieldLabel: string;
  serializeFormatLabel: string;
  comPortLabel: string;
  visaResourceLabel: string;
  daqChannelLabel: string;
  daqRateLabel: string;
  daqTermConfigLabel: string;
  cameraDeviceLabel: string;
  startCameraBtn: string;
  stopCameraBtn: string;
  visionModeLabel: string;
  visionThreshLabel: string;
  openHardwareManager: string;
  hwModalTitle: string;
  hwTabSerial: string;
  hwTabGpibDaq: string;
  hwTabVision: string;
  hwTabMrBridge: string;
  hwScanPorts: string;
  hwPickWebSerial: string;
  hwAddBlock: string;
  hwDownloadBridge: string;
  hwLoadVisionDemo: string;
  hwBridgeConnected: string;
  hwBridgeOffline: string;

  // Example Library Browser (240+ Examples)
  browseAllExamples: string;
  exampleLibTitle: string;
  exampleLibSearch: string;
  exampleAllDomains: string;
  exampleCountUnit: string;
  exampleLoadBtn: string;
  exampleNoResults: string;

  exportVI: string;
  importVI: string;

  guideTitle: string;
  guideStep1Title: string;
  guideStep1Body: string;
  guideStep2Title: string;
  guideStep2Trigger: string;
  guideStep2TriggerDesc: string;
  guideStep2Wire: string;
  guideStep2WireDesc: string;
  guideStep2Grip: string;
  guideStep2GripDesc: string;
  guideStep2Bar: string;
  guideStep2BarDesc: string;
  guideStep3Title: string;
  guideReady: string;
  guideRequired: string;
  guideSupported: string;
  guideHeadsetNeeded: string;
  guideTryVR: string;
  guideTryMR: string;

  contextLostTitle: string;
  contextLostBody: string;

  toastStep: string;
  toastAdded: string;
  toastWireRemoved: string;
  toastWireConnected: string;
  toastWireTarget: string;
  toastWireStartOut: string;
  toastWireInvalid: string;
  toastPresetLoaded: string;
  toastImported: string;
  toastCsvSaved: string;
  toastSerialUnsupported: string;
  toastSerialConnected: string;
  toastSerialDisconnected: string;
  toastSerialError: string;
  toastWsConnected: string;
  toastWsError: string;
  toastNoWebXR: string;
  toastNoMR: string;
  toastNoVR: string;

  fpClickToToggle: string;
  fpActive: string;
  fpPassive: string;
  fpOut: string;
  fpConnected: string;
  fpSimMode: string;
  vrPause: string;
  vrRun: string;
  vrFlowOn: string;
  vrFlowOff: string;
  vrAddKnob: string;
  vrAddScope: string;
  vrAddGpib: string;
  vrAddGauge: string;
  vrAddSwitch: string;
  vrAddCamera: string;
  vrCleanUp: string;
  vrRecenter: string;
  vrCancelWire: string;
  vrDeleteModeOn: string;
  vrDeleteModeOff: string;
  vrPushBack: string;
  vrPullCloser: string;
  vrZoomOut: string;
  vrZoomIn: string;
  vrExit: string;

  wfSine: string;
  wfSquare: string;
  wfTriangle: string;
  wfSawtooth: string;

  // Project, SubVI, Clean Up Diagram & Right-Click Context Menu
  btnProjectSubVI: string;
  btnCleanUp: string;
  btnCreateSubVI: string;
  btnExportVI: string;
  btnImportVI: string;
  projModalTitle: string;
  projTabProject: string;
  projTabSubVI: string;
  projTabLayout: string;
  projNewTitle: string;
  projCurrentViLabel: string;
  projNameLabel: string;
  projAddBlankVi: string;
  projExportViFile: string;
  projExportProjFile: string;
  projImportFile: string;
  subviFromSelectionTitle: string;
  subviFormulaTitle: string;
  subviLibraryTitle: string;
  subviNameLabel: string;
  subviBadgeLabel: string;
  subviEncapsulateBtn: string;
  subviSaveSpawnBtn: string;
  subviOpenInternal: string;
  layoutSpacingCompact: string;
  layoutSpacingStandard: string;
  layoutSpacingWide: string;
  layoutSnapGrid: string;
  layoutFitCamera: string;
  layoutAlignTitle: string;
  ctxCreateControl: string;
  ctxCreateIndicator: string;
  ctxCreateConstant: string;
  ctxCreateAllControls: string;
  ctxCreateAllIndicators: string;
  ctxCreateAllConstants: string;
  ctxCreateSubVIFromSel: string;
  ctxToggleMultiSelect: string;
  ctxDuplicateBlock: string;
  ctxDeletePortWires: string;
  ctxCleanUpDiagram: string;
  ctxFitCamera: string;
  ctxNewBlankVI: string;
  ctxQuickAddTitle: string;
  toastCleanedUp: string;
  toastSubVICreated: string;
  toastNewProject: string;
  toastImportError: string;
  toastCompanionAdded: string;
  toastDuplicated: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  tr: {
    navDiagram: 'Blok Diyagram',
    navFrontPanel: 'Ön Panel',
    navPalette: 'Bileşenler (134)',
    navHardware: 'Donanım & Kamera',
    navExamples: 'Örnekler (276)',
    navFree3d: 'Serbest 3B',
    navQuestGuide: 'Quest 3 Rehberi',
    xrExit: 'XR Çıkış',
    xrStartMR: 'MR Passthrough Başlat',
    xrStartVR: 'VR Başlat',

    dockShow: 'Kontrolleri Göster (H)',
    dockHide: 'Kontrolleri Gizle (H)',
    tabRun: 'Çalıştır & XR',
    tabAdd: 'Hızlı Palet (134)',
    tabInspect: 'Seçili Blok',
    tabPresets: 'Örnekler (276)',
    selectedPrefix: 'Seçili',
    selectedWire: 'Seçili Kablo',
    blocksCount: 'blok',
    wiresCount: 'kablo',

    runningContinuous: 'Çalışıyor',
    run: 'Çalıştır',
    singleStep: 'Tek Adım',
    dataflowOn: 'Veri Akışı: Açık',
    dataflowOff: 'Veri Akışı: Kapalı',
    mrPreview: 'MR Şeffaf Önizleme',
    questVR: 'Quest 3 VR',
    questMR: 'Quest 3 MR',
    vrActive: 'VR Aktif',
    mrActive: 'MR Aktif',
    recordCsv: 'CSV Kaydet',
    stopCsv: 'Kaydı İndir',
    muteAudio: 'Sesi Kapat',
    unmuteAudio: 'Sesi Aç',

    catControl: 'Kontrol & Döngü',
    catMath: 'Matematik & Formül',
    catLogic: 'Mantık & Flip-Flop',
    catCompare: 'Karşılaştır & Case',
    catString: 'String (Metin)',
    catConvert: 'Tür Dönüşüm (Cast)',
    catSignal: 'Dizi & Sinyal/PID',
    catArch: 'Cluster / SubVI / QMH',
    catHardware: 'Serial / GPIB / DAQmx / Kamera',
    catGraph: 'Grafik & Gösterge',
    paletteSearch: 'Bileşen ara (COM, GPIB, DAQmx, Kamera, Sobel, Blob, DBL→I32)...',
    paletteDrawerTitle: 'LabVIEW Bileşen Paleti',
    paletteOpenFull: 'Tam Palet (P)',
    paletteAllTypes: 'Tümü',
    paletteNoResults: 'Aramanızla eşleşen bileşen bulunamadı.',
    wireHint: 'Sağ çıkış → sol aynı renkli giriş portuna tıklayın',

    blockName: 'Blok Adı',
    valueLabel: 'Değer',
    minLabel: 'Min',
    maxLabel: 'Max',
    stateOn: 'AÇIK (TRUE)',
    stateOff: 'KAPALI (FALSE)',
    waveformType: 'Dalga Tipi',
    frequency: 'Frekans',
    amplitude: 'Genlik',
    phase: 'Faz',
    smoothing: 'Yumuşatma (α)',
    deleteBlock: 'Bloğu Sil',
    deleteWire: 'Kabloyu Kopar',
    wireSelectedMsg: 'Bir veri kablosu seçili. Koparmak için silin veya Delete tuşuna basın.',
    inspectEmptyMsg: 'Parametreleri düzenlemek için 3B sahnedeki bir bloğa veya kabloya tıklayın.',
    trigMode: 'Trigonometri',
    logMode: 'Log / Üstel',
    roundMode: 'Yuvarlama',
    formulaLabel: 'Formül (x, y, z)',
    stringValueLabel: 'Metin Değeri',
    stringCaseLabel: 'Dönüşüm',
    searchLabel: 'Ara',
    replaceLabel: 'Değiştir',
    delimiterLabel: 'Ayırıcı',
    offsetLabel: 'Başlangıç',
    lengthLabel: 'Uzunluk',
    numFormatLabel: 'Format',
    loopNLabel: 'Dizi Boyu (N)',
    arrayIndexLabel: 'İndis (i)',
    baudRate: 'Baud Hızı',
    dataBitsLabel: 'Veri Biti',
    stopBitsLabel: 'Stop Biti',
    parityLabel: 'Parite',
    flowControlLabel: 'Akış Kontrol',
    termCharLabel: 'Sonlandırıcı',
    timeoutLabel: 'Timeout (ms)',
    bufferSizeLabel: 'Tampon (B)',
    scpiCommand: 'SCPI / ASCII Komut',
    gpibBoardLabel: 'Kart',
    gpibAddress: 'PAD (0-30)',
    gpibSadLabel: 'SAD',
    gpibEosLabel: 'EOS',
    gpibProfile: 'Cihaz Profili',
    wsBridgeUrlLabel: 'VISA WS Köprüsü',
    modbusRegLabel: 'Register (40001+)',
    connectSerial: 'Web Serial Bağlan',
    disconnectSerial: 'Portu Kapat',
    connectWsBridge: 'Köprüye Bağlan',
    disconnectWsBridge: 'Köprüyü Kes',
    sendCommand: 'Gönder',
    noiseLevel: 'Gürültü (σ)',
    sensorProfile: 'Sensör Kanalı',
    formatTemplate: 'Şablon ({v})',
    loopPeriod: 'Periyot (ms)',
    globalVarLabel: 'Global Kanal Adı',
    targetBlockLabel: 'Hedef Blok',
    propertyLabel: 'Özellik (Property)',
    propertyModeLabel: 'Mod',
    invokeMethodLabel: 'Metot (Method)',
    subviRoutineLabel: 'SubVI Algoritması',
    queueNameLabel: 'Kuyruk Adı',
    msgTopicLabel: 'Mesaj Başlığı',
    filterTopicLabel: 'Filtre Komutu',
    enumItemsLabel: 'Seçenekler (virgüllü)',
    enumSelectedLabel: 'Aktif Seçim',
    arrayOpLabel: 'Dizi İşlemi',
    clusterTagLabel: 'Cluster Etiketi',
    intTypeLabel: 'Hedef Tip',
    precisionLabel: 'Hassasiyet',
    scaleFactorLabel: 'Ölçek Çarpanı',
    decimalsLabel: 'Ondalık Basamak',
    trueTextLabel: 'True Metni',
    falseTextLabel: 'False Metni',
    arrayLenLabel: 'Dizi Boyu (N)',
    reshapeOpLabel: 'Dönüşüm',
    concatModeLabel: 'Birleştirme',
    toleranceLabel: 'Tolerans (±)',
    clusterFieldLabel: 'Çıkarılacak Alan',
    serializeFormatLabel: 'Çıktı Formatı',
    comPortLabel: 'COM / Seri Port Adresi',
    visaResourceLabel: 'NI-VISA / GPIB Adresi',
    daqChannelLabel: 'DAQmx Fiziksel Kanal',
    daqRateLabel: 'Örnekleme (Hz)',
    daqTermConfigLabel: 'Terminal Modu',
    cameraDeviceLabel: 'Fiziksel Kamera',
    startCameraBtn: 'Kamerayı Başlat',
    stopCameraBtn: 'Kamerayı Durdur',
    visionModeLabel: 'IMAQ Filtre Modu',
    visionThreshLabel: 'Eşik Değeri',
    openHardwareManager: 'Donanım & Kamera Yöneticisi',
    hwModalTitle: 'Gerçek Donanım, Kamera & Quest 3 MR Köprüsü',
    hwTabSerial: 'COM / Seri Portlar',
    hwTabGpibDaq: 'GPIB & NI-DAQmx',
    hwTabVision: 'Kamera & IMAQdx',
    hwTabMrBridge: 'Quest 3 MR PC Köprüsü',
    hwScanPorts: 'Cihazları Tara',
    hwPickWebSerial: 'USB-Serial Seç (Web Serial)',
    hwAddBlock: 'Sahneye Ekle',
    hwDownloadBridge: 'vrvi_bridge.py İndir',
    hwLoadVisionDemo: '3B Görüntü İşleme Devresi Yükle',
    hwBridgeConnected: 'PC Köprüsü Bağlı',
    hwBridgeOffline: 'PC Köprüsü Çevrimdışı',

    browseAllExamples: 'Tüm 276 Örneği Aç',
    exampleLibTitle: 'LabVIEW 3B Örnek Devre Kütüphanesi',
    exampleLibSearch: '276 örnek içinde ara (Kamera, IMAQdx, COM, DAQmx, GPIB, Cluster)...',
    exampleAllDomains: 'Tümü (276)',
    exampleCountUnit: 'örnek listeleniyor',
    exampleLoadBtn: 'Sahneye Yükle',
    exampleNoResults: 'Aramanızla eşleşen örnek devre bulunamadı.',

    exportVI: 'VI Dışa Aktar',
    importVI: 'VI Yükle',

    guideTitle: 'Meta Quest 3 VR ve MR Kullanım Rehberi',
    guideStep1Title: '01. Meta Quest 3 Tarayıcısında Açma',
    guideStep1Body:
      'Bu uygulamanın HTTPS bağlantısını Meta Quest 3 içindeki Meta Quest Browser ile açın. MR Passthrough Başlat düğmesi ile gerçek masanızda 3B LabVIEW devreleri kurabilir veya VR ile sanal laboratuvara geçebilirsiniz.',
    guideStep2Title: '02. Kontrolcü (Touch Plus) ve El Takibi',
    guideStep2Trigger: 'Tetik / Kıstırma (Pinch):',
    guideStep2TriggerDesc: 'Blokları 6 eksende (6-DOF) havada taşıyın veya anahtarları çevirin.',
    guideStep2Wire: '3B Kablolama:',
    guideStep2WireDesc:
      'Sağ çıkış portuna tıklayın, ardından aynı renkteki (Turuncu DBL, Yeşil BOOL, Pembe STR, Mavi ARR, Fıstık ERR) giriş portuna tıklayın.',
    guideStep2Grip: 'Yan Kavrama (Grip):',
    guideStep2GripDesc:
      'Kablo üzerinde sıkarsanız kabloyu koparır; Döner Kontrol üzerinde sıkarsanız değerini artırır.',
    guideStep2Bar: 'Gözlük İçi Yüzen Araç Çubuğu:',
    guideStep2BarDesc:
      'VR/MR oturumunda önünüzde açılan 3B çubuktan çalıştırma, akış ve blok ekleme işlemlerini yönetebilirsiniz.',
    guideStep3Title: '03. WebXR ve Donanım API Durumu',
    guideReady: 'Hazır',
    guideRequired: 'Gerekli',
    guideSupported: 'Destekleniyor',
    guideHeadsetNeeded: 'Quest 3 Gerekli',
    guideTryVR: 'VR Dene',
    guideTryMR: 'MR Passthrough Dene',

    contextLostTitle: '3B Grafik Bağlamı Kesildi',
    contextLostBody: 'WebGL oturumu yeniden başlatılıyor. Devam etmek için sayfayı yenileyebilirsiniz.',

    toastStep: 'Tek adım yürütüldü (50ms).',
    toastAdded: 'sahneye eklendi.',
    toastWireRemoved: 'Kablo bağlantısı kaldırıldı.',
    toastWireConnected: 'Kablo bağlandı',
    toastWireTarget: 'Hedef giriş portuna tıklayın (iptal için ESC).',
    toastWireStartOut: 'Bağlantıya sağdaki ÇIKIŞ portundan başlayın.',
    toastWireInvalid: 'Bağlantı geçersiz.',
    toastPresetLoaded: 'yüklendi.',
    toastImported: 'içe aktarıldı.',
    toastCsvSaved: 'Ölçüm verileri CSV olarak indirildi.',
    toastSerialUnsupported:
      'Bu tarayıcıda Web Serial API yok (Chrome/Edge masaüstünde fiziksel USB-Serial desteklenir; simülasyon aktif).',
    toastSerialConnected: 'Web Serial portu açıldı.',
    toastSerialDisconnected: 'Serial port kapatıldı.',
    toastSerialError: 'Serial port bağlantı hatası.',
    toastWsConnected: 'GPIB/VISA WebSocket köprüsüne bağlanıldı.',
    toastWsError: 'WebSocket köprüsüne ulaşılamadı (yerel pyvisa köprüsü açık değilse sanal cihaz devam eder).',
    toastNoWebXR: 'Bu tarayıcıda WebXR algılanmadı. Meta Quest 3 tarayıcısından HTTPS ile açın.',
    toastNoMR: 'MR Passthrough yalnızca Meta Quest 3 / destekli XR gözlüklerinde çalışır.',
    toastNoVR: 'VR oturumu bu cihazda desteklenmiyor. Quest 3 tarayıcısında açın.',

    fpClickToToggle: 'Tıklayarak değiştir',
    fpActive: 'AKTİF',
    fpPassive: 'PASİF',
    fpOut: 'ÇIKIŞ',
    fpConnected: 'BAĞLI',
    fpSimMode: 'SANAL',
    vrPause: 'DURAKLAT',
    vrRun: 'ÇALIŞTIR',
    vrFlowOn: 'AKIŞ: AÇIK',
    vrFlowOff: 'AKIŞ: KAPALI',
    vrAddKnob: '+ KADRAN',
    vrAddScope: '+ OSİLOSKOP',
    vrAddGpib: '+ GPIB',
    vrAddGauge: '+ GÖSTERGE',
    vrAddSwitch: '+ ANAHTAR',
    vrAddCamera: '+ KAMERA',
    vrCleanUp: 'DÜZENLE',
    vrRecenter: 'HİZALA',
    vrCancelWire: 'KABLO İPTAL',
    vrDeleteModeOn: 'SİL: AÇIK',
    vrDeleteModeOff: 'SİL MODU',
    vrPushBack: 'GERİ İT',
    vrPullCloser: 'YAKLAŞTIR',
    vrZoomOut: 'ZOOM -',
    vrZoomIn: 'ZOOM +',
    vrExit: 'XR ÇIKIŞ',

    wfSine: 'Sinüs',
    wfSquare: 'Kare',
    wfTriangle: 'Üçgen',
    wfSawtooth: 'Testere',

    btnProjectSubVI: 'Proje & SubVI',
    btnCleanUp: 'Diyagramı Düzenle',
    btnCreateSubVI: 'SubVI Oluştur',
    btnExportVI: 'VI Dışa Aktar',
    btnImportVI: 'VI İçe Aktar',
    projModalTitle: 'LabVIEW Proje, SubVI & Diyagram Düzeni',
    projTabProject: 'Proje & VI Dosyaları',
    projTabSubVI: 'SubVI Oluşturucu',
    projTabLayout: 'Yerleşim & Hizalama',
    projNewTitle: 'Yeni Proje / Şablon Oluştur',
    projCurrentViLabel: 'Aktif VI Adı',
    projNameLabel: 'Proje Adı',
    projAddBlankVi: 'Yeni Boş VI Ekle',
    projExportViFile: 'VI Dışa Aktar (.vi.json)',
    projExportProjFile: 'Tüm Projeyi Aktar (.lvproj.json)',
    projImportFile: 'VI / Proje İçe Aktar',
    subviFromSelectionTitle: 'Seçili Bloklardan / Diyagramdan SubVI Oluştur',
    subviFormulaTitle: 'Özel Formül SubVI Oluştur',
    subviLibraryTitle: 'Kayıtlı Özel SubVI Kütüphanesi',
    subviNameLabel: 'SubVI Adı',
    subviBadgeLabel: 'İkon Kısaltması',
    subviEncapsulateBtn: 'SubVI Olarak Paketle',
    subviSaveSpawnBtn: 'Kaydet ve Sahneye Ekle',
    subviOpenInternal: 'İç Diyagramı Aç',
    layoutSpacingCompact: 'Kompakt',
    layoutSpacingStandard: 'Standart LabVIEW',
    layoutSpacingWide: 'Geniş MR (Quest 3)',
    layoutSnapGrid: 'Izgaraya Oturt (Snap)',
    layoutFitCamera: 'Kamerayı Diyagrama Sığdır',
    layoutAlignTitle: 'Çoklu Seçim Hizalama (Shift + Tık)',
    ctxCreateControl: 'Kontrol Oluştur (Create Control)',
    ctxCreateIndicator: 'Gösterge Oluştur (Create Indicator)',
    ctxCreateConstant: 'Sabit Oluştur (Create Constant)',
    ctxCreateAllControls: 'Tüm Girişlere Kontrol Ekle',
    ctxCreateAllIndicators: 'Tüm Çıkışlara Gösterge Ekle',
    ctxCreateAllConstants: 'Tüm Girişlere Sabit Ekle',
    ctxCreateSubVIFromSel: 'Seçimden SubVI Oluştur',
    ctxToggleMultiSelect: 'Çoklu Seçime Ekle / Çıkar',
    ctxDuplicateBlock: 'Bloğu Çoğalt (Ctrl+D)',
    ctxDeletePortWires: 'Port Kablolarını Sil',
    ctxCleanUpDiagram: 'Blok Diyagramını Düzenle (Ctrl+U)',
    ctxFitCamera: 'Kamerayı Diyagrama Hizala',
    ctxNewBlankVI: 'Yeni Boş VI Başlat',
    ctxQuickAddTitle: 'Konuma Hızlı Ekle',
    toastCleanedUp: 'Blok diyagramı otomatik düzenlendi ve hizalandı.',
    toastSubVICreated: 'SubVI oluşturuldu ve diyagrama bağlandı.',
    toastNewProject: 'Yeni proje başlatıldı.',
    toastImportError: 'Geçersiz VI / Proje JSON dosyası.',
    toastCompanionAdded: 'otomatik oluşturuldu ve bağlandı.',
    toastDuplicated: 'Blok çoğaltıldı.',
  },
  en: {
    navDiagram: 'Block Diagram',
    navFrontPanel: 'Front Panel',
    navPalette: 'Components (134)',
    navHardware: 'Hardware & Vision',
    navExamples: 'Examples (276)',
    navFree3d: 'Free 3D',
    navQuestGuide: 'Quest 3 Guide',
    xrExit: 'Exit XR',
    xrStartMR: 'Launch MR Passthrough',
    xrStartVR: 'Launch VR',

    dockShow: 'Show Controls (H)',
    dockHide: 'Hide Controls (H)',
    tabRun: 'Run & XR',
    tabAdd: 'Quick Palette (134)',
    tabInspect: 'Inspector',
    tabPresets: 'Examples (276)',
    selectedPrefix: 'Selected',
    selectedWire: 'Selected Wire',
    blocksCount: 'blocks',
    wiresCount: 'wires',

    runningContinuous: 'Running',
    run: 'Run',
    singleStep: 'Step',
    dataflowOn: 'Highlight: On',
    dataflowOff: 'Highlight: Off',
    mrPreview: 'MR Passthrough Preview',
    questVR: 'Quest 3 VR',
    questMR: 'Quest 3 MR',
    vrActive: 'VR Active',
    mrActive: 'MR Active',
    recordCsv: 'Log CSV',
    stopCsv: 'Export CSV',
    muteAudio: 'Mute Audio',
    unmuteAudio: 'Enable Audio',

    catControl: 'Controls & Loops',
    catMath: 'Math & Formula',
    catLogic: 'Logic & Latches',
    catCompare: 'Compare & Case',
    catString: 'Strings',
    catConvert: 'Type Conversion',
    catSignal: 'Arrays & Signal/PID',
    catArch: 'Cluster / SubVI / QMH',
    catHardware: 'Serial / GPIB / DAQmx / Vision',
    catGraph: 'Graphs & Indicators',
    paletteSearch: 'Search blocks (COM, GPIB, DAQmx, Camera, Sobel, Blob, DBL→I32)...',
    paletteDrawerTitle: 'LabVIEW Functions Palette',
    paletteOpenFull: 'Full Palette (P)',
    paletteAllTypes: 'All',
    paletteNoResults: 'No components match your search.',
    wireHint: 'Click right output → matching color input terminal',

    blockName: 'Block Label',
    valueLabel: 'Value',
    minLabel: 'Min',
    maxLabel: 'Max',
    stateOn: 'ON (TRUE)',
    stateOff: 'OFF (FALSE)',
    waveformType: 'Waveform',
    frequency: 'Frequency',
    amplitude: 'Amplitude',
    phase: 'Phase',
    smoothing: 'Smoothing (α)',
    deleteBlock: 'Delete Block',
    deleteWire: 'Delete Wire',
    wireSelectedMsg: 'A data wire is selected. Click Delete Wire or press Delete to remove.',
    inspectEmptyMsg: 'Click any 3D block or wire in the scene to edit its parameters.',
    trigMode: 'Trig Function',
    logMode: 'Log / Exp',
    roundMode: 'Rounding',
    formulaLabel: 'Formula (x, y, z)',
    stringValueLabel: 'String Text',
    stringCaseLabel: 'Transform',
    searchLabel: 'Find',
    replaceLabel: 'Replace',
    delimiterLabel: 'Delimiter',
    offsetLabel: 'Offset',
    lengthLabel: 'Length',
    numFormatLabel: 'Format',
    loopNLabel: 'Array Size (N)',
    arrayIndexLabel: 'Index (i)',
    baudRate: 'Baud Rate',
    dataBitsLabel: 'Data Bits',
    stopBitsLabel: 'Stop Bits',
    parityLabel: 'Parity',
    flowControlLabel: 'Flow Ctrl',
    termCharLabel: 'Terminator',
    timeoutLabel: 'Timeout (ms)',
    bufferSizeLabel: 'Buffer (B)',
    scpiCommand: 'SCPI / ASCII Cmd',
    gpibBoardLabel: 'Board',
    gpibAddress: 'PAD (0-30)',
    gpibSadLabel: 'SAD',
    gpibEosLabel: 'EOS',
    gpibProfile: 'Instrument',
    wsBridgeUrlLabel: 'VISA WS Bridge',
    modbusRegLabel: 'Register (40001+)',
    connectSerial: 'Connect Web Serial',
    disconnectSerial: 'Close Port',
    connectWsBridge: 'Connect Bridge',
    disconnectWsBridge: 'Disconnect Bridge',
    sendCommand: 'Send',
    noiseLevel: 'Noise (σ)',
    sensorProfile: 'Sensor Channel',
    formatTemplate: 'Template ({v})',
    loopPeriod: 'Period (ms)',
    globalVarLabel: 'Global Channel',
    targetBlockLabel: 'Target Block',
    propertyLabel: 'Property',
    propertyModeLabel: 'Mode',
    invokeMethodLabel: 'Method',
    subviRoutineLabel: 'SubVI Routine',
    queueNameLabel: 'Queue Name',
    msgTopicLabel: 'Message Topic',
    filterTopicLabel: 'Match Command',
    enumItemsLabel: 'Items (comma)',
    enumSelectedLabel: 'Active Item',
    arrayOpLabel: 'Array Op',
    clusterTagLabel: 'Cluster Tag',
    intTypeLabel: 'Target Int',
    precisionLabel: 'Precision',
    scaleFactorLabel: 'Scale Factor',
    decimalsLabel: 'Decimals',
    trueTextLabel: 'True Text',
    falseTextLabel: 'False Text',
    arrayLenLabel: 'Array Size (N)',
    reshapeOpLabel: 'Transform',
    concatModeLabel: 'Join Mode',
    toleranceLabel: 'Tolerance (±)',
    clusterFieldLabel: 'Extract Field',
    serializeFormatLabel: 'Output Format',
    comPortLabel: 'COM / Serial Address',
    visaResourceLabel: 'NI-VISA / GPIB Resource',
    daqChannelLabel: 'DAQmx Physical Channel',
    daqRateLabel: 'Sample Rate (Hz)',
    daqTermConfigLabel: 'Terminal Config',
    cameraDeviceLabel: 'Physical Camera',
    startCameraBtn: 'Start Camera',
    stopCameraBtn: 'Stop Camera',
    visionModeLabel: 'IMAQ Filter Mode',
    visionThreshLabel: 'Threshold',
    openHardwareManager: 'Hardware & Vision Manager',
    hwModalTitle: 'Real Hardware, Camera & Quest 3 MR Bridge',
    hwTabSerial: 'COM / Serial Ports',
    hwTabGpibDaq: 'GPIB & NI-DAQmx',
    hwTabVision: 'Camera & IMAQdx',
    hwTabMrBridge: 'Quest 3 MR PC Bridge',
    hwScanPorts: 'Scan Devices',
    hwPickWebSerial: 'Pick USB-Serial (Web Serial)',
    hwAddBlock: 'Add to Scene',
    hwDownloadBridge: 'Download vrvi_bridge.py',
    hwLoadVisionDemo: 'Load 3D Vision Pipeline',
    hwBridgeConnected: 'PC Bridge Linked',
    hwBridgeOffline: 'PC Bridge Offline',

    browseAllExamples: 'Browse All 276 Examples',
    exampleLibTitle: 'LabVIEW 3D Example Circuit Library',
    exampleLibSearch: 'Search 276 examples (Camera, IMAQdx, COM, DAQmx, GPIB, Cluster)...',
    exampleAllDomains: 'All (276)',
    exampleCountUnit: 'examples shown',
    exampleLoadBtn: 'Load to 3D Scene',
    exampleNoResults: 'No example circuits match your search.',

    exportVI: 'Export VI JSON',
    importVI: 'Import VI',

    guideTitle: 'Meta Quest 3 VR & MR Setup Guide',
    guideStep1Title: '01. Opening in Meta Quest 3 Browser',
    guideStep1Body:
      'Open this HTTPS URL inside Meta Quest Browser on your Quest 3. Click Launch MR Passthrough to place 3D LabVIEW VIs over your physical workbench, or Launch VR for the virtual instrumentation lab.',
    guideStep2Title: '02. Touch Plus Controllers & Hand Tracking',
    guideStep2Trigger: 'Trigger / Pinch:',
    guideStep2TriggerDesc: 'Grab and move LabVIEW blocks in 6-DOF space or toggle 3D switches.',
    guideStep2Wire: '3D Spatial Wiring:',
    guideStep2WireDesc:
      'Click an output terminal on the right flank, then click a matching-color input terminal (Orange DBL, Green BOOL, Pink STR, Blue ARR, Lime ERR).',
    guideStep2Grip: 'Grip / Squeeze:',
    guideStep2GripDesc:
      'Squeeze while pointing at a wire to delete it; squeeze on a Rotary Knob to step its value.',
    guideStep2Bar: 'In-Headset Floating Toolbar:',
    guideStep2BarDesc:
      'Use the 3D toolbar in front of you inside VR/MR to Run/Pause, toggle Execution Highlighting, spawn blocks, or exit XR.',
    guideStep3Title: '03. Browser WebXR & Hardware API Status',
    guideReady: 'Ready',
    guideRequired: 'Required',
    guideSupported: 'Supported',
    guideHeadsetNeeded: 'Quest 3 Needed',
    guideTryVR: 'Try VR',
    guideTryMR: 'Try MR Passthrough',

    contextLostTitle: '3D Graphics Context Lost',
    contextLostBody: 'WebGL is recovering. Refresh the page if rendering does not resume.',

    toastStep: 'Executed single step (50ms).',
    toastAdded: 'added to scene.',
    toastWireRemoved: 'Wire connection removed.',
    toastWireConnected: 'Wire connected',
    toastWireTarget: 'Click a destination input terminal (ESC to cancel).',
    toastWireStartOut: 'Start wiring from an OUTPUT terminal on the right.',
    toastWireInvalid: 'Invalid connection.',
    toastPresetLoaded: 'loaded.',
    toastImported: 'imported.',
    toastCsvSaved: 'Measurement log exported as CSV.',
    toastSerialUnsupported:
      'Web Serial API is not available in this browser (use desktop Chrome/Edge for physical USB-Serial; simulator active).',
    toastSerialConnected: 'Web Serial port opened.',
    toastSerialDisconnected: 'Serial port closed.',
    toastSerialError: 'Serial port connection failed.',
    toastWsConnected: 'Connected to GPIB/VISA WebSocket bridge.',
    toastWsError: 'Could not reach local WebSocket bridge (virtual GPIB instrument remains active).',
    toastNoWebXR: 'WebXR not detected in this browser. Open via HTTPS in Meta Quest 3 Browser.',
    toastNoMR: 'MR Passthrough requires Meta Quest 3 or a supported AR/MR headset.',
    toastNoVR: 'VR session not supported on this device. Open in Meta Quest 3 Browser.',

    fpClickToToggle: 'Click to toggle',
    fpActive: 'ACTIVE',
    fpPassive: 'IDLE',
    fpOut: 'OUT',
    fpConnected: 'LINKED',
    fpSimMode: 'VIRTUAL',
    vrPause: 'PAUSE',
    vrRun: 'RUN',
    vrFlowOn: 'FLOW: ON',
    vrFlowOff: 'FLOW: OFF',
    vrAddKnob: '+ KNOB',
    vrAddScope: '+ SCOPE',
    vrAddGpib: '+ GPIB',
    vrAddGauge: '+ GAUGE',
    vrAddSwitch: '+ SWITCH',
    vrAddCamera: '+ CAMERA',
    vrCleanUp: 'CLEAN UP',
    vrRecenter: 'ALIGN',
    vrCancelWire: 'CANCEL WIRE',
    vrDeleteModeOn: 'DEL: ON',
    vrDeleteModeOff: 'DELETE',
    vrPushBack: 'PUSH BACK',
    vrPullCloser: 'PULL NEAR',
    vrZoomOut: 'ZOOM -',
    vrZoomIn: 'ZOOM +',
    vrExit: 'EXIT XR',

    wfSine: 'Sine',
    wfSquare: 'Square',
    wfTriangle: 'Triangle',
    wfSawtooth: 'Sawtooth',

    btnProjectSubVI: 'Project & SubVI',
    btnCleanUp: 'Clean Up Diagram',
    btnCreateSubVI: 'Create SubVI',
    btnExportVI: 'Export VI',
    btnImportVI: 'Import VI',
    projModalTitle: 'LabVIEW Project, SubVI & Diagram Layout',
    projTabProject: 'Project & VI Files',
    projTabSubVI: 'SubVI Builder',
    projTabLayout: 'Layout & Alignment',
    projNewTitle: 'Create New Project / Template',
    projCurrentViLabel: 'Active VI Name',
    projNameLabel: 'Project Name',
    projAddBlankVi: 'Add Blank VI',
    projExportViFile: 'Export VI (.vi.json)',
    projExportProjFile: 'Export Project (.lvproj.json)',
    projImportFile: 'Import VI / Project',
    subviFromSelectionTitle: 'Create SubVI from Selection / Current Diagram',
    subviFormulaTitle: 'Create Custom Formula SubVI',
    subviLibraryTitle: 'Saved Custom SubVI Library',
    subviNameLabel: 'SubVI Name',
    subviBadgeLabel: 'Icon Badge',
    subviEncapsulateBtn: 'Encapsulate as SubVI',
    subviSaveSpawnBtn: 'Save & Add to Scene',
    subviOpenInternal: 'Open Internal Diagram',
    layoutSpacingCompact: 'Compact',
    layoutSpacingStandard: 'Standard LabVIEW',
    layoutSpacingWide: 'Wide MR (Quest 3)',
    layoutSnapGrid: 'Snap to Grid',
    layoutFitCamera: 'Fit Camera to Diagram',
    layoutAlignTitle: 'Multi-Select Alignment (Shift + Click)',
    ctxCreateControl: 'Create Control',
    ctxCreateIndicator: 'Create Indicator',
    ctxCreateConstant: 'Create Constant',
    ctxCreateAllControls: 'Create Controls for All Inputs',
    ctxCreateAllIndicators: 'Create Indicators for All Outputs',
    ctxCreateAllConstants: 'Create Constants for All Inputs',
    ctxCreateSubVIFromSel: 'Create SubVI from Selection',
    ctxToggleMultiSelect: 'Toggle Multi-Select',
    ctxDuplicateBlock: 'Duplicate Block (Ctrl+D)',
    ctxDeletePortWires: 'Remove Port Wires',
    ctxCleanUpDiagram: 'Clean Up Diagram (Ctrl+U)',
    ctxFitCamera: 'Fit Camera to Diagram',
    ctxNewBlankVI: 'New Blank VI',
    ctxQuickAddTitle: 'Quick Add at Cursor',
    toastCleanedUp: 'Block diagram cleaned up and arranged.',
    toastSubVICreated: 'SubVI created and wired into diagram.',
    toastNewProject: 'New project initialized.',
    toastImportError: 'Invalid VI / Project JSON file.',
    toastCompanionAdded: 'auto-created and wired.',
    toastDuplicated: 'Block duplicated.',
  },
};
