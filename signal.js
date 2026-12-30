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
