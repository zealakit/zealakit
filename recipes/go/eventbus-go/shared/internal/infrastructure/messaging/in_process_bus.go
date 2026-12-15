package messaging

import (
	"context"
	"sync"

	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/domain/events"
)

// InProcessEventBus is a zero-dependency in-memory EventBus for modular monolith decoupling.
type InProcessEventBus struct {
	mu          sync.RWMutex
	nextID      uint64
	subscribers map[string]map[uint64]events.Handler
}

// NewInProcessEventBus constructs an empty in-process EventBus.
func NewInProcessEventBus() *InProcessEventBus {
	return &InProcessEventBus{
		subscribers: make(map[string]map[uint64]events.Handler),
	}
}

func (b *InProcessEventBus) Publish(ctx context.Context, event events.DomainEvent) error {
	b.mu.RLock()
	topicSubs := b.subscribers[event.Topic]
	handlers := make([]events.Handler, 0, len(topicSubs))
	for _, h := range topicSubs {
		handlers = append(handlers, h)
	}
	b.mu.RUnlock()

	for _, h := range handlers {
		if err := h(ctx, event); err != nil {
			return err
		}
	}
	return nil
}

func (b *InProcessEventBus) Subscribe(
	_ context.Context,
	topic string,
	handler events.Handler,
) (func(), error) {
	b.mu.Lock()
	defer b.mu.Unlock()
	b.nextID++
	id := b.nextID
	if b.subscribers[topic] == nil {
		b.subscribers[topic] = make(map[uint64]events.Handler)
	}
	b.subscribers[topic][id] = handler

	return func() {
		b.mu.Lock()
		defer b.mu.Unlock()
		delete(b.subscribers[topic], id)
		if len(b.subscribers[topic]) == 0 {
			delete(b.subscribers, topic)
		}
	}, nil
}
