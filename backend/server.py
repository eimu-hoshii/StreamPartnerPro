import os

# Fix for OpenMP runtime conflict (OMP: Error #15)
# This MUST be done before importing numpy, torch, or other libraries that use OpenMP
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

# [Windows] Add NVIDIA library paths to PATH for ctranslate2/faster-whisper
if os.name == 'nt':
    def _add_nvidia_paths():
        try:
            import site
            import glob
            
            site_packages = site.getsitepackages()
            found_dlls = False
            
            for sp in site_packages:
                # Look for nvidia/cublas/bin (CUDA 12 layout) or nvidia/cublas/lib
                cublas_bins = glob.glob(os.path.join(sp, "nvidia", "cublas", "bin"))
                cublas_libs = glob.glob(os.path.join(sp, "nvidia", "cublas", "lib"))
                cudnn_bins = glob.glob(os.path.join(sp, "nvidia", "cudnn", "bin"))
                cudnn_libs = glob.glob(os.path.join(sp, "nvidia", "cudnn", "lib"))
                
                paths_to_add = cublas_bins + cublas_libs + cudnn_bins + cudnn_libs
                
                for p in paths_to_add:
                    if os.path.isdir(p):
                        os.environ["PATH"] = p + ";" + os.environ["PATH"]
                        os.add_dll_directory(p)
                        print(f"Found and added NVIDIA DLL path: {p}")
                        found_dlls = True
                        
            if not found_dlls:
                print("WARNING: Could not find any nvidia/*/bin or lib directories in site-packages.")
        except Exception as e:
            print(f"Error trying to add NVIDIA paths: {e}")

    _add_nvidia_paths()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import socketio
import uvicorn
import json
import asyncio
import threading
import time
import datetime
import numpy as np

# Core Modules
from core.audio_manager import AudioManager
from core.asr_engine import ASREngine
from core.translator import Translator
from core.llm_engine import LLMEngine
from core.tts_client import TTSClient

# 設定読み込み
CONFIG_PATH = "../config.json"
def load_config():
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            print(f"Config load error: {e}")
    # Default Config
    return {
        "system": {"ui_language": "ja", "prompt": "You are a helpful...", "user_dictionary": []},
        "api_keys": {"openai": "", "deepl": ""},
        "translation": {"enabled": True, "target_langs": ["EN"]},
        "audio": {"input_device": "Default"},
        "display": {"background_color": "#0f172a"},
        "layout": {
            "avatar": {"x": 500, "y": 300},
            "userMain": {
                "x": 100, "y": 700, 
                "style": {"fontSize": 32, "color": "#FFFFFF", "strokeColor": "#000000", "strokeWidth": 4, "fontFamily": "'M PLUS Rounded 1c', sans-serif"}
            },
            "userSub": {
                "x": 100, "y": 750, 
                "style": {"fontSize": 24, "color": "#AAAAAA", "strokeColor": "#000000", "strokeWidth": 2, "fontFamily": "sans-serif"}
            },
            "aiMain": {
                "x": 100, "y": 850, 
                "style": {"fontSize": 32, "color": "#FFEE00", "strokeColor": "#000000", "strokeWidth": 4, "fontFamily": "'M PLUS Rounded 1c', sans-serif"}
            },
            "aiSub": {
                "x": 100, "y": 900, 
                "style": {"fontSize": 24, "color": "#EEEEEE", "strokeColor": "#000000", "strokeWidth": 2, "fontFamily": "sans-serif"}
            }
        }
    }

config = load_config()

# インスタンス化
audio_mgr = AudioManager(config)
asr_engine = ASREngine(config)
translator = Translator(config)
llm_engine = LLMEngine(config)
tts_client = TTSClient(config)

# FastAPI setup
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Socket.IO setup
# Socket.IO Server (Async)
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
socket_app = socketio.ASGIApp(sio, app)

# --- Background Loops ---

