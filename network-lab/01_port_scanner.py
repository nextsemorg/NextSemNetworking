"""
Lab 01: TCP Port Scanner (Hand-Written Practice)
Goal: Check whether common ports (22, 80, 443, 3389) are open on a target host.
Run: python 01_port_scanner.py
"""
import socket

TARGET_HOST = "127.0.0.1"  # Try "scanme.nmap.org" or your local router IP
PORTS = [22, 80, 443, 3389, 8080]


def check_port(host: str, port: int, timeout: float = 1.0) -> bool:
    # Create a TCP/IPv4 socket and test connection with connect_ex()
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(timeout)
        result = sock.connect_ex((host, port))
        return result == 0


if __name__ == "__main__":
    print(f"Scanning {TARGET_HOST}...")
    for port in PORTS:
        status = "OPEN" if check_port(TARGET_HOST, port) else "CLOSED"
        print(f"  Port {port:<5} -> {status}")
