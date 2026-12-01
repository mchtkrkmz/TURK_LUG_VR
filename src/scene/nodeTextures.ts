import * as THREE from 'three';
import { Language, TRANSLATIONS } from '../i18n/translations';
import {
  CATEGORY_COLORS,
  NODE_CATALOG,
  NodeRuntimeState,
  VINode,
  getPortLabel,
} from '../types/vi';
import {
  VisionBlobResult,
  VisionFrame,
  VisionROIResult,
  visionBridge,
} from '../engine/visionBridge';

export interface FaceplateCanvasBundle {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastKey: string;
}

export function createFaceplateCanvas(maxAnisotropy: number): FaceplateCanvasBundle {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.needsUpdate = true;
  return { canvas, ctx, texture, lastKey: '' };
}

function fmtNum(v: unknown, digits = 2): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '0.00';
  return v.toFixed(digits);
}

const DYNAMIC_EVERY_FRAME = new Set([
  'waveform_scope',
  'waveform_strip',
  'xy_graph',
  'fft_spectrum',
  'intensity_chart',
  'bar_array_graph',
  'visa_serial',
  'gpib_instrument',
  'daq_input',
  'daq_output',
  'modbus_tcp',
  'error_handler',
  'string_console',
  'while_clock',
  'for_loop_n',
  'pid_controller',
  'running_stats',
  'array_stats',
  'formula_node',
  'cluster_bundle',
  'cluster_unbundle',
  'array_cluster',
  'cluster_display',
  'global_var_write',
  'global_var_read',
  'property_node',
  'invoke_node',
  'subvi_node',
  'shift_register_adv',
  'msg_enqueue',
  'msg_handler',
  'event_structure',
  'color_box',
  'compass_dial',
  'seven_seg',
  'enum_ring',
  'vision_camera',
  'vision_filter',
  'vision_blob',
  'vision_roi',
]);

function heatColor(v: number): string {
  const n = Math.max(0, Math.min(1, v));
  if (n < 0.25) return `rgb(10, ${Math.round(20 + n * 4 * 90)}, ${Math.round(45 + n * 4 * 165)})`;
  if (n < 0.55) {
    const f = (n - 0.25) / 0.3;
    return `rgb(${Math.round(10 + f * 35)}, ${Math.round(110 + f * 125)}, ${Math.round(210 - f * 90)})`;
  }
  if (n < 0.8) {
    const f = (n - 0.55) / 0.25;
    return `rgb(${Math.round(45 + f * 205)}, ${Math.round(235 - f * 45)}, ${Math.round(120 - f * 100)})`;
  }
  const f = (n - 0.8) / 0.2;
  return `rgb(255, ${Math.round(190 - f * 120)}, ${Math.round(20 + f * 160)})`;
}

