# Image Cropper

A full-stack image cropping application built with Node.js, React, PostgreSQL, and Docker.

## Requirements

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

That's it - no local Node.js or database installation needed.

## Run the Application

```bash
docker compose up --build
```

Then open your browser at **http://localhost:3000**

To stop:
```bash
docker compose down
```

To stop and delete all data (including saved configs):
```bash

docker compose down -v
```

---

## How to Use

1. **Upload** a PNG image using the file input
2. **Drag** on the image to select a crop area
3. Click **Preview** to see a small thumbnail of the cropped region
4. Click **Generate & Download** to download the full-quality cropped PNG
5. Optionally, click **Show Logo Configuration** to:
   - Set a scale-down factor (max 0.25) for the logo
   - Choose a logo position (top-left, top-right, bottom-left, bottom-right, center)
   - Upload a logo PNG
   - Save the config - subsequent Generate calls will overlay the logo

---

## API Endpoints

### POST /api/image/preview
Accepts a PNG image and crop coordinates. Returns a small preview (5% of original dimensions).

**Form fields:**
- `image` - PNG file
- `coordinates` - JSON array of `{x, y}` points (at least 3)

### POST /api/image/generate
Accepts a PNG image and crop coordinates. Returns full-quality cropped PNG with optional logo overlay.

**Form fields:**
- `image` - PNG file
- `coordinates` - JSON array of `{x, y}` points

### POST /api/config
Creates a new configuration.

**Form fields:**
- `scaleDown` - float (max 0.25)
- `logoPosition` - string (`top-left`, `top-right`, `bottom-left`, `bottom-right`, `center`)
- `logoImage` - PNG file (optional)

**Returns:** `{ id, scaleDown, logoPosition }`

### PUT /api/config/:id
Updates an existing configuration by ID. Same fields as POST /api/config.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express |
| Image processing | sharp |
| Database | PostgreSQL |
| Frontend | React + Vite |
| Web server | nginx |
| Containerization | Docker + Docker Compose |

## Ports

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
