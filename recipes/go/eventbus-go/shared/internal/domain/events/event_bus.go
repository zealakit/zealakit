package events

import (
	"context"
	"time"
)

// DomainEvent is a transport-agnostic event envelope shared across bounded contexts.
type DomainEvent struct {
	ID            string    `json:"id"`
	Topic         string    `json:"topic"`
	OccurredAt    time.Time `json:"occurredAt"`
	CorrelationID string    `json:"correlationId,omitempty"`
	Payload       []byte    `json:"payload"`
}

// Handler processes a delivered DomainEvent.
type Handler func(ctx context.Context, event DomainEvent) error

// EventBus defines the domain/application messaging port.
type EventBus interface {
	Publish(ctx context.Context, event DomainEvent) error
	Subscribe(ctx context.Context, topic string, handler Handler) (unsubscribe func(), err error)
}
