import os
import sys
import json
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
import uvicorn

# Add parent directory to path to import main
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from main import create_crew

app = FastAPI()

# Ensure dashboard/static directory exists
static_dir = os.path.join(os.path.dirname(__file__), "static")
if not os.path.exists(static_dir):
    os.makedirs(static_dir)

# Serve static files
app.mount("/static", StaticFiles(directory=static_dir), name="static")

CONFIG_PATH = os.path.join(os.path.dirname(__file__), "..", "config.json")

def load_config():
    with open(CONFIG_PATH, "r") as f:
        return json.load(f)

def save_config(config):
    with open(CONFIG_PATH, "w") as f:
        json.dump(config, f, indent=4)

@app.get("/config")
async def get_config():
    return load_config()

@app.get("/tools")
async def get_tools():
    # In a real enterprise app, this would scan a tools directory
    return [
        {"id": "read_excel", "name": "Excel Reader", "description": "Reads data from .xlsx files"},
        {"id": "web_search", "name": "Web Search", "description": "Search the internet for real-time info"},
        {"id": "data_analysis", "name": "Python Analyzer", "description": "Execute python code for deep analysis"}
    ]

@app.get("/models")
async def get_models():
    return [
        "ollama/llama3.2:1b",
        "ollama/llama3.1:8b",
        "ollama/mistral:latest",
        "gpt-4o",
        "gpt-4-turbo"
    ]

@app.post("/config")
async def update_config(config: dict):
    save_config(config)
    return {"status": "success"}

@app.post("/run")
async def run_crew():
    try:
        config = load_config()
        crew = create_crew(config)
        result = crew.kickoff()
        return {"status": "success", "output": str(result)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/", response_class=HTMLResponse)
async def get_index():
    with open(os.path.join(static_dir, "index.html"), "r", encoding="utf-8") as f:
        return f.read()

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
