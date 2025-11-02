# Message Broker - Learning Project

A simple message broker implementation built with **Bun** and **WebSockets** to learn about publish-subscribe patterns, real-time communication, and WebSocket protocols.

> **Note**: This is an educational project, not a production-ready solution. It's designed to help understand message broker concepts, WebSocket connections, and functional programming patterns.

## 🎯 Learning Objectives

This project explores:

- **Message Broker Patterns**: Pub/Sub (Publish-Subscribe) architecture
- **WebSocket Communication**: Real-time bidirectional communication
- **Functional Programming**: Stateless functions with explicit state management
- **Event-Driven Architecture**: Handling events and message routing
- **TypeScript**: Type-safe development with interfaces and types

## 📋 Table of Contents

- [What is a Message Broker?](#what-is-a-message-broker)
- [Architecture](#architecture)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Examples](#examples)
- [Troubleshooting](#troubleshooting)

## 🤔 What is a Message Broker?

A message broker is an intermediary that enables different parts of an application (or different applications) to communicate asynchronously. It uses a **publish-subscribe** pattern where:

- **Publishers** send messages to specific topics without knowing who will receive them
- **Subscribers** subscribe to topics they're interested in and receive messages automatically
- The **broker** routes messages from publishers to all relevant subscribers

This decouples components and enables scalable, event-driven architectures.

## 🏗️ Architecture

```
┌─────────────┐              ┌──────────────┐            ┌─────────────┐
│  Publisher  │─────────────▶│   Broker     │───────────▶│ Subscriber  │
│  (Client)   │  WebSocket   │  (Server)    │  WebSocket │  (Client)   │
└─────────────┘              └──────────────┘            └─────────────┘
                                    │
                                    │ Routes messages
                                    │ to subscribers
                                    ▼
                             ┌─────────────┐
                             │ Subscriber  │
                             │  (Client)   │
                             └─────────────┘
```

### Components

1. **MessageBroker** (`messageBroker.ts`): Core pub/sub logic managing topics and subscriptions
2. **BrokerServer** (`index.ts`): WebSocket server handling client connections and message routing
3. **Clients**: WebSocket connections that can publish and/or subscribe

## ✨ Features

- ✅ **Subscribe** to topics and receive messages in real-time
- ✅ **Publish** messages to topics
- ✅ **Unsubscribe** from topics
- ✅ **Multiple subscribers** per topic
- ✅ **Automatic cleanup** when clients disconnect
- ✅ **Error handling** with descriptive error messages
- ✅ **Functional programming** approach with explicit state management

## 📦 Prerequisites

- [Bun](https://bun.sh/) runtime (latest version)
- Basic understanding of TypeScript and WebSockets

## 🚀 Installation

1. Clone or download this repository

2. Install dependencies:
```bash
bun install
```

That's it! Bun handles TypeScript compilation automatically.

## 💻 Usage

### Start the Server

```bash
bun dev
```

Or:
```bash
bun run index.ts
```

You should see:
```
Broker server listening on port 3000
```

The server listens on `ws://localhost:3000/` by default. Set a custom port with:
```bash
PORT=8080 bun dev
```

### Connect with WebSocket Clients

#### Option 1: Using websocat (Recommended)

Install websocat:
```bash
# macOS
brew install websocat

# Or download from: https://github.com/vi/websocat
```

Connect:
```bash
websocat ws://localhost:3000/
```

#### Option 2: Using wscat

```bash
npm install -g wscat
wscat -c ws://localhost:3000/
```

#### Option 3: Browser Console

```javascript
const ws = new WebSocket('ws://localhost:3000/');

ws.onopen = () => {
  console.log('Connected');
  ws.send(JSON.stringify({type: 'subscribe', topic: 'test-topic'}));
};

ws.onmessage = (event) => {
  console.log('Received:', JSON.parse(event.data));
};
```

## 📚 API Reference

All communication happens via JSON messages over WebSocket.

### Connection

Connect to: `ws://localhost:3000/`

Upon connection, you'll receive:
```json
{
  "status": "success",
  "data": {
    "type": "connected",
    "message": "Connection established"
  }
}
```

### Commands

#### Subscribe to a Topic

Send:
```json
{
  "type": "subscribe",
  "topic": "my-topic"
}
```

Response:
```json
{
  "status": "success",
  "data": {
    "type": "subscribed",
    "subId": "abc123xyz",
    "topic": "my-topic"
  }
}
```

Save the `subId` for unsubscribing later.

#### Publish a Message

Send:
```json
{
  "type": "publish",
  "topic": "my-topic",
  "message": {
    "text": "Hello World",
    "timestamp": 1234567890
  }
}
```

Response:
```json
{
  "status": "success",
  "data": {
    "type": "published",
    "topic": "my-topic"
  }
}
```

All subscribers to this topic will receive:
```json
{
  "status": "success",
  "data": {
    "type": "message",
    "topic": "my-topic",
    "payload": {
      "message": {
        "text": "Hello World",
        "timestamp": 1234567890
      },
      "metadata": {
        "subId": "abc123xyz"
      }
    }
  }
}
```

#### Unsubscribe from a Topic

Send:
```json
{
  "type": "unsubscribe",
  "subId": "abc123xyz"
}
```

Response:
```json
{
  "status": "success",
  "data": {
    "type": "unsubscribed",
    "subId": "abc123xyz"
  }
}
```

### Error Responses

All errors follow this format:
```json
{
  "status": "error",
  "error": "Error message here"
}
```

Common errors:
- `"Topic is required for subscribe"`
- `"Topic is required for publish"`
- `"subId is required for unsubscribe"`
- `"Subscription {subId} not found"`
- `"No subscribers found for this topic"`
- `"Invalid message format"`

## 📁 Project Structure

```
broker/
├── index.ts              # WebSocket server and connection handling
├── messageBroker.ts      # Core message broker logic (pub/sub)
├── package.json          # Dependencies and scripts
├── tsconfig.json        # TypeScript configuration
└── README.md            # This file
```

## 🔧 How It Works

### Message Broker Core (`messageBroker.ts`)

The `MessageBroker` class manages:
- **Topics**: Map of topic names to arrays of handlers
- **Subscriptions**: Each subscription gets a unique ID (`subId`)
- **Message Routing**: When a message is published, all handlers for that topic are invoked

### Server (`index.ts`)

The server uses functional programming:
- **State Management**: Server state (broker, clients, subscriptions) is passed explicitly
- **Pure Functions**: Handler functions take state as parameters
- **WebSocket Handling**: Manages connection lifecycle (open, message, close)

### Flow

1. **Client connects** → Server creates `ClientConnection` and sends welcome message
2. **Client subscribes** → Broker registers handler, returns `subId`
3. **Client publishes** → Broker finds all subscribers and invokes their handlers
4. **Message delivery** → Handlers send messages back through WebSocket
5. **Client disconnects** → Server cleans up all subscriptions automatically

## 🎓 Examples

### Example 1: Basic Pub/Sub

**Terminal 1** - Start server:
```bash
bun dev
```

**Terminal 2** - Subscribe:
```bash
websocat ws://localhost:3000/
# After connecting:
{"type":"subscribe","topic":"news"}
```

**Terminal 3** - Publish:
```bash
websocat ws://localhost:3000/
# After connecting:
{"type":"publish","topic":"news","message":{"headline":"Breaking News!","content":"Something important happened."}}
```

Terminal 2 will receive the message automatically!

### Example 2: Multiple Subscribers

1. Open 3 terminals and connect to the server in each
2. Subscribe all 3 to the same topic: `{"type":"subscribe","topic":"updates"}`
3. Publish from one: `{"type":"publish","topic":"updates","message":{"update":"System maintenance scheduled"}}`
4. All 3 subscribers receive the message simultaneously

### Example 3: Multiple Topics

A single client can subscribe to multiple topics:
```json
{"type":"subscribe","topic":"topic1"}
{"type":"subscribe","topic":"topic2"}
{"type":"subscribe","topic":"topic3"}
```

Each subscription returns a unique `subId` that you need to track for unsubscribing.

## 🐛 Troubleshooting

### Connection Refused

**Error**: `Connection refused (os error 61)`

**Solution**: Make sure the server is running:
```bash
bun dev
```

### WebSocket Upgrade Failed

**Error**: `WebSocket upgrade failed`

**Solution**: 
- Ensure you're connecting to `ws://localhost:3000/` (not `http://`)
- Check that the server is running
- Verify no firewall is blocking the connection

### No Messages Received

**Possible causes**:
1. Subscribed to wrong topic name (case-sensitive)
2. Published before subscribing
3. Unsubscribed accidentally
4. Topic name mismatch between publisher and subscriber

**Debug**: Check server logs for subscription and publish events.

### Port Already in Use

**Error**: `Port 3000 is already in use`

**Solution**: Use a different port:
```bash
PORT=8080 bun dev
```

Then connect to `ws://localhost:8080/`

## 🧠 Key Concepts Learned

1. **Pub/Sub Pattern**: Decoupled communication between components
2. **WebSocket Protocol**: Persistent, bidirectional connections
3. **State Management**: Explicit state passing in functional programming
4. **Event Handlers**: Callback-based message delivery
5. **Connection Lifecycle**: Managing client connections and cleanup
6. **Message Routing**: Delivering messages to multiple subscribers

## 🔄 Evolution of This Project

This project went through several iterations:

1. **TCP Implementation**: Started with raw TCP sockets
2. **HTTP/SSE**: Converted to HTTP with Server-Sent Events
3. **Bun HTTP**: Adapted to use Bun's HTTP server
4. **WebSocket**: Final implementation using WebSockets

Each iteration taught different aspects of network programming and communication protocols.

## 📝 Notes

- This is a **learning project** - not optimized for production use
- No persistence: subscriptions are lost when server restarts
- No authentication or authorization
- No message queuing: messages are delivered immediately or lost
- Simple in-memory storage: server restart clears all state

## 🤝 Contributing

This is a personal learning project, but feel free to fork and experiment!

## 📄 License

ISC
