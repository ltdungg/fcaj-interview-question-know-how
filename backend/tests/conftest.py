# Minimal conftest for pytest — ensures /app is on sys.path so `app` is importable
import sys
import os

# Add the backend root (/app inside Docker, or backend/ locally) to sys.path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