# 音声認識ループ (スレッド)
def asr_loop():
    try:
        buffer = []
        accumulated_duration = 0.0
        
        # VAD / Buffering Parameters
        # VAD / Buffering Parameters
        SILENCE_THRESHOLD = 0.005 # Reduced threshold (was 0.01)
        MIN_DURATION = 1.0       
        MAX_DURATION = 25.0       # Increased from 8.0 to 25.0 to support long sentences
        SILENCE_DURATION_REQUIRED = 0.8 # Increased from 0.5 to 0.8 to prevent splitting during short pauses
        
        consecutive_silence_duration = 0.0
        
        print(f"ASR Loop Started (Smart VAD: Min={MIN_DURATION}s, SilenceReq={SILENCE_DURATION_REQUIRED}s, Thresh={SILENCE_THRESHOLD}, Max={MAX_DURATION}s)")
        while True:
            chunk = audio_mgr.get_audio_chunk() # numpy array
            if chunk is not None:
                buffer.append(chunk)
                duration_sec = len(chunk) / 16000.0
                accumulated_duration += duration_sec
                
                # Calculate RMS
                rms = np.sqrt(np.mean(chunk**2))
                
                if rms < SILENCE_THRESHOLD:
                    consecutive_silence_duration += duration_sec
                else:
                    consecutive_silence_duration = 0.0
                
                # Decision Logic
                should_process = False
                reason = ""
                
                if accumulated_duration >= MAX_DURATION:
                    should_process = True
                    reason = "MAX_DURATION"
                elif accumulated_duration >= MIN_DURATION and consecutive_silence_duration >= SILENCE_DURATION_REQUIRED:
                    should_process = True
                    reason = "SILENCE_DETECTED"
                
                if should_process:
                    # 結合
                    audio_data = np.concatenate(buffer)
                    buffer = []
                    accumulated_duration = 0.0
                    consecutive_silence_duration = 0.0
                    
                    # ASR実行 (blocking)
                    start_time = time.time()
                    try:
                        text = asr_engine.transcribe(audio_data)
                        
                        # Filter out common hallucinations if text is suspiciously short/repetitive?
                        # For now trusting the engine update.
                        
                        if text:
                            print(f"User ({reason}): {text}")
                            asyncio.run_coroutine_threadsafe(handle_user_input(text), loop)
                        else:
                            pass # Ignored empty
                    except Exception as e:
                        print(f"Error during ASR transcription: {e}")

            else:
                 time.sleep(0.01)
    except Exception as e:
        import traceback
        print(f"CRITICAL: ASR Loop Crashed: {e}")
        traceback.print_exc()

# LipSyncループ (スレッド)
def lipsync_loop():
    try:
        print("LipSync Loop Started")
        while True:
            # Determine Source
            lipsync_source = config.get("avatar", {}).get("lipsync_source", "mic")
            
            if lipsync_source == "tts":
                rms = tts_client.get_current_rms()
                # If we want to fallback to mic when TTS is silent? 
                # User asked to *change* device, usually implies exclusive.
                # However, if user speaks, maybe they want avatar to move? 
                # For now, strict separation as requested.
            else:
                rms = audio_mgr.get_current_rms()

            # 閾値判定 (適当な値、設定で変えられるべき)
            threshold = config.get("avatar", {}).get("threshold", 0.01)
            state = "idle"
            if rms > threshold:
                state = "open"
            
            # TODO: Send via Socket.IO (Threadsafe call needed)
            # ここでは頻繁に送りすぎないように間引くか、変化があった時だけ送る処理画が必要。
            # 簡易的に 0.1s ごとに送信
            asyncio.run_coroutine_threadsafe(sio.emit('lipsync_event', {'state': state, 'volume': float(rms)}), loop)
            time.sleep(0.1)
    except Exception as e:
        import traceback
        print(f"CRITICAL: LipSync Loop Crashed: {e}")
        traceback.print_exc()

def save_conversation_log(role, text):
    try:
        log_dir = "../logs"
        if not os.path.exists(log_dir):
            os.makedirs(log_dir)
        
        today = datetime.datetime.now().strftime("%Y-%m-%d")
        filename = os.path.join(log_dir, f"conversation_{today}.txt")
        
        timestamp = datetime.datetime.now().strftime("%H:%M:%S")
        with open(filename, "a", encoding="utf-8") as f:
            f.write(f"[{timestamp}] {role}: {text}\n")
    except Exception as e:
        print(f"Log Save Error: {e}")

async def handle_user_input(text):
    # 1. User Subtitle Update
    translations = {}
    
    # Check User Translation Toggle
    user_trans_enabled = config.get("translation", {}).get("user_enabled", True)
    if user_trans_enabled:
         # use target_langs from config
        target_langs = config.get("translation", {}).get("target_langs", ["EN"])
        translations = translator.translate(text, target_langs)

    print(f"DEBUG: Emitting transcript_update: {text}, Tanslations: {translations.keys()}")
    
    # Emit with explicit translations dict
    await sio.emit('transcript_update', {
        'type': 'user', 
        'status': 'final', 
        'text': text, 
        'translations': translations,
        'history_stats': llm_engine.get_history_stats()
    })
    
    # Log User Input
    save_conversation_log("User", text)
    
    # 2. LLM Response Generation
    ai_text, reset_occurred = await llm_engine.get_response(text)
    
    # If using No-API mode (ai_text is None), stop processing here.
    if ai_text is None:
        print("DEBUG: AI processing skipped (No API Key).")
        return

    if reset_occurred:
        await sio.emit('transcript_update', {
            'type': 'system',
            'status': 'final',
            'text': '--- Conversation Context Reset (Max History Reached) ---',
            'translations': {},
            'history_stats': llm_engine.get_history_stats()
        })
    
    # 3. AI Subtitle Update
    ai_translations = {}
    ai_trans_enabled = config.get("translation", {}).get("ai_enabled", True)
    if ai_trans_enabled:
        target_langs = config.get("translation", {}).get("target_langs", ["EN"])
        ai_translations = translator.translate(ai_text, target_langs)

    await sio.emit('ai_response', {
        'type': 'ai', 
        'status': 'final', 
        'text': ai_text, 
        'translations': ai_translations,
        'history_stats': llm_engine.get_history_stats()
    })
    
    # Log AI Response
    save_conversation_log("AI", ai_text)

    # 4. TTS (Voice)
    # 4. TTS (Voice)
    try:
        # Run TTS in separate thread
        await asyncio.to_thread(tts_client.speak, ai_text)
    except Exception as e:
        # Handle Connection Refused (AivisSpeech not running) gracefully
        if "No connection made because the target machine actively refused it" in str(e) or "Max retries exceeded" in str(e):
             print(f"TTS Warning: Could not connect to AivisSpeech. Skipping audio.")
             await sio.emit('system_log', {'message': 'TTS Error: Is AivisSpeech running?'})
        else:
             print(f"TTS Error: {e}")

