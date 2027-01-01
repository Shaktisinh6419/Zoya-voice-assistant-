import { AudioRecorder } from './audioRecorder';
import { AudioStreamer } from './audioStreamer';
import { getActiveAuthToken } from '../lib/firebase';

export type SessionState = 'disconnected' | 'connecting' | 'listening' | 'speaking';
export type ThemeMood = 'neon_rose' | 'cyber_cyan' | 'electric_violet' | 'emerald_matrix' | 'solar_gold';

export interface ToolCallEvent {
  id: string;
  name: string;
  args: any;
  timestamp: number;
}

export interface LiveSessionCallbacks {
  onStateChange: (state: SessionState) => void;
  onError: (error: string | null) => void;
  onToolCall: (event: ToolCallEvent) => void;
  onMoodChange: (mood: ThemeMood) => void;
  onEmotion: (emotion: string) => void;
  onUserVolume: (vol: number) => void;
  onAssistantVolume: (vol: number) => void;
}

export class LiveSession {
  private ws: WebSocket | null = null;
  private recorder: AudioRecorder | null = null;
  private streamer: AudioStreamer | null = null;
  private state: SessionState = 'disconnected';
  private callbacks: LiveSessionCallbacks;
  private animFrameId: number | null = null;
  private selectedVoice: string = 'Aoede';

  constructor(callbacks: LiveSessionCallbacks) {
    this.callbacks = callbacks;
  }

  public getState(): SessionState {
    return this.state;
  }

  private setState(newState: SessionState) {
    if (this.state !== newState) {
      this.state = newState;
      this.callbacks.onStateChange(newState);
    }
  }

  public setVoice(voice: string) {
    this.selectedVoice = voice;
    if (this.state !== 'disconnected') {
      // Reconnect with new voice
      this.disconnect();
      this.connect();
    }
  }

  public async connect(): Promise<void> {
    if (this.state === 'connecting' || this.state === 'listening' || this.state === 'speaking') {
      return;
    }

    this.setState('connecting');
    this.callbacks.onError(null);

    try {
      // 1. Initialize AudioStreamer (24kHz Web Audio playback)
      this.streamer = new AudioStreamer({
        onSpeakingChange: (isSpeaking) => {
          if (this.state === 'disconnected') return;
          if (isSpeaking) {
            this.setState('speaking');
          } else {
            // When assistant finishes speaking, return to listening
            if (this.state === 'speaking') {
              this.setState('listening');
            }
          }
        },
      });
      this.streamer.init();

      // 2. Establish WebSocket to /live
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/live`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = async () => {
        console.log('[LiveSession] WebSocket connection established');
        const token = await getActiveAuthToken();
        // Request start with voice and auth token for server-side Pro entitlement check
        this.ws?.send(
          JSON.stringify({
            type: 'start',
            voice: this.selectedVoice,
            ...(token ? { token } : {}),
          })
        );
      };

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === 'ready') {
            console.log('[LiveSession] Session ready from server:', msg);
            this.setState('listening');
          } else if (msg.type === 'audio' && msg.data) {
            this.streamer?.addPCM16Chunk(msg.data);
          } else if (msg.type === 'interrupted') {
            console.log('[LiveSession] Interruption triggered!');
            this.streamer?.stop();
            this.setState('listening');
          } else if (msg.type === 'turnComplete') {
            // Assistant turn complete
            // (Streamer will transition to 'listening' when all queued audio finishes)
          } else if (msg.type === 'toolCall') {
            this.handleToolCall(msg);
          } else if (msg.type === 'error') {
            console.error('[LiveSession] Server error:', msg.message);
            this.callbacks.onError(msg.message);
          } else if (msg.type === 'closed') {
            console.log('[LiveSession] Gemini Live closed');
            this.disconnect();
          }
        } catch (err) {
          console.error('[LiveSession] Failed to parse server message:', err);
        }
      };

      this.ws.onerror = (e) => {
        console.error('[LiveSession] WebSocket error:', e);
        this.callbacks.onError('Connection error to voice server');
      };

      this.ws.onclose = () => {
        console.log('[LiveSession] WebSocket closed');
        this.cleanup();
      };

      // 3. Initialize AudioRecorder (16kHz microphone capture)
      this.recorder = new AudioRecorder({
        onAudioData: (base64PCM) => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'audio', data: base64PCM }));
          }
        },
        onVolume: (vol) => {
          this.callbacks.onUserVolume(vol);

          // Instant local barge-in: If user interrupts while Zoya is speaking, cut audio immediately!
          if (this.state === 'speaking' && vol > 0.16) {
            this.streamer?.stop();
            this.setState('listening');
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              this.ws.send(JSON.stringify({ type: 'interrupt' }));
            }
          }
        },
      });

      await this.recorder.start();

      // Start volume poll loop for assistant
      this.startAssistantVolumeLoop();
    } catch (err: any) {
      console.error('[LiveSession] Connect failed:', err);
      this.callbacks.onError(err.message || 'Microphone access denied or error');
      this.cleanup();
    }
  }

  private handleToolCall(toolMsg: any) {
    const event: ToolCallEvent = {
      id: toolMsg.id,
      name: toolMsg.name,
      args: toolMsg.args || {},
      timestamp: Date.now(),
    };

    this.callbacks.onToolCall(event);

    // Apply client actions
    if (toolMsg.name === 'openWebsite' && toolMsg.args?.url) {
      const url = toolMsg.args.url;
      // Open in new tab or popup
      try {
        window.open(url, '_blank', 'noopener,noreferrer');
      } catch (e) {
        console.warn('Popup blocked, url:', url);
      }
    } else if (toolMsg.name === 'searchWeb' && toolMsg.args?.query) {
      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(toolMsg.args.query)}`;
      try {
        window.open(searchUrl, '_blank', 'noopener,noreferrer');
      } catch (e) {
        console.warn('Search popup blocked:', searchUrl);
      }
    } else if (toolMsg.name === 'changeThemeMood' && toolMsg.args?.mood) {
      this.callbacks.onMoodChange(toolMsg.args.mood as ThemeMood);
    } else if (toolMsg.name === 'expressEmotion' && toolMsg.args?.emotion) {
      this.callbacks.onEmotion(toolMsg.args.emotion);
    }
  }

  private startAssistantVolumeLoop() {
    const checkLoop = () => {
      if (this.streamer && this.state === 'speaking') {
        const vol = this.streamer.getVolume();
        this.callbacks.onAssistantVolume(vol);
      } else {
        this.callbacks.onAssistantVolume(0);
      }
      this.animFrameId = requestAnimationFrame(checkLoop);
    };
    this.animFrameId = requestAnimationFrame(checkLoop);
  }

  public toggleMute(): boolean {
    if (!this.recorder) return false;
    const nextMute = !this.recorder.muted;
    this.recorder.setMute(nextMute);
    return nextMute;
  }

  public isMuted(): boolean {
    return this.recorder?.muted || false;
  }

  public sendTextPrompt(text: string): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'text', text }));
      return true;
    }
    return false;
  }

  public disconnect(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'stop' }));
    }
    this.cleanup();
  }

  private cleanup() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    if (this.recorder) {
      this.recorder.stop();
      this.recorder = null;
    }

    if (this.streamer) {
      this.streamer.close();
      this.streamer = null;
    }

    if (this.ws) {
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }

    this.setState('disconnected');
    this.callbacks.onUserVolume(0);
    this.callbacks.onAssistantVolume(0);
  }
}
