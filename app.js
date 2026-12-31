const $ = (id) => document.getElementById(id);
const media = new Audio();
const settings = { size: 8192, speed: 343, zoom: 1, trigger: true, glow: true };
const live = () => source === 'mic' || source === 'share';
const timeText = (seconds) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((x) => String(x).padStart(2, '0')).join(':');
let context, analyser, output, player, tap, node, stream, osc, fileURL;
let source = 'tone';
let mode = 'wave';
let running = false;
let frozen = false;
let request = 0;
let started = 0;
let recordingStart = 0;
let recorder;
let takeNumber = 0;
let rate = 48000;
let analysis = new Analysis(settings.size, rate);
const samples = new Float32Array(32768);
let lastRead = 0;
let animation;

const metrics = [
  [
    'Frequency',
    'activity',
    '#64efd0',
    'Hz',
    'Strongest frequency',
    'Frequency counts oscillations per second. A 220 Hz tone completes 220 cycles in one second. Double the frequency and you hear a pitch one octave higher.',
    'The strongest spectral peak is estimated with a Hann window and interpolation between FFT bins. In a chord or drum hit this may differ from the perceived pitch.',
  ],
  [
    'Amplitude',
    'arrow-up-down',
    '#65c5ff',
    '%',
    'Peak signal height',
    'Amplitude is the height of a wave relative to its center line. Increase the amplitude of the test tone to see taller peaks.',
    'The largest absolute sample in the analysis window is shown as a percentage of digital full scale. A peak near 100% leaves little headroom.',
  ],
  [
    'Wavelength',
    'move-horizontal',
    '#b199ff',
    'm',
    'Distance per cycle',
    'Wavelength is the distance a wave travels during one cycle. Lower frequencies have longer wavelengths when the speed of sound stays the same.',
    'Estimated from the strongest frequency using λ = speed ÷ frequency. Change the assumed speed in Analysis settings.',
  ],
  [
    'Period',
    'timer',
    '#f191cb',
    'ms',
    'Time per cycle',
    'The period is the time one oscillation takes. A cycle runs from one crest to the next crest of a pure tone.',
    'Period in milliseconds = 1,000 ÷ frequency in Hz. The waveform bracket marks one period of the strongest frequency when it fits.',
  ],
  [
    'RMS level',
    'chart-column',
    '#f4b777',
    'dBFS',
    'Effective signal level',
    'Root mean square (RMS) describes the effective level across many samples. A short, sharp hit can have a high peak and a low RMS level.',
    '20 × log₁₀(RMS) relative to a full-scale sample of 1. A full-scale sine is about −3.01 dBFS. Acoustic loudness also depends on your equipment and surroundings.',
  ],
];
metrics.forEach(([name, symbol, color, unit, caption], index) => {
  const button = document.createElement('button');
  button.className = 'metric';
  button.style.setProperty('--accent', color);
  button.innerHTML =
    '<span class="row">' +
    icon(symbol) +
    name +
    icon('info') +
    '</span><strong><span id="m' +
    index +
    '"></span> <small>' +
    unit +
    '</small></strong><p>' +
    caption +
    '</p>';
  button.onclick = () => {
    const cycles = (analysis.hz * parseFloat($('span').value)) / 1000;
    let example = '';
    if (analysis.hz && index === 0)
      example = 'About ' + cycles.toFixed(2) + ' cycles in ' + $('span').value + '.';
    if (analysis.hz && index === 2)
      example =
        settings.speed +
        ' m/s ÷ ' +
        analysis.hz.toFixed(1) +
        ' Hz ≈ ' +
        (settings.speed / analysis.hz).toFixed(3) +
        ' m.';
    show(
      '<h2>' +
        name +
        '</h2><b>' +
        button.querySelector('strong').textContent +
        '</b><p>' +
        metrics[index][5] +
        '</p><p>' +
        metrics[index][6] +
        '</p><b>' +
        example +
        '</b>',
    );
    addExperiment(name);
  };
  $('metrics').append(button);
});