# --- Socket Events ---

@app.get("/")
async def root():
    return {"message": "Stream Partner Pro Backend is Running"}

@sio.event
async def connect(sid, environ):
    print(f"Client connected: {sid}")
    await sio.emit('system_log', {'message': 'Connected to Stream Partner Pro Backend'})
    # Send current config on connect
    await sio.emit('config_updated', config)

def save_config(new_config):
    global config
    config = new_config
    try:
        with open(CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(config, f, indent=4, ensure_ascii=False)
        print("Config saved.")
    except Exception as e:
        print(f"Config save error: {e}")

@sio.event
async def request_config(sid):
    print(f"Config requested by {sid}")
    await sio.emit('config_updated', config)

@sio.event
async def update_config(sid, data):
    print(f"Config update received from {sid}")
    print(f"DEBUG Translation Config: {data.get('translation')}")
    # Was recording?
    was_recording = audio_mgr.is_recording
    if was_recording:
        audio_mgr.stop_recording()

    save_config(data)
    
    # Update all engines
    audio_mgr.update_config(data)
    try:
        asr_engine.update_config(data)
    except Exception as e:
        print(f"ASR Config Update Error: {e}")

    try:
        llm_engine.update_config(data)
    except Exception as e:
        print(f"LLM Config Update Error: {e}")
        
    try:
        translator.update_config(data)
    except Exception as e:
        print(f"Translator Config Update Error: {e}")
        
    try:
        tts_client.update_config(data)
    except Exception as e:
        print(f"TTS Config Update Error: {e}")
    
    if was_recording:
        print("DEBUG: Restarting Audio Stream...")
        time.sleep(0.5) # Wait for device release
        audio_mgr.start_recording()

    # Broadcast new config to all clients
    await sio.emit('config_updated', config)

@sio.event
async def toggle_mic(sid, data):
    print(f"Toggle Mic: {data}")
    if data.get("enabled"):
        audio_mgr.start_recording()
    else:
        audio_mgr.stop_recording()

@sio.event
async def reset_history(sid):
    print(f"Context Reset requested by {sid}")
    llm_engine.clear_history()
    await sio.emit('system_log', {'message': 'Conversation Context has been manually reset.'})
    await sio.emit('transcript_update', {
        'type': 'system',
        'status': 'final',
        'text': '--- Context Reset Manually ---',
        'translations': {},
        'history_stats': llm_engine.get_history_stats()
    })

@sio.event
async def get_input_devices(sid):
    devices = audio_mgr.get_input_devices()
    await sio.emit('input_devices_list', devices)

@sio.event
async def get_output_devices(sid):
    devices = audio_mgr.get_output_devices()
    await sio.emit('output_devices_list', devices)

@sio.event
async def get_input_devices(sid):
    print(f"DEBUG: Input devices requested by {sid}")
    try:
        devices = audio_mgr.get_input_devices()
        print(f"DEBUG: Found devices: {devices}")
        await sio.emit('input_devices_list', devices)
        print("DEBUG: Sent device list to client")
    except Exception as e:
        print(f"ERROR getting devices: {e}")

# Main Entry
@app.on_event("startup")
async def startup_event():
    print("Application Startup: Starting Background Threads")
    # イベントループの取得（スレッド間通信用）
    global loop
    loop = asyncio.get_running_loop()
    
    # バックグラウンドスレッド開始
    threading.Thread(target=asr_loop, daemon=True).start()
    threading.Thread(target=lipsync_loop, daemon=True).start()
    
    # スタート時にマイクOFF (ユーザー要望)
    # if config.get("system", {}).get("mic_enabled", True):
    #     audio_mgr.start_recording()

# Main Entry
if __name__ == "__main__":
    uvicorn.run("server:socket_app", host="127.0.0.1", port=5001, reload=True)
