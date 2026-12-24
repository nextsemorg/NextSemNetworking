"""
Lab 04B: TCP Echo Client (Raw Sockets)
Goal: Connect to 127.0.0.1:9090, send a message, and print the server's reply.
Run in Terminal 2: python 04_tcp_echo_client.py
"""
import socket

HOST = "127.0.0.1"
PORT = 9090


def send_message(msg: str) -> None:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as client:
        client.connect((HOST, PORT))
        client.sendall(msg.encode("utf-8"))
        response = client.recv(1024).decode("utf-8", errors="replace")
        print(f"Server replied -> {response}")


if __name__ == "__main__":
    text = input("Enter message to send: ") or "hello from python socket"
    send_message(text)
