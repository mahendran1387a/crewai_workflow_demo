import pandas as pd
from datetime import datetime, timedelta
import random

def create_dummy_data():
    transactions = []
    start_date = datetime.now() - timedelta(days=30)
    
    for i in range(20):
        amount = random.randint(10, 500)
        desc = f"Transaction {i+1}"
        date = start_date + timedelta(days=random.randint(0, 30))
        transactions.append({
            "TransactionID": i+1,
            "Date": date.strftime("%Y-%m-%d"),
            "Amount": amount,
            "Description": desc
        })
        
    df = pd.DataFrame(transactions)
    df.to_excel("transactions.xlsx", index=False)
    print("Dummy data created: transactions.xlsx")

if __name__ == "__main__":
    create_dummy_data()
