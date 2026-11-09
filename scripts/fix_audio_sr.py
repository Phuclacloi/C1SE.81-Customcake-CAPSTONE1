import os

path = r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\app\services\audio_service.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read().replace("\r\n", "\n")

target = """        # Step 2: Google Cloud Speech Recognition (Free public endpoint via SpeechRecognition library)
        if not raw_transcript and wav_path.exists():
            try:
                import speech_recognition as sr
                recognizer = sr.Recognizer()
                with sr.AudioFile(str(wav_path)) as source:
                    audio_data = recognizer.record(source)
                google_text = recognizer.recognize_google(audio_data, language="vi-VN")
                if google_text:
                    raw_transcript = google_text.strip()
                    phowhisper_ok = True
                    logger.info(f"[GOOGLE SPEECH-TO-TEXT] Successfully transcribed: '{raw_transcript}'")
            except sr.UnknownValueError:
                logger.info("[GOOGLE SPEECH-TO-TEXT] Audio contained no discernible speech.")
            except Exception as e:
                logger.info(f"[GOOGLE SPEECH-TO-TEXT] Failed or offline: {e}")"""

replacement = """        # Step 2: Google Cloud Speech Recognition (Free public endpoint via SpeechRecognition library)
        if not raw_transcript and wav_path.exists():
            try:
                import speech_recognition as sr_module
                try:
                    recognizer = sr_module.Recognizer()
                    with sr_module.AudioFile(str(wav_path)) as source:
                        audio_data = recognizer.record(source)
                    google_text = recognizer.recognize_google(audio_data, language="vi-VN")
                    if google_text:
                        raw_transcript = google_text.strip()
                        phowhisper_ok = True
                        logger.info(f"[GOOGLE SPEECH-TO-TEXT] Successfully transcribed: '{raw_transcript}'")
                except getattr(sr_module, "UnknownValueError", Exception):
                    logger.info("[GOOGLE SPEECH-TO-TEXT] Audio contained no discernible speech.")
                except Exception as inner_e:
                    logger.info(f"[GOOGLE SPEECH-TO-TEXT] Recognition failed: {inner_e}")
            except ImportError:
                logger.debug("[GOOGLE SPEECH-TO-TEXT] speech_recognition library not installed, continuing to next ASR engine.")
            except Exception as e:
                logger.info(f"[GOOGLE SPEECH-TO-TEXT] Failed or offline: {e}")"""

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("SUCCESS: audio_service.py fixed")
else:
    print("WARNING: target not found")
