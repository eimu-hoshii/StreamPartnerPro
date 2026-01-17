
import sounddevice as sd
import numpy as np
import threading
import queue

class AudioManager:
    def __init__(self, config):
        self.config = config
        self.device_index = self._get_device_index(config['audio']['input_device'])
        self.is_recording = False
        self.audio_queue = queue.Queue()
        self.current_rms = 0.0
        self.stream = None

    def update_config(self, new_config):
        self.config = new_config
        # Update device index immediately
        dev_name = self.config['audio']['input_device']
        self.device_index = self._get_device_index(dev_name)
        print(f"AudioManager config updated. Input device: {dev_name} (Index: {self.device_index})")

    def _get_device_index(self, device_name):
        devices = sd.query_devices()
        # Default
        if device_name == "Default" or not device_name:
            return None # Use default
        
        # Search by name
        for i, d in enumerate(devices):
            if d['max_input_channels'] > 0 and device_name in d['name']:
                return i
        return None

    def get_input_devices(self):
        """Available input devices"""
        devices = sd.query_devices()
        input_devices = []
        for d in devices:
            if d['max_input_channels'] > 0:
                 # Filter out host apis if needed, or keep simple
                 input_devices.append(d['name'])
        # Unique list
        return list(set(input_devices))

    def get_output_devices(self):
        """Available output devices"""
        devices = sd.query_devices()
        output_devices = []
        for d in devices:
            if d['max_output_channels'] > 0:
                 output_devices.append(d['name'])
        return list(set(output_devices))

    def audio_callback(self, indata, frames, time, status):
        if status:
            print(status)
        
        # RMS Calculation for LipSync
        rms = np.sqrt(np.mean(indata**2))
        self.current_rms = float(rms)
        
        # Debug logging
        if not hasattr(self, '_debug_frame_count'):
            self._debug_frame_count = 0
        self._debug_frame_count += 1
        
        # Log every 100 frames (approx 1.5-2 seconds) or if sound is detected
        if self._debug_frame_count % 100 == 0:
             print(f"Audio Callback Active. RMS: {self.current_rms:.4f}")
        elif self.current_rms > 0.01:
             print(f"Sound Detected! RMS: {self.current_rms:.4f}")

        # Add to ASR Queue
        # Ensure 1D array for Whisper (flatten (frames, channels) -> (frames,))
        self.audio_queue.put(indata.flatten().astype(np.float32))
        
        # Debug Queue Size
        if self._debug_frame_count % 100 == 0:
             print(f"Debug: Queue Puted. Current QSize: {self.audio_queue.qsize()}")

    def start_recording(self):
        if self.is_recording:
            return
            
        self.is_recording = True
        
        # Update device index in case config changed
        dev_name = self.config['audio']['input_device']
        self.device_index = self._get_device_index(dev_name)
        
        try:
            self.stream = sd.InputStream(
                device=self.device_index,
                channels=1,
                samplerate=16000,
                blocksize=1024,
                callback=self.audio_callback
            )
            self.stream.start()
            print(f"Recording started on device: {dev_name} (Index: {self.device_index})")
        except Exception as e:
             print(f"Error starting stream: {e}")
             self.is_recording = False

    def stop_recording(self):
        if not self.is_recording:
            return
            
        self.is_recording = False
        if self.stream:
            self.stream.stop()
            self.stream.close()
            self.stream = None
        print("Recording stopped.")

    def get_audio_chunk(self):
        try:
            return self.audio_queue.get_nowait()
        except queue.Empty:
            # Debug Empty (Print rarely to avoid spam)
            # if hasattr(self, '_debug_frame_count') and self._debug_frame_count % 200 == 0:
            #     print("Debug: Queue Empty in get_audio_chunk")
            return None

    def get_current_rms(self):
        return self.current_rms
