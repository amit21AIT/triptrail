/**
 * Web Audio API synthesized realistic paper turn / flip sound.
 * Zero external audio files required, runs 100% locally and instantaneously.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Plays a realistic, crisp paper page-turn rustle sound.
 */
export function playPageTurnSound(volume = 0.28): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const duration = 0.22;
    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    // Generate filtered pink/white noise with smooth attack and decay
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Low pass filter smoothing
      lastOut = (lastOut + 0.04 * white) / 1.04;
      
      const t = i / bufferSize;
      // Quick attack (first 15%), gentle exponential decay (last 85%)
      const envelope = t < 0.15 
        ? Math.sin((t / 0.15) * (Math.PI / 2)) 
        : Math.pow(1 - (t - 0.15) / 0.85, 2.2);
      
      data[i] = (lastOut * 0.7 + white * 0.3) * envelope;
    }

    const noiseNode = ctx.createBufferSource();
    noiseNode.buffer = buffer;

    // Bandpass filter centered around 1800Hz for crisp paper sound
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + duration);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    // Gain node for volume control
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noiseNode.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    noiseNode.start();
  } catch {
    // Audio playback error gracefully ignored
  }
}