export function updateFaceplateCanvas(
  bundle: FaceplateCanvasBundle,
  node: VINode,
  runtime: NodeRuntimeState | undefined,
  selected: boolean,
  lang: Language,
  force = false,
): void {
  const meta = NODE_CATALOG[node.kind];
  const catColor = CATEGORY_COLORS[meta.category].hex;
  const t = TRANSLATIONS[lang];

  const outPrimary =
    runtime?.outputs.out_val ??
    runtime?.outputs.out_res ??
    runtime?.outputs.out_sig ??
    runtime?.outputs.display ??
    runtime?.outputs.out_cv ??
    runtime?.outputs.out_len ??
    runtime?.outputs.out_el ??
    runtime?.outputs.out_prev ??
    runtime?.outputs.out_r ??
    runtime?.outputs.out_max ??
    runtime?.outputs.out_mean ??
    runtime?.outputs.out_rms ??
    runtime?.outputs.out_reg;
  const outBool =
    runtime?.outputs.out_bool ??
    runtime?.outputs.lit ??
    runtime?.outputs.out_q ??
    runtime?.outputs.out_rise ??
    runtime?.outputs.out_in ??
    runtime?.outputs.out_found ??
    runtime?.outputs.out_ok;
  const outStr =
    runtime?.outputs.out_str ??
    runtime?.outputs.out_rx ??
    runtime?.outputs.out_resp ??
    runtime?.outputs.out_left ??
    runtime?.outputs.out_msg;

  const key = DYNAMIC_EVERY_FRAME.has(node.kind)
    ? `dyn_${lang}_${runtime?.lastActiveAt ?? 0}_${selected}_${node.label}_${node.params.formulaExpr}_${node.params.scpiCommand}_${node.params.gpibAddress}_${node.params.gpibBoard}_${node.params.baudRate}_${node.params.parity}_${node.params.kp}_${node.params.ki}_${node.params.kd}_${node.params.modbusRegister}_${node.params.loopCountN}_${node.params.globalVarName}_${node.params.subviRoutine}_${node.params.propertyName}_${node.params.invokeMethod}_${node.params.queueName}_${node.params.messageTopic}_${node.params.enumIndex}_${node.params.enumItems}`
    : `${lang}_${node.label}_${selected}_${node.params.value.toFixed(2)}_${node.params.boolValue}_${node.params.stringValue}_${node.params.waveform}_${node.params.frequency.toFixed(2)}_${node.params.amplitude.toFixed(2)}_${node.params.smoothing.toFixed(2)}_${node.params.trigOp}_${node.params.logOp}_${node.params.roundOp}_${node.params.stringCaseOp}_${node.params.numFormatMode}_${node.params.formatTemplate}_${node.params.searchPattern}_${node.params.replacePattern}_${node.params.delimiter}_${node.params.arrayOpMode}_${typeof outPrimary === 'number' ? outPrimary.toFixed(2) : ''}_${String(outBool)}_${String(outStr ?? '')}`;

  if (!force && bundle.lastKey === key) return;
  bundle.lastKey = key;

  const { ctx, canvas } = bundle;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#11161f';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255,255,255,0.024)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Top Header Strip
  ctx.fillStyle = '#19212e';
  ctx.fillRect(0, 0, W, 68);
  ctx.fillStyle = catColor;
  ctx.fillRect(0, 0, W, 8);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(node.label.slice(0, 22), 20, 40);

  ctx.fillStyle = catColor;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(meta.shortSymbol, W - 20, 40);

  ctx.strokeStyle = selected ? '#f59e0b' : 'rgba(148,163,184,0.22)';
  ctx.lineWidth = selected ? 4 : 2;
  ctx.beginPath();
  ctx.moveTo(0, 68);
  ctx.lineTo(W, 68);
  ctx.stroke();

  const bodyTop = 76;
  const bodyH = H - bodyTop - 16;

  switch (node.kind) {
    case 'waveform_scope': {
      const sx = 24;
      const sy = bodyTop + 6;
      const sw = W - 48;
      const sh = bodyH - 46;

      ctx.fillStyle = '#070b10';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#253244';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const gx = sx + (sw * i) / 8;
        ctx.beginPath();
        ctx.moveTo(gx, sy);
        ctx.lineTo(gx, sy + sh);
        ctx.stroke();
      }
      for (let j = 1; j < 4; j++) {
        const gy = sy + (sh * j) / 4;
        ctx.beginPath();
        ctx.moveTo(sx, gy);
        ctx.lineTo(sx + sw, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy + sh / 2);
      ctx.lineTo(sx + sw, sy + sh / 2);
      ctx.stroke();

      const minV = node.params.min;
      const maxV = node.params.max;
      const span = Math.max(0.001, maxV - minV);

      const drawTrace = (arr: number[], color: string, width: number) => {
        if (!arr || arr.length < 2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < arr.length; i++) {
          const px = sx + (i / (arr.length - 1)) * sw;
          const norm = (arr[i] - minV) / span;
          const py = sy + sh - Math.max(0.02, Math.min(0.98, norm)) * sh;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      drawTrace(runtime?.history ?? [], '#f97316', 3.5);
      const hasCh2 = Boolean(runtime?.outputs.hasCh2);
      if (hasCh2) drawTrace(runtime?.history2 ?? [], '#38bdf8', 3.0);

      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f97316';
      ctx.fillText(`CH1: ${fmtNum(runtime?.outputs.ch1)}`, sx, sy + sh + 26);

      ctx.textAlign = 'right';
      ctx.fillStyle = hasCh2 ? '#38bdf8' : '#64748b';
      ctx.fillText(hasCh2 ? `CH2: ${fmtNum(runtime?.outputs.ch2)}` : 'CH2: —', sx + sw, sy + sh + 26);
      break;
    }

    case 'xy_graph': {
      const sx = 34;
      const sy = bodyTop + 6;
      const sw = W - 68;
      const sh = bodyH - 46;
      ctx.fillStyle = '#060a0f';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#253244';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + sw / 2, sy);
      ctx.lineTo(sx + sw / 2, sy + sh);
      ctx.moveTo(sx, sy + sh / 2);
      ctx.lineTo(sx + sw, sy + sh / 2);
      ctx.stroke();

      const minV = node.params.min;
      const maxV = node.params.max;
      const span = Math.max(0.001, maxV - minV);
      const pts = runtime?.xyHistory ?? [];

      if (pts.length > 1) {
        for (let i = 1; i < pts.length; i++) {
          const alpha = i / pts.length;
          const x0 = sx + Math.max(0.03, Math.min(0.97, (pts[i - 1][0] - minV) / span)) * sw;
          const y0 = sy + sh - Math.max(0.03, Math.min(0.97, (pts[i - 1][1] - minV) / span)) * sh;
          const x1 = sx + Math.max(0.03, Math.min(0.97, (pts[i][0] - minV) / span)) * sw;
          const y1 = sy + sh - Math.max(0.03, Math.min(0.97, (pts[i][1] - minV) / span)) * sh;
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.18 + alpha * 0.82})`;
          ctx.lineWidth = 2 + alpha * 2.5;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        const last = pts[pts.length - 1];
        const lx = sx + Math.max(0.03, Math.min(0.97, (last[0] - minV) / span)) * sw;
        const ly = sy + sh - Math.max(0.03, Math.min(0.97, (last[1] - minV) / span)) * sh;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(lx, ly, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#34d399';
      ctx.fillText(`X: ${fmtNum(runtime?.outputs.x)}`, sx, sy + sh + 26);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`Y: ${fmtNum(runtime?.outputs.y)}`, sx + sw, sy + sh + 26);
      break;
    }

    case 'fft_spectrum': {
      const sx = 24;
      const sy = bodyTop + 6;
      const sw = W - 48;
      const sh = bodyH - 46;
      ctx.fillStyle = '#070a10';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#253244';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      const bins = runtime?.fftBins ?? [];
      const count = bins.length || 24;
      const barW = (sw - 16) / count;
      for (let i = 0; i < count; i++) {
        const mag = bins[i] ?? 0;
        const norm = Math.min(1, mag / 5.5);
        const bh = Math.max(3, norm * (sh - 14));
        const bx = sx + 8 + i * barW;
        const by = sy + sh - 4 - bh;
        ctx.fillStyle = norm > 0.6 ? '#f59e0b' : '#38bdf8';
        ctx.fillRect(bx + 1, by, Math.max(4, barW - 4), bh);
      }

      ctx.font = '600 19px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`PEAK #${runtime?.outputs.peakBin ?? 0}`, sx, sy + sh + 26);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(`MAG: ${fmtNum(runtime?.outputs.peakMag)}`, sx + sw, sy + sh + 26);
      break;
    }

    case 'intensity_chart': {
      const sx = 24;
      const sy = bodyTop + 6;
      const sw = W - 48;
      const sh = bodyH - 40;
      ctx.fillStyle = '#05080d';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#253244';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      const rows = runtime?.spectrogramRows ?? [];
      if (rows.length > 0) {
        const rowH = sh / Math.max(1, rows.length);
        const cols = rows[0].length || 24;
        const colW = sw / cols;
        for (let r = 0; r < rows.length; r++) {
          const row = rows[r];
          for (let c = 0; c < cols; c++) {
            ctx.fillStyle = heatColor(row[c] / 4.2);
            ctx.fillRect(sx + c * colW, sy + sh - (r + 1) * rowH, colW + 0.5, rowH + 0.5);
          }
        }
      }

      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('TIME × FREQUENCY WATERFALL (INTENSITY)', W / 2, sy + sh + 22);
      break;
    }

    case 'bar_array_graph': {
      const sx = 24;
      const sy = bodyTop + 6;
      const sw = W - 48;
      const sh = bodyH - 44;
      ctx.fillStyle = '#070b10';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#253244';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      const arr = Array.isArray(runtime?.outputs.arr) ? (runtime!.outputs.arr as number[]) : [];
      const minV = node.params.min;
      const maxV = node.params.max;
      const span = Math.max(0.001, maxV - minV);
      const zeroY = sy + sh - Math.max(0, Math.min(1, (0 - minV) / span)) * sh;

      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.beginPath();
      ctx.moveTo(sx, zeroY);
      ctx.lineTo(sx + sw, zeroY);
      ctx.stroke();

      if (arr.length > 0) {
        const bw = (sw - 16) / arr.length;
        for (let i = 0; i < arr.length; i++) {
          const norm = Math.max(0, Math.min(1, (arr[i] - minV) / span));
          const py = sy + sh - norm * sh;
          ctx.fillStyle = arr[i] >= 0 ? '#38bdf8' : '#f97316';
          ctx.fillRect(sx + 8 + i * bw + 2, Math.min(py, zeroY), Math.max(4, bw - 4), Math.max(3, Math.abs(zeroY - py)));
        }
      }

      ctx.font = '600 19px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`1D ARRAY [${arr.length}]`, W / 2, sy + sh + 24);
      break;
    }

    case 'tank_level':
    case 'thermometer': {
      const val = typeof runtime?.outputs.display === 'number' ? runtime.outputs.display : 0;
      const minV = node.params.min;
      const maxV = node.params.max;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#94a3b8';

      for (let i = 0; i <= 5; i++) {
        const y = bodyTop + 26 + ((bodyH - 96) * i) / 5;
        const labelVal = maxV - ((maxV - minV) * i) / 5;
        ctx.beginPath();
        ctx.moveTo(150, y);
        ctx.lineTo(174, y);
        ctx.stroke();
        ctx.fillText(labelVal.toFixed(0), 140, y);
      }

      ctx.fillStyle = node.kind === 'thermometer' ? '#f87171' : '#38bdf8';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        node.kind === 'thermometer' ? `${fmtNum(val, 1)} °C` : fmtNum(val),
        W / 2,
        H - 36,
      );
      break;
    }

    case 'formula_node': {
      ctx.fillStyle = '#070b10';
      ctx.fillRect(26, bodyTop + 14, W - 52, 134);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.strokeRect(26, bodyTop + 14, W - 52, 134);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('y_out =', 42, bodyTop + 44);

      ctx.fillStyle = '#fde68a';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(node.params.formulaExpr.slice(0, 22), 42, bodyTop + 98);

      ctx.fillStyle = '#f97316';
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`= ${fmtNum(runtime?.outputs.out_res)}`, W / 2, H - 52);
      break;
    }

    case 'visa_serial': {
      const linked = Boolean(runtime?.outputs.connected);
      const rx = String(runtime?.outputs.out_rx ?? 'IDLE');
      const comAddr = node.params.comPort || 'COM3';
      const parityCode = (node.params.parity || 'none')[0].toUpperCase();
      ctx.fillStyle = '#080c12';
      ctx.fillRect(24, bodyTop + 10, W - 48, 126);
      ctx.strokeStyle = linked ? '#22c55e' : '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(24, bodyTop + 10, W - 48, 126);

      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = linked ? '#4ade80' : '#fb7185';
      ctx.fillText(
        `${comAddr} · ${node.params.baudRate} ${node.params.dataBits}${parityCode}${node.params.stopBits}`,
        38,
        bodyTop + 36,
      );
      ctx.textAlign = 'right';
      ctx.fillStyle = linked ? '#4ade80' : '#94a3b8';
      ctx.fillText(linked ? t.fpConnected : t.fpSimMode, W - 38, bodyTop + 36);
      ctx.textAlign = 'left';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`TX> ${node.params.scpiCommand.slice(0, 24)}`, 38, bodyTop + 70);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(`RX< ${rx.slice(0, 22)}`, 38, bodyTop + 108);

      ctx.fillStyle = '#f97316';
      ctx.font = '700 38px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${t.fpOut}: ${fmtNum(runtime?.outputs.out_val, 3)}`, W / 2, H - 48);
      break;
    }

    case 'gpib_instrument': {
      const linked = Boolean(runtime?.outputs.connected);
      const resp = String(runtime?.outputs.out_resp ?? 'READY');
      const resName =
        node.params.visaResource && node.params.visaResource.trim()
          ? node.params.visaResource.trim()
          : `GPIB${node.params.gpibBoard ?? 0}::${node.params.gpibAddress}::INSTR`;
      ctx.fillStyle = '#080c12';
      ctx.fillRect(24, bodyTop + 10, W - 48, 134);
      ctx.strokeStyle = linked ? '#22c55e' : '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(24, bodyTop + 10, W - 48, 134);

      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fb7185';
      ctx.fillText(resName.slice(0, 22), 38, bodyTop + 36);
      ctx.textAlign = 'right';
      ctx.fillStyle = linked ? '#4ade80' : '#94a3b8';
      ctx.fillText(linked ? t.fpConnected : 'IEEE-488.2', W - 38, bodyTop + 36);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(`CMD: ${node.params.scpiCommand.slice(0, 26)}`, 38, bodyTop + 74);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(resp.slice(0, 26), 38, bodyTop + 114);

      ctx.fillStyle = '#f97316';
      ctx.font = '700 40px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(fmtNum(runtime?.outputs.out_val, 4), W / 2, H - 46);
      break;
    }

    case 'daq_input':
    case 'daq_output':
    case 'modbus_tcp': {
      const linked = Boolean(runtime?.outputs.connected);
      const val = runtime?.outputs.out_val ?? runtime?.outputs.display ?? runtime?.outputs.out_reg;
      const daqCh = node.params.daqChannel || (node.kind === 'daq_output' ? 'Dev1/ao0' : 'Dev1/ai0');
      const subtitle =
        node.kind === 'modbus_tcp'
          ? `MODBUS TCP · HR ${node.params.modbusRegister}`
          : node.kind === 'daq_output'
            ? `NI-DAQmx · ${daqCh} ${linked ? 'LIVE' : 'DAC'}`
            : `NI-DAQmx · ${daqCh} · ${node.params.daqTerminalConfig || 'RSE'} ${linked ? 'LIVE' : ''}`;

      ctx.fillStyle = '#080c12';
      ctx.fillRect(24, bodyTop + 16, W - 48, 146);
      ctx.strokeStyle = linked ? '#22c55e' : '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(24, bodyTop + 16, W - 48, 146);

      ctx.fillStyle = linked ? '#4ade80' : '#fb7185';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(subtitle.slice(0, 32), W / 2, bodyTop + 48);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 54px "JetBrains Mono", monospace';
      ctx.fillText(fmtNum(val, 2), W / 2, bodyTop + 116);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(String(runtime?.outputs.out_str ?? 'ACTIVE').slice(0, 30), W / 2, H - 40);
      break;
    }

    case 'error_handler': {
      const ok = runtime?.outputs.out_ok !== false;
      const msg = String(runtime?.outputs.out_msg ?? 'OK (0): No Error');
      ctx.fillStyle = '#080c12';
      ctx.fillRect(24, bodyTop + 18, W - 48, 152);
      ctx.strokeStyle = ok ? '#a3e635' : '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, bodyTop + 18, W - 48, 152);

      ctx.fillStyle = ok ? '#a3e635' : '#f87171';
      ctx.font = '700 38px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? 'STATUS: OK' : 'ERROR!', W / 2, bodyTop + 68);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(msg.slice(0, 32), W / 2, bodyTop + 132);
      break;
    }

    case 'string_console': {
      const sx = 22;
      const sy = bodyTop + 8;
      const sw = W - 44;
      const sh = bodyH - 14;
      ctx.fillStyle = '#060a0e';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      const lines = runtime?.consoleLines ?? [];
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      if (lines.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.fillText('> WAITING FOR STR...', sx + 14, sy + 18);
      } else {
        lines.forEach((ln, idx) => {
          ctx.fillStyle = idx === lines.length - 1 ? '#f472b6' : '#cbd5e1';
          ctx.fillText(ln.slice(0, 34), sx + 12, sy + 14 + idx * 36);
        });
      }
      ctx.textBaseline = 'middle';
      break;
    }

    case 'pid_controller': {
      ctx.fillStyle = '#080c12';
      ctx.fillRect(26, bodyTop + 10, W - 52, 114);
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(26, bodyTop + 10, W - 52, 114);

      ctx.fillStyle = '#a5f3fc';
      ctx.font = '700 23px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Kp ${node.params.kp.toFixed(2)}  Ki ${node.params.ki.toFixed(2)}  Kd ${node.params.kd.toFixed(2)}`,
        W / 2,
        bodyTop + 44,
      );
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(`ERR: ${fmtNum(runtime?.outputs.out_err)}`, W / 2, bodyTop + 92);
      ctx.fillStyle = '#f97316';
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.fillText(`CV: ${fmtNum(runtime?.outputs.out_cv)}`, W / 2, H - 52);
      break;
    }

    case 'while_clock':
    case 'for_loop_n': {
      ctx.fillStyle = '#080c12';
      ctx.fillRect(32, bodyTop + 18, W - 64, 152);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(32, bodyTop + 18, W - 64, 152);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      if (node.kind === 'while_clock') {
        ctx.fillText(`WHILE · ${node.params.loopPeriodMs} ms`, W / 2, bodyTop + 50);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 60px "JetBrains Mono", monospace';
        ctx.fillText(`i = ${Number(runtime?.outputs.out_iter ?? 0)}`, W / 2, bodyTop + 120);
      } else {
        ctx.fillText('FOR LOOP AUTO-INDEX', W / 2, bodyTop + 50);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 58px "JetBrains Mono", monospace';
        ctx.fillText(`N = ${node.params.loopCountN}`, W / 2, bodyTop + 120);
      }
      break;
    }

    case 'string_control':
    case 'string_concat':
    case 'string_subset':
    case 'string_case':
    case 'string_search':
    case 'string_split':
    case 'string_format':
    case 'num_to_str':
    case 'case_select_str': {
      const displayStr =
        node.kind === 'string_control'
          ? node.params.stringValue
          : String(runtime?.outputs.out_str ?? runtime?.outputs.out_left ?? '');
      ctx.fillStyle = '#080c12';
      ctx.fillRect(26, bodyTop + 20, W - 52, 148);
      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(26, bodyTop + 20, W - 52, 148);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const sub =
        node.kind === 'string_format'
          ? node.params.formatTemplate
          : node.kind === 'string_case'
            ? node.params.stringCaseOp.toUpperCase()
            : node.kind === 'num_to_str'
              ? node.params.numFormatMode.toUpperCase()
              : meta.shortSymbol;
      ctx.fillText(sub.slice(0, 26), W / 2, bodyTop + 52);

      ctx.fillStyle = '#f472b6';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(`"${displayStr.slice(0, 20)}"`, W / 2, bodyTop + 118);
      break;
    }

    case 'numeric_gauge': {
      const cx = W / 2;
      const cy = bodyTop + bodyH * 0.56;
      const r = Math.min(W, bodyH) * 0.44;
      const startAngle = Math.PI * 0.78;
      const endAngle = Math.PI * 2.22;

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#090d14';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r - 18, startAngle, endAngle);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 10;
      ctx.stroke();

      const val = typeof runtime?.outputs.display === 'number' ? runtime.outputs.display : 0;
      const ratio = Math.max(0, Math.min(1, (val - node.params.min) / Math.max(0.001, node.params.max - node.params.min)));
      ctx.beginPath();
      ctx.arc(cx, cy, r - 18, startAngle, startAngle + (endAngle - startAngle) * ratio);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 10;
      ctx.stroke();

      for (let i = 0; i <= 10; i++) {
        const a = startAngle + ((endAngle - startAngle) * i) / 10;
        const inner = i % 2 === 0 ? r - 38 : r - 30;
        const outer = r - 12;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.strokeStyle = i % 2 === 0 ? '#cbd5e1' : '#64748b';
        ctx.lineWidth = i % 2 === 0 ? 3 : 2;
        ctx.stroke();
      }

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(fmtNum(val), cx, cy + r * 0.62);
      break;
    }

    case 'signal_gen': {
      const val = typeof runtime?.outputs.out_val === 'number' ? runtime.outputs.out_val : 0;
      const wfNames: Record<string, string> = {
        sine: t.wfSine.toUpperCase(),
        square: t.wfSquare.toUpperCase(),
        triangle: t.wfTriangle.toUpperCase(),
        sawtooth: t.wfSawtooth.toUpperCase(),
      };
      const bx = 24;
      const by = bodyTop + 12;
      const bw = W - 48;
      const bh = 128;
      ctx.fillStyle = '#080c12';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#253244';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const uT = i / 80;
        const px = bx + 12 + uT * (bw - 24);
        let u = 0;
        const p = (uT * 2 + (node.params.phase ?? 0) / 360) % 1;
        if (node.params.waveform === 'sine') u = Math.sin(p * Math.PI * 2);
        else if (node.params.waveform === 'square') u = p < 0.5 ? 1 : -1;
        else if (node.params.waveform === 'triangle') u = 1 - 4 * Math.abs(Math.round(p - 0.25) - (p - 0.25));
        else u = 2 * p - 1;
        const py = by + bh / 2 - u * (bh * 0.36);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 19px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${wfNames[node.params.waveform] ?? 'SINE'} ${node.params.frequency.toFixed(2)}Hz`, 24, by + bh + 44);
      ctx.fillText(`A: ±${node.params.amplitude.toFixed(1)}  φ:${(node.params.phase ?? 0).toFixed(0)}°`, 24, by + bh + 82);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f97316';
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.fillText(fmtNum(val), W - 24, by + bh + 66);
      break;
    }

    case 'numeric_knob': {
      const cx = W / 2;
      const cy = bodyTop + bodyH * 0.44;
      const r = 84;
      const startA = Math.PI * 0.75;
      const endA = Math.PI * 2.25;
      for (let i = 0; i <= 10; i++) {
        const a = startA + ((endA - startA) * i) / 10;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
        ctx.lineTo(cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8));
        ctx.strokeStyle = i % 5 === 0 ? '#38bdf8' : '#64748b';
        ctx.lineWidth = i % 5 === 0 ? 4 : 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(fmtNum(node.params.value), cx, H - 46);
      break;
    }

    case 'numeric_slider': {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(56, bodyTop + 90);
      ctx.lineTo(W - 56, bodyTop + 90);
      ctx.stroke();
      for (let i = 0; i <= 5; i++) {
        const tx = 56 + ((W - 112) * i) / 5;
        ctx.beginPath();
        ctx.moveTo(tx, bodyTop + 106);
        ctx.lineTo(tx, bodyTop + 122);
        ctx.stroke();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 44px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(fmtNum(node.params.value), W / 2, H - 50);
      break;
    }

    case 'bool_switch':
    case 'bool_push': {
      const on = node.params.boolValue;
      ctx.fillStyle = on ? '#22c55e' : '#64748b';
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(on ? t.stateOn : t.stateOff, W / 2, H - 52);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(t.fpClickToToggle, W / 2, bodyTop + 30);
      break;
    }

    case 'bool_led': {
      const lit = Boolean(runtime?.outputs.lit);
      ctx.fillStyle = lit ? '#22c55e' : '#64748b';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lit ? t.fpActive : t.fpPassive, W / 2, H - 46);
      break;
    }

    case 'numeric_display':
    case 'constant':
    case 'math_random': {
      const val =
        node.kind === 'constant'
          ? node.params.value
          : typeof outPrimary === 'number'
            ? outPrimary
            : 0;
      ctx.fillStyle = '#070b10';
      ctx.fillRect(28, bodyTop + 34, W - 56, 150);
      ctx.strokeStyle = catColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(28, bodyTop + 34, W - 56, 150);

      ctx.fillStyle = catColor;
      ctx.font = '700 70px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmtNum(val), W / 2, bodyTop + 110);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText('DBL 64-BIT', W / 2, H - 36);
      break;
    }

    case 'seven_seg': {
      const val = typeof outPrimary === 'number' ? outPrimary : 0;
      ctx.fillStyle = '#07090d';
      ctx.fillRect(24, bodyTop + 26, W - 48, 170);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, bodyTop + 26, W - 48, 170);

      // Faint unlit ghost segments
      ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
      ctx.font = '700 84px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('888.88', W / 2, bodyTop + 114);

      ctx.fillStyle = '#ff4d4f';
      ctx.fillText(fmtNum(val, 2), W / 2, bodyTop + 114);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText('7-SEGMENT BENCH DISPLAY', W / 2, H - 34);
      break;
    }

    case 'color_box': {
      const val = typeof outPrimary === 'number' ? outPrimary : 0;
      const ratio = Math.max(
        0,
        Math.min(1, (val - node.params.min) / Math.max(0.001, node.params.max - node.params.min)),
      );
      const segs = 12;
      const litCount = Math.round(ratio * segs);
      const barX = 136;
      const barW = W - 272;
      const topY = bodyTop + 16;
      const totalH = bodyH - 84;
      const segH = (totalH - (segs - 1) * 6) / segs;

      for (let i = 0; i < segs; i++) {
        const idxFromBottom = segs - 1 - i;
        const active = idxFromBottom < litCount;
        const y = topY + i * (segH + 6);
        const segColor =
          idxFromBottom >= 10 ? '#ef4444' : idxFromBottom >= 7 ? '#f59e0b' : '#22c55e';
        ctx.fillStyle = active ? segColor : '#151c27';
        ctx.fillRect(barX, y, barW, segH);
        ctx.strokeStyle = active ? 'rgba(255,255,255,0.25)' : '#242f3f';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(barX, y, barW, segH);
      }

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(fmtNum(val), W / 2, H - 36);
      break;
    }

    case 'compass_dial': {
      const val = typeof outPrimary === 'number' ? outPrimary : 0;
      const deg = ((val % 360) + 360) % 360;
      const cx = W / 2;
      const cy = bodyTop + 132;
      const r = 104;

      ctx.fillStyle = '#070b10';
      ctx.beginPath();
      ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.stroke();

      for (let a = 0; a < 360; a += 15) {
        const rad = ((a - 90) * Math.PI) / 180;
        const major = a % 45 === 0;
        ctx.strokeStyle = a === 0 ? '#f59e0b' : major ? '#94a3b8' : '#475569';
        ctx.lineWidth = major ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * (r - (major ? 16 : 9)), cy + Math.sin(rad) * (r - (major ? 16 : 9)));
        ctx.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
        ctx.stroke();
      }

      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('0°', cx, cy - r + 28);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('90°', cx + r - 30, cy);
      ctx.fillText('180°', cx, cy + r - 26);
      ctx.fillText('270°', cx - r + 32, cy);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText(`${deg.toFixed(1)}°`, cx, H - 30);
      break;
    }

    case 'waveform_strip': {
      const sx = 24;
      const sy = bodyTop + 10;
      const sw = W - 48;
      const sh = bodyH - 54;
      ctx.fillStyle = '#070b10';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const gy = sy + (sh * i) / 4;
        ctx.beginPath();
        ctx.moveTo(sx, gy);
        ctx.lineTo(sx + sw, gy);
        ctx.stroke();
      }

      const span = Math.max(0.1, node.params.max - node.params.min);
      const drawTrace = (hist: number[], color: string) => {
        if (hist.length < 2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let i = 0; i < hist.length; i++) {
          const px = sx + (i / (hist.length - 1)) * sw;
          const norm = Math.max(0, Math.min(1, (hist[i] - node.params.min) / span));
          const py = sy + sh - norm * sh;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      const h1 = runtime?.history ?? [];
      const h2 = runtime?.history2 ?? [];
      drawTrace(h1, '#34d399');
      if (runtime?.outputs.hasCh2) drawTrace(h2, '#f59e0b');

      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#34d399';
      ctx.fillText(`CH1: ${fmtNum(runtime?.outputs.ch1)}`, sx + 6, H - 24);
      if (runtime?.outputs.hasCh2) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#f59e0b';
        ctx.fillText(`CH2: ${fmtNum(runtime?.outputs.ch2)}`, sx + sw - 6, H - 24);
      }
      break;
    }

    case 'enum_ring': {
      const items = (node.params.enumItems || 'IDLE,MEASURE,CALIBRATE,ALARM')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const idx = Math.max(0, Math.min(Math.max(0, items.length - 1), Math.floor(node.params.enumIndex || 0)));
      const label = items[idx] ?? 'STATE_0';

      ctx.fillStyle = '#080c12';
      ctx.fillRect(28, bodyTop + 34, W - 56, 118);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(28, bodyTop + 34, W - 56, 118);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label.slice(0, 14), W / 2, bodyTop + 94);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(`IDX ${idx} / ${Math.max(1, items.length) - 1} · ${t.fpClickToToggle}`, W / 2, H - 44);
      break;
    }

    case 'cluster_bundle':
    case 'cluster_unbundle':
    case 'array_cluster':
    case 'cluster_display': {
      const clst = (runtime?.outputs.cluster ?? runtime?.outputs.out_clst ?? runtime?.inputs.in_clst) as
        | { val: number; flag: boolean; tag: string; ts: number }
        | undefined;
      ctx.fillStyle = '#14110b';
      ctx.fillRect(26, bodyTop + 14, W - 52, bodyH - 30);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.strokeRect(26, bodyTop + 14, W - 52, bodyH - 30);

      ctx.fillStyle = '#f59e0b';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        node.kind === 'array_cluster'
          ? 'ARRAY OF CLUSTERS [{}]'
          : `CLUSTER { ${clst?.tag ?? node.params.clusterTag} }`,
        42,
        bodyTop + 48,
      );

      if (node.kind === 'array_cluster') {
        const dump = String(runtime?.outputs.out_str ?? '[]');
        ctx.fillStyle = '#38bdf8';
        ctx.font = '600 22px "JetBrains Mono", monospace';
        ctx.fillText(dump.slice(0, 30), 42, bodyTop + 112);
        const arr = (runtime?.outputs.out_arr as number[] | undefined) ?? [];
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(`LEN: ${arr.length} ELEMENTS`, 42, bodyTop + 162);
      } else {
        ctx.fillStyle = '#f97316';
        ctx.font = '700 32px "JetBrains Mono", monospace';
        ctx.fillText(`Val : ${fmtNum(clst?.val ?? 0)}`, 42, bodyTop + 104);
        ctx.fillStyle = clst?.flag ? '#22c55e' : '#94a3b8';
        ctx.fillText(`Flag: ${clst?.flag ? 'TRUE' : 'FALSE'}`, 42, bodyTop + 150);
        ctx.fillStyle = '#ec4899';
        ctx.font = '600 24px "JetBrains Mono", monospace';
        ctx.fillText(`Tag : "${(clst?.tag ?? 'EMPTY').slice(0, 14)}"`, 42, bodyTop + 194);
      }
      break;
    }

    case 'global_var_write':
    case 'global_var_read': {
      ctx.fillStyle = '#0e131c';
      ctx.fillRect(28, bodyTop + 18, W - 56, bodyH - 42);
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(28, bodyTop + 18, W - 56, bodyH - 42);

      ctx.fillStyle = '#fde047';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${node.kind === 'global_var_write' ? 'WRITE' : 'READ'} GLOBAL`,
        W / 2,
        bodyTop + 56,
      );
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText((node.params.globalVarName || 'DAQ.BusA').slice(0, 18), W / 2, bodyTop + 114);
      ctx.fillStyle = '#f97316';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.fillText(fmtNum(outPrimary), W / 2, bodyTop + 174);
      break;
    }

    case 'property_node':
    case 'invoke_node': {
      const isProp = node.kind === 'property_node';
      ctx.fillStyle = isProp ? '#1c180a' : '#1b140d';
      ctx.fillRect(26, bodyTop + 14, W - 52, bodyH - 34);
      ctx.strokeStyle = isProp ? '#eab308' : '#fb923c';
      ctx.lineWidth = 4;
      ctx.strokeRect(26, bodyTop + 14, W - 52, bodyH - 34);

      ctx.fillStyle = isProp ? '#facc15' : '#fdba74';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        isProp ? `VI SERVER PROPERTY (${node.params.propertyMode.toUpperCase()})` : 'VI SERVER INVOKE METHOD',
        W / 2,
        bodyTop + 48,
      );

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      const tgt = String(runtime?.outputs.targetLabel ?? 'Target');
      ctx.fillText(`Ref: ${tgt.slice(0, 18)}`, W / 2, bodyTop + 98);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText(
        isProp ? `.${node.params.propertyName}` : `.${node.params.invokeMethod}()`,
        W / 2,
        bodyTop + 150,
      );

      ctx.fillStyle = '#a3e635';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(
        isProp
          ? `VAL = ${fmtNum(outPrimary)}`
          : `CALLS = ${Number(runtime?.outputs.invokeCount ?? 0)}`,
        W / 2,
        H - 42,
      );
      break;
    }

    case 'subvi_node': {
      // Classic LabVIEW SubVI Yellow/White Icon Box
      ctx.fillStyle = '#0b1018';
      ctx.fillRect(28, bodyTop + 12, W - 56, bodyH - 30);
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 4;
      ctx.strokeRect(28, bodyTop + 12, W - 56, bodyH - 30);

      // LabVIEW SubVI colored top banner
      ctx.fillStyle = '#eab308';
      ctx.fillRect(30, bodyTop + 14, W - 60, 44);
      ctx.fillStyle = '#090d14';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const subHeader =
        node.params.subviRoutine === 'custom'
          ? `SubVI · ${(node.params.subviBadge || node.label || 'CUSTOM').toUpperCase().slice(0, 14)}`
          : `SubVI · ${node.params.subviRoutine.toUpperCase()}`;
      ctx.fillText(subHeader, W / 2, bodyTop + 37);

      ctx.fillStyle = '#f97316';
      ctx.font = '700 44px "JetBrains Mono", monospace';
      ctx.fillText(fmtNum(runtime?.outputs.out_res), W / 2, bodyTop + 120);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 21px "JetBrains Mono", monospace';
      ctx.fillText(String(runtime?.outputs.out_str ?? '').slice(0, 30), W / 2, H - 46);
      break;
    }

    case 'shift_register_adv': {
      ctx.fillStyle = '#090d14';
      ctx.fillRect(28, bodyTop + 14, W - 56, bodyH - 34);
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 3;
      ctx.strokeRect(28, bodyTop + 14, W - 56, bodyH - 34);

      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`t-1 : ${fmtNum(runtime?.outputs.out_t1)}`, W / 2, bodyTop + 64);
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(`t-2 : ${fmtNum(runtime?.outputs.out_t2)}`, W / 2, bodyTop + 118);
      ctx.fillStyle = '#f97316';
      ctx.fillText(`t-3 : ${fmtNum(runtime?.outputs.out_t3)}`, W / 2, bodyTop + 172);
      break;
    }

    case 'msg_enqueue':
    case 'msg_handler': {
      const isEnq = node.kind === 'msg_enqueue';
      ctx.fillStyle = '#120d1d';
      ctx.fillRect(24, bodyTop + 14, W - 48, bodyH - 32);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, bodyTop + 14, W - 48, bodyH - 32);

      ctx.fillStyle = '#d8b4fe';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${isEnq ? 'QMH ENQUEUE' : 'QMH HANDLER'} [${node.params.queueName}]`,
        W / 2,
        bodyTop + 48,
      );

      const cmdStr = isEnq
        ? String((runtime?.outputs.out_msg as { topic?: string } | undefined)?.topic ?? node.params.messageTopic)
        : String(runtime?.outputs.out_cmd ?? 'IDLE');
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText(cmdStr.slice(0, 18), W / 2, bodyTop + 112);

      const dataVal = isEnq
        ? Number((runtime?.outputs.out_msg as { payload?: number } | undefined)?.payload ?? 0)
        : Number(runtime?.outputs.out_val ?? 0);
      ctx.fillStyle = '#f97316';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(`DATA: ${fmtNum(dataVal)}`, W / 2, H - 46);
      break;
    }

    case 'event_structure': {
      ctx.fillStyle = '#0c131d';
      ctx.fillRect(24, bodyTop + 14, W - 48, bodyH - 32);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(24, bodyTop + 14, W - 48, bodyH - 32);

      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`EVENT STRUCTURE (${node.params.timeoutMs}ms)`, W / 2, bodyTop + 48);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText(String(runtime?.outputs.out_str ?? 'Waiting...').slice(0, 22), W / 2, bodyTop + 114);

      ctx.fillStyle = '#22c55e';
      ctx.font = '700 30px "JetBrains Mono", monospace';
      ctx.fillText(`EVENTS: ${Number(runtime?.outputs.out_count ?? 0)}`, W / 2, H - 46);
      break;
    }

    case 'dbl_to_int':
    case 'int_to_dbl':
    case 'str_to_dbl':
    case 'dbl_to_str':
    case 'bool_to_str':
    case 'str_to_bool': {
      ctx.fillStyle = '#110f1d';
      ctx.fillRect(24, bodyTop + 14, W - 48, bodyH - 30);
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(24, bodyTop + 14, W - 48, bodyH - 30);

      let badge = 'CAST';
      let primary = '';
      let secondary = '';
      if (node.kind === 'dbl_to_int') {
        badge = `DBL → ${node.params.intCastType}`;
        primary = String(Math.trunc(Number(runtime?.outputs.out_int ?? 0)));
        secondary = `${String(runtime?.outputs.out_hex ?? '0x0')}${runtime?.outputs.out_ovf ? ' · OVF!' : ''}`;
      } else if (node.kind === 'int_to_dbl') {
        badge = `INT → ${node.params.floatPrecision} (×${node.params.scaleFactor})`;
        primary = fmtNum(runtime?.outputs.out_dbl);
        secondary = String(runtime?.outputs.out_str ?? '');
      } else if (node.kind === 'str_to_dbl') {
        badge = 'STR → DBL / I32';
        primary = fmtNum(runtime?.outputs.out_dbl);
        secondary = `${runtime?.outputs.out_ok ? 'VALID' : 'NaN'} · I32=${Number(runtime?.outputs.out_int ?? 0)}`;
      } else if (node.kind === 'dbl_to_str') {
        badge = `DBL → STR (${node.params.dblStrFormat.toUpperCase()})`;
        primary = `"${String(runtime?.outputs.out_str ?? '0').slice(0, 14)}"`;
        secondary = `LEN=${Number(runtime?.outputs.out_len ?? 0)} · DEC=${node.params.decimals}`;
      } else if (node.kind === 'bool_to_str') {
        badge = 'BOOL → STR';
        primary = `"${String(runtime?.outputs.out_str ?? '').slice(0, 14)}"`;
        secondary = `${node.params.trueText} / ${node.params.falseText}`;
      } else {
        badge = 'STR → BOOL';
        const bv = Boolean(runtime?.outputs.out_bool);
        primary = bv ? 'TRUE' : 'FALSE';
        secondary = runtime?.outputs.out_ok ? 'PARSED OK' : 'NO MATCH';
      }

      ctx.fillStyle = '#c4b5fd';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(badge, W / 2, bodyTop + 48);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 40px "JetBrains Mono", monospace';
      ctx.fillText(primary, W / 2, bodyTop + 116);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(secondary.slice(0, 24), W / 2, H - 44);
      break;
    }

    case 'num_to_bool_arr':
    case 'bool_arr_to_num': {
      ctx.fillStyle = '#0c111b';
      ctx.fillRect(24, bodyTop + 14, W - 48, bodyH - 30);
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(24, bodyTop + 14, W - 48, bodyH - 30);

      const bits =
        node.kind === 'num_to_bool_arr'
          ? ((runtime?.outputs.out_arr as number[] | undefined) ?? [0, 0, 0, 0, 0, 0, 0, 0])
          : ((runtime?.inputs.in_arr as number[] | undefined) ?? [0, 0, 0, 0, 0, 0, 0, 0]).slice(0, 8);

      ctx.fillStyle = '#c4b5fd';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        node.kind === 'num_to_bool_arr' ? 'U8 → 8-BIT ARRAY' : 'BIT ARRAY → U8',
        W / 2,
        bodyTop + 46,
      );

      // 8 Crisp LED Bit Cells
      const cellW = 48;
      const gap = 8;
      const startX = (W - (cellW * 8 + gap * 7)) / 2;
      for (let i = 0; i < 8; i++) {
        const bitOn = (bits[i] ?? 0) > 0.5;
        const bx = startX + i * (cellW + gap);
        ctx.fillStyle = bitOn ? '#22c55e' : '#182230';
        ctx.fillRect(bx, bodyTop + 76, cellW, 56);
        ctx.strokeStyle = bitOn ? '#86efac' : '#334155';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, bodyTop + 76, cellW, 56);
        ctx.fillStyle = bitOn ? '#052e16' : '#64748b';
        ctx.font = '700 28px "JetBrains Mono", monospace';
        ctx.fillText(bitOn ? '1' : '0', bx + cellW / 2, bodyTop + 106);
      }

      ctx.fillStyle = '#f97316';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText(
        node.kind === 'num_to_bool_arr'
          ? `0b${String(runtime?.outputs.out_bin ?? '00000000')}`
          : `DEC=${Number(runtime?.outputs.out_num ?? 0)} (${String(runtime?.outputs.out_hex ?? '0x00')})`,
        W / 2,
        H - 44,
      );
      break;
    }

    case 'str_to_bytes':
    case 'bytes_to_str': {
      ctx.fillStyle = '#110f1d';
      ctx.fillRect(24, bodyTop + 14, W - 48, bodyH - 30);
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(24, bodyTop + 14, W - 48, bodyH - 30);

      ctx.fillStyle = '#c4b5fd';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        node.kind === 'str_to_bytes' ? 'STR → U8[] BYTES' : 'U8[] BYTES → STR',
        W / 2,
        bodyTop + 48,
      );

      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      const mid =
        node.kind === 'str_to_bytes'
          ? String(runtime?.outputs.out_hex ?? '00').slice(0, 23)
          : `"${String(runtime?.outputs.out_str ?? '').slice(0, 18)}"`;
      ctx.fillText(mid, W / 2, bodyTop + 114);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(`LEN: ${Number(runtime?.outputs.out_len ?? 0)} BYTES`, W / 2, H - 44);
      break;
    }

    case 'cluster_to_array':
    case 'array_to_cluster':
    case 'cluster_bundle_by_name':
    case 'cluster_unbundle_by_name':
    case 'cluster_compare':
    case 'cluster_to_json': {
      ctx.fillStyle = '#14110b';
      ctx.fillRect(24, bodyTop + 14, W - 48, bodyH - 30);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(24, bodyTop + 14, W - 48, bodyH - 30);

      ctx.fillStyle = '#f59e0b';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      let headerTxt = 'CLUSTER OP';
      let line1 = '';
      let line2 = '';
      if (node.kind === 'cluster_to_array') {
        headerTxt = 'CLUSTER → ARRAY';
        line1 = String(runtime?.outputs.out_str ?? '[]').slice(0, 24);
        line2 = `N=${((runtime?.outputs.out_arr as number[] | undefined) ?? []).length}`;
      } else if (node.kind === 'array_to_cluster') {
        const c = runtime?.outputs.out_clst as { val?: number; flag?: boolean; tag?: string } | undefined;
        headerTxt = 'ARRAY → CLUSTER';
        line1 = `{ ${c?.tag ?? node.params.clusterTag} }`;
        line2 = `Val=${fmtNum(c?.val ?? 0)} · ${c?.flag ? 'T' : 'F'}`;
      } else if (node.kind === 'cluster_bundle_by_name') {
        const c = runtime?.outputs.out_clst as { val?: number; flag?: boolean; tag?: string } | undefined;
        headerTxt = 'BUNDLE BY NAME';
        line1 = `Val=${fmtNum(c?.val ?? 0)} · ${c?.flag ? 'TRUE' : 'FALSE'}`;
        line2 = `Tag="${(c?.tag ?? '').slice(0, 16)}"`;
      } else if (node.kind === 'cluster_unbundle_by_name') {
        headerTxt = `UNBUNDLE .${node.params.clusterField}`;
        line1 = String(runtime?.outputs.out_str ?? '').slice(0, 22);
        line2 = `NUM=${fmtNum(runtime?.outputs.out_val)}`;
      } else if (node.kind === 'cluster_compare') {
        headerTxt = 'COMPARE CLUSTERS';
        line1 = runtime?.outputs.out_eq ? 'EQUAL (TRUE)' : 'DIFF (FALSE)';
        line2 = String(runtime?.outputs.out_str ?? '').slice(0, 24);
      } else {
        headerTxt = `CLUSTER → ${node.params.clusterSerializeFormat.toUpperCase()}`;
        line1 = String(runtime?.outputs.out_str ?? '{}').slice(0, 26);
        line2 = `${Number(runtime?.outputs.out_len ?? 0)} chars`;
      }

      ctx.fillText(headerTxt, W / 2, bodyTop + 48);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText(line1, W / 2, bodyTop + 114);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(line2, W / 2, H - 44);
      break;
    }

    case 'array_init':
    case 'array_size':
    case 'array_replace':
    case 'array_insert':
    case 'array_delete':
    case 'array_concat':
    case 'array_search':
    case 'array_reshape': {
      ctx.fillStyle = '#09131c';
      ctx.fillRect(24, bodyTop + 14, W - 48, bodyH - 30);
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(24, bodyTop + 14, W - 48, bodyH - 30);

      const arrOut = (runtime?.outputs.out_arr as number[] | undefined) ?? (runtime?.inputs.in_arr as number[] | undefined) ?? [];
      ctx.fillStyle = '#67e8f9';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const titleMap: Record<string, string> = {
        array_init: `INIT ARRAY (N=${node.params.arrayInitLength})`,
        array_size: 'ARRAY SIZE & BOUNDS',
        array_replace: `REPLACE [${node.params.arrayIndex}]`,
        array_insert: `INSERT @ [${node.params.arrayIndex}]`,
        array_delete: `DELETE @ [${node.params.arrayIndex}]`,
        array_concat: `ARRAY ${node.params.arrayConcatMode.toUpperCase()}`,
        array_search: `SEARCH (±${node.params.searchTolerance})`,
        array_reshape: `ARRAY ${node.params.arrayReshapeOp.toUpperCase()}`,
      };
      ctx.fillText(titleMap[node.kind] ?? 'ARRAY OP', W / 2, bodyTop + 46);

      if (node.kind === 'array_search') {
        const found = Boolean(runtime?.outputs.out_found);
        ctx.fillStyle = found ? '#22c55e' : '#f43f5e';
        ctx.font = '700 38px "JetBrains Mono", monospace';
        ctx.fillText(found ? `IDX = ${Number(runtime?.outputs.out_idx ?? -1)}` : 'NOT FOUND', W / 2, bodyTop + 118);
      } else if (node.kind === 'array_size') {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 38px "JetBrains Mono", monospace';
        ctx.fillText(`LEN = ${Number(runtime?.outputs.out_len ?? 0)}`, W / 2, bodyTop + 106);
        ctx.fillStyle = '#38bdf8';
        ctx.font = '600 21px "JetBrains Mono", monospace';
        ctx.fillText(
          `[0]=${fmtNum(runtime?.outputs.out_first)} · [N-1]=${fmtNum(runtime?.outputs.out_last)}`,
          W / 2,
          H - 44,
        );
      } else {
        // Mini bar chart preview of output array
        const count = Math.min(12, arrOut.length);
        if (count > 0) {
          const maxAbs = Math.max(1, ...arrOut.slice(0, count).map((x) => Math.abs(x)));
          const barAreaW = W - 96;
          const bw = Math.max(12, Math.floor(barAreaW / count) - 6);
          const bx0 = (W - count * (bw + 6)) / 2;
          for (let i = 0; i < count; i++) {
            const hNorm = Math.min(1, Math.abs(arrOut[i]) / maxAbs);
            const bh = Math.max(8, Math.round(hNorm * 78));
            ctx.fillStyle = arrOut[i] >= 0 ? '#38bdf8' : '#f97316';
            ctx.fillRect(bx0 + i * (bw + 6), bodyTop + 150 - bh, bw, bh);
          }
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 21px "JetBrains Mono", monospace';
        const foot =
          node.kind === 'array_reshape'
            ? String(runtime?.outputs.out_str ?? '')
            : node.kind === 'array_delete'
              ? `N=${arrOut.length} · DEL=${fmtNum(runtime?.outputs.out_deleted)}`
              : `N=${arrOut.length} · [${arrOut.slice(0, 3).map((n) => fmtNum(n)).join(', ')}]`;
        ctx.fillText(foot.slice(0, 28), W / 2, H - 42);
      }
      break;
    }

    // === 13. IMAQdx LIVE CAMERA & COMPUTER VISION FACEPLATES ===
    case 'vision_camera':
    case 'vision_filter':
    case 'vision_blob': {
      const vx = 58;
      const vy = bodyTop + 10;
      const vw = W - 116;
      const vh = bodyH - 56;
      const frame = runtime?.outputs.frame as VisionFrame | undefined;

      ctx.fillStyle = '#060a10';
      ctx.fillRect(vx, vy, vw, vh);

      if (frame) {
        const blit = visionBridge.getBlitCanvas(node.id, frame);
        if (blit) {
          ctx.drawImage(blit, vx + 2, vy + 2, vw - 4, vh - 4);
        }
      }

      // Blob overlay (bounding box & centroid crosshair)
      if (node.kind === 'vision_blob') {
        const blob = runtime?.outputs.blob as VisionBlobResult | undefined;
        if (blob?.detected) {
          const sx = (vw - 4) / (frame?.width || 160);
          const sy = (vh - 4) / (frame?.height || 120);
          const bx = vx + 2 + blob.minX * sx;
          const by = vy + 2 + blob.minY * sy;
          const bw = Math.max(8, (blob.maxX - blob.minX) * sx);
          const bh = Math.max(8, (blob.maxY - blob.minY) * sy);
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 3;
          ctx.strokeRect(bx, by, bw, bh);

          const cxPx = vx + 2 + ((blob.cx + 100) / 200) * (vw - 4);
          const cyPx = vy + 2 + ((100 - blob.cy) / 200) * (vh - 4);
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(cxPx - 12, cyPx);
          ctx.lineTo(cxPx + 12, cyPx);
          ctx.moveTo(cxPx, cyPx - 12);
          ctx.lineTo(cxPx, cyPx + 12);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = frame?.source === 'live' ? '#22c55e' : '#0ea5e9';
      ctx.lineWidth = 3;
      ctx.strokeRect(vx, vy, vw, vh);

      // Top status bar overlay
      ctx.fillStyle = 'rgba(6, 10, 16, 0.78)';
      ctx.fillRect(vx + 3, vy + 3, vw - 6, 28);
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = frame?.source === 'live' ? '#4ade80' : '#38bdf8';
      const topLeft =
        node.kind === 'vision_camera'
          ? frame?.source === 'live'
            ? `LIVE CAM · ${Math.round(frame.fps)} FPS`
            : 'OPTICAL TARGET'
          : node.kind === 'vision_filter'
            ? `IMAQ ${(node.params.visionFilterMode || 'sobel_edge').toUpperCase()}`
            : `BLOB THR=${Math.round(node.params.visionThreshold ?? 150)}`;
      ctx.fillText(topLeft, vx + 10, vy + 18);

      // Bottom numeric readout
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0';
      const bottomTxt =
        node.kind === 'vision_camera'
          ? `LUMA ${fmtNum(runtime?.outputs.out_luma, 0)} · ${frame?.width ?? 160}x${frame?.height ?? 120}`
          : node.kind === 'vision_filter'
            ? `EDGE ${fmtNum(runtime?.outputs.out_edge, 1)}% · THR ${Math.round(node.params.visionThreshold ?? 90)}`
            : String(runtime?.outputs.out_str ?? 'NO TARGET').slice(0, 28);
      ctx.fillText(bottomTxt, W / 2, H - 26);
      break;
    }

    case 'vision_roi': {
      const roi = runtime?.outputs.roi as VisionROIResult | undefined;
      const bx = 56;
      const by = bodyTop + 12;
      const bw = W - 112;
      const bh = bodyH - 56;
      ctx.fillStyle = '#070b11';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = roi?.motionDetected ? '#ef4444' : '#0ea5e9';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, bw, bh);

      const bars = [
        { label: 'R', val: roi?.r ?? 0, max: 255, col: '#ef4444' },
        { label: 'G', val: roi?.g ?? 0, max: 255, col: '#22c55e' },
        { label: 'B', val: roi?.b ?? 0, max: 255, col: '#38bdf8' },
        { label: 'M%', val: roi?.motionPercent ?? 0, max: 100, col: '#f59e0b' },
      ];
      bars.forEach((b, idx) => {
        const rowY = by + 24 + idx * 42;
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(b.label, bx + 14, rowY + 12);
        const trackX = bx + 54;
        const trackW = bw - 134;
        ctx.fillStyle = '#18202c';
        ctx.fillRect(trackX, rowY, trackW, 22);
        const fillW = Math.max(3, Math.min(1, b.val / b.max) * trackW);
        ctx.fillStyle = b.col;
        ctx.fillRect(trackX, rowY, fillW, 22);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(b.val.toFixed(0), bx + bw - 12, rowY + 12);
      });

      ctx.textAlign = 'center';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillStyle = roi?.motionDetected ? '#f87171' : '#38bdf8';
      ctx.fillText(
        roi?.motionDetected
          ? `MOTION ${fmtNum(roi.motionPercent, 1)}%`
          : `STABLE · LUMA ${fmtNum(roi?.luma ?? 0, 0)}`,
        W / 2,
        H - 26,
      );
      break;
    }

    default: {
      // Classic LabVIEW Function Emblem (Math / Logic / Compare / Array / Signal)
      const cx = W / 2;
      const cy = bodyTop + 112;
      let symbol = meta.shortSymbol;
      if (node.kind === 'math_trig') symbol = node.params.trigOp.toUpperCase();
      else if (node.kind === 'math_log') symbol = node.params.logOp.toUpperCase();
      else if (node.kind === 'math_round') symbol = node.params.roundOp.toUpperCase();

      ctx.fillStyle = '#18202c';
      ctx.strokeStyle = catColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 88, cy - 62);
      ctx.lineTo(cx + 88, cy);
      ctx.lineTo(cx - 88, cy + 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, cx - 18, cy + 2);

      ctx.fillStyle = '#090d14';
      ctx.fillRect(28, H - 86, W - 56, 62);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(28, H - 86, W - 56, 62);

      const isPrimaryBool =
        meta.category === 'logic' && node.kind !== 'bool_to_num'
          ? true
          : meta.category === 'compare' &&
              node.kind !== 'compare_minmax' &&
              node.kind !== 'case_select'
            ? true
            : node.kind === 'string_compare';

      if (isPrimaryBool) {
        const res = Boolean(outBool);
        ctx.fillStyle = res ? '#22c55e' : '#94a3b8';
        ctx.font = '700 32px "JetBrains Mono", monospace';
        ctx.fillText(`${t.fpOut}: ${res ? 'TRUE' : 'FALSE'}`, W / 2, H - 55);
      } else if (Array.isArray(runtime?.outputs.out_arr)) {
        const a = runtime!.outputs.out_arr as number[];
        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 28px "JetBrains Mono", monospace';
        ctx.fillText(`ARR[${a.length}] (${fmtNum(a[0] ?? 0)}..)`, W / 2, H - 55);
      } else {
        ctx.fillStyle = '#f97316';
        ctx.font = '700 32px "JetBrains Mono", monospace';
        ctx.fillText(`${t.fpOut}: ${fmtNum(outPrimary)}`, W / 2, H - 55);
      }
      break;
    }
  }

  // Port Labels
  const inPorts = meta.ports.filter((p) => p.direction === 'in');
  const outPorts = meta.ports.filter((p) => p.direction === 'out');
  ctx.font = '600 15px "JetBrains Mono", monospace';

  inPorts.forEach((p, idx) => {
    const frac = (idx + 1) / (inPorts.length + 1);
    const py = bodyTop + frac * bodyH;
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'left';
    ctx.fillText(getPortLabel(p, lang), 14, py);
  });

  outPorts.forEach((p, idx) => {
    const frac = (idx + 1) / (outPorts.length + 1);
    const py = bodyTop + frac * bodyH;
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'right';
    ctx.fillText(getPortLabel(p, lang), W - 14, py);
  });

  bundle.texture.needsUpdate = true;
}
