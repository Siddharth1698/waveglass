const graph = document.querySelector('#graph');
const pen = graph.getContext('2d');
const spectrogram = document.createElement('canvas');
spectrogram.width = 300;
spectrogram.height = 320;
const raster = spectrogram.getContext('2d');
const heat = ['#101321', '#503389', '#be5caa', '#ffa245', '#fcffd1'];
const palette = Array.from({ length: 256 }, (_, index) => {
  const t = (index / 255) * 4;
  const i = Math.min(3, Math.floor(t));
  return [1, 3, 5].map((start) => {
    const channel = (color) => parseInt(color.slice(start, start + 2), 16);
    return channel(heat[i]) + (t - i) * (channel(heat[i + 1]) - channel(heat[i]));
  });
});
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const formatHz = (hz) => (hz >= 1000 ? +(hz / 1000).toFixed(1) + 'k' : Math.round(hz));
let pointer;
let lastColumn = null;
let previousTrace;
let phase = 0;
let spectrumFrequency;

function regionAt(hz) {
  return bands.find((band) => hz >= band.low && hz < band.high) || bands.at(-1);
}

function resetPlot() {
  raster.clearRect(0, 0, 300, 320);
  lastColumn = null;
  previousTrace = null;
  pointer = null;
}

function appendSpectrum(analysis, time, fill = false) {
  const column = Math.floor(time * 30);
  if (!fill && column === lastColumn) return;
  const count = fill ? 300 : lastColumn === null ? 1 : clamp(column - lastColumn, 1, 300);
  lastColumn = column;
  if (count < 300) raster.drawImage(spectrogram, -count, 0);
  // Leave a gap for missed frames instead of inventing history.
  raster.clearRect(300 - count, 0, count, 320);
  const line = raster.createImageData(1, 320);
  const maxHz = Math.min(20000, analysis.rate / 2);
  for (let y = 0; y < 320; y++) {
    const hz = maxHz * (maxHz / 20) ** (-y / 319);
    const bin = Math.min(analysis.db.length - 1, Math.round((hz * analysis.size) / analysis.rate));
    const bottom = Math.round((hz * 0.978 * analysis.size) / analysis.rate);
    let level = -90;
    for (let b = bottom; b <= bin; b++) level = Math.max(level, analysis.db[b]);
    const color = palette[clamp(Math.round(((level + 90) * 255) / 90), 0, 255)];
    line.data.set([...color, 255], y * 4);
  }
  raster.putImageData(line, 299, 0);
  if (count > 1 && (fill || count <= 4))
    raster.drawImage(spectrogram, 299, 0, 1, 320, 300 - count, 0, count, 320);
}

function segment(x, y, x2, y2, color, dash = []) {
  pen.beginPath();
  pen.setLineDash(dash);
  pen.strokeStyle = color;
  pen.lineWidth = 1;
  pen.moveTo(x, y);
  pen.lineTo(x2, y2);
  pen.stroke();
  pen.setLineDash([]);
}

function drawOrbit(a, w, h, animate) {
  const radius = Math.min(w, h) * 0.29;
  if (animate) phase += 0.008 + a.rms * 0.022;
  pen.translate(w / 2, h / 2);
  pen.globalCompositeOperation = 'lighter';
  for (let layer = 0; layer < 52; layer++) {
    pen.beginPath();
    const twist = (layer / 52) * Math.PI * 2;
    for (let i = 0; i <= 480; i++) {
      const angle = (i / 480) * Math.PI * 2;
      const sampleIndex = Math.floor((0.5 + 0.49 * Math.sin(angle + phase)) * 600);
      const signal = a.wave[sampleIndex];
      const ripple = Math.cos(angle * 5 + twist + phase) * (0.08 + 0.17 * a.rms);
      const r = radius * (1 + ripple + 0.18 * Math.sin(twist + angle * 3 - phase) + 0.2 * signal);
      pen.lineTo(r * Math.cos(angle), r * Math.sin(angle));
    }
    pen.strokeStyle = 'hsla(' + (174 + layer * 2.6) + ',95%,65%,.26)';
    pen.lineWidth = 1;
    pen.stroke();
  }
}

