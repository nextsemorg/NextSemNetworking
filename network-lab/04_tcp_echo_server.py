"""
Lab 04A: TCP Echo Server (Raw Sockets)
Goal: Listen on 127.0.0.1:9090, accept a client, and echo back uppercase text.
Run in Terminal 1: python 04_tcp_echo_server.py
"""
import socket

HOST = "127.0.0.1"
PORT = 9090


def start_server() -> None:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv:
        srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        srv.bind((HOST, PORT))
        srv.listen(5)
        print(f"TCP Echo Server listening on {HOST}:{PORT} ...")
        while True:
            conn, addr = srv.accept()
            with conn:
                print(f"Connected by {addr}")
                data = conn.recv(1024)
                if not data:
                    continue
                reply = f"ECHO: {data.decode('utf-8', errors='replace').upper()}"
                conn.sendall(reply.encode("utf-8"))


if __name__ == "__main__":
    start_server()
