/**
 * AudioRecorder
 * Streams microphone input at 16kHz PCM16 little-endian chunks for Gemini Live API
 * and calculates real-time user volume levels for visualizer feedback.
 */
export class AudioRecorder {
  private audioCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private isRecording = false;
  private isMuted = false;
  private onAudioData?: (base64PCM: string) => void;
  private onVolume?: (volume: number) => void;

  constructor(options: {
    onAudioData: (base64PCM: string) => void;
    onVolume?: (volume: number) => void;
  }) {
    this.onAudioData = options.onAudioData;
    this.onVolume = options.onVolume;
  }

  public async start(): Promise<void> {
    if (this.isRecording) return;

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const AudioCtxClass =
        window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioCtxClass({ sampleRate: 16000 });

      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      this.sourceNode = this.audioCtx.createMediaStreamSource(this.mediaStream);
      // Buffer size 1024 samples at 16kHz is ~64ms per chunk (ultra-low latency)
      this.processorNode = this.audioCtx.createScriptProcessor(1024, 1, 1);

      this.processorNode.onaudioprocess = (e: AudioProcessingEvent) => {
        if (!this.isRecording || this.isMuted) return;

        const inputBuffer = e.inputBuffer.getChannelData(0);

        // Fast Root-Mean-Square (RMS) volume level calculation
        let sumSquares = 0;
        const len = inputBuffer.length;
        for (let i = 0; i < len; i++) {
          sumSquares += inputBuffer[i] * inputBuffer[i];
        }
        const rms = Math.sqrt(sumSquares / len);
        const normalizedVol = Math.min(1, rms * 4.5);
        this.onVolume?.(normalizedVol);

        // Convert Float32 to Int16 PCM (little-endian)
        const pcm16 = new Int16Array(len);
        for (let i = 0; i < len; i++) {
          const s = Math.max(-1, Math.min(1, inputBuffer[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }

        // Fast chunked binary string conversion avoiding slow char-by-char concat
        const uint8 = new Uint8Array(pcm16.buffer);
        let binary = '';
        const chunkSz = 4096;
        for (let i = 0; i < uint8.byteLength; i += chunkSz) {
          const sub = uint8.subarray(i, i + chunkSz);
          binary += String.fromCharCode.apply(null, sub as unknown as number[]);
        }
        const base64 = btoa(binary);

        this.onAudioData?.(base64);
      };

      this.sourceNode.connect(this.processorNode);
      this.processorNode.connect(this.audioCtx.destination);
      this.isRecording = true;
    } catch (err: any) {
      console.error('[AudioRecorder] Failed to start microphone recording:', err);
      throw err;
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.mediaStream) {
      this.mediaStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }
  }

  public get muted(): boolean {
    return this.isMuted;
  }

  public get recording(): boolean {
    return this.isRecording;
  }

  public stop(): void {
    this.isRecording = false;

    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode.onaudioprocess = null;
      this.processorNode = null;
    }

    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }

    this.onVolume?.(0);
  }
}