function updateMetrics() {
  const { hz, peak, rms } = analysis;
  const values = [
    hz ? hz.toFixed(1) : '—',
    (peak * 100).toFixed(1),
    hz ? (settings.speed / hz).toFixed(3) : '—',
    hz ? (1000 / hz).toFixed(2) : '—',
    rms ? (20 * Math.log10(rms)).toFixed(1) : '−∞',
  ];
  values.forEach((v, i) => ($('m' + i).textContent = v));
  $('resolution').textContent = +(rate / 1000).toFixed(2) + ' kHz  ·  ' + settings.size + ' FFT';
}

function show(html) {
  $('dialog').querySelector('article').innerHTML = html;
  $('dialog').showModal();
}
$('guide').onclick = () =>
  show(`
  <h2>Explore a sound</h2>
  <p><b>Learn by comparing.</b> Open Learn to switch between examples. Select a note or metric to try a silent experiment. In Spectrum, choose a colored region to learn what to listen for.</p>
  <p><b>Start with a sine wave.</b> Choose Sine and press Play. Move Frequency from 220 to 440 Hz. Count twice as many cycles in the same time. Each cycle is half as long.</p>
  <p><b>Change its height.</b> Raise Amplitude and watch the peaks grow. The speaker slider controls listening volume independently.</p>
  <p><b>Try a song.</b> Open or drop a file, connect your microphone, or share a tab with audio enabled. Live inputs stay out of the speakers to prevent feedback. Record saves the current input for replay or download during this session.</p>
  <p><b>Read the plots.</b> Waveform shows sample height over time. Spectrum shows the strength of each frequency. Spectrogram tracks these frequencies over ten seconds, with brighter colors for stronger signals. Orbit turns sound into motion.</p>
  <p><b>Inspect a moment.</b> Freeze holds the plots and metrics while sound continues. Point at a plot for values or select a metric for its formula. All audio is processed on this device.</p>`);
$('settings').onclick = () => {
  show($('preferences').innerHTML);
  for (const key in settings) {
    if (typeof settings[key] === 'boolean') $(key).checked = settings[key];
    else $(key).value = settings[key];
  }
  $('speed').required = true;
  $('apply').onclick = () => {
    if (!$('speed').reportValidity()) return;
    settings.size = +$('size').value;
    settings.zoom = +$('zoom').value;
    settings.speed = +$('speed').value;
    settings.glow = $('glow').checked;
    settings.trigger = $('trigger').checked;
    analysis = new Analysis(settings.size, rate);
    lastRead = 0;
    resetPlot();
    measure();
    updateAxis();
    $('dialog').close();
    draw();
  };
};

