
try:
    print("Importing numpy...")
    import numpy
    print("Numpy imported.")
except ImportError as e:
    print(f"Numpy failed: {e}")

try:
    print("Importing pandas...")
    import pandas
    print("Pandas imported.")
except ImportError as e:
    print(f"Pandas failed: {e}")

try:
    print("Importing crewai...")
    import crewai
    print("CrewAI imported.")
except ImportError as e:
    print(f"CrewAI failed: {e}")
