# The recipe. Each line adds one step to the image.

# Step 1: build the React page (this stage is thrown away afterwards)
FROM node:20-slim AS ui
WORKDIR /ui
COPY ui/package.json ui/package-lock.json ./
RUN npm ci
COPY ui/ ./
RUN npm run build

# Step 2: start from a small Linux that already has Python in it
FROM python:3.13-slim

# Work inside this folder from now on
WORKDIR /app

# Copy only the shopping list first, then install what is on it.
# Docker remembers this step, so editing app.py later does not reinstall Flask.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy our own code
COPY app.py index.html experiment.py ./
COPY --from=ui /ui/dist ./ui_dist

# Tiny progress notes go here. No file contents are ever saved.
ENV STATE_DIR=/tmp/state

# What to run when the container starts: 1 process with 16 threads
# Render tells us which port to use through $PORT; on your laptop it falls back to 8000
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 16 app:app"]
