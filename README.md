# Fieldwork Virtual Laboratory

Fieldwork is a browser-based learning environment for exploring science and engineering through interactive experiments, guided practice, and locally saved practical work.

## Screenshots

| Sign-in and product overview | Practical builder |
| --- | --- |
| ![Fieldwork sign-in and product overview](docs/screenshots/sign-in.png) | ![Subject selector in the practical builder](docs/screenshots/practical-builder-subject-selector.png) |

| Experiment report |
| --- |
| ![Recorded experiment report entry](docs/screenshots/experiment-report-entry.png) |

## Features

- **35 experiment activities** across physics, electrical engineering, mechanical engineering, chemistry, and computer science.
- **Interactive simulations** with adjustable parameters, model outputs, and visualizations for supported experiments.
- **10 Interactive Labs modules** for building experiments, equipment assembly, troubleshooting, comparisons, practical exams, and other guided activities.
- **Advanced Lab practice** with challenges, fault investigations, missions, and learning analytics.
- **Practical tools** to create custom activities, keep a practical notebook, and review experiment reports.
- **Student accounts** backed by a FastAPI service and a local SQLite database.
- **Optional AI lab assistant** for contextual explanations. Core catalog and practice features do not require an AI API key.
- **Document and report workflows** with PDF viewing/import support where available in the app, plus print and CSV actions for supported records.

## Tech stack

- React 19 and Vite
- FastAPI and Pydantic
- SQLite for backend account data
- Recharts, Three.js / React Three Fiber, and Framer Motion
- PDF.js and Mammoth for document workflows

## Run locally

Requirements: Node.js with npm, and Python 3.10 or newer.

1. Install frontend dependencies and start Vite:

   ```sh
   npm install
   npm run dev
   ```

2. In a second terminal, create a Python environment and start the API:

   **Windows PowerShell**

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python -m uvicorn backend.main:app --reload
   ```

   **macOS / Linux**

   ```sh
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   python -m uvicorn backend.main:app --reload
   ```

3. Open `http://localhost:5173`. Vite forwards `/api` requests to the API at `http://127.0.0.1:8000`.

The backend creates its SQLite database locally when it starts. Local database files, logs, virtual environments, and build output are excluded from Git.

## Android APK

The Android app wraps the same Vite frontend in a Capacitor WebView. Pushes to `main` build a debug APK in GitHub Actions; each successful build is attached to a prerelease named **Fieldwork Android APK**. The APK is also available as an artifact on the workflow run.

To build locally on Windows, install Node.js 22 or newer, npm 12, JDK 21, and Android Studio with its Android SDK, then run:

```powershell
npm ci
npm run android:sync
cd android
.\gradlew.bat assembleDebug
```

The installable debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. It is signed with the debug key and is intended for testing, not Play Store distribution. Simulations and practice features run in the app; sign-in, account sync, and AI assistance need the FastAPI backend to be hosted at a URL reachable by the device.

## Optional AI assistant

To enable assistant responses, set `OPENAI_API_KEY` in the backend terminal before starting the API. You can optionally set `OPENAI_MODEL` to a model enabled for your API account.

**Windows PowerShell**

```powershell
$env:OPENAI_API_KEY = "your-api-key"
$env:OPENAI_MODEL = "your-model"
python -m uvicorn backend.main:app --reload
```

**macOS / Linux**

```sh
export OPENAI_API_KEY="your-api-key"
export OPENAI_MODEL="your-model"
python -m uvicorn backend.main:app --reload
```

The key belongs only in the backend environment; do not put it in frontend code or commit it. The provided `backend/start_with_api_key.ps1` helper prompts for a key without echoing it.

## Educational-use note

Simulations are educational models, not physical measurements or substitutes for supervised laboratory work. Chemistry activities are virtual and conceptual. Verify important results against course materials, and independently assess AI-generated explanations.
