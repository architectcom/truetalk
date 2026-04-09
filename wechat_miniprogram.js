/**
 * WeChat Mini Program - BLE Chat Client
 * 
 * This mini program connects to the ESP32 BLE server and enables chat
 * between two users. It uses the standard BLE UART service.
 * 
 * Setup Instructions:
 * 1. Open WeChat DevTools
 * 2. Create a new Mini Program project
 * 3. Replace all files with the code below
 * 4. Test on a real device (BLE requires hardware)
 */

// app.js
App({
  globalData: {
    bleConnected: false,
    deviceId: null,
    serviceId: '6E400001-B5A3-F393-E0A9-E50E24DCCA9E',
    writeCharId: '6E400002-B5A3-F393-E0A9-E50E24DCCA9E',
    notifyCharId: '6E400003-B5A3-F393-E0A9-E50E24DCCA9E',
    messages: [],
    isPlayer1: true
  },

  onLaunch() {
    console.log('App launched');
  }
});

// pages/index/index.js
const app = getApp();

Page({
  data: {
    isConnected: false,
    isScanning: false,
    messages: [],
    inputText: '',
    statusText: 'Click "Scan Device" to start'
  },

  onLoad() {
    // Initialize Bluetooth adapter
    this.initBluetooth();
  },

  initBluetooth() {
    wx.openBluetoothAdapter({
      success: (res) => {
        console.log('Bluetooth adapter initialized', res);
        this.checkBluetoothState();
      },
      fail: (err) => {
        console.error('Failed to initialize Bluetooth', err);
        this.setData({
          statusText: 'Bluetooth init failed. Check permissions.'
        });
      }
    });
  },

  checkBluetoothState() {
    wx.getBluetoothAdapterState({
      success: (res) => {
        if (res.available && res.discovering === false) {
          this.setData({
            statusText: 'Ready to scan'
          });
        } else if (!res.available) {
          this.setData({
            statusText: 'Bluetooth not available'
          });
        }
      }
    });
  },

  startScan() {
    const that = this;
    
    this.setData({
      isScanning: true,
      statusText: 'Scanning for devices...'
    });

    // Clear previous messages
    this.setData({ messages: [] });
    app.globalData.messages = [];

    wx.startBluetoothDevicesDiscovery({
      allowDuplicatesKey: false,
      success: (res) => {
        console.log('Discovery started', res);
        
        // Listen for discovered devices
        wx.onBluetoothDeviceFound(function(res) {
          res.devices.forEach(device => {
            // Look for our ESP32 device
            if (device.name && device.name.includes('MicroPythonChat')) {
              console.log('Found ESP32 device:', device);
              
              wx.stopBluetoothDevicesDiscovery({
                success: () => {
                  that.setData({
                    isScanning: false,
                    statusText: 'Device found! Connecting...'
                  });
                  
                  that.connectToDevice(device.deviceId);
                }
              });
            }
          });
        });

        // Timeout after 10 seconds
        setTimeout(() => {
          if (that.data.isScanning) {
            wx.stopBluetoothDevicesDiscovery();
            that.setData({
              isScanning: false,
              statusText: 'No device found. Make sure ESP32 is powered.'
            });
          }
        }, 10000);
      },
      fail: (err) => {
        console.error('Scan failed', err);
        that.setData({
          isScanning: false,
          statusText: 'Scan failed: ' + err.errMsg
        });
      }
    });
  },

  connectToDevice(deviceId) {
    const that = this;
    
    app.globalData.deviceId = deviceId;

    wx.createBLEConnection({
      deviceId: deviceId,
      success: (res) => {
        console.log('Connected to device', res);
        that.setData({
          statusText: 'Connected! Discovering services...'
        });
        
        that.discoverServices();
      },
      fail: (err) => {
        console.error('Connection failed', err);
        that.setData({
          statusText: 'Connection failed: ' + err.errMsg
        });
      }
    });
  },

  discoverServices() {
    const that = this;
    
    wx.getBLEDeviceServices({
      deviceId: app.globalData.deviceId,
      success: (res) => {
        console.log('Services discovered:', res.services);
        
        // Find UART service
        const uartService = res.services.find(s => 
          s.uuid.toUpperCase().includes(app.globalData.serviceId.split('-')[0])
        );
        
        if (uartService) {
          that.setData({
            statusText: 'UART service found. Setting up characteristics...'
          });
          that.setupCharacteristics();
        } else {
          that.setData({
            statusText: 'UART service not found'
          });
        }
      },
      fail: (err) => {
        console.error('Service discovery failed', err);
        that.setData({
          statusText: 'Service discovery failed'
        });
      }
    });
  },

  setupCharacteristics() {
    const that = this;
    
    // Enable notifications on TX characteristic
    wx.notifyBLECharacteristicValueChange({
      deviceId: app.globalData.deviceId,
      serviceId: app.globalData.serviceId,
      characteristicId: app.globalData.notifyCharId,
      state: true,
      success: (res) => {
        console.log('Notifications enabled', res);
        
        // Listen for incoming messages
        wx.onBLECharacteristicValueChange((res) => {
          const message = that.bufferToString(res.value);
          console.log('Received message:', message);
          
          if (message.trim()) {
            that.addMessage(message);
          }
        });
        
        that.setData({
          isConnected: true,
          statusText: 'Connected! Ready to chat.'
        });
        
        app.globalData.bleConnected = true;
      },
      fail: (err) => {
        console.error('Failed to enable notifications', err);
        that.setData({
          statusText: 'Failed to setup: ' + err.errMsg
        });
      }
    });
  },

  sendMessage() {
    const that = this;
    const text = this.data.inputText.trim();
    
    if (!text || !app.globalData.bleConnected) {
      return;
    }

    // Convert string to ArrayBuffer
    const buffer = this.stringToBuffer(text);
    
    wx.writeBLECharacteristicValue({
      deviceId: app.globalData.deviceId,
      serviceId: app.globalData.serviceId,
      characteristicId: app.globalData.writeCharId,
      value: buffer,
      success: (res) => {
        console.log('Message sent', res);
        
        // Add to local messages
        that.addMessage(`You: ${text}`);
        
        // Clear input
        that.setData({
          inputText: ''
        });
      },
      fail: (err) => {
        console.error('Send failed', err);
        wx.showToast({
          title: 'Send failed',
          icon: 'none'
        });
      }
    });
  },

  addMessage(message) {
    const messages = this.data.messages;
    messages.push({
      text: message,
      time: new Date().toLocaleTimeString()
    });
    
    this.setData({
      messages: messages
    });
    
    // Auto scroll to bottom
    this.scrollToBottom();
  },

  scrollToBottom() {
    wx.createSelectorQuery().select('#messageList').boundingClientRect((rect) => {
      if (rect) {
        wx.pageScrollTo({
          scrollTop: rect.height,
          duration: 300
        });
      }
    }).exec();
  },

  stringToBuffer(str) {
    const buffer = new ArrayBuffer(str.length);
    const view = new Uint8Array(buffer);
    for (let i = 0; i < str.length; i++) {
      view[i] = str.charCodeAt(i);
    }
    return buffer;
  },

  bufferToString(buffer) {
    let str = '';
    const view = new Uint8Array(buffer);
    for (let i = 0; i < view.length; i++) {
      str += String.fromCharCode(view[i]);
    }
    return str;
  },

  disconnect() {
    const that = this;
    
    if (app.globalData.deviceId) {
      wx.closeBLEConnection({
        deviceId: app.globalData.deviceId,
        success: (res) => {
          console.log('Disconnected', res);
          that.setData({
            isConnected: false,
            statusText: 'Disconnected',
            messages: []
          });
          app.globalData.bleConnected = false;
          app.globalData.deviceId = null;
        }
      });
    }
  },

  onUnload() {
    this.disconnect();
    wx.offBluetoothDeviceFound();
    wx.offBLECharacteristicValueChange();
  }
});