function message(text = '') {
  $('message').textContent = text;
  $('message').hidden = !text;
}
function button(id, symbol, label) {
  $(id).innerHTML = icon(symbol);
  $(id).title = label;
  $(id).setAttribute('aria-label', label);
}
function slider(input) {
  const fraction = (input.value - input.min) / (input.max - input.min);
  input.style.setProperty('--value', fraction * 100 + '%');
}
function updateUI() {
  for (const id of ['tone', 'file', 'mic', 'share']) {
    $(id).setAttribute('aria-pressed', source === id);
    $(id).disabled = !!recorder;
  }
  $('synth').hidden = source !== 'tone';
  $('track').hidden = source === 'tone';
  $('seek').hidden = live();
  $('volumeBox').hidden = live();
  $('play').disabled = !!recorder;
  button(
    'play',
    running ? (live() ? 'square' : 'pause') : 'play',
    running ? (live() ? 'Disconnect' : 'Pause') : 'Play',
  );
  $('status').textContent = frozen ? 'Frozen' : running ? 'Live' : source === 'tone' ? 'Preview' : 'Paused';
  $('status').classList.toggle('live', running && !frozen);
  $('freeze').setAttribute('aria-pressed', frozen);
  $('freeze').innerHTML = icon('snowflake') + (frozen ? 'Unfreeze' : 'Freeze');
  $('freeze').title = frozen ? 'Resume measurements' : 'Hold the current measurements';
  $('record').classList.toggle('active', !!recorder);
  $('record').setAttribute('aria-label', recorder ? 'Stop recording' : 'Record current input');
  $('record').innerHTML = '<i></i>' + (recorder ? 'Stop' : 'Record');
  $('record').disabled = !window.MediaRecorder;
  $('record').title = recorder ? 'Stop recording' : 'Record current input';
  document.querySelectorAll('.take button').forEach((btn) => (btn.disabled = !!recorder));
  updateLesson();
  draw();
}
function measure() {
  analysis.wave.set(samples.subarray(samples.length - analysis.size));
  analysis.measure();
  updateNote();
  appendSpectrum(analysis, context?.currentTime || 0, source === 'tone' && !running);
  updateMetrics();
}
function draw() {
  plot(analysis, samples, {
    ...settings,
    mode,
    tone: source === 'tone',
    duration: parseFloat($('span').value),
    labels: $('labels').checked,
    regions: $('regions').checked,
    selectedBand,
    animate: running && !frozen,
  });
}
function animate(time) {
  if (!running) return;
  if (recorder) {
    const clock = timeText(context.currentTime - recordingStart);
    if ($('record').textContent !== clock) $('record').innerHTML = '<i></i>' + clock;
  }
  if (!frozen && time - lastRead >= 1000 / 50) {
    analyser.getFloatTimeDomainData(samples);
    measure();
    draw();
    lastRead = time;
  }
  if (source === 'file') {
    const duration = Number.isFinite(media.duration) ? media.duration : 0;
    $('seek').hidden = !duration;
    $('elapsed').textContent = timeText(media.currentTime) + (duration ? ' / ' + timeText(duration) : '');
    $('seek').value = duration ? media.currentTime / duration : 0;
    slider($('seek'));
  } else if (live()) $('elapsed').textContent = timeText(context.currentTime - started);
  animation = requestAnimationFrame(animate);
}

function setTone() {
  const frequency = +$('freq').value;
  const amplitude = $('amp').value / 100;
  $('freqText').textContent = frequency + ' Hz';
  $('ampText').textContent = $('amp').value + '%';
  markExample();
  const series = coefficients($('shape').value, frequency, rate);
  if (osc) {
    osc.setPeriodicWave(
      context.createPeriodicWave(new Float32Array(series.length), series, { disableNormalization: true }),
    );
    osc.frequency.value = frequency;
    node.gain.setTargetAtTime(amplitude, context.currentTime, 0.004);
  } else if (!frozen) {
    for (let i = 0; i < samples.length; i++) samples[i] = sample(series, (i * frequency) / rate) * amplitude;
    resetPlot();
    measure();
    draw();
  }
}

