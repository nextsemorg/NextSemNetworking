"""
Lab 03: DNS Lookup & SSL Certificate Expiry Checker
Goal: Resolve a domain's IPv4 address and check days remaining on its TLS certificate.
Run: python 03_dns_ssl_checker.py
"""
import socket
import ssl
from datetime import datetime, timezone

DOMAINS = ["nextsem.online", "github.com", "google.com"]


def inspect_domain(domain: str) -> None:
    ip = socket.gethostbyname(domain)
    ctx = ssl.create_default_context()
    with socket.create_connection((domain, 443), timeout=5) as raw_sock:
        with ctx.wrap_socket(raw_sock, server_hostname=domain) as tls_sock:
            cert = tls_sock.getpeercert()
            not_after = cert["notAfter"]
            expiry = datetime.strptime(not_after, "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
            days_left = (expiry - datetime.now(timezone.utc)).days
            print(f"  {domain:<16} | IP: {ip:<16} | SSL expires in {days_left} days")


if __name__ == "__main__":
    for d in DOMAINS:
        try:
            inspect_domain(d)
        except Exception as exc:
            print(f"  {d:<16} | ERROR: {exc}")