// pages/index/index.wxml (XML template)
/*
<view class="container">
  <view class="status-bar">
    <text class="status-text">{{statusText}}</text>
    <view class="connection-indicator {{isConnected ? 'connected' : 'disconnected'}}"></view>
  </view>

  <view class="scan-section">
    <button 
      class="scan-btn {{isScanning ? 'scanning' : ''}}" 
      bindtap="startScan" 
      disabled="{{isConnected}}"
    >
      {{isScanning ? 'Scanning...' : 'Scan Device'}}
    </button>
    <button 
      class="disconnect-btn" 
      bindtap="disconnect" 
      disabled="{{!isConnected}}"
    >
      Disconnect
    </button>
  </view>

  <view class="chat-section">
    <scroll-view 
      id="messageList"
      class="message-list" 
      scroll-y="true"
      scroll-into-view="{{scrollToView}}"
    >
      <view wx:for="{{messages}}" wx:key="index" class="message-item">
        <text class="message-text">{{item.text}}</text>
        <text class="message-time">{{item.time}}</text>
      </view>
    </scroll-view>

    <view class="input-section">
      <input 
        class="message-input" 
        value="{{inputText}}" 
        bindinput="onInput"
        placeholder="Type a message..."
        disabled="{{!isConnected}}"
      />
      <button class="send-btn" bindtap="sendMessage" disabled="{{!isConnected}}">Send</button>
    </view>
  </view>
</view>
*/

