import os
import json
from crewai.agent import Agent
from crewai.task import Task
from crewai.crew import Crew
from crewai.process import Process
from tools import ExcelSearchTool
from crewai import LLM

# Configure Ollama Local Model
ollama_llm = LLM(
    model="ollama/llama3.2:1b",
    base_url="http://localhost:11434"
)

# Define the tool
excel_tool = ExcelSearchTool()

def load_config():
    config_path = os.path.join(os.path.dirname(__file__), 'config.json')
    if not os.path.exists(config_path):
        return None
    with open(config_path, 'r') as f:
        return json.load(f)

def create_crew(config=None):
    if config is None:
        config = load_config()
    
    if config is None:
        raise ValueError("Configuration not found.")

    # 1. Create Agents
    agents_dict = {}
    for a_cfg in config['agents']:
        # Support per-agent LLM or fallback to default
        agent_llm = ollama_llm
        if 'llm' in a_cfg:
            agent_llm = LLM(model=a_cfg['llm'], base_url="http://localhost:11434")

        # Tool mapping logic
        agent_tools = []
        if 'tools' in a_cfg:
            for tool_id in a_cfg['tools']:
                if tool_id == 'read_excel':
                    agent_tools.append(excel_tool)

        agents_dict[a_cfg['id']] = Agent(
            role=a_cfg['role'],
            goal=a_cfg['goal'],
            backstory=a_cfg['backstory'],
            tools=agent_tools,
            verbose=True,
            allow_delegation=a_cfg.get('allow_delegation', False),
            llm=agent_llm
        )
    
    # 2. Create Tasks and chain them dynamically
    tasks = []
    task_map = {}
    for i, t_cfg in enumerate(config['tasks']):
        agent = agents_dict.get(t_cfg['agent_id'])
        if not agent:
            continue

        task = Task(
            description=t_cfg['description'],
            agent=agent,
            expected_output=t_cfg['expected_output']
        )
        
        # Simple sequential chaining: if it's not the first task, depend on the previous one
        if i > 0 and len(tasks) > 0:
            task.context = [tasks[-1]]
            
        tasks.append(task)
        task_map[t_cfg['id']] = task
        
    # 3. Assemble Crew
    process_type = Process.sequential
    if config.get('process') == 'hierarchical':
        process_type = Process.hierarchical

    return Crew(
        agents=list(agents_dict.values()),
        tasks=tasks,
        verbose=True,
        process=process_type
    )

def run_workflow():
    print("Starting CrewAI Workflow with Ollama (llama3.2:1b)...")
    try:
        crew = create_crew()
        result = crew.kickoff()
        print("######################")
        print("Final Result:")
        print(result)
        return result
    except Exception as e:
        print(f"Error running workflow: {e}")
        return None

if __name__ == "__main__":
    run_workflow()
