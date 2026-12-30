# 목소리 작업

스미싱 예방 영상의 내레이션을 고르고 만든 기록입니다. 모두 합성 음성이며, 실제 사람의 녹음이나 그 목소리를 따라 한 음성은 넣지 않았습니다.

- `samples/`: 목소리 비교 샘플
- `qwen-tts/say.py`: 문장을 음성으로 만들기
- `qwen-tts/smishing/`: 첫 번째 Sohee 내레이션
- `qwen-tts/smishing-natural/`: 장면 분위기별로 다시 만들고, 음성 인식으로 발음을 검사해 고르기

모델과 파이썬 환경은 용량이 커서 넣지 않았습니다. 모델은 [Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice)(Apache-2.0)에서 받아 `qwen-tts/models/`에 둡니다.

Microsoft 음성(헤아미, 선히, 인준, 현수)을 다시 쓰려면 먼저 이용 약관을 확인하세요.
