# Sirius.ai Content Foundry

Static frontend plus a small Python backend for project DNA, project detail review, and creative generation state.

## Run the Backend

```bash
python3 -m backend.server --port 8000
```

Open `http://127.0.0.1:8000` to use the existing frontend through the backend server.

## API

- `GET /api/health` checks service status.
- `GET /api/project` returns current project DNA and brand details.
- `POST /api/project/setup` accepts `projectName` and `projectLink`, marks setup complete, and returns project details.
- `PATCH /api/project` updates top-level project fields, `details`, or `brand`.
- `GET /api/creatives` returns generated creative assets.
- `POST /api/creatives/generate` seeds creative assets for the library.

