# Waveglass

Explore audio in real time with an annotated oscilloscope, a logarithmic spectrum, a scrolling spectrogram and a sound-reactive Orbit animation.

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
- Period and wavelength describe that one component. Period in ms is 1,000 divided by frequency in Hz. Wavelength in meters is speed of sound divided by frequency. The default speed is 343 m/s for room-temperature air.
- The spectrogram shows the last ten seconds with logarithmic frequency on the vertical axis and color indicating spectral magnitude. The test-tone preview illustrates a steady signal. Live history starts at playback.

## Implementation

`app.js` handles Web Audio, input lifecycles and recording. `signal.js` generates test waves and calculates the FFT and levels. `plots.js` renders the Canvas views. The browser needs no build tools or external services.

Inter and Lucide license notices are in [THIRD_PARTY.txt](THIRD_PARTY.txt).