function plot(a, samples, options) {
  const { mode, duration, labels, trigger, glow, animate, zoom } = options;
  const w = graph.clientWidth;
  const h = graph.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(2, window.devicePixelRatio);
  if (graph.width !== Math.round(w * scale) || graph.height !== Math.round(h * scale)) {
    graph.width = Math.round(w * scale);
    graph.height = Math.round(h * scale);
    previousTrace = null;
  }
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  pen.clearRect(0, 0, w, h);
  const probe = document.querySelector('#probe');
  probe.hidden = true;
  if (mode === 'orbit') {
    pen.save();
    drawOrbit(a, w, h, animate);
    pen.restore();
    return;
  }
  const mobile = w < 640;
  const left = mobile ? 41 : 62;
  const right = w - (mobile ? 23 : 38);
  const top = labels && mode === 'wave' ? 41 : 25;
  const bottom = h - 44;
  const width = right - left;
  const height = bottom - top;
  const mid = (top + bottom) / 2;
  const maxHz = Math.min(20000, a.rate / 2);
  const logX = (hz) => Math.log(hz / 20) / Math.log(maxHz / 20);
  const fromLog = (fraction) => 20 * (maxHz / 20) ** fraction;
  const isHistory = mode === 'history';
  const isWave = mode === 'wave';
  if (mode === 'spectrum' && options.regions) {
    spectrumFrequency = (x, y) => {
      if (x < left || x > right || y < top - 6 || y > bottom) return null;
      return fromLog((x - left) / width);
    };
    pen.save();
    for (const band of bands) {
      if (band.low >= maxHz) break;
      const x = left + width * logX(band.low);
      const end = left + width * logX(Math.min(maxHz, band.high));
      const active = options.selectedBand === band;
      pen.fillStyle = band.color;
      pen.globalAlpha = active ? 0.18 : 0.045;
      pen.fillRect(x, top, end - x, height);
      pen.globalAlpha = active || !options.selectedBand ? 1 : 0.5;
      pen.fillRect(x, top - 5, end - x - 1, active ? 5 : 3);
    }
    pen.restore();
  }
  const grid = '#a6b7d51f';
  const gradient = pen.createLinearGradient(left, 0, right, 0);
  ['#4af4d0', '#52dfff', '#898aff', '#c589ff', '#ff88ce'].forEach((color, i) =>
    gradient.addColorStop(i / 4, color),
  );
  pen.font = (mobile ? '10' : '12') + 'px Consolas, monospace';
  pen.textBaseline = 'middle';
  pen.fillStyle = '#929dad';
  if (isHistory) pen.drawImage(spectrogram, left, top, width, height);
  pen.textAlign = 'right';
  const ticks = isHistory
    ? [20, 100, 500, 2000, 10000, maxHz]
    : isWave
      ? [-1, -0.5, 0, 0.5, 1]
      : [-100, -80, -60, -40, -20, 0];
  for (const tick of ticks) {
    const y = bottom - height * (isHistory ? logX(tick) : isWave ? (tick + 1) / 2 : 1 + tick / 100);
    segment(left, y, right, y, isWave && !tick ? '#8695ad66' : grid);
    const label = isWave && tick ? (tick / zoom).toFixed(zoom === 1 ? 1 : 2) : tick;
    pen.fillText(isHistory ? formatHz(tick) : label, left - 10, y);
  }
  pen.textAlign = 'center';
  const divisions = mobile ? 5 : 10;
  const xTicks =
    mode === 'spectrum'
      ? mobile
        ? [20, 100, 500, 2000, 10000]
        : [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, maxHz]
      : Array.from({ length: divisions + 1 }, (_, i) => i / divisions);
  for (const tick of xTicks) {
    const x = left + width * (mode === 'spectrum' ? logX(tick) : tick);
    segment(x, top, x, bottom, grid);
    let label = formatHz(tick) + ' Hz';
    if (isWave) label = +(tick * duration).toFixed(2) + ' ms';
    if (isHistory) label = tick === 1 ? 'Now' : Math.round(tick * 10 - 10) + ' s';
    pen.fillText(label, x, bottom + 22);
  }
  const len = Math.round((duration * a.rate) / 1000);
  let start = samples.length - len - 1;
  if (trigger && isWave && a.hz) {
    const limit = Math.max(0, start - Math.ceil((1.2 * a.rate) / a.hz));
    let slope = 0;
    for (let i = start; i > limit; i--) {
      if (samples[i - 1] <= 0 && samples[i] > 0) {
        const rise = samples[i] - samples[i - 1];
        if (rise > slope * 1.05) {
          start = i;
          slope = rise;
        }
      }
    }
  }
  const waveAt = (fraction) => samples[start + Math.round(fraction * len)];
  const binAt = (fraction) => clamp(Math.round((fromLog(fraction) * a.size) / a.rate), 1, a.db.length - 1);
  if (!isHistory) {
    pen.save();
    pen.beginPath();
    pen.rect(left, top - 2, width, height + 4);
    pen.clip();
    const path = new Path2D();
    const steps = isWave ? len : Math.ceil(width);
    let bin = binAt(0);
    for (let i = 0; i <= steps; i++) {
      const fraction = i / steps;
      let y;
      if (isWave) y = mid - ((waveAt(fraction) * height) / 2) * zoom;
      else {
        const next = binAt(fraction);
        let level = a.db[next];
        while (bin < next) level = Math.max(level, a.db[bin++]);
        y = top - (clamp(level, -100, 0) / 100) * height;
      }
      path.lineTo(left + width * fraction, y);
    }
    const area = new Path2D(path);
    area.lineTo(right, isWave ? mid : bottom);
    area.lineTo(left, isWave ? mid : bottom);
    pen.fillStyle = gradient;
    pen.globalAlpha = isWave ? 0.09 : 0.24;
    pen.fill(area);
    pen.strokeStyle = gradient;
    pen.lineJoin = 'round';
    if (glow) {
      if (previousTrace) {
        pen.globalAlpha = 0.17;
        pen.lineWidth = 1.4;
        pen.stroke(previousTrace);
      }
      for (const thickness of [36, 26, 20, 14, 10, 7, 5, 4]) {
        pen.lineWidth = thickness;
        pen.globalAlpha = 0.15 / Math.sqrt(thickness);
        pen.stroke(path);
      }
    }
    previousTrace = path;
    pen.globalAlpha = 1;
    pen.lineWidth = mobile ? 2 : 2.6;
    pen.stroke(path);
    pen.restore();
    if (labels && isWave && a.hz) {
      const period = 1000 / a.hz;
      const interval = (width * period) / duration;
      if (interval < width * 0.94 && interval > 40) {
        let x = left + (width - interval) / 2;
        // Anchor the bracket to a visible crest of the reference tone.
        if (options.tone && interval < width * 0.48) {
          const first = Math.round((0.5 - interval / width) * len);
          let peak = first;
          for (let i = first; i < len / 2; i++) {
            if (samples[start + i] > samples[start + peak]) peak = i;
          }
          x = left + (peak / len) * width;
        }
        const end = x + interval;
        const color = '#b9c1d6';
        for (const edge of [x, end]) {
          segment(edge, top - 9, edge, mid, '#adbde466', [3, 4]);
          segment(edge, top - 15, edge, top - 4, color);
        }
        const text = (mobile ? '' : '1 cycle · ') + period.toFixed(2) + ' ms';
        const gap = pen.measureText(text).width / 2 + 8;
        const center = clamp((x + end) / 2, left + gap, right - gap);
        const lineY = top - 10;
        if (interval > 2 * gap) {
          segment(x, lineY, center - gap, lineY, color);
          segment(center + gap, lineY, end, lineY, color);
        } else segment(x, lineY, end, lineY, color);
        pen.fillStyle = '#d4dbf1';
        pen.fillText(text, center, interval > 2 * gap ? lineY : lineY - 15);
      }
      if (
        options.tone &&
        !mobile &&
        interval > 128 &&
        interval < width * 0.45 &&
        a.peak > 0.28 &&
        zoom === 1
      ) {
        let peak = 0;
        for (let i = 1; i < (len * interval) / width; i++) {
          if (samples[start + i] > samples[start + peak]) peak = i;
        }
        const x = left + (width * peak) / len;
        const y = mid - (samples[start + peak] * height) / 2;
        const color = '#87edd9';
        segment(x, y, x, mid, color, [3, 4]);
        segment(x - 5, mid, x + 5, mid, color);
        pen.fillStyle = color;
        pen.textAlign = 'center';
        const labelY = (mid + y) / 2;
        pen.fillStyle = '#112327';
        pen.fillRect(x - 18, labelY - 9, 36, 18);
        pen.fillStyle = color;
        pen.fillText(Math.round(samples[start + peak] * 100) + '%', x, labelY);
      }
    }
  }
  if (!pointer || pointer.x < left || pointer.x > right || pointer.y < top || pointer.y > bottom) return;
  const fraction = (pointer.x - left) / width;
  segment(pointer.x, top, pointer.x, bottom, '#ffffff80', [4, 4]);
  let reading;
  if (isWave) reading = (fraction * duration).toFixed(2) + ' ms · ' + waveAt(fraction).toFixed(3);
  else if (isHistory)
    reading =
      ((fraction - 1) * 10).toFixed(2) + ' s · ' + Math.round(fromLog((bottom - pointer.y) / height)) + ' Hz';
  else
    reading =
      Math.round((binAt(fraction) * a.rate) / a.size) + ' Hz · ' + a.db[binAt(fraction)].toFixed(1) + ' dBFS';
  if (mode === 'spectrum' && options.regions) reading += ' · ' + regionAt(fromLog(fraction)).name;
  probe.textContent = reading;
  probe.hidden = false;
  probe.style.left = clamp(pointer.x + 10, 0, w - probe.offsetWidth - 6) + 'px';
  probe.style.top = pointer.y + 5 + 'px';
}
