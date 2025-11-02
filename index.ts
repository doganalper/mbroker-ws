import { MessageBroker, MessageHandler } from './messageBroker';

interface ClientConnection {
    socket: any;
    subscriptions: Map<string, string>;
}

interface BrokerCommand {
    type: 'subscribe' | 'publish' | 'unsubscribe';
    topic?: string;
    message?: any;
    subId?: string;
}

interface BrokerResponse {
    status: 'success' | 'error';
    data?: any;
    error?: string;
}

interface ServerState {
    broker: MessageBroker;
    clients: Map<any, ClientConnection>;
    subscriptionToClient: Map<string, any>;
}

const sendMessage = (socket: any, response: BrokerResponse): void => {
    if (socket.readyState === 1) {
        socket.send(JSON.stringify(response));
    }
};

const cleanupClient = (state: ServerState, socket: any): void => {
    const clientConnection = state.clients.get(socket);
    if (clientConnection) {
        for (const subId of clientConnection.subscriptions.keys()) {
            state.broker.unsubscribe(subId);
            state.subscriptionToClient.delete(subId);
        }
        state.clients.delete(socket);
    }
};

const handleSubscribe = (state: ServerState, socket: any, command: BrokerCommand): void => {
    if (!command.topic) {
        sendMessage(socket, { status: 'error', error: 'Topic is required for subscribe' });
        return;
    }

    const clientConnection = state.clients.get(socket);
    if (!clientConnection) {
        sendMessage(socket, { status: 'error', error: 'Client connection not found' });
        return;
    }

    console.log(`Client subscribing to topic: ${command.topic}`);

    const handler: MessageHandler = (data) => {
        sendMessage(socket, {
            status: 'success',
            data: {
                type: 'message',
                topic: command.topic,
                payload: data
            }
        });
    };

    const subId = state.broker.subscribe(command.topic!, handler);
    clientConnection.subscriptions.set(subId, command.topic!);
    state.subscriptionToClient.set(subId, socket);

    sendMessage(socket, {
        status: 'success',
        data: {
            type: 'subscribed',
            subId,
            topic: command.topic
        }
    });
};

const handlePublish = (state: ServerState, socket: any, command: BrokerCommand): void => {
    if (!command.topic) {
        sendMessage(socket, { status: 'error', error: 'Topic is required for publish' });
        return;
    }

    try {
        state.broker.publish(command.topic, command.message);
        sendMessage(socket, {
            status: 'success',
            data: {
                type: 'published',
                topic: command.topic
            }
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Publish failed';
        sendMessage(socket, { status: 'error', error: errorMessage });
    }
};

const handleUnsubscribe = (state: ServerState, socket: any, command: BrokerCommand): void => {
    if (!command.subId) {
        sendMessage(socket, { status: 'error', error: 'subId is required for unsubscribe' });
        return;
    }

    const clientConnection = state.clients.get(socket);
    if (!clientConnection || !clientConnection.subscriptions.has(command.subId)) {
        sendMessage(socket, { status: 'error', error: `Subscription ${command.subId} not found` });
        return;
    }

    state.broker.unsubscribe(command.subId);
    clientConnection.subscriptions.delete(command.subId);
    state.subscriptionToClient.delete(command.subId);

    sendMessage(socket, {
        status: 'success',
        data: {
            type: 'unsubscribed',
            subId: command.subId
        }
    });
};

const handleWebSocketMessage = (state: ServerState, socket: any, message: string | Buffer): void => {
    try {
        const data = typeof message === 'string' ? message : message.toString();
        const command: BrokerCommand = JSON.parse(data);

        switch (command.type) {
            case 'subscribe':
                handleSubscribe(state, socket, command);
                break;
            case 'publish':
                handlePublish(state, socket, command);
                break;
            case 'unsubscribe':
                handleUnsubscribe(state, socket, command);
                break;
            default:
                sendMessage(socket, { status: 'error', error: `Unknown command type: ${command.type}` });
        }
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Invalid message format';
        sendMessage(socket, { status: 'error', error: errorMessage });
    }
};

const createBrokerServer = (port: number) => {
    const state: ServerState = {
        broker: new MessageBroker(),
        clients: new Map(),
        subscriptionToClient: new Map()
    };

    const server = Bun.serve({
        port,
        fetch(req, server) {
            const url = new URL(req.url);
            if (url.pathname === '/') {
                const upgraded = server.upgrade(req);
                if (!upgraded) {
                    return new Response('WebSocket upgrade failed', { status: 400 });
                }
                return undefined;
            }
            return new Response('Not found', { status: 404 });
        },
        websocket: {
            open: (socket) => {
                console.log('Client connected');
                const clientConnection: ClientConnection = {
                    socket,
                    subscriptions: new Map()
                };
                state.clients.set(socket, clientConnection);
                sendMessage(socket, {
                    status: 'success',
                    data: {
                        type: 'connected',
                        message: 'Connection established'
                    }
                });
            },
            message: (socket, message) => {
                handleWebSocketMessage(state, socket, message);
            },
            close: (socket) => {
                console.log('Client disconnected');
                cleanupClient(state, socket);
            }
        }
    });

    console.log(`Broker server listening on port ${port}`);

    const shutdown = (): Promise<void> => {
        server.stop();
        console.log('Server shut down');
        return Promise.resolve();
    };

    return { shutdown };
};

const port = parseInt(process.env.PORT || '3000', 10);
const { shutdown } = createBrokerServer(port);

process.on('SIGINT', async () => {
    console.log('\nShutting down server...');
    await shutdown();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\nShutting down server...');
    await shutdown();
    process.exit(0);
});
