# CrewAI Workflow Demo

This project demonstrates a simple agent workflow using CrewAI to process Excel transaction data.

## Prerequisites

- **Python 3.10+**: Installed.
- **OpenAI API Key**: **REQUIRED**. CrewAI uses OpenAI by default. You must set this environment variable before running the script.

### Setting the API Key
**PowerShell:**
```powershell
$env:OPENAI_API_KEY="sk-YOUR_API_KEY_HERE"
```

**Command Prompt:**
```cmd
set OPENAI_API_KEY=sk-YOUR_API_KEY_HERE
```

## Setup (Already Completed)

The environment is already set up in `venv`.

## Quick Start

You can now run the entire dashboard with a single command:
```powershell
python run.py
```

## Running the Workflow (Manual)

## Project Structure
- `create_data.py`: Generates dummy `transactions.xlsx`. (Already run)
- `tools.py`: Contains the `ExcelSearchTool`.
- `main.py`: Defines the agents and tasks.
- `transactions.xlsx`: The data file.
