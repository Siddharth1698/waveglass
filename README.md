# Waveglass

**[Try Waveglass in your browser →](https://siddharth1698.github.io/waveglass/)**

Explore audio in real time with an annotated oscilloscope, a logarithmic spectrum, a scrolling spectrogram and a sound-reactive Orbit animation.

Play a file, use your microphone, share a tab’s audio or experiment with a built-in test tone. Record a take to replay or download it.

![Waveglass showing a sine wave changing from 220 Hz to 440 Hz and back in a fixed 20 ms window](media/pitch.gif)

**What changes when the pitch goes up?** At 220 Hz, one cycle takes 4.55 ms. At 440 Hz, it takes 2.27 ms. Twice as many cycles fit on the screen while the peaks stay the same height.

## Learn mode in v1.1

Select **Learn** and choose a lesson. Start with **Test tone** to compare examples in silence, then press Play to hear the difference.

- **Pitch** — Switch between A3 and A4. Watch the spacing between peaks as the note rises an octave.
- **Amplitude** — Compare 30% and 80% peak levels at the same pitch.
- **Harmonics** — Switch between a sine wave and a richer tone. Look for extra peaks in the spectrum.
- **Regions** — Select one of seven colored bands from sub-bass to highs. Each band explains what you might hear there.

Try **Microphone** and hum a steady note. Select the note above the graph to explore tuning, or select any signal metric to try a silent slider experiment. These examples work while a track plays or a recording runs.

## Video demos

Both clips run for 12 seconds and include captions and test tones.

- **[Pitch and amplitude (MP4)](media/tone.mp4?raw=true)** — Hear the tone rise an octave, then watch the peaks shrink as the sound gets quieter at a steady pitch.
- **[A frequency sweep in three views (MP4)](media/sweep.mp4?raw=true)** — Follow the peaks in Spectrum, trace their paths in Spectrogram, then see the same sound animate Orbit.

## Reading a sound

The screenshots below show the same instant in a frequency sweep. Select either image for a closer look.

| Spectrum | Spectrogram |
| --- | --- |
| [![Spectrum with a tall fundamental peak and a series of smaller harmonics](media/spectrum.png)](media/spectrum.png) | [![Spectrogram showing the fundamental and harmonics rising and falling together over ten seconds](media/spectrogram.png)](media/spectrogram.png) |
| Each peak shows a frequency present at that instant. The tallest peak is the strongest. | Each band traces a frequency over time. Brighter colors show stronger signals. |

<details>
<summary>See the annotated waveform and all five signal measurements</summary>

![Waveglass measuring a 220 Hz harmonic tone at 80% peak amplitude, with one cycle marked above the waveform](media/waveform.png)

</details>

## Run locally

Open `index.html` in a modern browser. For microphone or tab capture, use localhost or an HTTPS host. With Python installed, run this command in the repository and visit [localhost:8080](http://localhost:8080).

```sh
python -m http.server 8080 --bind 127.0.0.1
```

The site runs entirely in the browser. All assets are local. Audio files, microphone samples and recordings stay on the device.

## Try it

1. Choose **Sine**, press Play and change the frequency from 220 to 440 Hz. Watch the period fall from 4.55 to 2.27 ms. Adjust amplitude separately from listening volume.
2. Open or drop an audio file, select **Microphone**, or choose **Share audio** and include audio in the browser picker. Desktop Chrome and Edge support tab sharing. System audio availability depends on your browser and operating system.
3. **Record** captures the current source before the playback volume control. Stop the recording to replay or download it. Save takes before leaving or reloading. The browser selects the audio format. Shared video is discarded. Live inputs are monitored visually to avoid speaker feedback.
4. Use **Freeze** to hold a reading while sound continues. Point at a chart to inspect it. Select a metric to see its definition. In settings, increase waveform zoom for quiet signals or adjust the analysis window.

## Reading the measurements

- The waveform plots digital amplitude over a selectable time window. Rising-edge alignment stabilizes periodic signals. Turn it off to see the newest samples directly.
- Peak amplitude and RMS level use the current analysis window of the mono mix. The RMS reference is a constant full-scale signal. A full-scale sine reads about −3.01 dBFS.
- The spectrum uses a Hann-windowed FFT with 4,096 to 16,384 samples. The frequency readout interpolates the strongest peak between bins. It can follow a harmonic or an instrument in a mix. Quiet signals below the detection threshold show a dash.
- The note readout checks how closely the waveform repeats at the strongest frequency and its subharmonics. It estimates one pitch at a time using equal temperament with A4 at 440 Hz. “In tune” means within five cents of the nearest note. Chords, noisy audio and fast pitch changes can give unreliable readings or “No clear note”.
- Period and wavelength describe that one component. Period in ms is 1,000 divided by frequency in Hz. Wavelength in meters is speed of sound divided by frequency. The default speed is 343 m/s for room-temperature air.
- The spectrogram shows the last ten seconds with logarithmic frequency on the vertical axis and color indicating spectral magnitude. The test-tone preview illustrates a steady signal. Live history starts at playback.

## Implementation

`app.js` handles Web Audio, input lifecycles and recording. `signal.js` generates test waves and calculates the FFT, levels and pitch. `plots.js` renders the Canvas views. `learn.js` provides the lessons, frequency regions and interactive explanations. The browser needs no build tools or external services.

Inter and Lucide license notices are in [THIRD_PARTY.txt](THIRD_PARTY.txt).
