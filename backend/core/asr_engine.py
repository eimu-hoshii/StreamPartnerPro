from faster_whisper import WhisperModel
import os
import time

class ASREngine:
    def __init__(self, config):
        self.config = config
        model_size = "medium" # or large-v2, small, etc. Configurable?
        device = "cuda" # Revert to CUDA
        compute_type = "float16" # Revert to float16
        
        print(f"Loading Whisper Model: {model_size} on {device}...")
        try:
            self.model = WhisperModel(model_size, device=device, compute_type=compute_type)
            print("Whisper Model Loaded.")
        except Exception as e:
            print(f"Failed to load Whisper model on {device}: {e}")
            print("Falling back to CPU (int8)...")
            self.model = WhisperModel(model_size, device="cpu", compute_type="int8")

    def update_config(self, new_config):
        self.config = new_config

    def transcribe(self, audio_data):
        # audio_data は numpy array (float32) を想定
        # faster-whisper はファイルパスまたはバイナリ、あるいは np.array を受け取れる
        
        # Construct initial prompt with user dictionary
        base_prompt = "以下は日本語の会話です。"
        user_dict = self.config.get("system", {}).get("user_dictionary", [])
        if user_dict:
            prompt_words = ", ".join(user_dict)
            initial_prompt = f"{base_prompt} 用語: {prompt_words}"
        else:
            initial_prompt = base_prompt

        # VAD filter on
        # condition_on_previous_text=False is CRITICAL to prevent "Thank you very much" loops
        segments, info = self.model.transcribe(
            audio_data, 
            beam_size=5, 
            language="ja",
            initial_prompt=initial_prompt,
            vad_filter=True,
            vad_parameters=dict(min_silence_duration_ms=500),
            condition_on_previous_text=False 
        )
        
        text = ""
        # Common Whisper hallucinations to filter out
        hallucination_phrases = [
            "ご視聴ありがとうございました",
            "ご覧いただきありがとうございます",
            "チャンネル登録",
            "Thank you for watching",
            "Subtitles by",
            "視聴ありがとうございました",
            "字幕",
            "日本語の会話です",
            "以下は日本語の会話です",
            "ご視聴"
        ]

        for segment in segments:
            seg_text = segment.text.strip()
            
            # Check for hallucinations
            is_hallucination = False
            for phrase in hallucination_phrases:
                # If the segment is mostly just the hallucination phrase (len check?)
                # Or just simple inclusion is safer for now as these phrases are rarely spoken in this precise form in casual stream?
                # "チャンネル登録お願いします" might be real.
                # "チャンネル登録" is risky. 
                # "ご覧いただきありがとうございます" is very formal, likely hallucination in a "Nia" stream.
                
                if phrase in seg_text:
                    print(f"System: Filtered ASR hallucination: '{seg_text}'")
                    is_hallucination = True
                    break
            
            if not is_hallucination:
                text += segment.text
        
        return text.strip()
