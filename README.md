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

## Running the Workflow

1.  Navigate to the project directory:
    ```powershell
    cd C:\Users\ASUS\.gemini\antigravity\scratch\crewai_workflow_demo
    ```

2.  Activate the virtual environment:
    ```powershell
    venv\Scripts\activate
    ```

3.  Set your API Key (see above).

4.  Run the main script:
    ```powershell
    python main.py
    ```

## Project Structure
- `create_data.py`: Generates dummy `transactions.xlsx`. (Already run)
- `tools.py`: Contains the `ExcelSearchTool`.
- `main.py`: Defines the agents and tasks.
- `transactions.xlsx`: The data file.