function initAudio() {
  if (!context) {
    context = new AudioContext();
    rate = context.sampleRate;
    analysis = new Analysis(settings.size, rate);
    analyser = context.createAnalyser();
    analyser.fftSize = samples.length;
    player = context.createMediaElementSource(media);
    tap = context.createMediaStreamDestination();
    output = context.createGain();
    output.gain.value = $('volume').value / 100;
    output.connect(context.destination);
  }
  return context.resume();
}
function stopTracks(input) {
  input?.getTracks().forEach((track) => track.stop());
}
function disconnect() {
  if (recorder) stopRecording();
  cancelAnimationFrame(animation);
  running = false;
  media.pause();
  if (osc) osc.stop();
  osc = null;
  node?.disconnect();
  node = null;
  stopTracks(stream);
  stream = null;
}
function changeSource(next) {
  disconnect();
  if (source === 'file') {
    media.removeAttribute('src');
    media.load();
    URL.revokeObjectURL(fileURL);
  }
  source = next;
  frozen = false;
  samples.fill(0);
  resetPlot();
  measure();
  message();
}
function start() {
  node.connect(analyser);
  node.connect(tap);
  if (!live()) node.connect(output);
  started = context.currentTime;
  running = true;
  frozen = false;
  lastColumn = null;
  updateUI();
  animation = requestAnimationFrame(animate);
}
async function play() {
  const id = ++request;
  message();
  try {
    await initAudio();
    if (id !== request) return;
    if (source === 'file') {
      node = player;
      await media.play();
      if (id !== request) return;
    } else if (source === 'tone') {
      resetPlot();
      node = context.createGain();
      node.gain.value = 0;
      osc = context.createOscillator();
      osc.connect(node);
      setTone();
      osc.start();
    } else return;
    start();
    return true;
  } catch (error) {
    if (id !== request) return;
    disconnect();
    updateUI();
    message(
      source === 'file'
        ? 'Cannot play this file. Try a WAV or MP3 file.'
        : 'Playback failed. ' + error.message,
    );
  }
}
function pause() {
  ++request;
  if (live()) return selectTone();
  disconnect();
  updateUI();
}
function selectTone() {
  ++request;
  changeSource('tone');
  setTone();
  updateUI();
}
function openFile(file, name = file.name) {
  if (recorder) return;
  changeSource('file');
  fileURL = URL.createObjectURL(file);
  media.src = fileURL;
  $('filename').textContent = name;
  $('elapsed').textContent = '00:00';
  $('seek').value = 0;
  slider($('seek'));
  updateUI();
  play();
}
async function capture(kind) {
  const id = ++request;
  const devices = navigator.mediaDevices;
  const sharing = kind === 'share';
  if (!devices || (sharing && !devices.getDisplayMedia)) {
    return message('Capture requires a supported browser on HTTPS or localhost. Try desktop Chrome or Edge.');
  }
  message();
  let input;
  try {
    const ready = initAudio();
    const permission = sharing
      ? devices.getDisplayMedia({ video: true, audio: true })
      : devices.getUserMedia({
          audio: { autoGainControl: false, noiseSuppression: false, echoCancellation: false },
        });
    input = await permission;
    await ready;
    if (id !== request || recorder) return stopTracks(input);
    if (!input.getAudioTracks().length) {
      stopTracks(input);
      return message('No audio was shared. Choose a tab and enable “Share tab audio”.');
    }
    const sourceNode = context.createMediaStreamSource(input);
    changeSource(kind);
    stream = input;
    node = sourceNode;
    for (const track of input.getTracks())
      track.onended = () => {
        if (stream === input) selectTone();
      };
    $('filename').textContent = sharing ? 'Shared audio' : 'Microphone';
    start();
  } catch (error) {
    stopTracks(input);
    if (id !== request) return;
    message((sharing ? 'Audio sharing' : 'Microphone') + ' could not start. ' + error.message);
  }
}

function stopRecording() {
  if (recorder.state !== 'inactive') recorder.stop();
  recorder = null;
  updateUI();
}
window.addEventListener('pagehide', () => {
  ++request;
  if (live()) selectTone();
  else if (running) pause();
});
$('record').onclick = async () => {
  if (recorder) return stopRecording();
  if (!running && !(await play())) return;
  if (!running || recorder) return;
  try {
    const session = new MediaRecorder(tap.stream);
    const chunks = [];
    session.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    session.onstop = () => {
      if (!chunks.length) return message('Recording contained no audio.');
      const blob = new Blob(chunks, { type: chunks[0].type });
      const extension = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
      const name = 'Waveglass-' + ++takeNumber + '.' + extension;
      const row = document.createElement('div');
      row.className = 'take row';
      row.innerHTML = '<strong>' + name + '</strong><button>Replay</button><a>Download</a>';
      const link = row.querySelector('a');
      link.href = URL.createObjectURL(blob);
      link.download = name;
      row.querySelector('button').disabled = !!recorder;
      row.querySelector('button').onclick = () => openFile(blob, name);
      $('takes').prepend(row);
    };
    session.onerror = () => {
      if (recorder === session) stopRecording();
      message('Recording was interrupted.');
    };
    session.start(1000);
    recorder = session;
    recordingStart = context.currentTime;
    updateUI();
  } catch (error) {
    message('Recording unavailable. ' + error.message);
  }
};

