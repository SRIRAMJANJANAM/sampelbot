# Chatbot Flow Builder (React + Django)

A minimal full-stack sample that matches the "node-based chatbot builder" you described:

- **Frontend:** React + React Flow (drag to connect nodes, edit properties, and Play)
- **Backend:** Django API (stores flows/nodes/edges in SQLite, mock "play" engine)

## Quick Start

### 1) Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```
The API will run at `http://127.0.0.1:8000/api`.

### 2) Frontend
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL shown by Vite (default: `http://127.0.0.1:5173`).

> If your backend runs on a different host/port, create a `.env` file in `frontend/`:
```
VITE_API_URL=http://127.0.0.1:8000/api
```

## How to Use

1. The app auto-creates a default flow if none exists.
2. Use the **Nodes** buttons (left) to add: `start`, `send_message`, `request_input`, `choice`, `json_api`, `script`.
3. Drag to connect nodes; an edge is created via the backend.
4. Select a node or edge to edit in the right **Inspector** panel.
   - For edges, you can set a condition like: `input.option == 'Clock-In'`.
5. Click **Play ▶** (top-left) to simulate. Also try **Manual Play** with custom initial variables (JSON).

> The backend play engine is intentionally simple and safe:
> - It mocks API calls and scripts (no external requests or code execution).
> - It follows the first matching edge by evaluating simple conditions with `input` vars.

## Notes

- This is a *starter* project to mirror the visual builder you showed. Extend it to:
  - Add real API calls and script execution (use queues/sandboxes!)
  - Add users/auth, versions, and publish/run modes
  - Support rich node UIs and validation

Good luck & have fun!