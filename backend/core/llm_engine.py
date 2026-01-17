from openai import AsyncOpenAI
import google.generativeai as genai
import os

class LLMEngine:
    def __init__(self, config):
        self.config = config
        self.provider = config.get("system", {}).get("llm_provider", "openai")
        
        # OpenAI Init
        self.openai_key = config.get("api_keys", {}).get("openai", "")
        self.openai_client = AsyncOpenAI(api_key=self.openai_key)
        
        # Gemini Init
        self.gemini_key = config.get("api_keys", {}).get("gemini", "")
        if self.gemini_key:
            genai.configure(api_key=self.gemini_key)
        
        self.model = "gpt-4o-mini" # default for OpenAI
        self.system_prompt = config.get("system", {}).get("prompt", "You are a helpful streaming partner AI.")
        self.history = []
        self.max_history = config.get("system", {}).get("max_history", 0)

    def update_config(self, config):
        self.config = config
        self.provider = config.get("system", {}).get("llm_provider", "openai")
        
        # OpenAI Update
        new_openai_key = config.get("api_keys", {}).get("openai", "")
        if new_openai_key != self.openai_key:
            self.openai_key = new_openai_key
            self.openai_client = AsyncOpenAI(api_key=self.openai_key)
            
        # Gemini Update
        new_gemini_key = config.get("api_keys", {}).get("gemini", "")
        if new_gemini_key != self.gemini_key:
            self.gemini_key = new_gemini_key
            if self.gemini_key:
                genai.configure(api_key=self.gemini_key)
        
        new_prompt = config.get("system", {}).get("prompt", "You are a helpful streaming partner AI.")
        if new_prompt != self.system_prompt:
             print(f"DEBUG: System Prompt Updated: {new_prompt[:50]}...")
             self.system_prompt = new_prompt
             self.history = []
             print("DEBUG: Conversation History Cleared due to prompt update.")
             
        self.max_history = config.get("system", {}).get("max_history", 0)

    def clear_history(self):
        self.history = []
        print("DEBUG: Conversation History Cleared Manually.")

    def get_history_stats(self):
        return {
            "current_turns": len(self.history) // 2,
            "max_turns": self.max_history,
            "message_count": len(self.history)
        }

    async def get_response(self, user_text):
        if self.provider == "openai" and not self.openai_key:
             return None, False
        if self.provider == "gemini" and not self.gemini_key:
             return None, False

        reset_occured = False
        
        # Check history limit
        if self.max_history > 0 and len(self.history) >= self.max_history * 2:
            self.history = []
            reset_occured = True
            print(f"DEBUG: History Limit ({self.max_history} turns) reached. Context Reset.")

        self.history.append({"role": "user", "content": user_text})
        
        # Fallback failsafe
        if len(self.history) > 50: 
             self.history = self.history[-20:]
            
        ai_text = ""
        try:
            if self.provider == "gemini":
                # GEMINI GENERATION
                model = genai.GenerativeModel("gemini-1.5-flash") # Use Flash for speed
                
                # Convert history to Gemini format
                # System prompt is trickier in older Gemini, but 1.5 supports system_instruction.
                # Assuming latest SDK. If fails, prepend to history.
                
                gemini_history = []
                # Add System Prompt as first 'user' or 'model' message? 
                # Gemini prefers it in 'system_instruction' param of GenerativeModel, but valid only at init.
                # Instantiating model here is cheap?
                model = genai.GenerativeModel("gemini-1.5-flash", system_instruction=self.system_prompt)
                
                for msg in self.history:
                    role = "user" if msg["role"] == "user" else "model"
                    gemini_history.append({"role": role, "parts": [msg["content"]]})
                
                # The last message is the current prompt, not history?
                # GenerativeModel.generate_content takes contents list.
                response = await model.generate_content_async(gemini_history)
                ai_text = response.text
                
            else:
                # OPENAI GENERATION
                messages = [{"role": "system", "content": self.system_prompt}] + self.history
                response = await self.openai_client.chat.completions.create(
                    model=self.model,
                    messages=messages
                )
                ai_text = response.choices[0].message.content

            self.history.append({"role": "assistant", "content": ai_text})
            return ai_text, reset_occured
            
        except Exception as e:
            print(f"LLM Error ({self.provider}): {e}")
            return "Sorry, I encountered an error.", False
