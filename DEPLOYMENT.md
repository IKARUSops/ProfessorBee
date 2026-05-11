# Deployment Guide: Render + Docker

This document describes how to deploy **AIRE Bee** to [Render](https://render.com) using Docker.

## Why Docker?

Docker provides:
- **Consistency**: Same environment locally and in production
- **Version control**: Pin exact Python, Node, and package versions
- **Reproducibility**: Anyone can build the exact same image
- **Portability**: Works on any platform (Linux, macOS, Windows)
- **Simplicity**: Single configuration file instead of complex build commands

## Prerequisites

- GitHub repository with the code
- Docker installed locally ([Download Docker Desktop](https://www.docker.com/products/docker-desktop))
- Render account ([create one free](https://render.com))
- PostgreSQL database (provisioned via Render)
- OpenAI API key (from https://platform.openai.com/api-keys)

## Local Testing with Docker

Before deploying to Render, test the Docker image locally:

```bash
# Build the Docker image
docker build -t aire-bee:latest .

# Run the container (make sure .env is set)
docker run -p 3000:3000 --env-file .env aire-bee:latest

# Visit http://localhost:3000
```

The build will take a few minutes the first time (downloading models). Subsequent builds are faster due to Docker layer caching.

## Step 1: Create PostgreSQL Database on Render

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click **New +** → **PostgreSQL**
3. Configure:
   - **Name**: `professor-bee-db`
   - **Database**: `professor_bee`
   - **User**: `professor_bee_user`
   - **Region**: Choose closest to you
   - **Plan**: Free tier is fine for testing
4. Click **Create Database**
5. Once created, copy the **Internal Database URL** (you'll need it in Step 3)

## Step 2: Connect GitHub Repository

1. In Render Dashboard, click **New +** → **Web Service**
2. Select **Build and deploy from a Git repository**
3. Click **Connect account** and authorize GitHub
4. Select your repository and branch (e.g., `main`)
5. Configure:
   - **Name**: `aire-bee`
   - **Region**: Same as database
   - **Runtime**: Docker (auto-detected from Dockerfile)
   - **Build Command**: Leave blank (Render uses Dockerfile)
   - **Start Command**: Leave blank (uses CMD from Dockerfile)
6. Click **Advanced** and add Environment Variables (see Step 3)

## Step 3: Add Environment Variables

In the Render dashboard Web Service settings, add these environment variables:

| Key | Value | Source |
|-----|-------|--------|
| `DATABASE_URL` | PostgreSQL connection string from Step 1 | Render PostgreSQL |
| `OPENAI_API_KEY` | Your OpenAI API key | OpenAI Platform |
| `OPENAI_MODEL` | `gpt-4o-mini` | Fixed value |
| `NODE_ENV` | `production` | Fixed value |

**Important**: Keep `OPENAI_API_KEY` secret. Use Render's environment variable UI (don't commit to git).

## Step 4: Deploy

1. Click **Create Web Service**
2. Render will automatically:
   - Detect the Dockerfile
   - Build the Docker image (downloads Node, Python, Kokoro models)
   - Start the container
3. Once the deployment completes, your app will be live at `https://aire-bee.render.com`

**First build may take 10-15 minutes** (downloading models). Subsequent deployments are faster (cached layers).

## File Structure

```
.
├── Dockerfile              # Multi-stage build: Node + Python
├── .dockerignore           # Files excluded from Docker context
├── render.yaml             # Render deployment config (uses Docker)
├── requirements.txt        # Python dependencies
├── package.json            # Node dependencies
├── scripts/start.mjs       # Entry point (Node)
├── src/                    # Next.js source
├── prisma/                 # Prisma ORM config
└── models/                 # Downloaded during Docker build (not in git)
```

## The Dockerfile Explained

**Stage 1: Builder**
- Builds the Next.js application
- Installs Node dependencies
- Generates Prisma client

**Stage 2: Runtime**
- Installs Python 3.11
- Installs Python packages (Kokoro TTS, Faster Whisper)
- Downloads model files (~600MB)
- Copies built Next.js app from Stage 1
- Installs production Node dependencies
- Runs the app on port 3000

This approach keeps the image size smaller by excluding build artifacts.

## Troubleshooting

### Build takes too long
- Docker builds are single-threaded on Render's free tier
- First build: 10-15 minutes (includes model downloads)
- Subsequent builds: 2-5 minutes (cached layers)
- Consider upgrading to a paid plan for faster builds

### Build fails: "Failed to download models"
- Kokoro model files (~600MB) may timeout on slow connections
- Check Render logs for specific error
- Retry the deployment
- If persistent, contact Render support

### TTS/ASR endpoints return 500 errors
- Check server logs: Render Dashboard → Web Service → Logs
- Verify model files are in `/app/models/` in the container
- Ensure Python packages installed correctly

### "CORS blocked" in browser
- Update `ALLOWED_DEV_ORIGINS` environment variable
- Format: `https://aire-bee.render.com`

### Container keeps restarting
- Check logs for errors
- Verify all environment variables are set
- Ensure DATABASE_URL is correct

## Monitoring

After deployment, check:

1. **Logs**: Render Dashboard → Web Service → Logs
2. **Metrics**: CPU, memory, network usage
3. **Health Check**: Render pings `/` every 30 seconds (configured in Dockerfile)
4. **Database**: Render PostgreSQL dashboard for connections

## Cost

- **Free tier**: Spins down after 15 min inactivity (free but slow)
- **Starter plan** ($7/mo): Always-on, recommended
- **PostgreSQL**: Free tier 256MB; upgrade as needed

## Local Development Without Docker

You can still develop without Docker:

```bash
# Install Node dependencies
npm install

# Install Python dependencies
pip install -r requirements.txt

# Download model files
mkdir -p models
curl -L https://github.com/nazdridoy/kokoro-tts/releases/download/v1.0.0/kokoro-v1.0.onnx -o models/kokoro-v1.0.onnx
curl -L https://github.com/nazdridoy/kokoro-tts/releases/download/v1.0.0/voices-v1.0.bin -o models/voices-v1.0.bin

# Run development server
npm run dev
```

But for production, Docker is recommended.

## Additional Resources

- [Render Documentation](https://render.com/docs)
- [Deploy with Docker on Render](https://render.com/docs/docker)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [Multi-stage Builds](https://docs.docker.com/build/building/multi-stage/)
