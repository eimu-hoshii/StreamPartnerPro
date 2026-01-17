import requests
import json
import sounddevice as sd
import numpy as np
import io
import soundfile as sf
import time
import asyncio
import edge_tts

class TTSClient:
    def __init__(self, config):
        self.config = config
        self.provider = config.get("audio", {}).get("tts_provider", "aivisspeech")
        
        # AivisSpeech Config
        self.base_url = config.get("audio", {}).get("tts_url", "http://127.0.0.1:10101")
        self.speaker_id = config.get("audio", {}).get("tts_speaker_id", 0)
        
        # EdgeTTS Config
        self.edge_voice = config.get("audio", {}).get("edge_tts_voice", "ja-JP-NanamiNeural")
        
        self.output_device = config.get("audio", {}).get("output_device", "Default")
        
        # State for LipSync
        self.current_rms = 0.0
        self.is_speaking = False

    def update_config(self, new_config):
        self.config = new_config
        self.provider = new_config.get("audio", {}).get("tts_provider", "aivisspeech")
        
        self.base_url = new_config.get("audio", {}).get("tts_url", "http://127.0.0.1:10101")
        try:
            self.speaker_id = int(new_config.get("audio", {}).get("tts_speaker_id", 0))
        except:
            self.speaker_id = 0
            
        self.edge_voice = new_config.get("audio", {}).get("edge_tts_voice", "ja-JP-NanamiNeural")
        self.output_device = new_config.get("audio", {}).get("output_device", "Default")

    def get_current_rms(self):
        return self.current_rms

    async def _generate_edge_tts(self, text):
        communicate = edge_tts.Communicate(text, self.edge_voice)
        mp3_io = io.BytesIO()
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                mp3_io.write(chunk["data"])
        return mp3_io.getvalue()

    def speak(self, text):
        if not text:
            return

        print(f"TTS Request ({self.provider}): {text}")
        
        if self.provider == "edge-tts":
            # EDGE-TTS Implementation
            try:
                # Since speak is called from a thread, we can use asyncio.run to execute async edge-tts
                mp3_data = asyncio.run(self._generate_edge_tts(text))
                self._play_audio_with_metrics(mp3_data)
            except Exception as e:
                print(f"EdgeTTS Failed: {e}")
        else:
            # AivisSpeech Implementation
            try:
                # 1. Audio Query
                query_payload = {"text": text, "speaker": self.speaker_id}
                response = requests.post(f"{self.base_url}/audio_query", params=query_payload)
                response.raise_for_status()
                query_data = response.json()
            except Exception as e:
                print(f"TTS Query Failed: {e}")
                return

            try:
                # 2. Synthesis
                synthesis_payload = {"speaker": self.speaker_id}
                response = requests.post(
                    f"{self.base_url}/synthesis",
                    params=synthesis_payload,
                    json=query_data,
                    headers={"Content-Type": "application/json"}
                )
                response.raise_for_status()
                wav_data = response.content
                
                # 3. Play
                self._play_audio_with_metrics(wav_data)
            except Exception as e:
                print(f"TTS Synthesis Failed: {e}")
                return

    def _play_audio_with_metrics(self, audio_bytes):
        try:
            # soundfile can read both WAV and MP3 (if underlying libs are present)
            # data: float array, fs: samplerate
            data, fs = sf.read(io.BytesIO(audio_bytes))
            
            # Change dtype to float32 for sounddevice compliance
            data = data.astype(np.float32)
            
            # Ensure data is adequate shape for sounddevice
            if len(data.shape) == 1:
                data = data.reshape(-1, 1)
            
            channels = data.shape[1]
            
            # Find output device
            device_id = None
            if self.output_device and self.output_device != "Default":
                devices = sd.query_devices()
                for i, d in enumerate(devices):
                    if self.output_device in d['name'] and d['max_output_channels'] > 0:
                        device_id = i
                        break
                if device_id is None:
                    print(f"Warning: Output device '{self.output_device}' not found. Using default.")
            
            blocksize = 1024
            
            self.is_speaking = True
            
            with sd.OutputStream(samplerate=fs, device=device_id, channels=channels, blocksize=blocksize) as stream:
                # Write in chunks
                cursor = 0
                while cursor < len(data):
                    end = cursor + blocksize
                    chunk = data[cursor:end]
                    
                    # Pad last chunk if needed
                    if len(chunk) < blocksize:
                        pad_width = blocksize - len(chunk)
                        if channels == 1:
                            chunk = np.pad(chunk, ((0, pad_width), (0, 0))) 
                        else:
                            chunk = np.pad(chunk, ((0, pad_width), (0, 0)))
                    
                    # Calculate RMS
                    rms = np.sqrt(np.mean(chunk**2))
                    self.current_rms = float(rms)
                    
                    # Write to stream
                    stream.write(chunk)
                    
                    cursor = end
            
            self.current_rms = 0.0
            self.is_speaking = False

        except Exception as e:
            print(f"Audio Playback Failed: {e}")
            self.is_speaking = False
            self.current_rms = 0.0
