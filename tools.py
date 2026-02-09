from crewai.tools import BaseTool
import pandas as pd
from typing import Type
from pydantic import BaseModel, Field

class ExcelSearchToolInput(BaseModel):
    """Input for ExcelSearchTool."""
    file_path: str = Field(..., description="The path to the Excel file to read.")

class ExcelSearchTool(BaseTool):
    name: str = "read_excel"
    description: str = "Read an Excel file. Input: file_path (string). Output: content of the file."
    args_schema: Type[BaseModel] = ExcelSearchToolInput

    def _run(self, file_path: str) -> str:
        try:
            # Ensure the path is absolute or relative to the script
            df = pd.read_excel(file_path)
            return df.to_string(index=False)
        except Exception as e:
            return f"Error reading file {file_path}: {str(e)}"
