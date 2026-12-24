"""
Lab 02: Ping & Latency Monitor
Goal: Ping multiple hosts and log UP/DOWN status with timestamps.
Run: python 02_ping_monitor.py
"""
import platform
import subprocess
from datetime import datetime

HOSTS = ["8.8.8.8", "1.1.1.1", "github.com"]


def ping_host(host: str) -> bool:
    flag = "-n" if platform.system().lower() == "windows" else "-c"
    res = subprocess.run(
        ["ping", flag, "1", host],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return res.returncode == 0


if __name__ == "__main__":
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{now}] Network Reachability Check")
    for h in HOSTS:
        state = "UP" if ping_host(h) else "DOWN"
        print(f"  {h:<18} : {state}")
