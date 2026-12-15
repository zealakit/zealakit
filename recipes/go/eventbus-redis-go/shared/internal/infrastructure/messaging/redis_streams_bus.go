package messaging

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"

	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/domain/events"
)

// RedisStreamsEventBus implements events.EventBus over Redis Streams (XADD / XREADGROUP / XACK).
type RedisStreamsEventBus struct {
	client   *redis.Client
	group    string
	consumer string
}

// NewRedisStreamsEventBus constructs a Redis Streams EventBus adapter using an existing go-redis client.
func NewRedisStreamsEventBus(client *redis.Client, group, consumer string) *RedisStreamsEventBus {
	return &RedisStreamsEventBus{client: client, group: group, consumer: consumer}
}

func (b *RedisStreamsEventBus) Publish(ctx context.Context, event events.DomainEvent) error {
	raw, err := json.Marshal(event)
	if err != nil {
		return err
	}
	return b.client.XAdd(ctx, &redis.XAddArgs{
		Stream: event.Topic,
		Values: map[string]any{"payload": string(raw)},
	}).Err()
}

func (b *RedisStreamsEventBus) Subscribe(
	ctx context.Context,
	topic string,
	handler events.Handler,
) (func(), error) {
	if err := b.client.XGroupCreateMkStream(ctx, topic, b.group, "0").Err(); err != nil {
		if !strings.Contains(err.Error(), "BUSYGROUP") {
			return nil, err
		}
	}

	subCtx, cancel := context.WithCancel(ctx)
	go func() {
		for {
			if subCtx.Err() != nil {
				return
			}
			streams, err := b.client.XReadGroup(subCtx, &redis.XReadGroupArgs{
				Group:    b.group,
				Consumer: b.consumer,
				Streams:  []string{topic, ">"},
				Count:    10,
				Block:    time.Second,
			}).Result()
			if err != nil {
				if errors.Is(err, context.Canceled) {
					return
				}
				if errors.Is(err, redis.Nil) {
					continue
				}
				select {
				case <-subCtx.Done():
					return
				case <-time.After(time.Second):
				}
				continue
			}
			for _, stream := range streams {
				for _, msg := range stream.Messages {
					raw, ok := msg.Values["payload"].(string)
					if !ok {
						ackCtx, ackCancel := context.WithTimeout(context.Background(), 5*time.Second)
						_ = b.client.XAck(ackCtx, topic, b.group, msg.ID).Err()
						ackCancel()
						continue
					}
					var ev events.DomainEvent
					if err := json.Unmarshal([]byte(raw), &ev); err != nil {
						ackCtx, ackCancel := context.WithTimeout(context.Background(), 5*time.Second)
						_ = b.client.XAck(ackCtx, topic, b.group, msg.ID).Err()
						ackCancel()
						continue
					}
					if err := handler(subCtx, ev); err == nil {
						ackCtx, ackCancel := context.WithTimeout(context.Background(), 5*time.Second)
						_ = b.client.XAck(ackCtx, topic, b.group, msg.ID).Err()
						ackCancel()
					}
				}
			}
		}
	}()

	return cancel, nil
}
