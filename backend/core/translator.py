import requests
from deep_translator import GoogleTranslator

class Translator:
    def __init__(self, config):
        self.config = config
        self.provider = config.get("translation", {}).get("provider", "deepl")
        self.api_key = config.get("api_keys", {}).get("deepl", "")
        self.enabled = config.get("translation", {}).get("enabled", False)
        self.target_langs = config.get("translation", {}).get("target_langs", ["EN"])

    def update_config(self, config):
        self.config = config
        self.provider = config.get("translation", {}).get("provider", "deepl")
        self.api_key = config.get("api_keys", {}).get("deepl", "")
        self.enabled = config.get("translation", {}).get("enabled", False)
        self.user_enabled = config.get("translation", {}).get("user_enabled", self.enabled)
        self.ai_enabled = config.get("translation", {}).get("ai_enabled", self.enabled)
        self.target_langs = config.get("translation", {}).get("target_langs", ["EN"])

    def translate(self, text, target_langs=None):
        if not text:
            return {}
        
        # DeepL needs API Key
        if self.provider == "deepl" and not self.api_key:
             return {}

        langs_to_translate = target_langs if target_langs else self.target_langs
        if isinstance(langs_to_translate, str):
            langs_to_translate = [langs_to_translate]

        results = {}
        
        if self.provider == "google":
            # Google Translate (deep_translator)
            for lang in langs_to_translate:
                try:
                    # Basic mapping check if needed, but 'EN', 'JA' usually work or need lowercase
                    # GoogleTranslator handles standard codes.
                    target = lang.lower()
                    if target == "en-us" or target == "en-gb": target = "en"
                    
                    translated_text = GoogleTranslator(source='auto', target=target).translate(text)
                    results[lang] = translated_text
                except Exception as e:
                    print(f"Google Translation failed for {lang}: {e}")
        else:
            # DeepL API
            url = "https://api-free.deepl.com/v2/translate" 
            if not self.api_key.endswith(":fx"): 
                 url = "https://api.deepl.com/v2/translate"
    
            for lang in langs_to_translate:
                params = {
                    "auth_key": self.api_key,
                    "text": text,
                    "target_lang": lang
                }
                try:
                    response = requests.post(url, data=params)
                    result = response.json()
                    if "translations" in result:
                        results[lang] = result["translations"][0]["text"]
                except Exception as e:
                    print(f"DeepL Translation failed for {lang}: {e}")
        
        return results
