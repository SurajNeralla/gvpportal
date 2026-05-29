# GVP Placement Backend

FastAPI backend for the GVP placement portal.

Setup

1. Create a Python virtualenv and install dependencies:

```bash
py -3.12 -m venv .venv #python -m venv .venv 
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
```

2. Set environment variables (copy `.env.example` to `.env`) and edit. For local hosting use `sqlite:///./dev.db` for `DATABASE_URL`.

3. Run the app:

```bash
python -m uvicorn app.main:app --reload --port 8000 --app-dir .
```
