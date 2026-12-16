import json
from datetime import time

from app.models.attendance_setting import AttendanceSetting


DEFAULT_ATTENDANCE_SETTINGS = {
    "start_time": time(9, 0),
    "end_time": time(18, 0),
    "break_duration": 60,
    "grace_period": 15,
    "working_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
}


def get_attendance_settings(db):
    setting = db.query(AttendanceSetting).filter(AttendanceSetting.id == 1).first()
    if setting is None:
        return DEFAULT_ATTENDANCE_SETTINGS.copy()

    working_days = setting.working_days
    if isinstance(working_days, str):
        working_days = json.loads(working_days)

    return {
        "start_time": setting.start_time,
        "end_time": setting.end_time,
        "break_duration": setting.break_duration,
        "grace_period": setting.grace_period,
        "working_days": working_days,
    }


def required_working_minutes(settings):
    start_minutes = settings["start_time"].hour * 60 + settings["start_time"].minute
    end_minutes = settings["end_time"].hour * 60 + settings["end_time"].minute
    return max(0, end_minutes - start_minutes - settings["break_duration"])
