import { Audio } from 'expo-av';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';

interface GeminiRealtimeConfig {
  voice?: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Aoede';
  language?: 'en' | 'sw';
}

export async function speakWithGeminiRealtime(
  text: string,
  config: GeminiRealtimeConfig = {},
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  let soundObject: Audio.Sound | null = null;

  try {
    if (!GEMINI_API_KEY) {
      throw new Error('Gemini API key not configured');
    }


    if (onStart) onStart();

    // Use Gemini 2.0 Flash for text-to-speech via generateContent
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: text
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const audioResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!audioResponse) {
      throw new Error('No audio response from Gemini');
    }

    // Use device TTS to speak the Gemini response
    // (Gemini 2.0's native audio output requires WebSocket for streaming)
    const speechLanguage = config.language === 'en' ? 'en-US' : 'sw-KE';
    
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });


    const Speech = await import('expo-speech');
    await Speech.speak(audioResponse, {
      language: speechLanguage,
      pitch: 1.0,
      rate: 0.88,
      onDone: () => {
        if (onEnd) onEnd();
      },
      onError: () => {
        if (onEnd) onEnd();
      },
    });

  } catch (error) {
    console.error('Gemini Realtime TTS Error:', error);
    if (soundObject) {
      try {
        await soundObject.unloadAsync();
      } catch (e) {
        console.log('Error unloading sound:', e);
      }
    }
    if (onEnd) onEnd();
    throw error;
  }
}

// Full Gemini Multimodal Live API with WebSocket
export class GeminiRealtimeSession {
  private ws: WebSocket | null = null;
  private recording: Audio.Recording | null = null;
  private isConnected = false;
  private audioQueue: ArrayBuffer[] = [];
  private isPlaying = false;

  constructor(
    private apiKey: string,
    private onResponse: (text: string) => void,
    private onAudioChunk: (audio: ArrayBuffer) => void,
    private onError: (error: Error) => void
  ) {}

  async connect() {
    try {
      // Request microphone permission
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        throw new Error('Microphone permission required');
      }

      // Connect to Gemini 2.0 Multimodal Live API
      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${this.apiKey}`;
      
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('Connected to Gemini Realtime API');
        this.isConnected = true;

        // Send setup message
        this.ws?.send(JSON.stringify({
          setup: {
            model: 'models/gemini-2.0-flash-exp',
            generation_config: {
              response_modalities: ['AUDIO', 'TEXT'],
              speech_config: {
                voice_config: {
                  prebuilt_voice_config: {
                    voice_name: 'Aoede'
                  }
                }
              }
            },
            system_instruction: {
              parts: [{
                text: 'You are SautiCalm, a compassionate mental wellness companion. Provide empathetic, supportive responses in a warm, caring tone. Keep responses concise and comforting.'
              }]
            }
          }
        }));
      };

      this.ws.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.serverContent?.modelTurn?.parts) {
            for (const part of data.serverContent.modelTurn.parts) {
              if (part.text) {
                this.onResponse(part.text);
              }
              if (part.inlineData?.data) {
                // Audio chunk received
                const audioBuffer = base64ToArrayBuffer(part.inlineData.data);
                this.audioQueue.push(audioBuffer);
                this.onAudioChunk(audioBuffer);
                
                // Play audio if not already playing
                if (!this.isPlaying) {
                  await this.playAudioQueue();
                }
              }
            }
          }
          
          if (data.setupComplete) {
            console.log('Gemini setup complete');
          }

        } catch (error) {
          console.error('Error parsing Gemini message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.onError(new Error('WebSocket connection error'));
      };

      this.ws.onclose = () => {
        console.log('Disconnected from Gemini Realtime API');
        this.isConnected = false;
      };

    } catch (error) {
      this.onError(error as Error);
    }
  }

  async playAudioQueue() {
    if (this.isPlaying || this.audioQueue.length === 0) return;

    this.isPlaying = true;

    while (this.audioQueue.length > 0) {
      const audioBuffer = this.audioQueue.shift();
      if (audioBuffer) {
        await this.playAudioChunk(audioBuffer);
      }
    }

    this.isPlaying = false;
  }

  async playAudioChunk(audioBuffer: ArrayBuffer) {
    try {
      const base64Audio = arrayBufferToBase64(audioBuffer);
      const audioUri = `data:audio/pcm;base64,${base64Audio}`;

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: true }
      );

      await new Promise<void>((resolve) => {
        sound.setOnPlaybackStatusUpdate(async (status) => {
          if (status.isLoaded && status.didJustFinish) {
            await sound.unloadAsync();
            resolve();
          }
        });
      });
    } catch (error) {
      console.error('Error playing audio chunk:', error);
    }
  }

  async startListening() {
    if (!this.isConnected) {
      throw new Error('Not connected to Gemini API');
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });

    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    );

    this.recording = recording;

    // Start streaming audio
    this.streamAudio();
  }

  private async streamAudio() {
  }

  async stopListening() {
    if (this.recording) {
      await this.recording.stopAndUnloadAsync();
      
      // Get the audio URI and send to Gemini
      const uri = this.recording.getURI();
      if (uri) {
        await this.sendAudioMessage(uri);
      }
      
      this.recording = null;
    }
  }

  async sendAudioMessage(audioUri: string) {
    try {
      // Read audio file
      const audioData = await fetch(audioUri);
      const arrayBuffer = await audioData.arrayBuffer();
      const base64Audio = arrayBufferToBase64(arrayBuffer);

      this.sendToGemini({
        realtimeInput: {
          mediaChunks: [{
            mimeType: 'audio/wav',
            data: base64Audio
          }]
        }
      });
    } catch (error) {
      console.error('Error sending audio:', error);
    }
  }

  sendTextMessage(text: string) {
    if (!this.isConnected || !this.ws) {
      throw new Error('Not connected');
    }

    this.sendToGemini({
      clientContent: {
        turns: [{
          role: 'user',
          parts: [{
            text: text
          }]
        }]
      }
    });
  }

  private sendToGemini(message: any) {
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify(message));
    }
  }

  disconnect() {
    if (this.recording) {
      this.recording.stopAndUnloadAsync().catch(console.error);
      this.recording = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
    this.audioQueue = [];
  }
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function isGeminiRealtimeConfigured(): boolean {
  return !!GEMINI_API_KEY;
}