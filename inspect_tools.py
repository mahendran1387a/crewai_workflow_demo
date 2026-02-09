
try:
    import crewai_tools
    print("crewai_tools dir:", dir(crewai_tools))
except ImportError as e:
    print("crewai_tools import failed:", e)

try:
    import crewai.tools
    print("crewai.tools dir:", dir(crewai.tools))
except ImportError as e:
    print("crewai.tools import failed:", e)
