// The preview and Web Audio oscillator share a normalized Fourier series.
function coefficients(shape, frequency, rate) {
  const count = Math.min(80, Math.floor((rate / 2 - 1) / frequency));
  const series = new Float32Array(count + 1);
  for (let n = 1; n <= count; n++) {
    if (shape === 'rich') series[n] = [0, 1, 0.26, -0.19, 0.09, 0.08][n] || 0;
    if (shape === 'sine') series[n] = Number(n === 1);
    if (shape === 'triangle' && n % 2) series[n] = Math.sin((n * Math.PI) / 2) / (n * n);
    if (shape === 'square' && n % 2) series[n] = 1 / n;
    if (shape === 'saw') series[n] = 1 / n;
  }
  let max = 0;
  for (let i = 0; i < 2048; i++) max = Math.max(max, Math.abs(sample(series, i / 2048)));
  return series.map((v) => v / max);
}

function sample(series, cycles) {
  let value = 0;
  for (let n = 1; n < series.length; n++) {
    if (series[n]) value += series[n] * Math.sin(2 * Math.PI * n * cycles);
  }
  return value;
}

const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

function nearestNote(hz) {
  const position = 69 + 12 * Math.log2(hz / 440);
  const midi = Math.round(position);
  return {
    name: noteNames[midi % 12] + (Math.floor(midi / 12) - 1),
    target: 440 * 2 ** ((midi - 69) / 12),
    cents: Math.round(100 * (position - midi)),
  };
}

// Test whether the waveform repeats at the strongest peak or a lower fundamental.
// Checking a few candidate periods keeps this inexpensive even on a phone.
function detectPitch(samples, analysis) {
  const { rate, size, hz, db, rms } = analysis;
  if (rms < 0.001 || hz < 34) return 0;
  const end = samples.length;
  const start = end - Math.round(rate * 0.055);
  const stride = Math.max(1, Math.floor(rate / 16000));
  function similarity(lag) {
    let cross = 0;
    let energy = 0;
    for (let i = start; i < end; i += stride) {
      const a = samples[i];
      const b = samples[i - lag];
      cross += a * b;
      energy += a * a + b * b;
    }
    return energy ? (2 * cross) / energy : 0;
  }
  const strongest = db[Math.round((hz * size) / rate)];
  let best = 0;
  let confidence = 0.86;
  for (let harmonic = 1; harmonic <= 8; harmonic++) {
    const candidate = hz / harmonic;
    if (candidate < 34) break;
    if (candidate > 2050) continue;
    if (db[Math.round((candidate * size) / rate)] < strongest - 30) continue;
    const period = rate / candidate;
    let lag = Math.round(period);
    let score = similarity(lag);
    // Refine the FFT estimate, then interpolate between adjacent samples.
    // A low bass note can be only one or two FFT bins from zero.
    const uncertainty = Math.min(0.2, Math.max(0.012, rate / (size * hz * 5)));
    for (let step = Math.max(1, Math.round(period * uncertainty)); step; step = Math.floor(step / 2)) {
      const left = similarity(lag - step);
      const right = similarity(lag + step);
      if (Math.max(left, right) > score) {
        lag += left > right ? -step : step;
        score = Math.max(left, right);
      }
    }
    if (score <= confidence) continue;
    const left = similarity(lag - 1);
    const right = similarity(lag + 1);
    const curve = left + right - 2 * score;
    const offset = curve < 0 ? (left - right) / (2 * curve) : 0;
    best = rate / (lag + Math.max(-0.5, Math.min(0.5, offset)));
    // Prefer the shorter period unless a longer one fits appreciably better.
    confidence = score + 0.025;
    if (confidence >= 1) break;
  }
  return best;
}

class Analysis {
  constructor(size, rate) {
    this.size = size;
    this.rate = rate;
    this.wave = new Float32Array(size);
    this.db = new Float32Array(size / 2);
    this.real = new Float64Array(size);
    this.imag = new Float64Array(size);
    this.window = this.real.map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    this.cos = this.db.map((_, i) => Math.cos((-2 * Math.PI * i) / size));
    this.sin = this.db.map((_, i) => Math.sin((-2 * Math.PI * i) / size));
  }

  measure() {
    const { size, rate, real, imag, wave, db } = this;
    let sum = 0;
    this.peak = 0;
    // Bit-reversed input for an in-place radix-2 FFT.
    for (let i = 0, reversed = 0; i < size; i++) {
      const value = wave[i];
      sum += value * value;
      this.peak = Math.max(this.peak, Math.abs(value));
      real[reversed] = value * this.window[i];
      imag[reversed] = 0;
      let bit = size >> 1;
      while (bit && reversed & bit) {
        reversed ^= bit;
        bit >>= 1;
      }
      reversed ^= bit;
    }
    this.rms = Math.sqrt(sum / size);
    for (let width = 2; width <= size; width *= 2) {
      const half = width / 2;
      for (let base = 0; base < size; base += width) {
        for (let j = 0; j < half; j++) {
          const a = base + j;
          const b = a + half;
          const k = (j * size) / width;
          const re = this.cos[k] * real[b] - this.sin[k] * imag[b];
          const im = this.cos[k] * imag[b] + this.sin[k] * real[b];
          real[b] = real[a] - re;
          imag[b] = imag[a] - im;
          real[a] += re;
          imag[a] += im;
        }
      }
    }
    // Compensate for the Hann window and the omitted negative frequencies.
    let best = 0;
    for (let k = 0; k < db.length; k++) {
      const magnitude = (Math.hypot(real[k], imag[k]) * (k ? 4 : 2)) / size;
      db[k] = 20 * Math.log10(Math.max(1e-9, magnitude));
      if ((k * rate) / size >= 18 && (k * rate) / size <= 20000 && (!best || db[k] > db[best])) best = k;
    }
    this.hz = 0;
    if (best && db[best] > -90 && db[best] >= db[best - 1]) {
      const left = db[best - 1];
      const right = db[best + 1] ?? db[best];
      const offset = (0.5 * (left - right)) / (left + right - 2 * db[best]);
      this.hz =
        ((best + (Number.isFinite(offset) ? Math.max(-0.5, Math.min(0.5, offset)) : 0)) * rate) / size;
    }
  }
}
