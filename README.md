# ESP32 MicroPython BLE Chat System

This project enables two WeChat Mini Programs to chat with each other via an ESP32 running MicroPython. The ESP32 acts as a BLE (Bluetooth Low Energy) server that relays messages between the two connected clients.

## Architecture

```
┌─────────────────┐         ┌─────────────────┐
│  WeChat Mini    │   BLE   │     ESP32       │   BLE   │  WeChat Mini    │
│  Program (1)    │◄───────►│  MicroPython    │◄───────►│  Program (2)    │
│                 │         │   BLE Server    │         │                 │
└─────────────────┘         └─────────────────┘         └─────────────────┘
```

## Components

### 1. ESP32 MicroPython Code (`esp32_main.py`)

The ESP32 runs a BLE UART service that:
- Advertises as "MicroPythonChat"
- Accepts up to 2 simultaneous connections
- Relays messages from one client to the other
- Shows connection status on the built-in LED (GPIO 2)

**Features:**
- Standard Nordic UART Service (NUS) UUIDs
- Automatic message relay between clients
- Connection/disconnection notifications
- Player identification (Player1, Player2)

### 2. WeChat Mini Program (`wechat_miniprogram.js`)

A complete WeChat Mini Program that:
- Scans for the ESP32 BLE device
- Connects and establishes communication
- Sends and receives messages in real-time
- Displays chat history with timestamps

**Files included (in comments):**
- `app.js` - Main application logic
- `pages/index/index.js` - Chat interface logic
- `pages/index/index.wxml` - UI template
- `pages/index/index.wxss` - Styles
- `app.json` - Configuration
- `project.config.json` - Project settings

## Setup Instructions

### ESP32 Setup

1. **Install MicroPython on ESP32:**
   - Download MicroPython firmware from https://micropython.org/download/
   - Flash to your ESP32 using esptool:
     ```bash
     esptool.py --chip esp32 erase_flash
     esptool.py --chip esp32 write_flash -z 0x1000 esp32-micropython.bin
     ```

2. **Upload the code:**
   - Use tools like Thonny IDE, uPyCraft, or ampy
   - Upload `esp32_main.py` as `main.py` to the ESP32
   - Reset the ESP32

3. **Verify operation:**
   - The ESP32 should start advertising as "MicroPythonChat"
   - Serial output will show connection status

### WeChat Mini Program Setup

1. **Install WeChat DevTools:**
   - Download from https://developers.weixin.qq.com/miniprogram/en/dev/devtools/download.html

2. **Create a new project:**
   - Open WeChat DevTools
   - Create new Mini Program project
   - Enter your AppID (or use test ID for development)

3. **Add the code:**
   - Copy the JavaScript code from `wechat_miniprogram.js` to `pages/index/index.js`
   - Extract and create the WXML, WXSS, and JSON files from the commented sections
   - Update `project.config.json` with your AppID

4. **Test on real device:**
   - BLE requires a physical device (won't work in simulator)
   - Build and run on your phone
   - Scan for the ESP32 device

## Usage

1. **Start the ESP32:**
   - Power on the ESP32
   - Wait for it to start advertising (LED may blink)

2. **Connect first user:**
   - Open the WeChat Mini Program
   - Tap "Scan Device"
   - Wait for connection
   - Status will show "Waiting for second player..."

3. **Connect second user:**
   - Second user opens the Mini Program on another phone
   - Tap "Scan Device"
   - Both users will be notified when chat starts

4. **Chat:**
   - Type messages and tap "Send"
   - Messages are relayed through the ESP32
   - Format: "Player1: message" or "Player2: message"

## Technical Details

### BLE Service UUIDs
- **Service:** `6E400001-B5A3-F393-E0A9-E50E24DCCA9E`
- **RX Characteristic:** `6E400002-B5A3-F393-E0A9-E50E24DCCA9E` (Write)
- **TX Characteristic:** `6E400003-B5A3-F393-E0A9-E50E24DCCA9E` (Notify)

### Message Flow
1. User A types message → WeChat App
2. WeChat App writes to RX characteristic
3. ESP32 receives via BLE interrupt
4. ESP32 formats message with sender ID
5. ESP32 notifies TX characteristic to User B
6. User B's app receives and displays message

### Limitations
- Maximum 2 simultaneous connections
- Message size limited to 256 bytes (BLE MTU)
- Range: ~10 meters (depending on environment)
- Requires line-of-sight for best performance

## Troubleshooting

**ESP32 not advertising:**
- Check power supply
- Verify MicroPython is installed correctly
- Check serial output for errors

**WeChat can't find device:**
- Ensure Bluetooth is enabled on phone
- Make sure ESP32 is within range
- Check that no other device is connected
- Restart ESP32

**Messages not sending:**
- Verify both clients are connected
- Check ESP32 serial output for errors
- Ensure message length is reasonable

**Connection drops:**
- Move devices closer together
- Reduce interference (WiFi, other BLE devices)
- Check ESP32 power stability

## License

This project is provided as-is for educational purposes. Feel free to modify and distribute.

## Contributing

Suggestions for improvements are welcome:
- Add message encryption for privacy
- Support more than 2 clients
- Add file/image transfer capability
- Implement message history on ESP32
- Add WiFi connectivity for remote access
