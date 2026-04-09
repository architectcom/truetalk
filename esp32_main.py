"""
ESP32 MicroPython BLE Chat Relay Server

This script turns the ESP32 into a BLE server that allows two WeChat Mini Programs
to connect and chat with each other. The ESP32 acts as a relay, forwarding messages
from one client to the other.

Features:
- Supports two simultaneous BLE connections
- Relays messages between connected clients
- Uses UART service for communication
- LED indicator for connection status

Usage:
1. Upload this file as main.py to your ESP32
2. Reset the ESP32
3. The ESP32 will start advertising as "MicroPythonChat"
4. Connect two WeChat Mini Programs to the ESP32
5. Messages sent from one client will be relayed to the other
"""

import bluetooth
import random
import struct
import time
from micropython import const

# BLE UUIDs for UART service
UART_SERVICE_UUID = bluetooth.UUID("6E400001-B5A3-F393-E0A9-E50E24DCCA9E")
UART_RX_CHAR_UUID = bluetooth.UUID("6E400002-B5A3-F393-E0A9-E50E24DCCA9E")
UART_TX_CHAR_UUID = bluetooth.UUID("6E400003-B5A3-F393-E0A9-E50E24DCCA9E")

# BLE events
_IRQ_CENTRAL_CONNECT = const(1)
_IRQ_CENTRAL_DISCONNECT = const(2)
_IRQ_GATTS_WRITE = const(3)

# Maximum clients supported
MAX_CLIENTS = 2

class BLEDART:
    def __init__(self, ble):
        self._ble = ble
        self._ble.active(True)
        self._ble.irq(self._irq)
        
        # Store connected clients
        self._clients = []
        self._tx_handles = {}
        
        # Register services
        ((self._rx_handle, self._tx_handle),) = self._ble.gatts_register_services(
            (UART_SERVICE_UUID,
             (UART_RX_CHAR_UUID, bluetooth.FLAG_WRITE,),
             (UART_TX_CHAR_UUID, bluetooth.FLAG_READ | bluetooth.FLAG_NOTIFY,))
        )
        
        # Set initial values
        self._ble.gatts_set_buffer(self._rx_handle, 256, True)
        self._ble.gatts_set_buffer(self._tx_handle, 256, False)
        
        # Start advertising
        self._advertise()
    
    def _irq(self, event, data):
        if event == _IRQ_CENTRAL_CONNECT:
            conn_handle, addr_type, addr = data
            print(f"Client connected: {addr}")
            
            if len(self._clients) < MAX_CLIENTS:
                self._clients.append(conn_handle)
                self._tx_handles[conn_handle] = self._tx_handle
                
                # Send welcome message
                self._send_message(conn_handle, "Connected to ESP32 Chat Server\r\n")
                
                if len(self._clients) == 1:
                    self._send_message(conn_handle, "Waiting for second player...\r\n")
                elif len(self._clients) == 2:
                    # Notify both clients that chat can begin
                    self._send_message(self._clients[0], "Second player joined! Chat started!\r\n")
                    self._send_message(self._clients[1], "You joined! Chat started!\r\n")
            else:
                # Disconnect if already full
                print("Server full, disconnecting client")
                self._ble.gap_disconnect(conn_handle)
        
        elif event == _IRQ_CENTRAL_DISCONNECT:
            conn_handle, addr_type, addr = data
            print(f"Client disconnected: {addr}")
            
            if conn_handle in self._clients:
                self._clients.remove(conn_handle)
                if conn_handle in self._tx_handles:
                    del self._tx_handles[conn_handle]
                
                # Notify remaining client
                if len(self._clients) == 1:
                    self._send_message(self._clients[0], "Other player disconnected.\r\n")
        
        elif event == _IRQ_GATTS_WRITE:
            conn_handle, value_handle = data
            if value_handle == self._rx_handle:
                # Get the received data
                data_bytes = self._ble.gatts_read(self._rx_handle)
                
                try:
                    message = data_bytes.decode('utf-8').strip()
                    print(f"Received from {conn_handle}: {message}")
                    
                    # Relay message to the other client
                    if message and len(self._clients) == 2:
                        for client in self._clients:
                            if client != conn_handle:
                                # Format: "Player X: message"
                                sender_id = self._clients.index(conn_handle) + 1
                                formatted_msg = f"Player{sender_id}: {message}\r\n"
                                self._send_message(client, formatted_msg)
                
                except Exception as e:
                    print(f"Error processing message: {e}")
    
    def _send_message(self, conn_handle, message):
        """Send a message to a specific client"""
        try:
            data = message.encode('utf-8')
            self._ble.gatts_notify(conn_handle, self._tx_handles[conn_handle], data)
        except Exception as e:
            print(f"Error sending message: {e}")
    
    def _advertise(self):
        """Start BLE advertising"""
        adv_data = self._encode_adv_data()
        self._ble.gap_advertise(100000, adv_data)
        print("ESP32 Chat Server advertising...")
    
    def _encode_adv_data(self):
        """Encode advertising data"""
        # Device name
        name = b"MicroPythonChat"
        adv_type = const(0x09)  # Complete local name
        
        # Build advertising packet
        adv_data = bytearray()
        adv_data.append(len(name) + 1)  # Length
        adv_data.append(adv_type)       # Type
        adv_data.extend(name)           # Name
        
        return adv_data
    
    def is_connected(self):
        """Check if any clients are connected"""
        return len(self._clients) > 0
    
    def client_count(self):
        """Return number of connected clients"""
        return len(self._clients)


def main():
    print("Starting ESP32 BLE Chat Server...")
    
    # Initialize BLE
    ble = bluetooth.BLE()
    
    # Create UART service
    uart = BLEDART(ble)
    
    print("Server ready. Waiting for connections...")
    print("Connect up to 2 WeChat Mini Programs")
    
    # Main loop
    while True:
        # Status update every 10 seconds
        print(f"\n--- Status ---")
        print(f"Connected clients: {uart.client_count()}/{MAX_CLIENTS}")
        
        # Blink LED on boot pin if available (optional)
        try:
            from machine import Pin
            led = Pin(2, Pin.OUT)
            led.value(uart.is_connected())
        except:
            pass
        
        time.sleep(10)


if __name__ == "__main__":
    main()
