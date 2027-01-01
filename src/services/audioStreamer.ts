/**
 * AudioStreamer
 * Plays 24kHz raw PCM16 audio chunks returned from Gemini Live API
 * using Web Audio API with smooth sample scheduling, real-time frequency analysis,
 * and instant interruption cutoff.
 */
export class AudioStreamer {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private nextPlayTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private onSpeakingChange?: (isSpeaking: boolean) => void;
  private checkSpeakingInterval: any = null;

  constructor(options?: { onSpeakingChange?: (isSpeaking: boolean) => void }) {
    this.onSpeakingChange = options?.onSpeakingChange;
  }

  public init() {
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      const AudioCtxClass =
        window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioCtxClass({ sampleRate: 24000 });

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;

      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = 1.0;

      this.analyser.connect(this.gainNode);
      this.gainNode.connect(this.audioCtx.destination);
      this.nextPlayTime = this.audioCtx.currentTime;
    }

    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  /**
   * Enqueues a base64-encoded PCM16 chunk (24kHz, 1 channel) for immediate seamless playback.
   */
  public addPCM16Chunk(base64Data: string) {
    if (!this.audioCtx) {
      this.init();
    }
    if (!this.audioCtx || !this.analyser) return;

    try {
      // Decode base64 to binary byte string
      const binaryString = atob(base64Data);
      const byteLength = binaryString.length;
      const bytes = new Uint8Array(byteLength);
      for (let i = 0; i < byteLength; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Convert 16-bit signed PCM to Float32 [-1.0, 1.0]
      const int16Array = new Int16Array(
        bytes.buffer,
        bytes.byteOffset,
        bytes.byteLength / 2
      );
      if (int16Array.length === 0) return;

      const float32Array = new Float32Array(int16Array.length);
      for (let i = 0; i < int16Array.length; i++) {
        float32Array[i] = int16Array[i] / 32768.0;
      }

      // Create Web Audio buffer for this chunk
      const audioBuffer = this.audioCtx.createBuffer(
        1,
        float32Array.length,
        24000
      );
      audioBuffer.copyToChannel(float32Array, 0);

      // Create BufferSourceNode
      const source = this.audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.analyser);

      const currentTime = this.audioCtx.currentTime;
      // Schedule immediately with minimal 4ms jitter buffer for instant playback
      if (this.nextPlayTime < currentTime) {
        this.nextPlayTime = currentTime + 0.004;
      }

      source.start(this.nextPlayTime);
      this.activeSources.push(source);

      // Advance schedule pointer by chunk duration
      this.nextPlayTime += audioBuffer.duration;

      // Clean up finished source
      source.onended = () => {
        const index = this.activeSources.indexOf(source);
        if (index !== -1) {
          this.activeSources.splice(index, 1);
        }
        if (this.activeSources.length === 0) {
          this.onSpeakingChange?.(false);
        }
      };

      this.onSpeakingChange?.(true);
    } catch (err) {
      console.error('[AudioStreamer] Error decoding or scheduling chunk:', err);
    }
  }

  /**
   * Immediately stops all playing and scheduled audio chunks (e.g. on user interruption).
   */
  public stop() {
    for (const source of this.activeSources) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Source may have already ended
      }
    }
    this.activeSources = [];
    if (this.audioCtx) {
      this.nextPlayTime = this.audioCtx.currentTime;
    }
    this.onSpeakingChange?.(false);
  }

  /**
   * Returns real-time frequency data for visualizer (0-255 per bin).
   */
  public getFrequencyData(array: Uint8Array): void {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(array as any);
    }
  }

  /**
   * Returns current overall volume level [0.0 to 1.0].
   */
  public getVolume(): number {
    if (!this.analyser || this.activeSources.length === 0) return 0;
    const buffer = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(buffer as any);
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i];
    }
    const avg = sum / (buffer.length * 255);
    return Math.min(1, avg * 1.8);
  }

  public get isPlaying(): boolean {
    return this.activeSources.length > 0;
  }

  public close() {
    this.stop();
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.checkSpeakingInterval) {
      clearInterval(this.checkSpeakingInterval);
    }
  }
}
