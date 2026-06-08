import os
import json
import re
from typing import Dict, Any, List
from openai import OpenAI
import database as db

client = None

def get_client() -> OpenAI:
    global client
    if client is None:
        client = OpenAI(
            api_key=os.environ.get("GROQ_API_KEY"),
            base_url="https://api.groq.com/openai/v1"
        )
    return client

MODEL_ID = "llama-3.3-70b-versatile"

def nlu_and_sql_agent(query: str, schema: str, schema_name: str, error_context: str = None) -> Dict[str, Any]:
    """
    Combines NLU, Schema-Aware SQL Generation, and Explainability into one structured LLM call.
    """
    prompt = f"""You are an expert Data Analyst Agent working with a PostgreSQL database.
You are currently operating in the database schema: "{schema_name}"

Here is the schema structure of the tables available to you:
{schema}

The user's query is: "{query}"

Rules:
1. Analyze the intent of the query, determine which tables and columns are needed.
2. Write a purely READ-ONLY PostgreSQL query to get the data.
3. Do NOT prefix table names with the schema name. Use table names directly.
4. Return ALL relevant rows — do NOT add LIMIT unless the user explicitly asks for a top-N result.
5. If the user asks for a ranking or top-N, include ORDER BY and LIMIT accordingly.
6. Always SELECT meaningful columns, not just counts — include labels/names alongside numeric values.
7. Also provide an 'explanation' string written for a non-technical stakeholder.
"""
    if error_context:
        prompt += f"\nNote: A previous attempt generated an error: {error_context}. Please fix the SQL query."

    prompt += """
Return ONLY a valid JSON object matching the following structure exactly (do NOT wrap in markdown code blocks like ```json):
{
    "intent": "A short sentence describing what the user wants",
    "sql": "The raw PostgreSQL query (make sure it's valid, NO CREATE/DROP/INSERT/UPDATE/ALTER)",
    "explanation": "A non-technical explanation of how you answered the question and which tables/columns were relied upon."
}
"""
    response = get_client().chat.completions.create(
        model=MODEL_ID,
        messages=[{"role": "user", "content": prompt}]
    )

    text = response.choices[0].message.content.strip()
    # Clean possible markdown formatting
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]

    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        return {"intent": "Failed to parse intent", "sql": "", "explanation": f"JSON parse error: {str(e)}"}


def safety_agent(sql: str) -> str:
    """Validates that the SQL is read-only."""
    forbidden = ["DROP", "DELETE", "UPDATE", "INSERT", "ALTER", "CREATE", "REPLACE", "TRUNCATE", "GRANT", "REVOKE"]
    sql_upper = sql.upper()
    for word in forbidden:
        if re.search(rf"\b{word}\b", sql_upper):
            return f"Unsafe keyword '{word}' detected. Only SELECT queries are permitted."
    return None


def insight_agent(query: str, sql: str, data_rows: list, data_columns: list) -> Dict[str, Any]:
    """Generates rich markdown insights, a table title, and recommends the best visualization."""
    data_sample = data_rows[:30]
    row_count = len(data_rows)

    prompt = f"""You are an expert Insight & Data Visualization Agent.

The user asked: "{query}"
The SQL used: "{sql}"
Total rows returned: {row_count}
Column names: {data_columns}
Sample data (up to 30 rows): {data_sample}

Your tasks:
1. Write a SHORT, specific table title (max 8 words) that describes what this data shows. Put it in "table_title".
2. Write a rich markdown insight summary in "insight_summary". Always include:
   - 2-4 bullet points with **bold** key findings
   - Specific numbers from the data (e.g. highest value, lowest, totals, averages if relevant)
   - A 1-sentence actionable conclusion
3. Choose the BEST chart type from: "bar", "line", "pie", "scatter", "none"
   - Use "bar" for comparisons across categories
   - Use "line" for trends over time or sequences
   - Use "pie" for proportions/shares (use only if ≤ 8 categories)
   - Use "scatter" for correlations between two numeric columns
   - Use "none" if the data has only 1 row or is not suitable for a chart
4. Identify "chart_labels_col" (the column for X-axis labels / categories) and "chart_data_col" (the numeric Y-axis column).
   - These MUST exactly match column names from: {data_columns}
   - If no suitable columns exist, use empty strings.

Return ONLY a valid JSON object (no markdown wrapper):
{{
    "table_title": "Short descriptive title",
    "insight_summary": "## Key Insights\\n\\n- **Finding 1**: ...",
    "chart_type": "bar|line|pie|scatter|none",
    "chart_labels_col": "exact column name or empty string",
    "chart_data_col": "exact column name or empty string"
}}
"""
    response = get_client().chat.completions.create(
        model=MODEL_ID,
        messages=[{"role": "user", "content": prompt}]
    )

    text = response.choices[0].message.content.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]

    text = text.strip()
    try:
        result = json.loads(text)
        # Validate column names exist
        cols = data_columns
        if result.get("chart_labels_col") not in cols:
            result["chart_labels_col"] = ""
        if result.get("chart_data_col") not in cols:
            result["chart_data_col"] = ""
        return result
    except json.JSONDecodeError:
        return {
            "table_title": "Query Results",
            "insight_summary": "Data retrieved successfully.",
            "chart_type": "none",
            "chart_labels_col": "",
            "chart_data_col": ""
        }


def process_pipeline(user_query: str, schema_name: str) -> Dict[str, Any]:
    """The orchestrator: runs the multi-agent flow for a specific tenant."""
    schema_str = db.get_schema(schema_name)

    error_context = None
    sql = ""
    intent = ""
    explanation = ""

    for attempt in range(3):
        # 1. NLU & SQL Generation
        gen_result = nlu_and_sql_agent(user_query, schema_str, schema_name, error_context)
        sql = gen_result.get("sql", "")
        intent = gen_result.get("intent", "Unknown")
        explanation = gen_result.get("explanation", "No explanation.")

        # 2. Safety Validation
        safety_error = safety_agent(sql)
        if safety_error:
            error_context = safety_error
            continue

        # 3. Execution
        exec_result = db.execute_tenant_read_query(sql, schema_name)
        if exec_result["error"]:
            error_context = exec_result["error"]
            continue

        # Execution successful
        data_columns = exec_result["columns"]
        data_rows = exec_result["rows"]

        # 4. Insight Generation
        insight_result = insight_agent(user_query, sql, data_rows, data_columns)

        return {
            "query": user_query,
            "intent": intent,
            "sql": sql,
            "explanation": explanation,
            "data_columns": data_columns,
            "data_rows": data_rows,
            "table_title": insight_result.get("table_title", "Results"),
            "insight_summary": insight_result.get("insight_summary", ""),
            "chart_type": insight_result.get("chart_type", "none"),
            "chart_labels_col": insight_result.get("chart_labels_col", ""),
            "chart_data_col": insight_result.get("chart_data_col", ""),
            "error": None
        }

    return {
        "query": user_query,
        "intent": intent,
        "sql": sql,
        "explanation": explanation,
        "data_columns": [],
        "data_rows": [],
        "table_title": "",
        "insight_summary": "",
        "chart_type": "none",
        "chart_labels_col": "",
        "chart_data_col": "",
        "error": f"Failed to generate valid SQL after 3 attempts. Last error: {error_context}"
    }
