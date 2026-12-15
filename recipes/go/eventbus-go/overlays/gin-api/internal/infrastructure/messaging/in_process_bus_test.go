package messaging

import (
	"context"
	"testing"
	"time"

	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/domain/events"
)

func TestInProcessEventBusPublishSubscribe(t *testing.T) {
	bus := NewInProcessEventBus()
	var received []string

	unsub, err := bus.Subscribe(context.Background(), "orders.created", func(_ context.Context, ev events.DomainEvent) error {
		received = append(received, string(ev.Payload))
		return nil
	})
	if err != nil {
		t.Fatalf("subscribe: %v", err)
	}
	defer unsub()

	err = bus.Publish(context.Background(), events.DomainEvent{
		ID:         "evt-1",
		Topic:      "orders.created",
		OccurredAt: time.Now().UTC(),
		Payload:    []byte(`{"ok":true}`),
	})
	if err != nil {
		t.Fatalf("publish: %v", err)
	}
	if len(received) != 1 || received[0] != `{"ok":true}` {
		t.Fatalf("unexpected deliveries: %v", received)
	}
}