$('tone').onclick = selectTone;
$('mic').onclick = () => capture('mic');
$('share').onclick = () => capture('share');
$('file').onclick = () => $('upload').click();
$('upload').onchange = (event) => {
  if (event.target.files.length) openFile(event.target.files[0]);
  event.target.value = '';
};
window.ondragover = (event) => event.preventDefault();
window.ondrop = (event) => {
  event.preventDefault();
  const file = event.dataTransfer.files[0];
  if (file) openFile(file);
};
$('play').onclick = () => (running ? pause() : play());
media.onended = () => {
  if (source === 'file') pause();
};
$('seek').oninput = () => {
  if (!Number.isFinite(media.duration)) return;
  media.currentTime = media.duration * $('seek').value;
  $('elapsed').textContent = timeText(media.currentTime) + ' / ' + timeText(media.duration);
};
let volume = 15;
$('volume').oninput = () => {
  const level = +$('volume').value;
  if (level) volume = level;
  if (output) output.gain.setTargetAtTime(level / 100, context.currentTime, 0.01);
  button('mute', level ? 'volume-2' : 'volume-x', level ? 'Mute' : 'Unmute');
  slider($('volume'));
};
$('mute').onclick = () => {
  $('volume').value = +$('volume').value ? 0 : volume;
  $('volume').oninput();
};
document.querySelectorAll('input[type=range]').forEach((input) => {
  slider(input);
  input.addEventListener('input', () => slider(input));
});
for (const id of ['freq', 'amp', 'shape']) $(id).oninput = setTone;
$('freeze').onclick = () => {
  frozen = !frozen;
  if (!frozen && !running && source === 'tone') setTone();
  updateUI();
};
$('labels').onchange = draw;
$('span').onchange = () => {
  previousTrace = null;
  draw();
};
function updateAxis() {
  const amplitude = settings.zoom === 1 ? 'Amplitude' : 'Amplitude ×' + settings.zoom;
  $('axis').textContent = {
    wave: amplitude,
    spectrum: 'Level (dBFS)',
    history: 'Frequency (Hz)',
    orbit: 'Audio reactive',
  }[mode];
}
for (const tab of document.querySelectorAll('[data-mode]')) {
  tab.onclick = () => {
    mode = tab.dataset.mode;
    for (const other of document.querySelectorAll('[data-mode]'))
      other.setAttribute('aria-pressed', other === tab);
    updateAxis();
    $('spanBox').hidden = $('labels').parentElement.hidden = mode !== 'wave';
    $('legend').hidden = mode !== 'history';
    updateRegions();
    updateLesson();
    graph.setAttribute('aria-label', tab.textContent + ' · ' + $('axis').textContent);
    previousTrace = null;
    draw();
  };
}
graph.onpointermove = (event) => {
  pointer = { x: event.offsetX, y: event.offsetY };
  draw();
};
graph.onpointerleave = () => {
  pointer = null;
  draw();
};
const scope = $('scope');
function fullscreenButton() {
  const full = document.fullscreenElement || scope.classList.contains('full');
  button('expand', full ? 'minimize' : 'maximize', full ? 'Exit fullscreen' : 'Fullscreen');
}
$('expand').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (scope.requestFullscreen)
    await scope.requestFullscreen().catch(() => scope.classList.toggle('full'));
  else scope.classList.toggle('full');
  fullscreenButton();
};
document.onfullscreenchange = fullscreenButton;
document.onkeydown = (event) => {
  if (event.key === 'Escape') {
    scope.classList.remove('full');
    fullscreenButton();
  }
};
new ResizeObserver(draw).observe(graph);
initLearning();
setTone();
updateUI();