// pages/index/index.wxss (Styles)
/*
.container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 20rpx;
  background-color: #f5f5f5;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx;
  background-color: #fff;
  border-radius: 10rpx;
  margin-bottom: 20rpx;
}

.status-text {
  font-size: 28rpx;
  color: #666;
}

.connection-indicator {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
}

.connected {
  background-color: #4CAF50;
}

.disconnected {
  background-color: #f44336;
}

.scan-section {
  display: flex;
  gap: 20rpx;
  margin-bottom: 20rpx;
}

.scan-btn, .disconnect-btn {
  flex: 1;
  height: 80rpx;
  line-height: 80rpx;
  font-size: 28rpx;
}

.scanning {
  background-color: #ff9800;
}

.chat-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  border-radius: 10rpx;
  overflow: hidden;
}

.message-list {
  flex: 1;
  padding: 20rpx;
  overflow-y: auto;
}

.message-item {
  margin-bottom: 20rpx;
  padding: 15rpx;
  background-color: #f0f0f0;
  border-radius: 10rpx;
}

.message-text {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 5rpx;
}

.message-time {
  font-size: 22rpx;
  color: #999;
}

.input-section {
  display: flex;
  padding: 20rpx;
  border-top: 1rpx solid #eee;
  gap: 20rpx;
}

.message-input {
  flex: 1;
  height: 70rpx;
  padding: 0 20rpx;
  border: 1rpx solid #ddd;
  border-radius: 35rpx;
  font-size: 28rpx;
}

.send-btn {
  width: 120rpx;
  height: 70rpx;
  line-height: 70rpx;
  font-size: 28rpx;
  background-color: #4CAF50;
  color: #fff;
}
*/

// app.json
/*
{
  "pages": [
    "pages/index/index"
  ],
  "window": {
    "backgroundTextStyle": "light",
    "navigationBarBackgroundColor": "#4CAF50",
    "navigationBarTitleText": "ESP32 BLE Chat",
    "navigationBarTextStyle": "white"
  },
  "requiredPrivateInfos": [
    "getBluetoothAdapterState",
    "startBluetoothDevicesDiscovery"
  ],
  "permission": {
    "bluetooth": {
      "desc": "This app needs Bluetooth to connect to ESP32"
    }
  }
}
*/

// project.config.json
/*
{
  "description": "ESP32 BLE Chat Mini Program",
  "packOptions": {
    "ignore": []
  },
  "setting": {
    "urlCheck": true,
    "es6": true,
    "enhance": true,
    "postcss": true,
    "preloadBackgroundData": false,
    "minified": true,
    "newFeature": true,
    "autoAudits": false,
    "coverView": true,
    "showShadowRootInWxmlPanel": true,
    "scopeDataCheck": false,
    "checkInvalidKey": true,
    "checkSiteMap": true,
    "uploadWithSourceMap": true,
    "compileHotReLoad": false,
    "babelSetting": {
      "ignore": [],
      "disablePlugins": [],
      "outputPath": ""
    }
  },
  "appid": "your-appid-here",
  "projectname": "esp32-ble-chat",
  "libVersion": "2.19.4",
  "condition": {}
}
*/
