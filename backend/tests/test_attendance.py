
from datetime import datetime, timedelta

from app.services import attendance_service


# Create a test employee
email = "forgottencheckin@gmail.com"

# Simulate an unfinished session from yesterday
yesterday = datetime.now() - timedelta(days=1)

attendance_service.active_sessions[email] = {
    "employeeEmail": email,
    "loginTime": yesterday
}

# Try checking in today
result = attendance_service.check_in(email)

print("New check-in:", result)

# Check yesterday's attendance
old_records = [
    record
    for record in attendance_service.attendance_records
    if record["employeeEmail"] == email
]

print("Previous attendance:", old_records)

# Verify the result
assert old_records[0]["status"] == "Incomplete"
assert email in attendance_service.active_sessions

print("Forgotten check-out test PASSED!")
