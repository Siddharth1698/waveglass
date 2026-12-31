// Approximate mixing ranges. The same boundaries drive the plot and its controls.
const bands = [
  {
    name: 'Sub-bass',
    low: 20,
    high: 60,
    color: '#63efd0',
    hint: 'Deep rumble and the lowest part of a kick drum. Small speakers often miss this range.',
  },
  {
    name: 'Bass',
    low: 60,
    high: 250,
    color: '#59cff8',
    hint: 'Listen for the weight of the kick and the body of a bass line.',
  },
  {
    name: 'Low mids',
    low: 250,
    high: 500,
    color: '#89a6ff',
    hint: 'This range can add warmth to voices and guitars. Too much can make a mix sound muddy.',
  },
  {
    name: 'Mids',
    low: 500,
    high: 2000,
    color: '#b39bff',
    hint: 'Much of the recognizable tone of voices, piano and guitar sits here.',
  },
  {
    name: 'Upper mids',
    low: 2000,
    high: 4000,
    color: '#ee93db',
    hint: 'Listen for clear consonants and the attack of a guitar pick. Strong peaks can sound harsh.',
  },
  {
    name: 'Presence',
    low: 4000,
    high: 6000,
    color: '#ffa790',
    hint: 'This range can bring a vocal forward and give a snare its sharp crack.',
  },
  {
    name: 'Highs',
    low: 6000,
    high: 20000,
    color: '#f6ce78',
    hint: 'Listen for cymbal shimmer, breath and the hiss of an “s” sound.',
  },
];

const lessons = {
  pitch: {
    view: 'wave',
    prompt:
      'Switch between A3 and A4. At 440 Hz, the wave repeats twice as fast and the note sounds one octave higher.',
    live: 'Try one steady note. As the pitch rises, the cycles get closer together. Select the note above the graph to explore tuning.',
    choices: [
      ['A3 · 220 Hz', 220, 65, 'sine'],
      ['A4 · 440 Hz', 440, 65, 'sine'],
    ],
  },
  amplitude: {
    view: 'wave',
    prompt:
      'Compare the two heights. The taller wave sounds louder at the same speaker volume. Both examples use A3.',
    live: 'Watch the peaks grow during louder passages. Freeze a moment and select Amplitude to try different heights.',
    choices: [
      ['30% peak', 220, 30, 'sine'],
      ['80% peak', 220, 80, 'sine'],
    ],
  },
  harmonics: {
    view: 'spectrum',
    prompt:
      'Switch from Pure sine to Harmonic. The extra peaks at multiples of 220 Hz change the sound while the note stays the same.',
    live: 'Look for peaks at two, three or four times a low note’s frequency. These harmonics help distinguish voices and instruments.',
    choices: [
      ['Pure sine', 220, 65, 'sine'],
      ['Harmonic', 220, 65, 'rich'],
    ],
  },
  regions: {
    view: 'spectrum',
    prompt:
      'Select a colored region to see its range and what to listen for. Try a song and watch where the peaks gather.',
  },
};

let topic = 'pitch';
let selectedBand = null;
let pitch = 0;
let lastPitchTime = -Infinity;

function updateNote() {
  const time = performance.now();
  if (running && time - lastPitchTime < 85 && analysis.rms >= 0.001) return;
  lastPitchTime = time;
  pitch = detectPitch(samples, analysis);
  const note = pitch ? nearestNote(pitch) : null;
  $('noteName').textContent = note ? note.name : 'No clear note';
  $('tuning').textContent = !note ? '' : Math.abs(note.cents) <= 5 ? 'In tune' : signedCents(note.cents);
  $('note').title = note
    ? 'Estimated pitch ' + pitch.toFixed(1) + ' Hz · Explore tuning'
    : 'Try one steady note';
}

function signedCents(cents) {
  return (cents > 0 ? '+' : '') + cents + ' cents';
}

function showRegion(band) {
  selectedBand = band;
  bands.forEach((item, i) => $('bandButtons').children[i].setAttribute('aria-pressed', item === band));
  const range = band.low.toLocaleString('en-US') + '–' + band.high.toLocaleString('en-US') + ' Hz';
  $('bandInfo').innerHTML = '<b>' + band.name + ' · ' + range + '</b> ' + band.hint;
  $('bandInfo').style.setProperty('--accent', band.color);
  draw();
}

function updateRegions() {
  $('regions').parentElement.hidden = mode !== 'spectrum';
  $('bands').hidden = mode !== 'spectrum' || !$('regions').checked;
}

function updateLesson() {
  if ($('lesson').hidden) return;
  const lesson = lessons[topic];
  const practice = source === 'tone' && !recorder;
  for (const item of document.querySelectorAll('[data-lesson]')) {
    item.setAttribute('aria-pressed', item.dataset.lesson === topic);
  }
  const matchingView = mode === lesson.view && (topic !== 'regions' || $('regions').checked);
  const controls = $('examples');
  controls.replaceChildren();
  $('instruction').textContent = practice ? lesson.prompt : lesson.live || lesson.prompt;
  if (!matchingView) {
    const back = document.createElement('button');
    back.textContent = lesson.view === 'wave' ? 'Show waveform' : 'Show spectrum';
    back.onclick = () => openLesson(topic);
    controls.append(back);
  } else if (practice && lesson.choices) {
    if (!running) $('instruction').textContent += ' Press Play to listen.';
    for (const [i, [label, hz, amplitude, shape]] of lesson.choices.entries()) {
      const choice = document.createElement('button');
      choice.textContent = label;
      choice.onclick = () => {
        $('shape').value = shape;
        $('freq').value = hz;
        $('amp').value = amplitude;
        slider($('freq'));
        slider($('amp'));
        $('span').value = '20 ms';
        $('labels').checked = true;
        previousTrace = null;
        if (frozen) {
          frozen = false;
          updateUI();
          $('examples').children[i].focus({ preventScroll: true });
        }
        setTone();
      };
      controls.append(choice);
    }
    markExample();
  }
  controls.hidden = !controls.childElementCount;
}

