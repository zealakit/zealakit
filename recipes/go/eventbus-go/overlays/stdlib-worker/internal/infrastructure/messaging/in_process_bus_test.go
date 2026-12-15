package messaging

import (
	"context"
	"testing"
	"time"

	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/domain/events"
)

func TestWorkerInProcessEventBus(t *testing.T) {
	bus := NewInProcessEventBus()
	var count int

	unsub, err := bus.Subscribe(context.Background(), "jobs.tick", func(_ context.Context, _ events.DomainEvent) error {
		count++
		return nil
	})
	if err != nil {
		t.Fatalf("subscribe: %v", err)
	}
	defer unsub()

	if err := bus.Publish(context.Background(), events.DomainEvent{
		ID:         "job-1",
		Topic:      "jobs.tick",
		OccurredAt: time.Now().UTC(),
	}); err != nil {
		t.Fatalf("publish: %v", err)
	}
	if count != 1 {
		t.Fatalf("expected 1 delivery, got %d", count)
	}
}
