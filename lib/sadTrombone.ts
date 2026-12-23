/** "Wah wah wah waaah": start (s), length (s) and pitch (Hz) of each note, D4 down to B3. */
const NOTES = [
  { at: 0, len: 0.3, hz: 293.7 },
  { at: 0.36, len: 0.3, hz: 277.2 },
  { at: 0.72, len: 0.3, hz: 261.6 },
  { at: 1.08, len: 1.1, hz: 246.9 },
];
const VOLUME = 0.2;

let ctx: AudioContext | null = null;
let stopLast = () => {};

/** Plays the sad trombone, restarting it if it is still playing. Call from a click: browsers block sound otherwise. */
export function playSadTrombone() {
  ctx ??= new AudioContext();
  void ctx.resume();
  stopLast();

  const out = ctx.createGain();
  out.gain.value = VOLUME;
  out.connect(ctx.destination);
  stopLast = () => out.disconnect();

  const t0 = ctx.currentTime + 0.03;
  NOTES.forEach(({ at, len, hz }, i) => {
    const start = t0 + at;
    const end = start + len;
    const osc = ctx!.createOscillator();
    const mute = ctx!.createBiquadFilter();
    const amp = ctx!.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz * 0.96, start);
    osc.frequency.exponentialRampToValueAtTime(hz, start + 0.06);

    // The mute opening and closing over the bell is the "wah".
    mute.type = "lowpass";
    mute.Q.value = 4;
    mute.frequency.setValueAtTime(350, start);
    mute.frequency.exponentialRampToValueAtTime(1600, start + 0.12);
    mute.frequency.exponentialRampToValueAtTime(450, end);

    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(1, start + 0.04);
    amp.gain.setValueAtTime(1, end - 0.1);
    amp.gain.linearRampToValueAtTime(0, end);

    // The last note wobbles and sags.
    if (i === NOTES.length - 1) {
      const wobble = ctx!.createOscillator();
      const depth = ctx!.createGain();
      wobble.frequency.value = 6;
      depth.gain.value = 7;
      wobble.connect(depth).connect(osc.frequency);
      wobble.start(start);
      wobble.stop(end);
      osc.frequency.setValueAtTime(hz, start + 0.4);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.9, end);
    }

    osc.connect(mute).connect(amp).connect(out);
    osc.start(start);
    osc.stop(end);
  });
}
