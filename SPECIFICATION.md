# StreamPartnerPro 仕様書 (Technical Specification)

## 1. システム概要
本システムは、配信者向けのリアルタイム音声AIアシスタントアプリケーションである。
Electronによるデスクトップアプリ（フロントエンド）と、PythonによるAI処理サーバー（バックエンド）のハイブリッド構成を採用している。

## 2. 技術スタック

### フロントエンド (GUI / 音声入力)
*   **フレームワーク**: Electron 28.3.3
*   **UIライブラリ**: React 18, TailwindCSS
*   **ビルドツール**: Vite
*   **言語**: TypeScript
*   **通信**: Socket.IO Client (WebSockets)

### バックエンド (AI処理 / 音声出力)
*   **フレームワーク**: Python 3.10+
*   **Webサーバー**: FastAPI (Uvicorn)
*   **通信**: python-socketio (WebSockets)
*   **主要ライブラリ**:
    *   `faster-whisper`: 音声認識 (ASR)
    *   `google-generativeai`: AI応答 (LLM)
    *   `deep-translator`: 翻訳
    *   `edge-tts` / `pyaudio`: 音声合成・再生

## 3. システムアーキテクチャ

### 構成図
```mermaid
graph TD
    User[ユーザー] -->|音声入力| Frontend[Electron Frontend]
    Frontend -->|Socket.IO (Audio Bytes)| Backend[Python Backend]
    
    subgraph Backend Process
        ASR[Faster-Whisper] --> Text
        Text --> Trans[Translation]
        Text --> LLM[Gemini API]
        LLM --> TTS[Edge TTS / VOICEVOX]
        TTS --> AudioOut[System Audio]
        TTS --> LipData[LipSync Data]
    end
    
    Backend -->|Transcript/Translation| Frontend
    Backend -->|AI Response Text| Frontend
    Backend -->|LipSync Viseme| Frontend
    Frontend -->|Display| OBS[OBS Studio]
```

## 4. データフローとイベント定義 (WebSocket)

フロントエンドとバックエンドは `ws://localhost:8000` で接続し、以下のイベントを通じてデータをやり取りする。

### フロントエンド → バックエンド
*   `audio_input`: マイク音声データ（浮動小数点配列のバイナリチャンク）。
*   `update_config`: 設定変更通知（LLMプロンプト、翻訳言語など）。

### バックエンド → フロントエンド
*   `transcript_update`: ユーザー音声の認識結果。
    ```json
    {
      "type": "user",
      "text": "こんにちは",
      "translation": "Hello"
    }
    ```
*   `ai_response`: AIの応答テキスト。
    ```json
    {
      "type": "ai",
      "text": "こんにちは！元気ですか？",
      "translation": "Hello! How are you?"
    }
    ```
*   `lipsync_event`: アバターを動かすための母音情報。
    ```json
    {
      "viseme": "a" // a, i, u, e, o, or silence
    }
    ```

## 5. ディレクトリ構造
```
AIVT-Studio/
├── frontend/               # Electron/React ソースコード
│   ├── src/                # UIコンポーネント (SettingsPanel, SubtitleBlock等)
│   ├── electron/           # Electron Mainプロセス
│   └── dist/               # ビルド生成物
├── backend/                # Python ソースコード
│   ├── server.py           # エントリーポイント
│   ├── core/               # AI処理ロジック (VoiceAIOrchestrator等)
│   └── requirements.txt    # 依存ライブラリ一覧
├── install_requirements.bat # ユーザー環境セットアップ用スクリプト
└── MANUAL.md               # ユーザーマニュアル
```

## 6. ライセンスと免責事項
本ソフトウェアはMITライセンスの下で提供される（依存ライブラリのライセンスに準拠）。
AIが生成する内容について、開発者は責任を負わないものとする。
