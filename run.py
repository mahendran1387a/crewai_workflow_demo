import subprocess
import sys
import os

def run_dashboard():
    print("🚀 Starting CrewAI Workflow Dashboard...")
    dashboard_path = os.path.join(os.path.dirname(__file__), "dashboard", "server.py")
    
    # Use the current python interpreter to run the server
    try:
        subprocess.run([sys.executable, dashboard_path], check=True)
    except KeyboardInterrupt:
        print("\n👋 Dashboard stopped.")
    except Exception as e:
        print(f"❌ Error starting dashboard: {e}")

if __name__ == "__main__":
    run_dashboard()
