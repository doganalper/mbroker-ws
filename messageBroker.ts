export type MessageHandler = (message: any) => void;

export class MessageBroker {
    readonly topics: Map<string, {
        handler: MessageHandler
        metadata: { subId: string } & Record<string, any>
    }[]>

    constructor() {
        this.topics = new Map();
    }

    public subscribe(topic: string, handler: MessageHandler) {
        return this._subscribe(topic, handler)
    }

    private _subscribe(topic: string, handler: MessageHandler) {
        const generatedSubId = this._generateSubId()
        if (this.topics.has(topic)) {
            const currentHandlers = this.topics.get(topic)!;
            const topicHandlers = currentHandlers.slice();
            topicHandlers.push({
                handler,
                metadata: {
                    subId: generatedSubId
                }
            })
            this.topics.set(topic, topicHandlers)
        } else {
            this.topics.set(topic, [{
                handler,
                metadata: {
                    subId: generatedSubId
                }
            }])
        }

        return generatedSubId
    }

    public publish(topic: string, message: any) {
        this._publish(topic, message)
    }

    private _publish(topic: string, message: any) {
        if (this.topics.size === 0) {
            throw new Error('No active subscribers.')
        }

        if (!this.topics.has(topic)) {
            throw new Error(`No subscribers found for this topic. Topic => ${topic}`)
        }

        this.topics.forEach((topicHandlers, key) => {
            if (key === topic) {
                topicHandlers.forEach(({
                    handler,
                    metadata
                }) => {
                    handler({
                        message,
                        metadata
                    })
                })
            }
        })
    }

    public unsubscribe(subId: string) {
        this._unsubscribe(subId);
    }

    private _unsubscribe(subId: string) {
        if (this.topics.size === 0) {
            return;
        }

        this.topics.forEach((topicObj) => {
            if (topicObj.length === 0) {
                return;
            }

            const index = topicObj.findIndex(handler => handler.metadata.subId === subId);
            if (index !== -1) {
                topicObj.splice(index, 1);
            }
        });
    }

    private _generateSubId(): string {
        return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
    }
}