function markExample() {
  if ($('lesson').hidden || source !== 'tone' || recorder || mode !== lessons[topic].view) return;
  lessons[topic].choices?.forEach(([, hz, amplitude, shape], i) => {
    const matches = +$('freq').value === hz && +$('amp').value === amplitude && $('shape').value === shape;
    $('examples').children[i]?.setAttribute('aria-pressed', !frozen && matches);
  });
}

function openLesson(name) {
  topic = name;
  $('lesson').hidden = false;
  $('learn').setAttribute('aria-expanded', true);
  if (name === 'regions') $('regions').checked = true;
  document.querySelector('[data-mode="' + lessons[name].view + '"]').click();
}

function closeLesson() {
  $('lesson').hidden = true;
  $('learn').setAttribute('aria-expanded', false);
  $('learn').focus({ preventScroll: true });
}

// A silent sandbox for experimenting without disturbing a track or recording.
function addExperiment(metric) {
  const amplitude = metric === 'Amplitude' || metric === 'RMS level';
  const tuning = metric === 'Note';
  const demo = document.createElement('section');
  demo.className = 'experiment';
  demo.innerHTML =
    '<label>' +
    (amplitude ? 'Peak amplitude' : 'Frequency') +
    ' · silent example' +
    '<output id="demoValue"></output><input type="range" id="demoSlider"></label>' +
    '<canvas width="780" height="128" aria-hidden="true"></canvas><p id="demoResult" aria-live="polite"></p>';
  $('dialog').querySelector('article').append(demo);
  const input = $('demoSlider');
  input.min = amplitude ? 0 : tuning ? 420 : 110;
  input.max = amplitude ? 100 : tuning ? 460 : 880;
  input.value = amplitude ? 80 : tuning ? 440 : 220;
  const canvas = demo.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  input.oninput = () => {
    slider(input);
    const hz = amplitude ? 220 : +input.value;
    const peak = amplitude ? input.value / 100 : 0.8;
    $('demoValue').textContent = input.value + (amplitude ? '%' : ' Hz');
    const note = nearestNote(hz);
    const level = peak ? (20 * Math.log10(peak / Math.SQRT2)).toFixed(1) : '−∞';
    const results = {
      Frequency: (hz * 0.02).toFixed(2) + ' cycles in 20 ms. The nearest note is ' + note.name + '.',
      Amplitude: 'At ' + input.value + '% the peak is ' + peak.toFixed(2) + ' on a scale of 0 to 1.',
      Wavelength:
        settings.speed + ' m/s ÷ ' + hz + ' Hz ≈ ' + (settings.speed / hz).toFixed(3) + ' m per cycle.',
      Period: '1,000 ÷ ' + hz + ' Hz ≈ ' + (1000 / hz).toFixed(2) + ' ms per cycle.',
      'RMS level':
        'This sine wave measures ' + level + ' dBFS RMS. Halving its height lowers the level by about 6 dB.',
      Note: note.name + ' · ' + signedCents(note.cents) + ' from ' + note.target.toFixed(2) + ' Hz.',
    };
    $('demoResult').textContent = results[metric];
    ctx.clearRect(0, 0, 780, 128);
    ctx.fillStyle = '#3b4957';
    ctx.fillRect(0, 63, 780, 2);
    ctx.beginPath();
    for (let x = 0; x <= 780; x++)
      ctx.lineTo(x, 64 - peak * 60 * Math.sin((2 * Math.PI * hz * 0.02 * x) / 780));
    ctx.strokeStyle = '#64efd0';
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  input.oninput();
}

function initLearning() {
  $('learn').onclick = () => ($('lesson').hidden ? openLesson(topic) : closeLesson());
  $('closeLesson').onclick = closeLesson;
  for (const button of document.querySelectorAll('[data-lesson]')) {
    button.onclick = () => openLesson(button.dataset.lesson);
  }
  for (const band of bands) {
    const button = document.createElement('button');
    button.textContent = band.name;
    button.setAttribute('aria-pressed', false);
    button.style.setProperty('--accent', band.color);
    button.onclick = () => showRegion(band);
    $('bandButtons').append(button);
  }
  $('bandInfo').textContent = 'Select a region to explore its sound.';
  $('regions').onchange = () => {
    updateRegions();
    updateLesson();
    draw();
  };
  graph.onclick = (event) => {
    if ($('bands').hidden) return;
    const hz = spectrumFrequency(event.offsetX, event.offsetY);
    if (hz) showRegion(regionAt(hz));
  };
  $('note').onclick = () => {
    const note = pitch && nearestNote(pitch);
    const description = note
      ? note.name + ' · ' + pitch.toFixed(1) + ' Hz · ' + signedCents(note.cents)
      : 'Try singing one steady vowel or playing a single note.';
    show(
      '<h2>Musical pitch</h2><b>' +
        description +
        '</b>' +
        '<p>The letter names the note and the number tells you its octave. A3 is 220 Hz and A4 is 440 Hz. The loudest peak can be a harmonic above the note you hear.</p>' +
        '<p>One semitone contains 100 cents. A minus sign means flat and a plus sign means sharp. Within 5 cents, the readout says “In tune”. Chords and noise can make pitch uncertain.</p>',
    );
    addExperiment('Note');
  };
}
