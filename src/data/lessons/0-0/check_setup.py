# check_setup.py: is your computer ready for the course?
# Run it inside your virtual environment:  python check_setup.py
# Every line starts with ✓ (ready) or ✗ (and what to do).

import importlib.util
import json
import os
import sys
import urllib.request

# 1. What the course needs
MIN_PYTHON = (3, 11)  # the oldest Python still supported by python.org
MODEL = "qwen3.5:4b"  # the model the lessons use (or "qwen3.5:0.8b" on a small computer)


def ollama_address():
    # 2. Ollama listens on this computer, unless OLLAMA_HOST points somewhere else
    host = os.environ.get("OLLAMA_HOST", "").strip() or "localhost:11434"
    if "://" not in host:
        host = "http://" + host
    # "0.0.0.0" is how a server listens on every network; to reach it from here, use localhost
    return host.replace("0.0.0.0", "localhost").rstrip("/")


def ask_ollama(path):
    # 3. Ask Ollama's API and read its JSON answer (None if nothing answers)
    try:
        with urllib.request.urlopen(ollama_address() + path, timeout=5) as answer:
            return json.load(answer)
    except (OSError, ValueError):
        return None


problems = 0


def report(ok, good, bad):
    # 4. One line per check: ✓ and what is ready, or ✗ and what to do
    global problems
    if ok:
        print("✓ " + good)
    else:
        print("✗ " + bad)
        problems += 1


version = ".".join(str(n) for n in sys.version_info[:3])
report(
    sys.version_info >= MIN_PYTHON,
    "Python " + version,
    "Python " + version + " is too old: install Python 3.11 or newer from python.org",
)

report(
    sys.prefix != sys.base_prefix,
    "Running inside a virtual environment: " + sys.prefix,
    "Not inside a virtual environment: activate .venv first, then run this again",
)

report(
    importlib.util.find_spec("requests") is not None,
    "requests is installed in this environment",
    "requests is missing here: run  python -m pip install requests",
)

server = ask_ollama("/api/version")
report(
    server is not None,
    "Ollama " + str((server or {}).get("version", "")) + " answers at " + ollama_address(),
    "No answer from Ollama at " + ollama_address() + ": is Ollama installed and running?",
)

if server is not None:
    models = [m.get("name", "") for m in (ask_ollama("/api/tags") or {}).get("models", [])]
    report(
        MODEL in models,
        "The model " + MODEL + " is downloaded",
        "The model " + MODEL + " is not downloaded yet: run  ollama pull " + MODEL,
    )

# 5. The verdict
print()
if problems == 0:
    print("All checks passed. Your environment is ready.")
else:
    print(str(problems) + " check(s) failed. Fix the lines with ✗, then run this again.")
    sys.exit(1)
