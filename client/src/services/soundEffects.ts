// Synthesized sound effects using the standard Web Audio API
// Runs 100% offline with zero dependencies or external audio asset downloads

class SoundEffectsService {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  // Play a single harmonic tone
  private playTone(freq: number, startTime: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.15) {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      // Envelope: quick attack, smooth exponential decay
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    } catch (_) {}
  }

  /**
   * Satisfying XP Gain Sound: Melodic rising bell sequence
   */
  public playXpGain() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      this.playTone(freq, now + idx * 0.07, 0.25, 'triangle', 0.18);
    });
  }

  /**
   * Concept Mastered Fanfare: Glorious celebratory chord
   */
  public playMasteryFanfare() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Play warm arpeggio into rich chord
    const arpeggio = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
    arpeggio.forEach((freq, idx) => {
      this.playTone(freq, now + idx * 0.06, 0.45, 'triangle', 0.2);
    });
    // Add shimmering high bell chord
    setTimeout(() => {
      const chordNow = ctx.currentTime;
      [1046.50, 1318.51, 1567.98].forEach((freq) => {
        this.playTone(freq, chordNow, 0.8, 'sine', 0.15);
      });
    }, 400);
  }

  /**
   * Level Up Sound: Epic video-game triumphant chime
   */
  public playLevelUp() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51]; // A major triumphant
    notes.forEach((freq, idx) => {
      this.playTone(freq, now + idx * 0.08, 0.4, 'triangle', 0.22);
    });
  }

  /**
   * Correct Answer Chime
   */
  public playCorrect() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(659.25, now, 0.15, 'triangle', 0.15); // E5
    this.playTone(987.77, now + 0.08, 0.25, 'sine', 0.18); // B5
  }

  /**
   * Doubt Solved Chime: Spark of clarity
   */
  public playDoubtSolved() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(587.33, now, 0.18, 'sine', 0.16); // D5
    this.playTone(880.00, now + 0.1, 0.3, 'triangle', 0.18); // A5
  }
}

export const sounds = new SoundEffectsService();
